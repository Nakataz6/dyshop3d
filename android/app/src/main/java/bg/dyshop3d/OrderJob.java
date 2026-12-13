package bg.dyshop3d;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * На всеки ~15 минути:
 *  - в DY Контрол: проверява за нови поръчки (съдържанието е заключено – виждаме само, че има поръчка);
 *  - в DY SHOP 3D: проверява дали състоянието на поръчките на клиента се е сменило (напр. „Изпратена“).
 */
public class OrderJob extends JobService {
    static final String PREFS = "orders";
    private static final int JOB = 77;
    private static final String CH = "orders";

    /** „Черна кутия“: при срив записваме грешката, за да я покажем при следващото отваряне. */
    static void blackBox(Context c) {
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        if (prev != null && prev.getClass().getName().startsWith("bg.dyshop3d")) return;
        Thread.setDefaultUncaughtExceptionHandler((th, e) -> {
            try {
                c.getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString("crash",
                        "Версия 1." + BuildConfig.VERSION_CODE + " · Android " + android.os.Build.VERSION.RELEASE + " · " + android.os.Build.MODEL + "\n"
                                + android.util.Log.getStackTraceString(e)).commit();
            } catch (Throwable ignored) { }
            if (prev != null) prev.uncaughtException(th, e);
        });
    }

    static void schedule(Context c) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (js == null || js.getPendingJob(JOB) != null) return;
        js.schedule(new JobInfo.Builder(JOB, new ComponentName(c, OrderJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(15 * 60 * 1000L)
                .setPersisted(true)
                .build());
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        blackBox(getApplicationContext());
        new Thread(() -> {
            try { check(this); } catch (Throwable ignored) { }
            try { jobFinished(p, false); } catch (Throwable ignored) { }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return true; }

    static void check(Context c) throws Exception {
        try { checkTracked(c); } catch (Exception ignored) { }
        try { checkNew(c, true); } catch (Throwable ignored) { }
        SharedPreferences sp = c.getSharedPreferences(PREFS, MODE_PRIVATE);
        String topic = sp.getString("topic", "");
        if (topic.isEmpty()) return;
        long seen = sp.getLong("seen", 0);
        long since = Math.max(seen, System.currentTimeMillis() / 1000 - 12 * 3600);
        HttpURLConnection h = (HttpURLConnection) new URL("https://ntfy.sh/" + URLEncoder.encode(topic, "UTF-8")
                + "/json?poll=1&since=" + since).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(20000);
        int n = 0;
        long max = seen;
        try (BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream(), StandardCharsets.UTF_8))) {
            for (String l; (l = r.readLine()) != null; ) {
                if (l.isEmpty()) continue;
                JSONObject m = new JSONObject(l);
                if (!"message".equals(m.optString("event")) || !m.optString("message").startsWith("dy1")) continue;
                long t = m.optLong("time");
                if (t <= seen) continue;
                n++;
                if (t > max) max = t;
            }
        } finally { h.disconnect(); }
        if (n == 0) return;
        sp.edit().putLong("seen", max).apply();
        notify(c, n);
    }

    /** Клиентът следи своите поръчки: id → последно видяно състояние. */
    static void track(Context c, String id) {
        SharedPreferences sp = c.getSharedPreferences(PREFS, MODE_PRIVATE);
        try {
            JSONObject t = new JSONObject(sp.getString("track", "{}"));
            if (!t.has(id)) t.put(id, new JSONObject().put("s", "new").put("at", System.currentTimeMillis()));
            sp.edit().putString("track", t.toString()).apply();
        } catch (Exception ignored) { }
        schedule(c);
    }

    /** Сайтът (докато приложението е отворено) е видял нова промяна – показваме известие веднага, ако още не е показано. */
    static void fromWeb(Context c, String id, String st) {
        SharedPreferences sp = c.getSharedPreferences(PREFS, MODE_PRIVATE);
        try {
            JSONObject t = new JSONObject(sp.getString("track", "{}"));
            JSONObject me = t.optJSONObject(id);
            if (me == null) { me = new JSONObject().put("s", "new").put("at", System.currentTimeMillis()); t.put(id, me); }
            if (st.equals(me.optString("s"))) return;
            me.put("s", st);
            sp.edit().putString("track", t.toString()).apply();
            String l = label(st);
            if (l != null) show(c, 100 + Math.abs(id.hashCode() % 1000), "Поръчка #" + id.substring(0, Math.min(6, id.length())).toUpperCase(), "Поръчката ти " + l, "mine");
        } catch (Exception ignored) { }
    }

    private static String label(String st) {
        switch (st) {
            case "ok": return "приета ✅";
            case "print": return "се печата 🖨️";
            case "ready": return "е готова за получаване 🎁";
            case "sent": return "е изпратена 📦";
            case "done": return "е предадена. Благодаря! 💜";
            case "no": return "е отказана";
            default: return null;
        }
    }

    static void checkTracked(Context c) throws Exception {
        SharedPreferences sp = c.getSharedPreferences(PREFS, MODE_PRIVATE);
        JSONObject t = new JSONObject(sp.getString("track", "{}"));
        if (t.length() == 0) return;
        HttpURLConnection h = (HttpURLConnection) new URL("https://nakataz6.github.io/dyshop3d/orders.json?t=" + System.currentTimeMillis()).openConnection();
        h.setUseCaches(false);
        h.setConnectTimeout(15000);
        h.setReadTimeout(20000);
        StringBuilder b = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream(), StandardCharsets.UTF_8))) {
            for (String l; (l = r.readLine()) != null; ) b.append(l);
        } finally { h.disconnect(); }
        org.json.JSONArray list = new JSONObject(b.toString()).optJSONArray("list");
        if (list == null) return;
        long old = System.currentTimeMillis() - 90L * 24 * 3600 * 1000;
        java.util.Iterator<String> it = t.keys();
        java.util.List<String> drop = new java.util.ArrayList<>();
        int k = 10;
        while (it.hasNext()) {
            String id = it.next();
            JSONObject me = t.getJSONObject(id);
            for (int i = 0; i < list.length(); i++) {
                JSONObject o = list.getJSONObject(i);
                if (!id.equals(o.optString("id"))) continue;
                String st = o.optString("st", "new");
                if (!st.equals(me.optString("s"))) {
                    me.put("s", st);
                    String l = label(st);
                    if (l != null) show(c, 100 + k++, "Поръчка #" + id.substring(0, Math.min(6, id.length())).toUpperCase(),
                            "Поръчката ти " + l, "mine");
                }
            }
            if (me.optLong("at") < old || "done".equals(me.optString("s")) || "no".equals(me.optString("s"))) drop.add(id);
        }
        for (String id : drop) t.remove(id);
        sp.edit().putString("track", t.toString()).apply();
    }

    /** Нови продукти в магазина (само в DY SHOP 3D): сравняваме id-тата от data.json с видяните. */
    static void checkNew(Context c, boolean tell) throws Exception {
        if ("admin".equals(BuildConfig.FLAVOR)) return;
        HttpURLConnection h = (HttpURLConnection) new URL(BuildConfig.START + "data.json?t=" + System.currentTimeMillis()).openConnection();
        h.setUseCaches(false);
        h.setConnectTimeout(15000);
        h.setReadTimeout(20000);
        StringBuilder b = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream(), StandardCharsets.UTF_8))) {
            for (String l; (l = r.readLine()) != null; ) b.append(l);
        } finally { h.disconnect(); }
        org.json.JSONArray items = new JSONObject(b.toString()).optJSONArray("items");
        if (items == null) return;
        SharedPreferences sp = c.getSharedPreferences(PREFS, MODE_PRIVATE);
        String old = sp.getString("items", null);
        java.util.Set<String> seen = new java.util.HashSet<>();
        if (old != null) for (String x : old.split("\n")) seen.add(x);
        StringBuilder now = new StringBuilder();
        java.util.List<String> fresh = new java.util.ArrayList<>();
        for (int i = 0; i < items.length(); i++) {
            JSONObject it = items.getJSONObject(i);
            String id = it.optString("id");
            now.append(id).append('\n');
            if (old != null && !seen.contains(id)) fresh.add(it.optString("title", "Нов продукт"));
        }
        sp.edit().putString("items", now.toString()).apply();
        if (!tell || fresh.isEmpty()) return;
        show(c, 50, "🎉 Хей, има нещо ново!", fresh.size() == 1 ? fresh.get(0) : fresh.size() + " нови продукта: " + android.text.TextUtils.join(", ", fresh), "novo");
    }

    private static void notify(Context c, int n) {
        show(c, 1, n == 1 ? "🛒 Нова поръчка!" : "🛒 " + n + " нови поръчки!", "Отвори DY Контрол, за да я видиш.", "orders");
    }

    /** Каналът „Поръчки“ – създава се веднага, за да се вижда в настройките на телефона. */
    static void channel(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel ch = new NotificationChannel(CH, "Поръчки", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("admin".equals(BuildConfig.FLAVOR) ? "Нови поръчки от сайта" : "Кога поръчката ти е приета, готова или изпратена");
        ch.enableLights(true);
        ch.setLightColor(Color.parseColor("#7c5cff"));
        nm.createNotificationChannel(ch);
    }

    private static void show(Context c, int nid, String title, String text, String where) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        channel(c);
        Intent open = new Intent(c, MainActivity.class).putExtra("go", where).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, nid, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        nm.notify(nid, new Notification.Builder(c, CH)
                .setSmallIcon(R.drawable.ic_stat_order)
                .setColor(Color.parseColor("#7c5cff"))
                .setContentTitle(title)
                .setContentText(text)
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build());
    }
}
