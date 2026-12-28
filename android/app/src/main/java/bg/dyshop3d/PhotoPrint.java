package bg.dyshop3d;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.pdf.PdfDocument;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.print.pdf.PrintedPdfDocument;
import android.util.Base64;

import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.List;

/** Печат на снимки 10 × 15 (100 × 148 мм) през печатната услуга на Android – напр. Canon SELPHY CP1300. */
final class PhotoPrint {
    private PhotoPrint() { }

    private static final List<File> pages = new ArrayList<>();

    private static File dir(Context c) {
        File d = new File(c.getCacheDir(), "print");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static synchronized void begin(Context c) {
        pages.clear();
        File[] old = dir(c).listFiles();
        if (old != null) for (File f : old) f.delete();
    }

    /** Добавя една готова снимка (JPEG data URL), повторена copies пъти. */
    static synchronized boolean add(Context c, String dataUrl, int copies) {
        try {
            int i = dataUrl.indexOf(',');
            if (!dataUrl.startsWith("data:image/") || i < 0) return false;
            byte[] b = Base64.decode(dataUrl.substring(i + 1), Base64.DEFAULT);
            if (b.length > 25 * 1024 * 1024 || pages.size() > 300) return false;
            File f = new File(dir(c), "p" + System.nanoTime() + ".jpg");
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(b); }
            for (int n = 0; n < Math.max(1, Math.min(50, copies)); n++) pages.add(f);
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    static synchronized void print(android.app.Activity a, String name) {
        if (pages.isEmpty()) return;
        final List<File> list = new ArrayList<>(pages);
        PrintManager pm = (PrintManager) a.getSystemService(Context.PRINT_SERVICE);
        if (pm == null) return;
        PrintAttributes attrs = new PrintAttributes.Builder()
                .setMediaSize(PrintAttributes.MediaSize.JPN_HAGAKI)        // 100 × 148 мм
                .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                .build();
        pm.print(name, new Adapter(a.getApplicationContext(), list, name), attrs);
    }

    /** Записва снимка в „Изтегляния“ (или Pictures) на телефона. */
    static boolean save(Context c, String dataUrl, String name) {
        try {
            int i = dataUrl.indexOf(',');
            if (!dataUrl.startsWith("data:image/") || i < 0 || !name.matches("[A-Za-z0-9_.-]{1,60}")) return false;
            byte[] b = Base64.decode(dataUrl.substring(i + 1), Base64.DEFAULT);
            android.content.ContentValues v = new android.content.ContentValues();
            v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
            android.net.Uri col;
            if (android.os.Build.VERSION.SDK_INT >= 29) {
                v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, android.os.Environment.DIRECTORY_PICTURES + "/DY снимки");
                col = android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
            } else {
                File d = new File(android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_PICTURES), "DY снимки");
                d.mkdirs();
                File f = new File(d, name);
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(b); }
                return true;
            }
            android.net.Uri u = c.getContentResolver().insert(col, v);
            if (u == null) return false;
            try (java.io.OutputStream o = c.getContentResolver().openOutputStream(u)) { if (o == null) return false; o.write(b); }
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    /** Записва файл в Download/DY (Android 10+) или в Download (по-старите). */
    static boolean saveFile(Context c, String b64, String name) {
        try {
            if (!name.matches("[A-Za-z0-9_.-]{1,80}")) return false;
            byte[] b = Base64.decode(b64, Base64.DEFAULT);
            if (b.length > 60 * 1024 * 1024) return false;
            String mime = name.endsWith(".stl") ? "model/stl" : "application/octet-stream";
            if (android.os.Build.VERSION.SDK_INT >= 29) {
                android.content.ContentValues v = new android.content.ContentValues();
                v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, android.os.Environment.DIRECTORY_DOWNLOADS + "/DY");
                android.net.Uri u = c.getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) return false;
                try (java.io.OutputStream o = c.getContentResolver().openOutputStream(u)) { if (o == null) return false; o.write(b); }
                return true;
            }
            File d = android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOWNLOADS);
            d.mkdirs();
            try (FileOutputStream o = new FileOutputStream(new File(d, name))) { o.write(b); }
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    private static final class Adapter extends PrintDocumentAdapter {
        private final Context c;
        private final List<File> list;
        private final String name;
        private PrintAttributes attrs;

        Adapter(Context c, List<File> list, String name) { this.c = c; this.list = list; this.name = name; }

        @Override
        public void onLayout(PrintAttributes old, PrintAttributes now, CancellationSignal cs, LayoutResultCallback cb, Bundle extras) {
            if (cs.isCanceled()) { cb.onLayoutCancelled(); return; }
            attrs = now;
            cb.onLayoutFinished(new PrintDocumentInfo.Builder(name.replaceAll("[^A-Za-z0-9 ._-]", "_") + ".pdf")
                    .setContentType(PrintDocumentInfo.CONTENT_TYPE_PHOTO)
                    .setPageCount(list.size()).build(), !now.equals(old));
        }

        @Override
        public void onWrite(PageRange[] ranges, ParcelFileDescriptor out, CancellationSignal cs, WriteResultCallback cb) {
            PrintedPdfDocument doc = new PrintedPdfDocument(c, attrs);
            try {
                Paint p = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
                for (int i = 0; i < list.size(); i++) {
                    if (cs.isCanceled()) { cb.onWriteCancelled(); return; }
                    if (!inRange(ranges, i)) continue;
                    PdfDocument.Page pg = doc.startPage(i);
                    Canvas cv = pg.getCanvas();
                    float W = cv.getWidth(), H = cv.getHeight();
                    Bitmap bm = BitmapFactory.decodeFile(list.get(i).getAbsolutePath());
                    if (bm != null) {
                        boolean rot = (bm.getWidth() > bm.getHeight()) != (W > H);   // хоризонтална снимка на изправен лист
                        float bw = rot ? bm.getHeight() : bm.getWidth(), bh = rot ? bm.getWidth() : bm.getHeight();
                        float s = Math.max(W / bw, H / bh);                           // запълва листа (пропорцията е еднаква)
                        Matrix m = new Matrix();
                        if (rot) { m.postRotate(90); m.postTranslate(bm.getHeight(), 0); }
                        m.postScale(s, s);
                        m.postTranslate((W - bw * s) / 2, (H - bh * s) / 2);
                        cv.drawBitmap(bm, m, p);
                        bm.recycle();
                    }
                    doc.finishPage(pg);
                }
                try (FileOutputStream o = new FileOutputStream(out.getFileDescriptor())) { doc.writeTo(o); }
                cb.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
            } catch (Throwable e) {
                cb.onWriteFailed(String.valueOf(e.getMessage()));
            } finally {
                doc.close();
            }
        }

        private static boolean inRange(PageRange[] rs, int i) {
            for (PageRange r : rs) {
                if (r.equals(PageRange.ALL_PAGES) || (i >= r.getStart() && i <= r.getEnd())) return true;
            }
            return false;
        }
    }
}
