package bg.dyshop3d.video;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.SurfaceView;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.media3.common.Effect;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.audio.AudioProcessor;
import androidx.media3.effect.Presentation;
import androidx.media3.transformer.Composition;
import androidx.media3.transformer.CompositionPlayer;
import androidx.media3.transformer.EditedMediaItem;
import androidx.media3.transformer.EditedMediaItemSequence;
import androidx.media3.transformer.Effects;
import androidx.media3.transformer.ExportException;
import androidx.media3.transformer.ExportResult;
import androidx.media3.transformer.ProgressHolder;
import androidx.media3.transformer.Transformer;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * DY Видео: клипове + снимки в една поредица, своя песен отгоре.
 * „Напасни към песента“ разпределя времето на снимките, така че видеото да е колкото песента.
 * Видеото се прави на телефона (Media3 Transformer) и се записва в Галерия → Movies/DY.
 */
@androidx.annotation.OptIn(markerClass = androidx.media3.common.util.UnstableApi.class)
public class MainActivity extends Activity {
    static final int REQ_CLIP = 1, REQ_PHOTO = 2, REQ_MUSIC = 3;
    static final int BG = 0xff17181c, CARD = 0xff23252b, ACC = 0xff8b5cf6, GREEN = 0xff34d399, MUTED = 0xff9aa0ab;

    static class Item {
        Uri uri; boolean image;
        long fullMs;          // цялата дължина на клипа
        long startMs, endMs;  // изрязано парче (клип)
        long imgMs = 3000;    // колко стои снимката
        Bitmap thumb;
        long dur() { return image ? imgMs : endMs - startMs; }
    }

    final List<Item> items = new ArrayList<>();
    Uri music; String musicName = ""; long musicMs, musicStartMs;
    boolean keepOrig = false, vertical = true;
    int insertAt = -1;        // къде да влязат новите снимки (-1 = накрая)

    LinearLayout list, musicBox;
    TextView summary, status;
    ProgressBar bar;
    Button makeBtn, playBtn, shareBtn;
    Uri lastSaved;
    Transformer transformer;
    CompositionPlayer player; String playingSig; boolean seeking;
    SurfaceView surface; LinearLayout pvBox; Button pvBtn; SeekBar pvSeek; TextView pvTime;
    final Handler ui = new Handler(Looper.getMainLooper());
    final ExecutorService bg = Executors.newSingleThreadExecutor();

    int dp(float v) { return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics())); }
    static String t(long ms) { long s = Math.round(ms / 1000.0); return (s / 60) + ":" + String.format(Locale.US, "%02d", s % 60); }
    static String sec(long ms) { return (ms % 1000 == 0 ? String.valueOf(ms / 1000) : String.format(Locale.US, "%.1f", ms / 1000.0)) + " с"; }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        ScrollView sv = new ScrollView(this); sv.setBackgroundColor(BG); sv.setFillViewport(true);
        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(16), dp(18), dp(16), dp(28)); sv.addView(root);

        TextView title = text("🎬 DY Видео", 24, Color.WHITE); title.setTypeface(Typeface.DEFAULT_BOLD); root.addView(title);
        root.addView(text("Клипове и снимки в едно видео, с твоя песен.", 14, MUTED));

        LinearLayout add = row(); add.setPadding(0, dp(14), 0, 0);
        add.addView(btn("＋ Клип", ACC, v -> { insertAt = -1; pick(REQ_CLIP, "video/*"); }), weight());
        add.addView(btn("＋ Снимки", ACC, v -> { insertAt = -1; pick(REQ_PHOTO, "image/*"); }), weight());
        add.addView(btn("♪ Песен", GREEN, v -> pick(REQ_MUSIC, "audio/*")), weight());
        root.addView(add);

        musicBox = new LinearLayout(this); musicBox.setOrientation(LinearLayout.VERTICAL); root.addView(musicBox);

        summary = text("", 15, Color.WHITE); summary.setPadding(0, dp(12), 0, dp(4)); root.addView(summary);
        Button fit = btn("⟷ Напасни снимките към песента", 0xff3b3f4a, v -> fitToMusic());
        root.addView(fit);

        list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL); list.setPadding(0, dp(8), 0, dp(8)); root.addView(list);

        CheckBox keep = new CheckBox(this); keep.setText("Остави и звука от клиповете (смесен с песента)"); keep.setTextColor(Color.WHITE);
        keep.setOnCheckedChangeListener((c, on) -> keepOrig = on); root.addView(keep);
        LinearLayout fmt = row();
        Button vBtn = btn("▯ Вертикално 9:16", ACC, null), hBtn = btn("▭ Хоризонтално 16:9", 0xff3b3f4a, null);
        vBtn.setOnClickListener(v -> { vertical = true; tint(vBtn, ACC); tint(hBtn, 0xff3b3f4a); });
        hBtn.setOnClickListener(v -> { vertical = false; tint(hBtn, ACC); tint(vBtn, 0xff3b3f4a); });
        fmt.addView(vBtn, weight()); fmt.addView(hBtn, weight()); root.addView(fmt);

        pvBtn = btn("▶ Пусни прегледа", ACC, v -> togglePreview());
        LinearLayout.LayoutParams pp = new LinearLayout.LayoutParams(-1, dp(52)); pp.topMargin = dp(14); root.addView(pvBtn, pp);
        pvBox = new LinearLayout(this); pvBox.setOrientation(LinearLayout.VERTICAL); pvBox.setVisibility(View.GONE); pvBox.setPadding(0, dp(8), 0, 0);
        surface = new SurfaceView(this); pvBox.addView(surface, new LinearLayout.LayoutParams(-1, dp(300)));
        LinearLayout sr = row();
        pvTime = text("0:00 / 0:00", 14, Color.WHITE); pvTime.setPadding(dp(4), 0, dp(8), 0);
        pvSeek = new SeekBar(this);
        pvSeek.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar s, int p, boolean u) { if (u && player != null) pvTime.setText(t(p * 100L) + " / " + t(player.getDuration())); }
            public void onStartTrackingTouch(SeekBar s) { seeking = true; }
            public void onStopTrackingTouch(SeekBar s) { seeking = false; if (player != null) player.seekTo(s.getProgress() * 100L); }
        });
        sr.addView(pvSeek, new LinearLayout.LayoutParams(0, dp(40), 1)); sr.addView(pvTime);
        pvBox.addView(sr);
        root.addView(pvBox);
        pvBox.addView(text("Прегледът е по-лек (по-малко качество). Записаното видео е в пълно качество.", 12, MUTED));

        makeBtn = btn("💾 Запази видеото", GREEN, v -> make()); makeBtn.setTextColor(BG);
        LinearLayout.LayoutParams mp = new LinearLayout.LayoutParams(-1, dp(56)); mp.topMargin = dp(14); root.addView(makeBtn, mp);
        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal); bar.setMax(100); bar.setVisibility(View.GONE); root.addView(bar);
        status = text("", 14, MUTED); status.setPadding(0, dp(6), 0, 0); root.addView(status);
        LinearLayout after = row();
        playBtn = btn("▶ Пусни", ACC, v -> open(Intent.ACTION_VIEW)); shareBtn = btn("↗ Сподели", ACC, v -> open(Intent.ACTION_SEND));
        after.addView(playBtn, weight()); after.addView(shareBtn, weight()); after.setVisibility(View.GONE); root.addView(after);
        playBtn.setTag(after);

        setContentView(sv);
        if (Build.VERSION.SDK_INT < 29 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, 9);
        refresh();
    }

    /* ---------- малки помощници за изгледа ---------- */
    TextView text(String s, float sp, int col) { TextView v = new TextView(this); v.setText(s); v.setTextSize(sp); v.setTextColor(col); return v; }
    LinearLayout row() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.HORIZONTAL); l.setGravity(Gravity.CENTER_VERTICAL); return l; }
    LinearLayout.LayoutParams weight() { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, dp(48), 1); p.setMargins(dp(3), dp(3), dp(3), dp(3)); return p; }
    void tint(View v, int col) { GradientDrawable g = new GradientDrawable(); g.setColor(col); g.setCornerRadius(dp(14)); v.setBackground(g); }
    Button btn(String s, int col, View.OnClickListener l) {
        Button b = new Button(this); b.setText(s); b.setAllCaps(false); b.setTextColor(Color.WHITE); b.setTextSize(15);
        tint(b, col); b.setStateListAnimator(null); if (l != null) b.setOnClickListener(l); return b;
    }
    Button small(String s, View.OnClickListener l) {
        Button b = btn(s, 0xff3b3f4a, l); b.setTextSize(14); b.setPadding(0, 0, 0, 0); b.setMinWidth(0); b.setMinimumWidth(0); return b;
    }

    /* ---------- избор на файлове ---------- */
    void pick(int req, String type) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT); i.addCategory(Intent.CATEGORY_OPENABLE); i.setType(type);
        if (req != REQ_MUSIC) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        startActivityForResult(i, req);
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (res != RESULT_OK || data == null) return;
        List<Uri> uris = new ArrayList<>();
        if (data.getClipData() != null) for (int k = 0; k < data.getClipData().getItemCount(); k++) uris.add(data.getClipData().getItemAt(k).getUri());
        else if (data.getData() != null) uris.add(data.getData());
        for (Uri u : uris) { try { getContentResolver().takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION); } catch (Exception ignored) {} }
        if (req == REQ_MUSIC) {
            Uri u = uris.get(0); music = u; musicStartMs = 0; musicName = name(u); musicMs = duration(u);
            refresh(); return;
        }
        int at = insertAt < 0 ? items.size() : Math.min(insertAt, items.size());
        for (Uri u : uris) {
            Item it = new Item(); it.uri = u; it.image = req == REQ_PHOTO;
            if (!it.image) { it.fullMs = duration(u); it.startMs = 0; it.endMs = it.fullMs; if (it.fullMs <= 0) { toast("Не мога да прочета клипа"); continue; } }
            items.add(at++, it); loadThumb(it);
        }
        insertAt = -1; refresh();
    }

    String name(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) return c.getString(0);
        } catch (Exception ignored) {}
        return "песен";
    }
    long duration(Uri u) {
        MediaMetadataRetriever r = new MediaMetadataRetriever();
        try { r.setDataSource(this, u); String d = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION); return d == null ? 0 : Long.parseLong(d); }
        catch (Exception e) { return 0; } finally { try { r.release(); } catch (Exception ignored) {} }
    }
    Bitmap frame(Uri u, long ms, int size) {
        MediaMetadataRetriever r = new MediaMetadataRetriever();
        try {
            r.setDataSource(this, u);
            Bitmap f = r.getFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC);
            if (f == null) return null;
            float k = (float) size / Math.max(f.getWidth(), f.getHeight());
            return Bitmap.createScaledBitmap(f, Math.max(1, (int) (f.getWidth() * k)), Math.max(1, (int) (f.getHeight() * k)), true);
        } catch (Exception e) { return null; } finally { try { r.release(); } catch (Exception ignored) {} }
    }
    void loadThumb(Item it) {
        bg.execute(() -> {
            Bitmap b = null;
            try {
                if (it.image) {
                    BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true;
                    try (InputStream in = getContentResolver().openInputStream(it.uri)) { BitmapFactory.decodeStream(in, null, o); }
                    o.inSampleSize = Math.max(1, Math.max(o.outWidth, o.outHeight) / 240); o.inJustDecodeBounds = false;
                    try (InputStream in = getContentResolver().openInputStream(it.uri)) { b = BitmapFactory.decodeStream(in, null, o); }
                } else b = frame(it.uri, it.startMs + 500, 240);
            } catch (Exception ignored) {}
            Bitmap fb = b; ui.post(() -> { it.thumb = fb; refresh(); });
        });
    }

    /* ---------- списъкът ---------- */
    long total() { long s = 0; for (Item i : items) s += i.dur(); return s; }

    void refresh() {
        musicBox.removeAllViews();
        if (music != null) {
            LinearLayout card = new LinearLayout(this); card.setOrientation(LinearLayout.VERTICAL); tint(card, CARD); card.setPadding(dp(12), dp(10), dp(12), dp(10));
            LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-1, -2); cp.topMargin = dp(8);
            card.addView(text("♪ " + musicName + "  ·  " + t(musicMs), 15, Color.WHITE));
            LinearLayout r = row();
            TextView st = text("Започва от " + t(musicStartMs), 14, MUTED);
            r.addView(st, new LinearLayout.LayoutParams(0, -2, 1));
            r.addView(small("−5 с", v -> { musicStartMs = Math.max(0, musicStartMs - 5000); refresh(); }), new LinearLayout.LayoutParams(dp(64), dp(40)));
            r.addView(small("+5 с", v -> { musicStartMs = Math.min(Math.max(0, musicMs - 5000), musicStartMs + 5000); refresh(); }), new LinearLayout.LayoutParams(dp(64), dp(40)));
            r.addView(small("✕", v -> { music = null; refresh(); }), new LinearLayout.LayoutParams(dp(48), dp(40)));
            card.addView(r);
            musicBox.addView(card, cp);
        }
        long tot = total(), song = music == null ? 0 : musicMs - musicStartMs;
        String s = "Видео: " + t(tot);
        if (music != null) {
            s += "   ·   Песен: " + t(song);
            if (items.isEmpty()) s += "";
            else if (Math.abs(tot - song) < 1000) s += "   ✔ точно";
            else if (tot < song) s += "\nПесента ще спре след " + t(tot) + " – натисни „Напасни“ или добави още снимки.";
            else s += "\nВидеото е по-дълго – песента ще започне отначало.";
        }
        summary.setText(s);

        list.removeAllViews();
        if (items.isEmpty()) { TextView e = text("Добави клип и снимки. Подреждаш ги със стрелките, а „✂“ разрязва клипа, за да сложиш снимки по средата.", 14, MUTED); e.setPadding(0, dp(10), 0, dp(10)); list.addView(e); }
        for (int k = 0; k < items.size(); k++) list.addView(rowFor(k));
    }

    View rowFor(int k) {
        Item it = items.get(k);
        LinearLayout card = new LinearLayout(this); card.setOrientation(LinearLayout.VERTICAL); tint(card, CARD); card.setPadding(dp(8), dp(8), dp(8), dp(8));
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-1, -2); cp.topMargin = dp(6); card.setLayoutParams(cp);
        LinearLayout top = row();
        ImageView iv = new ImageView(this); iv.setScaleType(ImageView.ScaleType.CENTER_CROP); iv.setBackgroundColor(0xff000000);
        if (it.thumb != null) iv.setImageBitmap(it.thumb);
        top.addView(iv, new LinearLayout.LayoutParams(dp(72), dp(72)));
        LinearLayout info = new LinearLayout(this); info.setOrientation(LinearLayout.VERTICAL); info.setPadding(dp(10), 0, 0, 0);
        TextView h = text((k + 1) + ". " + (it.image ? "📷 Снимка" : "🎞 Клип"), 16, Color.WHITE); h.setTypeface(Typeface.DEFAULT_BOLD); info.addView(h);
        info.addView(text(it.image ? "стои " + sec(it.imgMs) : t(it.startMs) + " – " + t(it.endMs) + "  (" + t(it.dur()) + ")", 14, MUTED));
        top.addView(info, new LinearLayout.LayoutParams(0, -2, 1));
        card.addView(top);

        LinearLayout r = row(); r.setPadding(0, dp(6), 0, 0);
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(0, dp(40), 1); bp.setMargins(dp(2), 0, dp(2), 0);
        if (it.image) {
            r.addView(small("−1 с", v -> { it.imgMs = Math.max(1000, it.imgMs - 1000); refresh(); }), bp);
            r.addView(small("+1 с", v -> { it.imgMs = Math.min(60000, it.imgMs + 1000); refresh(); }), bp);
        } else {
            r.addView(small("✂", v -> cutDialog(k)), bp);
        }
        r.addView(small("＋📷", v -> { insertAt = k + 1; pick(REQ_PHOTO, "image/*"); }), bp);
        r.addView(small("▲", v -> { if (k > 0) { Collections.swap(items, k, k - 1); refresh(); } }), bp);
        r.addView(small("▼", v -> { if (k < items.size() - 1) { Collections.swap(items, k, k + 1); refresh(); } }), bp);
        r.addView(small("✕", v -> { items.remove(k); refresh(); }), bp);
        card.addView(r);
        return card;
    }

    /* ---------- разрязване на клип: избираш мястото с плъзгача, виждаш кадъра ---------- */
    void cutDialog(int k) {
        Item it = items.get(k);
        if (it.dur() < 2000) { toast("Клипът е твърде къс за разрязване"); return; }
        LinearLayout box = new LinearLayout(this); box.setOrientation(LinearLayout.VERTICAL); box.setPadding(dp(16), dp(10), dp(16), 0);
        ImageView iv = new ImageView(this); iv.setAdjustViewBounds(true); iv.setBackgroundColor(0xff000000);
        box.addView(iv, new LinearLayout.LayoutParams(-1, dp(200)));
        TextView lbl = text("", 16, Color.WHITE); lbl.setGravity(Gravity.CENTER); lbl.setPadding(0, dp(8), 0, dp(4)); box.addView(lbl);
        SeekBar sb = new SeekBar(this); int span = (int) (it.dur() / 100); sb.setMax(span); sb.setProgress(span / 2); box.addView(sb);
        final long[] at = {it.startMs + it.dur() / 2};
        final Runnable[] show = new Runnable[1];
        show[0] = () -> {
            lbl.setText("Разрежи на " + t(at[0]));
            long want = at[0];
            bg.execute(() -> { Bitmap f = frame(it.uri, want, 480); ui.post(() -> { if (want == at[0] && f != null) iv.setImageBitmap(f); }); });
        };
        sb.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar s, int p, boolean u) { at[0] = Math.max(it.startMs + 1000, Math.min(it.endMs - 1000, it.startMs + p * 100L)); lbl.setText("Разрежи на " + t(at[0])); }
            public void onStartTrackingTouch(SeekBar s) {}
            public void onStopTrackingTouch(SeekBar s) { show[0].run(); }
        });
        show[0].run();
        new AlertDialog.Builder(this).setTitle("✂ Разрежи клипа").setView(box)
            .setPositiveButton("Разрежи", (d, w) -> {
                Item b2 = new Item(); b2.uri = it.uri; b2.image = false; b2.fullMs = it.fullMs; b2.startMs = at[0]; b2.endMs = it.endMs;
                it.endMs = at[0]; items.add(k + 1, b2); loadThumb(b2); loadThumb(it); refresh();
                toast("Готово – натисни „＋📷“ на първото парче, за да сложиш снимки между тях");
            })
            .setNeutralButton("Махни началото до тук", (d, w) -> { it.startMs = at[0]; loadThumb(it); refresh(); })
            .setNegativeButton("Махни от тук до края", (d, w) -> { it.endMs = at[0]; refresh(); })
            .show();
    }

    /* ---------- „Напасни“: снимките си делят времето, което остава от песента ---------- */
    void fitToMusic() {
        if (music == null) { toast("Първо избери песен"); return; }
        int n = 0; long clips = 0;
        for (Item i : items) { if (i.image) n++; else clips += i.dur(); }
        if (n == 0) { toast("Добави снимки – те ще запълнят времето до края на песента"); return; }
        long free = (musicMs - musicStartMs) - clips;
        if (free < n * 1000L) { toast("Клиповете вече са почти колкото песента – махни снимки или изрежи клип"); return; }
        long each = free / n, rest = free - each * n;
        for (Item i : items) if (i.image) { i.imgMs = each + (rest > 0 ? 1 : 0); if (rest > 0) rest--; }
        refresh();
        toast(n + " снимки × " + sec(each) + " – видеото става " + t(total()));
    }

    /* ---------- правене на видеото ---------- */
    void make() {
        if (items.isEmpty()) { toast("Добави клип или снимки"); return; }
        if (transformer != null) { toast("Вече се прави…"); return; }
        stopPreview();
        Composition comp = composition(false);

        File out = new File(getCacheDir(), "dy_video.mp4"); if (out.exists()) out.delete();
        makeBtn.setEnabled(false); bar.setVisibility(View.VISIBLE); bar.setProgress(0); status.setText("Правя видеото… (не затваряй приложението)");
        ((View) playBtn.getTag()).setVisibility(View.GONE);
        transformer = new Transformer.Builder(this).setVideoMimeType(MimeTypes.VIDEO_H264).addListener(new Transformer.Listener() {
            @Override public void onCompleted(Composition c, ExportResult r) { done(out, null); }
            @Override public void onError(Composition c, ExportResult r, ExportException e) { done(out, e); }
        }).build();
        try { transformer.start(comp, out.getAbsolutePath()); } catch (Exception e) { done(out, e); return; }
        ProgressHolder ph = new ProgressHolder();
        ui.post(new Runnable() { public void run() {
            if (transformer == null) return;
            if (transformer.getProgress(ph) == Transformer.PROGRESS_STATE_AVAILABLE) { bar.setProgress(ph.progress); status.setText("Правя видеото… " + ph.progress + " %"); }
            ui.postDelayed(this, 400);
        }});
    }

    Composition composition(boolean preview) {
        int W = vertical ? 1080 : 1920, H = vertical ? 1920 : 1080;
        if (preview) { W /= 2; H /= 2; }
        List<Effect> fx = new ArrayList<>(); fx.add(Presentation.createForWidthAndHeight(W, H, Presentation.LAYOUT_SCALE_TO_FIT));
        Effects eff = new Effects(new ArrayList<AudioProcessor>(), fx);
        // без песен или с отметка: звукът от клиповете остава (снимките получават тишина)
        boolean clipAudio = keepOrig || music == null;
        List<EditedMediaItem> vid = new ArrayList<>();
        for (Item i : items) vid.add(buildItem(i, eff, !clipAudio));
        List<EditedMediaItemSequence> seqs = new ArrayList<>();
        seqs.add(new EditedMediaItemSequence.Builder(vid).build());
        if (music != null) {
            MediaItem mi = new MediaItem.Builder().setUri(music).setClippingConfiguration(
                new MediaItem.ClippingConfiguration.Builder().setStartPositionMs(musicStartMs).build()).build();
            List<EditedMediaItem> a = new ArrayList<>();
            a.add(new EditedMediaItem.Builder(mi).setRemoveVideo(true).setDurationUs(Math.max(1, musicMs) * 1000).build());
            seqs.add(new EditedMediaItemSequence.Builder(a).setIsLooping(true).build());
        }
        Composition.Builder cb = new Composition.Builder(seqs).setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL);
        if (!preview) cb.experimentalSetForceAudioTrack(true);
        return cb.build();
    }

    /* ---------- преглед преди записа: ▶ / ■ и плъзгач ---------- */
    String sig() {
        StringBuilder b = new StringBuilder().append(music).append('|').append(musicStartMs).append('|').append(keepOrig).append('|').append(vertical);
        for (Item i : items) b.append('|').append(i.uri).append(',').append(i.image).append(',').append(i.startMs).append(',').append(i.endMs).append(',').append(i.imgMs);
        return b.toString();
    }
    void togglePreview() {
        if (items.isEmpty()) { toast("Добави клип или снимки"); return; }
        if (player != null && player.isPlaying()) { player.pause(); pvBtn.setText("▶ Пусни прегледа"); return; }
        String now = sig();
        if (player == null || !now.equals(playingSig)) {
            stopPreview();
            setPreviewSize();
            try {
                player = new CompositionPlayer.Builder(this).build();
                player.setVideoSurfaceView(surface);
                player.addListener(new Player.Listener() {
                    @Override public void onPlaybackStateChanged(int st) { if (st == Player.STATE_ENDED) { pvBtn.setText("▶ Пусни прегледа"); player.seekTo(0); player.pause(); } }
                    @Override public void onPlayerError(PlaybackException e) { toast("Прегледът не върви: " + e.getMessage()); stopPreview(); }
                });
                player.setComposition(composition(true));
                player.prepare();
                playingSig = now;
            } catch (Exception e) { toast("Прегледът не върви: " + e.getMessage()); stopPreview(); return; }
        }
        pvBox.setVisibility(View.VISIBLE);
        player.play(); pvBtn.setText("■ Стоп");
        ui.removeCallbacks(pvTick); ui.post(pvTick);
    }
    final Runnable pvTick = new Runnable() { public void run() {
        if (player == null) return;
        long d = player.getDuration(), p = player.getCurrentPosition();
        if (d > 0 && !seeking) { pvSeek.setMax((int) (d / 100)); pvSeek.setProgress((int) (p / 100)); }
        pvTime.setText(t(p) + " / " + t(Math.max(0, d)));
        ui.postDelayed(this, 250);
    }};
    void stopPreview() {
        ui.removeCallbacks(pvTick);
        if (player != null) { try { player.release(); } catch (Exception ignored) {} player = null; }
        playingSig = null;
        if (pvBtn != null) pvBtn.setText("▶ Пусни прегледа");
    }
    void setPreviewSize() {
        int w = getResources().getDisplayMetrics().widthPixels - dp(32);
        int h = vertical ? Math.min(dp(420), w * 16 / 9) : w * 9 / 16;
        int ww = vertical ? h * 9 / 16 : w;
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ww, h); lp.gravity = Gravity.CENTER_HORIZONTAL;
        surface.setLayoutParams(lp);
    }

    EditedMediaItem buildItem(Item i, Effects eff, boolean removeAudio) {
        if (i.image) {
            MediaItem mi = new MediaItem.Builder().setUri(i.uri).setImageDurationMs(i.imgMs).build();
            return new EditedMediaItem.Builder(mi).setFrameRate(30).setDurationUs(i.imgMs * 1000).setEffects(eff).build();
        }
        MediaItem mi = new MediaItem.Builder().setUri(i.uri).setClippingConfiguration(
            new MediaItem.ClippingConfiguration.Builder().setStartPositionMs(i.startMs).setEndPositionMs(i.endMs).build()).build();
        return new EditedMediaItem.Builder(mi).setRemoveAudio(removeAudio).setDurationUs(i.fullMs * 1000).setEffects(eff).build();
    }

    void done(File out, Exception err) {
        transformer = null; makeBtn.setEnabled(true); bar.setVisibility(View.GONE);
        if (err != null) { status.setText("Не стана: " + err.getMessage()); return; }
        status.setText("Записвам в Галерията…");
        bg.execute(() -> {
            Uri saved = null; String msg;
            try { saved = save(out); msg = "✔ Готово! Галерия → Movies/DY  (" + t(total()) + ")"; }
            catch (Exception e) { msg = "Видеото е готово, но не успях да го запиша: " + e.getMessage(); }
            Uri s = saved; String m = msg;
            ui.post(() -> { status.setText(m); lastSaved = s; if (s != null) ((View) playBtn.getTag()).setVisibility(View.VISIBLE); });
        });
    }

    Uri save(File f) throws Exception {
        String name = "DY_" + new SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(new Date()) + ".mp4";
        ContentValues cv = new ContentValues();
        cv.put(MediaStore.Video.Media.DISPLAY_NAME, name); cv.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
        Uri coll;
        if (Build.VERSION.SDK_INT >= 29) {
            cv.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/DY"); cv.put(MediaStore.Video.Media.IS_PENDING, 1);
            coll = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        } else {
            File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES), "DY"); dir.mkdirs();
            cv.put(MediaStore.Video.Media.DATA, new File(dir, name).getAbsolutePath());
            coll = MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
        }
        Uri u = getContentResolver().insert(coll, cv);
        if (u == null) throw new Exception("MediaStore");
        try (InputStream in = new FileInputStream(f); OutputStream os = getContentResolver().openOutputStream(u)) {
            byte[] buf = new byte[1 << 16]; int n; while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
        }
        if (Build.VERSION.SDK_INT >= 29) { ContentValues d = new ContentValues(); d.put(MediaStore.Video.Media.IS_PENDING, 0); getContentResolver().update(u, d, null, null); }
        f.delete();
        return u;
    }

    void open(String action) {
        if (lastSaved == null) return;
        Intent i = new Intent(action);
        if (Intent.ACTION_SEND.equals(action)) { i.setType("video/mp4"); i.putExtra(Intent.EXTRA_STREAM, lastSaved); i = Intent.createChooser(i, "Сподели видеото"); }
        else i.setDataAndType(lastSaved, "video/mp4");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { startActivity(i); } catch (Exception e) { toast("Няма приложение за това"); }
    }

    void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_LONG).show(); }

    @Override protected void onPause() { super.onPause(); if (player != null && player.isPlaying()) { player.pause(); pvBtn.setText("▶ Пусни прегледа"); } }
    @Override protected void onDestroy() { super.onDestroy(); stopPreview(); if (transformer != null) transformer.cancel(); bg.shutdown(); }
}
