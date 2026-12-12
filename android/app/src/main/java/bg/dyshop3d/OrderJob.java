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

/** На всеки ~15 минути проверява за нови поръчки и показва известие. Съдържанието е заключено – виждаме само, че има поръчка. */
public class OrderJob extends JobService {
    static final String PREFS = "orders";
    private static final int JOB = 77;
    private static final String CH = "orders";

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
        new Thread(() -> {
            try { check(this); } catch (Exception ignored) { }
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return true; }

    static void check(Context c) throws Exception {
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

    private static void notify(Context c, int n) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel ch = new NotificationChannel(CH, "Нови поръчки", NotificationManager.IMPORTANCE_HIGH);
        ch.enableLights(true);
        ch.setLightColor(Color.parseColor("#7c5cff"));
        nm.createNotificationChannel(ch);
        Intent open = new Intent(c, MainActivity.class).putExtra("orders", true).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        nm.notify(1, new Notification.Builder(c, CH)
                .setSmallIcon(R.drawable.ic_stat_order)
                .setColor(Color.parseColor("#7c5cff"))
                .setContentTitle(n == 1 ? "🛒 Нова поръчка!" : "🛒 " + n + " нови поръчки!")
                .setContentText("Отвори DY Контрол, за да я видиш.")
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build());
    }
}
