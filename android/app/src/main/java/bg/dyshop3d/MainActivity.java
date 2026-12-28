package bg.dyshop3d;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Insets;
import android.view.View;
import android.view.WindowInsets;
import android.view.ViewGroup;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.content.Context;
import android.content.pm.PackageManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.animation.ObjectAnimator;
import android.animation.ValueAnimator;
import android.view.animation.OvershootInterpolator;
import android.view.animation.DecelerateInterpolator;

/** Показва сайта (или контролния център) на цял екран. */
public class MainActivity extends Activity {
    private static final String HOST = "nakataz6.github.io";
    private static final String BASE = "/dyshop3d";
    private static final int PICK = 1;

    private WebView web;
    private View offline;
    private ValueCallback<Uri[]> pending;
    private View splash;
    private boolean splashHiding;
    private final long started = SystemClock.uptimeMillis();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        OrderJob.blackBox(getApplicationContext());
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#f7f2e8"));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // контролният център пази ключа тук
        s.setDatabaseEnabled(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);   // винаги най-новото от сайта
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setBackgroundColor(Color.parseColor("#f7f2e8"));

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())
                        && u.getPath() != null && u.getPath().startsWith(BASE)) return false;
                openOutside(u);                 // Instagram, Viber, телефон, GitHub...
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) { loadFailed = true; showOffline(); }
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                if (!loadFailed) {
                    if (offline.getVisibility() == View.VISIBLE) { stopOffline(); offline.setVisibility(View.GONE); }
                    web.setVisibility(View.VISIBLE);
                }
                loadFailed = false;
                hideSplash();
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (pending != null) pending.onReceiveValue(null);
                pending = cb;
                try {
                    startActivityForResult(p.createIntent(), PICK);
                } catch (ActivityNotFoundException e) {
                    pending = null;
                    return false;
                }
                return true;
            }
        });

        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        offline = buildOffline();
        offline.setVisibility(View.GONE);
        root.addView(offline, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        splash = buildSplash();
        root.addView(splash, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        root.postDelayed(this::hideSplash, 9000);   // за всеки случай

        // Android 15 рисува под лентите: оставяме място за часа/батерията, долната лента и клавиатурата
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, in) -> {
                Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        web.addJavascriptInterface(new Bridge(this), "DYApp");

        if (state != null) { web.restoreState(state); splash.setVisibility(View.GONE); }
        else web.loadUrl(BuildConfig.START + hashFor(getIntent()));
        watchNetwork();
        checkUpdate();
        showCrash();
    }

    /** Ако приложението е спряло предния път – показваме грешката, за да може да се прати и оправи. */
    private void showCrash() {
        final android.content.SharedPreferences sp = getSharedPreferences(OrderJob.PREFS, MODE_PRIVATE);
        final String t = sp.getString("crash", null);
        if (t == null) return;
        sp.edit().remove("crash").apply();
        web.postDelayed(() -> {
            if (isFinishing()) return;
            new android.app.AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                    .setTitle("Приложението спря предния път")
                    .setMessage("Снимай екрана или натисни „Копирай“ и прати текста:\n\n" + (t.length() > 1800 ? t.substring(0, 1800) : t))
                    .setPositiveButton("Копирай", (d, w) -> {
                        android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                        if (cm != null) cm.setPrimaryClip(android.content.ClipData.newPlainText("DY грешка", t));
                    })
                    .setNegativeButton("OK", null)
                    .show();
        }, 1500);
    }

    private static String hashFor(Intent i) {
        String g = i == null ? null : i.getStringExtra("go");
        return g != null && g.matches("[a-z]{1,12}") ? "#" + g : "";
    }

    /** Проверява дали в GitHub има по-нова версия на приложението и пита дали да я изтегли. */
    private void checkUpdate() {
        final android.content.SharedPreferences sp = getSharedPreferences(OrderJob.PREFS, MODE_PRIVATE);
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
                org.json.JSONObject v = new org.json.JSONObject(b.toString());
                int code = v.optInt("code");
                if (code <= BuildConfig.VERSION_CODE) return;
                String notes = v.optString("notes", "");
                long wait = Math.max(0, 4600 - (SystemClock.uptimeMillis() - started));
                web.postDelayed(() -> askUpdate(code, notes, sp), wait);
            } catch (Exception ignored) { }
        }).start();
    }

    private void askUpdate(int code, String notes, android.content.SharedPreferences sp) {
        if (isFinishing()) return;
        new android.app.AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle("Има нова версия 🎉")
                .setMessage("Версия 1." + code + " е готова (сега имаш 1." + BuildConfig.VERSION_CODE + ")."
                        + (notes.isEmpty() ? "" : "\n\nКакво е новото:\n" + notes)
                        + "\n\nИзтегли я и я инсталирай върху старата – нищо няма да се загуби.")
                .setPositiveButton("Изтегли", (d, w) -> openOutside(Uri.parse("https://github.com/Nakataz6/dyshop3d/releases/download/app/" + BuildConfig.APK)))
                .setNegativeButton("По-късно", (d, w) -> sp.edit().putLong("later", System.currentTimeMillis() + 24L * 3600 * 1000).apply())
                .show();
    }

    /** Мост за контролния център: коя тема да следим за поръчки и до кога вече са видени. */
    static class Bridge {
        private final Context c;
        private final java.lang.ref.WeakReference<MainActivity> act;
        Bridge(MainActivity a) { this.c = a.getApplicationContext(); this.act = new java.lang.ref.WeakReference<>(a); }

        @JavascriptInterface
        public void watch(String topic) {
            if (topic == null || !topic.matches("[A-Za-z0-9_-]{1,64}")) return;
            c.getSharedPreferences(OrderJob.PREFS, Context.MODE_PRIVATE).edit().putString("topic", topic).apply();
            OrderJob.schedule(c);
        }

        @JavascriptInterface
        public void track(String id) {
            if (id == null || !id.matches("[A-Za-z0-9]{1,32}")) return;
            OrderJob.track(c, id);
            MainActivity a = act.get();
            if (a != null) a.runOnUiThread(a::askNotify);
        }

        @JavascriptInterface
        public int version() { return BuildConfig.VERSION_CODE; }

        @JavascriptInterface
        public void orderStatus(String id, String st) {
            if (id != null && st != null && id.matches("[A-Za-z0-9]{1,32}") && st.matches("[a-z]{1,10}")) OrderJob.fromWeb(c, id, st);
        }

        /** "on" – известията са разрешени, "off" – не са. */
        @JavascriptInterface
        public String notifyState() {
            android.app.NotificationManager nm = c.getSystemService(android.app.NotificationManager.class);
            return nm != null && nm.areNotificationsEnabled() ? "on" : "off";
        }

        /** Иска разрешение, а ако вече е отказано – отваря настройките за известия на приложението. */
        @JavascriptInterface
        public void notifySettings() {
            MainActivity a = act.get();
            if (a != null) a.runOnUiThread(a::openNotify);
        }

        /* ---- печат на снимки 10 × 15 ---- */
        @JavascriptInterface
        public void printBegin() { PhotoPrint.begin(c); }

        @JavascriptInterface
        public boolean printAdd(String dataUrl, int copies) { return dataUrl != null && PhotoPrint.add(c, dataUrl, copies); }

        @JavascriptInterface
        public void printGo(String name) {
            MainActivity a = act.get();
            if (a != null) a.runOnUiThread(() -> { try { PhotoPrint.print(a, name == null ? "DY" : name); } catch (Throwable ignored) { } });
        }

        /** Записва файл (напр. STL) в „Изтегляния“. */
        @JavascriptInterface
        public boolean saveFile(String b64, String name) { return b64 != null && name != null && PhotoPrint.saveFile(c, b64, name); }

        @JavascriptInterface
        public boolean saveImage(String dataUrl, String name) { return dataUrl != null && name != null && PhotoPrint.save(c, dataUrl, name); }

        @JavascriptInterface
        public void seen(double time) {
            android.content.SharedPreferences sp = c.getSharedPreferences(OrderJob.PREFS, Context.MODE_PRIVATE);
            if ((long) time > sp.getLong("seen", 0)) sp.edit().putLong("seen", (long) time).apply();
        }
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String h = hashFor(i);
        if (!h.isEmpty()) web.loadUrl(BuildConfig.START + h);
    }

    @Override
    protected void onStart() {
        super.onStart();
        askNotify();
    }

    void openNotify() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED
                && shouldShowRequestPermissionRationale("android.permission.POST_NOTIFICATIONS")) {
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2);
            return;
        }
        try {
            startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName()));
        } catch (ActivityNotFoundException e) {
            startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] p, int[] r) {
        super.onRequestPermissionsResult(req, p, r);
        refreshNotify();
    }

    private void refreshNotify() {
        if (web != null) web.evaluateJavascript("window.dyNotify && dyNotify()", null);
    }

    void askNotify() {
        OrderJob.channel(this);
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED
                && !getSharedPreferences(OrderJob.PREFS, MODE_PRIVATE).getBoolean("asked", false)) {
            getSharedPreferences(OrderJob.PREFS, MODE_PRIVATE).edit().putBoolean("asked", true).apply();
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2);
        }
    }

    private int dp(float v) { return (int) (v * getResources().getDisplayMetrics().density + .5f); }

    /** Начален екран: DY пада, маха, отпечатва кубче и подскача от радост. */
    private View buildSplash() {
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(Color.parseColor("#f7f2e8"));
        f.setClickable(true);

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setClipChildren(false);
        f.setClipChildren(false);

        // сцена: сянка, човечето (ръка, тяло, очи, зеници) и кубчето до него
        FrameLayout stage = new FrameLayout(this);
        stage.setClipChildren(false);
        ImageView shadow = img(R.drawable.buddy_shadow);
        stage.addView(shadow, new FrameLayout.LayoutParams(dp(120), dp(150)));
        FrameLayout buddy = new FrameLayout(this);
        buddy.setClipChildren(false);
        ImageView arm = img(R.drawable.buddy_arm);
        ImageView body = img(R.drawable.buddy_body);
        ImageView eyes = img(R.drawable.buddy_eyes);
        ImageView pupils = img(R.drawable.buddy_pupils);
        for (View v : new View[]{arm, body, eyes, pupils}) buddy.addView(v, new FrameLayout.LayoutParams(dp(120), dp(150)));
        stage.addView(buddy, new FrameLayout.LayoutParams(dp(120), dp(150)));
        ImageView cube = img(R.drawable.cube_clip);
        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams(dp(44), dp(44), Gravity.BOTTOM | Gravity.START);
        cp.leftMargin = dp(128);
        cp.bottomMargin = dp(10);
        stage.addView(cube, cp);
        box.addView(stage, new LinearLayout.LayoutParams(dp(180), dp(150)));

        Typeface font = Typeface.DEFAULT_BOLD;
        try { font = getResources().getFont(R.font.unbounded); } catch (Exception ignored) {}

        TextView title = new TextView(this);
        SpannableString t = new SpannableString("DY SHOP 3D");
        t.setSpan(new ForegroundColorSpan(Color.parseColor("#b8893b")), 8, 10, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        title.setText(t);
        title.setTypeface(font);
        title.setTextSize(30);
        title.setTextColor(Color.parseColor("#1d2433"));
        title.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(22);
        box.addView(title, lp);

        TextView sub = new TextView(this);
        sub.setText(R.string.splash_sub);
        sub.setTextSize(16);
        sub.setTextColor(Color.parseColor("#5a6273"));
        sub.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sp.topMargin = dp(6);
        box.addView(sub, sp);

        f.addView(box, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));

        // линия за зареждане
        FrameLayout track = new FrameLayout(this);
        track.setBackgroundColor(Color.parseColor("#e2d7c3"));
        View bar = new View(this);
        bar.setBackgroundColor(Color.parseColor("#1f3a5f"));
        bar.setPivotX(0);
        bar.setScaleX(0);
        track.addView(bar, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(dp(140), dp(4), Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM);
        tp.bottomMargin = dp(96);
        f.addView(track, tp);

        // --- представлението ---
        buddy.setPivotX(dp(60)); buddy.setPivotY(dp(140));
        eyes.setPivotY(dp(76)); pupils.setPivotY(dp(76));
        arm.setPivotX(dp(101)); arm.setPivotY(dp(86));
        shadow.setPivotX(dp(60)); shadow.setPivotY(dp(144));
        cube.getDrawable().setLevel(0);

        // 1) пада отгоре и каца с „пльос“
        buddy.setTranslationY(-dp(260));
        shadow.setScaleX(.2f); shadow.setAlpha(0f);
        buddy.animate().translationY(0).setDuration(520).setInterpolator(new android.view.animation.AccelerateInterpolator(1.6f))
                .withEndAction(() -> squash(buddy)).start();
        shadow.animate().scaleX(1f).alpha(1f).setDuration(520).start();

        // 2) маха с ръка
        ObjectAnimator wave = ObjectAnimator.ofFloat(arm, "rotation", 0f, -16f, 24f, -16f, 24f, -10f, 0f);
        wave.setStartDelay(800);
        wave.setDuration(1100);
        wave.start();

        // 3) мига
        for (long d : new long[]{1150, 3300}) blink(eyes, pupils, d);

        // 4) поглежда надясно и отпечатва кубче, слой по слой
        pupils.animate().translationX(dp(3)).translationY(dp(2)).setStartDelay(1900).setDuration(200).start();
        ValueAnimator print = ValueAnimator.ofFloat(0f, 1f);
        print.setStartDelay(2000);
        print.setDuration(1100);
        print.addUpdateListener(v -> cube.getDrawable().setLevel(Math.min(10000, ((int) ((float) v.getAnimatedValue() * 5)) * 2500)));
        print.start();

        // 5) поглежда към нас и подскача от радост
        f.postDelayed(() -> {
            pupils.animate().translationX(0).translationY(0).setStartDelay(0).setDuration(200).start();
            buddy.animate().translationY(-dp(36)).setDuration(260).setInterpolator(new DecelerateInterpolator())
                    .withEndAction(() -> buddy.animate().translationY(0).setDuration(240)
                            .setInterpolator(new android.view.animation.AccelerateInterpolator())
                            .withEndAction(() -> squash(buddy)).start()).start();
            shadow.animate().scaleX(.6f).setDuration(260).withEndAction(() -> shadow.animate().scaleX(1f).setDuration(240).start()).start();
            cube.animate().rotationBy(360f).setDuration(600).start();
        }, 3250);

        // надписите
        for (View v : new View[]{title, sub}) { v.setAlpha(0f); v.setTranslationY(dp(14)); }
        title.animate().alpha(1f).translationY(0).setStartDelay(450).setDuration(450).setInterpolator(new DecelerateInterpolator()).start();
        sub.animate().alpha(1f).translationY(0).setStartDelay(600).setDuration(450).setInterpolator(new DecelerateInterpolator()).start();
        ObjectAnimator a = ObjectAnimator.ofFloat(bar, "scaleX", 0f, 1f);
        a.setDuration(1100);
        a.setRepeatCount(ValueAnimator.INFINITE);
        a.setRepeatMode(ValueAnimator.RESTART);
        a.setInterpolator(new DecelerateInterpolator());
        a.start();
        f.setTag(a);
        return f;
    }

    private ImageView img(int res) {
        ImageView v = new ImageView(this);
        v.setImageResource(res);
        return v;
    }

    /** „Пльос“: сплесква се и се връща. */
    private void squash(View v) {
        v.animate().scaleX(1.14f).scaleY(.86f).setDuration(90).withEndAction(() ->
                v.animate().scaleX(1f).scaleY(1f).setDuration(260).setInterpolator(new OvershootInterpolator(3f))
                        .start()).start();
    }

    private void blink(View eyes, View pupils, long delay) {
        for (View v : new View[]{eyes, pupils}) {
            v.postDelayed(() -> v.animate().scaleY(.1f).setStartDelay(0).setDuration(70).withEndAction(() ->
                    v.animate().scaleY(1f).setDuration(90).start()).start(), delay);
        }
    }

    private void hideSplash() {
        if (splash == null || splash.getVisibility() != View.VISIBLE || splashHiding) return;
        long wait = Math.max(0, 4000 - (SystemClock.uptimeMillis() - started));   // да се види поне за миг
        splashHiding = true;
        splash.animate().alpha(0f).setStartDelay(wait).setDuration(350).withEndAction(() -> {
            splash.setVisibility(View.GONE);
            Object a = splash.getTag();
            if (a instanceof ObjectAnimator) ((ObjectAnimator) a).cancel();
        }).start();
    }

    /* ---------- „Няма интернет“: DY държи изваден кабел и търси Wi-Fi ---------- */
    private View obuddy, oshadow, oplug, opupils, oeyes, osweat, obrows, omSad, omHappy, omO;
    private final ImageView[] owifi = new ImageView[4];
    private TextView osub;
    private Button oretry;
    private final java.util.List<android.animation.Animator> oanims = new java.util.ArrayList<>();
    private boolean loadFailed, retrying, onlineAnim;
    private final android.os.Handler oh = new android.os.Handler(android.os.Looper.getMainLooper());

    private View buildOffline() {
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(Color.parseColor("#f7f2e8"));
        f.setClickable(true);
        f.setClipChildren(false);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        box.setClipChildren(false);
        box.setPadding(dp(28), 0, dp(28), 0);

        // Wi-Fi над главата
        FrameLayout wf = new FrameLayout(this);
        for (int k = 0; k < 4; k++) {
            owifi[k] = img(new int[]{R.drawable.wifi_0, R.drawable.wifi_1, R.drawable.wifi_2, R.drawable.wifi_3}[k]);
            wf.addView(owifi[k], new FrameLayout.LayoutParams(dp(60), dp(46)));
        }
        box.addView(wf, new LinearLayout.LayoutParams(dp(60), dp(46)));

        // човечето
        FrameLayout stage = new FrameLayout(this);
        stage.setClipChildren(false);
        oshadow = img(R.drawable.buddy_shadow);
        stage.addView(oshadow, new FrameLayout.LayoutParams(dp(120), dp(150)));
        FrameLayout b = new FrameLayout(this);
        b.setClipChildren(false);
        ImageView arm = img(R.drawable.buddy_arm);
        ImageView body = img(R.drawable.buddy_body_nomouth);
        oeyes = img(R.drawable.buddy_eyes);
        opupils = img(R.drawable.buddy_pupils);
        obrows = img(R.drawable.buddy_brows);
        omSad = img(R.drawable.buddy_mouth_sad);
        omHappy = img(R.drawable.buddy_mouth_happy);
        omO = img(R.drawable.buddy_mouth_o);
        osweat = img(R.drawable.buddy_sweat);
        for (View v : new View[]{arm, body, oeyes, opupils, obrows, omSad, omHappy, omO, osweat})
            b.addView(v, new FrameLayout.LayoutParams(dp(120), dp(150)));
        oplug = img(R.drawable.plug);
        FrameLayout.LayoutParams pl = new FrameLayout.LayoutParams(dp(40), dp(80));
        pl.leftMargin = dp(92);
        pl.topMargin = dp(60);
        b.addView(oplug, pl);
        stage.addView(b, new FrameLayout.LayoutParams(dp(120), dp(150)));
        obuddy = b;
        LinearLayout.LayoutParams sl = new LinearLayout.LayoutParams(dp(150), dp(150));
        sl.topMargin = dp(10);
        box.addView(stage, sl);

        Typeface font = Typeface.DEFAULT_BOLD;
        try { font = getResources().getFont(R.font.unbounded); } catch (Exception ignored) {}
        TextView t = new TextView(this);
        t.setText("Няма интернет");
        t.setTypeface(font);
        t.setTextSize(24);
        t.setTextColor(Color.parseColor("#1d2433"));
        t.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        tl.topMargin = dp(22);
        box.addView(t, tl);

        osub = new TextView(this);
        osub.setTextSize(16);
        osub.setTextColor(Color.parseColor("#5a6273"));
        osub.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams ul = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        ul.topMargin = dp(8);
        box.addView(osub, ul);

        oretry = new Button(this);
        oretry.setText("Опитай пак");
        oretry.setAllCaps(false);
        oretry.setTextSize(16);
        oretry.setTypeface(Typeface.DEFAULT_BOLD);
        oretry.setTextColor(Color.WHITE);
        oretry.setStateListAnimator(null);
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
        bg.setColor(Color.parseColor("#5b46e6"));
        bg.setCornerRadius(dp(30));
        oretry.setBackground(new android.graphics.drawable.RippleDrawable(
                android.content.res.ColorStateList.valueOf(Color.parseColor("#40ffffff")), bg, null));
        oretry.setPadding(dp(34), 0, dp(34), 0);
        oretry.setOnClickListener(v -> retry());
        LinearLayout.LayoutParams rl = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, dp(52));
        rl.topMargin = dp(26);
        box.addView(oretry, rl);

        f.addView(box, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        return f;
    }

    private void mood(View m) {
        for (View v : new View[]{omSad, omHappy, omO}) v.setVisibility(v == m ? View.VISIBLE : View.GONE);
        obrows.setVisibility(m == omSad ? View.VISIBLE : View.GONE);
        osweat.setVisibility(m == omSad ? View.VISIBLE : View.GONE);
    }

    private void wifiColor(String c) { for (ImageView w : owifi) w.setColorFilter(Color.parseColor(c)); }

    private void stopOffline() {
        for (android.animation.Animator a : oanims) a.cancel();
        oanims.clear();
        oh.removeCallbacksAndMessages(null);
    }

    private ObjectAnimator loop(View v, String prop, long ms, float... vals) {
        ObjectAnimator a = ObjectAnimator.ofFloat(v, prop, vals);
        a.setDuration(ms);
        a.setRepeatCount(ValueAnimator.INFINITE);
        a.setRepeatMode(ValueAnimator.RESTART);
        a.setInterpolator(new android.view.animation.AccelerateDecelerateInterpolator());
        a.start();
        oanims.add(a);
        return a;
    }

    /** Показва екрана и пуска „търсенето“. */
    private void showOffline() {
        web.setVisibility(View.INVISIBLE);
        hideSplash();
        boolean was = offline.getVisibility() == View.VISIBLE;
        offline.setVisibility(View.VISIBLE);
        if (retrying && was) { retrying = false; shakeNo(); return; }
        retrying = false;
        startSearching();
    }

    private void startSearching() {
        stopOffline();
        onlineAnim = false;
        mood(omSad);
        osub.setText("DY търси Wi-Fi…\nЩом се появи, продължавам сам.");
        oretry.setEnabled(true);
        wifiColor("#c9c0b0");
        obuddy.setTranslationY(0); obuddy.setScaleX(1); obuddy.setScaleY(1);
        obuddy.setPivotX(dp(60)); obuddy.setPivotY(dp(140));
        oplug.setPivotX(dp(20)); oplug.setPivotY(dp(2));
        oeyes.setPivotY(dp(76)); opupils.setPivotY(dp(76));
        oshadow.setPivotX(dp(60)); oshadow.setPivotY(dp(144));
        // клати се тъжно и щепселът се люлее
        loop(obuddy, "rotation", 3200, 0f, -4f, 0f, 4f, 0f);
        loop(oplug, "rotation", 1600, -14f, 14f, -14f);
        loop(osweat, "translationY", 2400, 0f, 0f, dp(10), dp(10));
        loop(osweat, "alpha", 2400, 0f, 1f, 1f, 0f);
        // Wi-Fi чертичките се пълнят една след друга
        for (int k = 0; k < 4; k++) {
            ObjectAnimator a = ObjectAnimator.ofFloat(owifi[k], "alpha", .25f, .25f, 1f, 1f, .25f);
            a.setDuration(2000);
            a.setStartDelay(k * 220L);
            a.setRepeatCount(ValueAnimator.INFINITE);
            a.start();
            oanims.add(a);
        }
        // гледа нагоре към Wi-Fi, после наляво и надясно, и мига
        ObjectAnimator lx = ObjectAnimator.ofFloat(opupils, "translationX", 0f, 0f, -dp(4), -dp(4), dp(4), dp(4), 0f, 0f);
        lx.setDuration(5200); lx.setRepeatCount(ValueAnimator.INFINITE); lx.start(); oanims.add(lx);
        ObjectAnimator ly = ObjectAnimator.ofFloat(opupils, "translationY", -dp(4), -dp(4), dp(1), dp(1), dp(1), dp(1), -dp(4), -dp(4));
        ly.setDuration(5200); ly.setRepeatCount(ValueAnimator.INFINITE); ly.start(); oanims.add(ly);
        blinkLoop();
    }

    private void blinkLoop() {
        oh.postDelayed(() -> {
            for (View v : new View[]{oeyes, opupils})
                v.animate().scaleY(.1f).setStartDelay(0).setDuration(70).withEndAction(() -> v.animate().scaleY(1f).setDuration(90).start()).start();
            blinkLoop();
        }, 2600 + (long) (Math.random() * 1800));
    }

    /** „Опитай пак“: подскача и проверява. */
    private void retry() {
        retrying = true;
        loadFailed = false;
        oretry.setEnabled(false);
        osub.setText("Проверявам…");
        mood(omO);
        hop(null);
        web.reload();
        oh.postDelayed(() -> { if (retrying && offline.getVisibility() == View.VISIBLE) oretry.setEnabled(true); }, 8000);
    }

    private void hop(Runnable end) {
        obuddy.animate().translationY(-dp(34)).setDuration(240).setInterpolator(new DecelerateInterpolator())
                .withEndAction(() -> obuddy.animate().translationY(0).setDuration(220)
                        .setInterpolator(new android.view.animation.AccelerateInterpolator())
                        .withEndAction(() -> { squash(obuddy); if (end != null) end.run(); }).start()).start();
        oshadow.animate().scaleX(.6f).setDuration(240).withEndAction(() -> oshadow.animate().scaleX(1f).setDuration(220).start()).start();
    }

    /** Пак няма – клати глава „не“. */
    private void shakeNo() {
        stopOffline();
        mood(omSad);
        obuddy.setPivotY(dp(110));
        ObjectAnimator a = ObjectAnimator.ofFloat(obuddy, "rotation", 0f, -10f, 10f, -8f, 8f, -4f, 0f);
        a.setDuration(800);
        a.addListener(new android.animation.AnimatorListenerAdapter() {
            @Override public void onAnimationEnd(android.animation.Animator x) { if (!onlineAnim && offline.getVisibility() == View.VISIBLE) startSearching(); }
        });
        a.start();
        osub.setText("Още няма връзка 😕");
        oretry.setEnabled(true);
    }

    /** Интернетът се върна: радва се и продължава. */
    private void onlineAgain() {
        if (offline.getVisibility() != View.VISIBLE || onlineAnim) return;
        onlineAnim = true;
        stopOffline();
        obuddy.setRotation(0);
        oplug.setRotation(0);
        opupils.setTranslationX(0); opupils.setTranslationY(0);
        for (ImageView w : owifi) w.setAlpha(1f);
        wifiColor("#2ec4b6");
        mood(omHappy);
        osub.setText("Има връзка! 🎉");
        hop(() -> hop(() -> { loadFailed = false; retrying = false; web.reload(); }));
    }

    private android.net.ConnectivityManager.NetworkCallback netCb;

    private void watchNetwork() {
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm == null) return;
            netCb = new android.net.ConnectivityManager.NetworkCallback() {
                @Override public void onAvailable(android.net.Network n) {
                    runOnUiThread(() -> oh.postDelayed(MainActivity.this::onlineAgain, 600));
                }
            };
            cm.registerDefaultNetworkCallback(netCb);
        } catch (Throwable ignored) { }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        stopOffline();
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm != null && netCb != null) cm.unregisterNetworkCallback(netCb);
        } catch (Throwable ignored) { }
    }

    private void openOutside(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException ignored) {
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == PICK && pending != null) {
            pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            pending = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    private long pausedAt;

    @Override
    protected void onPause() { super.onPause(); pausedAt = SystemClock.uptimeMillis(); }

    @Override
    protected void onResume() {
        super.onResume();
        // ако е стояло на заден план над 5 минути – презареждаме, за да се видят новите изделия
        refreshNotify();
        final Context app = getApplicationContext();
        new Thread(() -> { try { OrderJob.checkTracked(app); } catch (Exception ignored) { } }).start();   // веднага при отваряне
        // отворено приложение: сайтът сам казва „има нещо ново“, тук само запомняме видяното; и пускаме проверката на всеки 15 мин
        new Thread(() -> { try { OrderJob.checkNew(app, false); } catch (Throwable ignored) { } }).start();
        try { OrderJob.schedule(app); } catch (Throwable ignored) { }
        if (pausedAt > 0 && SystemClock.uptimeMillis() - pausedAt > 5 * 60 * 1000 && pending == null) web.reload();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
