package bg.dyshop3d.snimki;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * DY Снимки: страницата за пращане на снимки, отворена в приложение.
 * Приема „Сподели“ от галерията и избира снимки/видеа с избирача на телефона.
 * Файловете се дават на страницата през адрес .../snimki/__dy/<номер>, който се обслужва оттук.
 */
public class MainActivity extends Activity {
    private static final String HOST = "nakataz6.github.io";
    private static final String START = "https://" + HOST + "/dyshop3d/snimki/";
    private static final String PFX = "/dyshop3d/snimki/__dy/";
    private static final String APK = "DY-Snimki.apk";
    private static final int PICK = 7;

    /** Един файл от телефона. */
    static final class Item {
        int id; Uri uri; String name, type; long size, mod;
    }

    private final List<Item> waiting = new ArrayList<>();                 // чакат страницата да ги вземе
    private final Map<Integer, Item> served = new ConcurrentHashMap<>();   // страницата ги чете
    private final AtomicInteger seq = new AtomicInteger(1);

    private WebView web;
    private View offline;
    private boolean loaded;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#17181c"));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);            // тук се пазят хранилището и ключът
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setBackgroundColor(Color.parseColor("#17181c"));

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())
                        && u.getPath() != null && u.getPath().startsWith("/dyshop3d/snimki")) return false;
                openOutside(u);                  // github.com и др. – в браузъра
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return serve(r);
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) { web.setVisibility(View.INVISIBLE); offline.setVisibility(View.VISIBLE); }
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                if (offline.getVisibility() != View.VISIBLE) web.setVisibility(View.VISIBLE);
                loaded = true;
                giveToPage();
            }
        });
        // ако страницата има service worker – и неговите заявки минават оттук
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) { return serve(r); }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                cb.onReceiveValue(null);         // избираме сами, за да има име и дата на снимката
                pick();
                return true;
            }
        });

        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        offline = buildOffline();
        offline.setVisibility(View.GONE);
        root.addView(offline, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, in) -> {
                Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        web.addJavascriptInterface(new Bridge(), "DYSnimki");
        take(getIntent());
        web.loadUrl(START);
        checkUpdate();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        take(i);
        giveToPage();
    }

    /** Взема файловете от „Сподели“. */
    private void take(Intent i) {
        if (i == null) return;
        String a = i.getAction();
        if (!Intent.ACTION_SEND.equals(a) && !Intent.ACTION_SEND_MULTIPLE.equals(a)) return;
        List<Uri> us = new ArrayList<>();
        ClipData cd = i.getClipData();
        if (cd != null) for (int k = 0; k < cd.getItemCount(); k++) { Uri u = cd.getItemAt(k).getUri(); if (u != null) us.add(u); }
        if (us.isEmpty()) {
            if (Intent.ACTION_SEND.equals(a)) {
                Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) us.add(u);
            } else {
                ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (l != null) us.addAll(l);
            }
        }
        addUris(us);
        i.setAction(Intent.ACTION_MAIN);         // да не се пращат пак при завъртане
    }

    private void pick() {
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.setType("*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "video/*"});
        i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        try {
            startActivityForResult(i, PICK);
        } catch (ActivityNotFoundException e) {
            web.evaluateJavascript("alert('Няма избирач на снимки на този телефон')", null);
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK) {
            if (res == RESULT_OK && data != null) {
                List<Uri> us = new ArrayList<>();
                ClipData cd = data.getClipData();
                if (cd != null) for (int k = 0; k < cd.getItemCount(); k++) { Uri u = cd.getItemAt(k).getUri(); if (u != null) us.add(u); }
                else if (data.getData() != null) us.add(data.getData());
                addUris(us);
                giveToPage();
            }
            return;
        }
        super.onActivityResult(req, res, data);
    }

    private void addUris(List<Uri> us) {
        synchronized (waiting) {
            for (Uri u : us) {
                if (!"content".equals(u.getScheme())) continue;   // само файлове от галерията, не file://
                waiting.add(describe(u));
            }
        }
    }

    /** Име, размер, тип и дата на снимката (датата отива в папката на лаптопа). */
    private Item describe(Uri u) {
        Item it = new Item();
        it.id = seq.getAndIncrement();
        it.uri = u;
        it.type = getContentResolver().getType(u);
        try (Cursor c = getContentResolver().query(u, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                it.name = str(c, OpenableColumns.DISPLAY_NAME);
                it.size = num(c, OpenableColumns.SIZE);
                long taken = num(c, "datetaken");                            // MediaStore, мс
                long docMod = num(c, "last_modified");                       // документи, мс
                long mod = num(c, "date_modified");                          // MediaStore, сек
                it.mod = taken > 0 ? taken : docMod > 0 ? docMod : mod > 0 ? mod * 1000 : 0;
            }
        } catch (Exception ignored) { }
        if (it.name == null || it.name.isEmpty()) {
            String last = u.getLastPathSegment();
            String ext = it.type != null && it.type.startsWith("video/") ? ".mp4" : ".jpg";
            it.name = "snimka_" + (last == null ? it.id : last.replaceAll("[^A-Za-z0-9]", "")) + ext;
        }
        return it;
    }

    private static String str(Cursor c, String col) {
        int k = c.getColumnIndex(col);
        return k < 0 || c.isNull(k) ? null : c.getString(k);
    }

    private static long num(Cursor c, String col) {
        int k = c.getColumnIndex(col);
        try { return k < 0 || c.isNull(k) ? 0 : c.getLong(k); } catch (Exception e) { return 0; }
    }

    /** Казва на страницата, че има нови файлове (тя ги взема с DYSnimki.take()). */
    private void giveToPage() {
        boolean any;
        synchronized (waiting) { any = !waiting.isEmpty(); }
        if (any && loaded) web.evaluateJavascript("window.dyShared && dyShared()", null);
    }

    /** Отдава файла на страницата: GET .../snimki/__dy/<номер>. */
    private WebResourceResponse serve(WebResourceRequest r) {
        Uri u = r.getUrl();
        String p = u.getPath();
        if (p == null || !HOST.equals(u.getHost()) || !p.startsWith(PFX)) return null;
        Item it;
        try { it = served.get(Integer.parseInt(p.substring(PFX.length()))); } catch (NumberFormatException e) { it = null; }
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-store");
        if (it == null) return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, null);
        try {
            InputStream in = getContentResolver().openInputStream(it.uri);
            if (in == null) throw new java.io.IOException();
            if (it.size > 0) h.put("Content-Length", String.valueOf(it.size));
            return new WebResourceResponse(it.type != null ? it.type : "application/octet-stream", null, 200, "OK", h, in);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 410, "Gone", h, null);
        }
    }

    /** Мост към страницата. */
    final class Bridge {
        /** Новите файлове като JSON: [{i, name, type, size, mod}]. */
        @JavascriptInterface
        public String take() {
            JSONArray a = new JSONArray();
            synchronized (waiting) {
                try {
                    for (Item it : waiting) {
                        served.put(it.id, it);
                        a.put(new JSONObject().put("i", it.id).put("name", it.name).put("type", it.type == null ? "" : it.type)
                                .put("size", it.size).put("mod", it.mod));
                    }
                } catch (Exception ignored) { }
                waiting.clear();
            }
            return a.toString();
        }

        /** Страницата вече е прочела файла. */
        @JavascriptInterface
        public void done(int id) { served.remove(id); }

        /** Докато се праща – екранът да не загасва. */
        @JavascriptInterface
        public void busy(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public int version() { return BuildConfig.VERSION_CODE; }
    }

    /** Има ли по-нова версия в GitHub. */
    private void checkUpdate() {
        final SharedPreferences sp = getSharedPreferences("dy", MODE_PRIVATE);
        if (System.currentTimeMillis() < sp.getLong("later", 0)) return;
        new Thread(() -> {
            try {
                java.net.HttpURLConnection h = (java.net.HttpURLConnection) new java.net.URL(
                        "https://github.com/Nakataz6/dyshop3d/releases/download/app/version.json?t=" + System.currentTimeMillis()).openConnection();
                h.setUseCaches(false);
                h.setConnectTimeout(15000);
                h.setReadTimeout(20000);
                StringBuilder b = new StringBuilder();
                try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(h.getInputStream(), java.nio.charset.StandardCharsets.UTF_8))) {
                    for (String l; (l = r.readLine()) != null; ) b.append(l).append('\n');
                } finally { h.disconnect(); }
                JSONObject v = new JSONObject(b.toString());
                int code = v.optInt("code");
                if (code <= BuildConfig.VERSION_CODE) return;
                String notes = v.optString("notes", "");
                web.postDelayed(() -> askUpdate(code, notes, sp), 1500);
            } catch (Exception ignored) { }
        }).start();
    }

    private void askUpdate(int code, String notes, SharedPreferences sp) {
        if (isFinishing()) return;
        new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Има нова версия")
                .setMessage("Версия 1." + code + " е готова (сега имаш 1." + BuildConfig.VERSION_CODE + ")."
                        + (notes.isEmpty() ? "" : "\n\nКакво е новото:\n" + notes)
                        + "\n\nИзтегли я и я инсталирай върху старата – настройките остават.")
                .setPositiveButton("Изтегли", (d, w) -> openOutside(Uri.parse("https://github.com/Nakataz6/dyshop3d/releases/download/app/" + APK)))
                .setNegativeButton("По-късно", (d, w) -> sp.edit().putLong("later", System.currentTimeMillis() + 24L * 3600 * 1000).apply())
                .show();
    }

    private View buildOffline() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        int pad = (int) (32 * getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad, pad, pad);
        TextView t = new TextView(this);
        t.setText("Няма връзка с интернет");
        t.setTextColor(Color.parseColor("#e8e8ee"));
        t.setTextSize(20);
        t.setGravity(Gravity.CENTER);
        Button b = new Button(this);
        b.setText("Опитай пак");
        b.setOnClickListener(v -> {
            offline.setVisibility(View.GONE);
            loaded = false;
            web.loadUrl(START);
        });
        box.addView(t);
        box.addView(b);
        return box;
    }

    private void openOutside(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) { }
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
