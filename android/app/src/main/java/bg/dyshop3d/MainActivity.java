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
    private final long started = SystemClock.uptimeMillis();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#17181c"));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // контролният център пази ключа тук
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setBackgroundColor(Color.parseColor("#17181c"));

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
                if (r.isForMainFrame()) { web.setVisibility(View.INVISIBLE); offline.setVisibility(View.VISIBLE); hideSplash(); }
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                if (offline.getVisibility() != View.VISIBLE) web.setVisibility(View.VISIBLE);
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
        root.postDelayed(this::hideSplash, 8000);   // за всеки случай

        // Android 15 рисува под лентите: оставяме място за часа/батерията, долната лента и клавиатурата
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, in) -> {
                Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        if (state != null) { web.restoreState(state); splash.setVisibility(View.GONE); }
        else web.loadUrl(BuildConfig.START);
    }

    private int dp(float v) { return (int) (v * getResources().getDisplayMetrics().density + .5f); }

    /** Начален екран: кубът пада, надписът изплува, отдолу тече оранжева линия. */
    private View buildSplash() {
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundColor(Color.parseColor("#17181c"));
        f.setClickable(true);

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER_HORIZONTAL);

        ImageView cube = new ImageView(this);
        cube.setImageResource(R.drawable.splash_cube);
        box.addView(cube, new LinearLayout.LayoutParams(dp(96), dp(96)));

        Typeface font = Typeface.DEFAULT_BOLD;
        try { font = getResources().getFont(R.font.unbounded); } catch (Exception ignored) {}

        TextView title = new TextView(this);
        SpannableString t = new SpannableString("DY SHOP 3D");
        t.setSpan(new ForegroundColorSpan(Color.parseColor("#ff5a1f")), 8, 10, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        title.setText(t);
        title.setTypeface(font);
        title.setTextSize(30);
        title.setTextColor(Color.parseColor("#f1eee8"));
        title.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(22);
        box.addView(title, lp);

        TextView sub = new TextView(this);
        sub.setText(R.string.splash_sub);
        sub.setTextSize(16);
        sub.setTextColor(Color.parseColor("#a7a9b2"));
        sub.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        sp.topMargin = dp(6);
        box.addView(sub, sp);

        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER);
        f.addView(box, bp);

        // линия за зареждане
        FrameLayout track = new FrameLayout(this);
        track.setBackgroundColor(Color.parseColor("#2c2f37"));
        View bar = new View(this);
        bar.setBackgroundColor(Color.parseColor("#ff5a1f"));
        bar.setPivotX(0);
        bar.setScaleX(0);
        track.addView(bar, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(dp(140), dp(4), Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM);
        tp.bottomMargin = dp(96);
        f.addView(track, tp);

        // анимации
        cube.setAlpha(0f); cube.setTranslationY(-dp(60)); cube.setScaleX(.6f); cube.setScaleY(.6f);
        cube.animate().alpha(1f).translationY(0).scaleX(1f).scaleY(1f)
                .setInterpolator(new OvershootInterpolator(2.2f)).setDuration(650).start();
        for (View v : new View[]{title, sub}) {
            v.setAlpha(0f); v.setTranslationY(dp(14));
        }
        title.animate().alpha(1f).translationY(0).setStartDelay(300).setDuration(450).setInterpolator(new DecelerateInterpolator()).start();
        sub.animate().alpha(1f).translationY(0).setStartDelay(450).setDuration(450).setInterpolator(new DecelerateInterpolator()).start();
        ObjectAnimator a = ObjectAnimator.ofFloat(bar, "scaleX", 0f, 1f);
        a.setDuration(1100);
        a.setRepeatCount(ValueAnimator.INFINITE);
        a.setRepeatMode(ValueAnimator.RESTART);
        a.setInterpolator(new DecelerateInterpolator());
        a.start();
        f.setTag(a);
        return f;
    }

    private void hideSplash() {
        if (splash == null || splash.getVisibility() != View.VISIBLE || splash.getTag(R.id.splash_hiding) != null) return;
        long wait = Math.max(0, 1400 - (SystemClock.uptimeMillis() - started));   // да се види поне за миг
        splash.setTag(R.id.splash_hiding, Boolean.TRUE);
        splash.animate().alpha(0f).setStartDelay(wait).setDuration(350).withEndAction(() -> {
            splash.setVisibility(View.GONE);
            Object a = splash.getTag();
            if (a instanceof ObjectAnimator) ((ObjectAnimator) a).cancel();
        }).start();
    }

    private View buildOffline() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        int pad = (int) (32 * getResources().getDisplayMetrics().density);
        box.setPadding(pad, pad, pad, pad);
        TextView t = new TextView(this);
        t.setText("Няма връзка с интернет");
        t.setTextColor(Color.parseColor("#f1eee8"));
        t.setTextSize(20);
        t.setGravity(Gravity.CENTER);
        Button b = new Button(this);
        b.setText("Опитай пак");
        b.setOnClickListener(v -> {
            offline.setVisibility(View.GONE);
            web.reload();
        });
        box.addView(t);
        box.addView(b);
        return box;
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
