package app.steinwerk;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.content.pm.PackageInstaller;
import android.os.Build;
import android.provider.Settings;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

/** Zeigt die mitgelieferte Web-App. Alle Dateien kommen aus der APK. */
public class MainActivity extends Activity {
    // Von Google für App-Dateien reserviert, zeigt auf keinen echten Server.
    private static final String HOST = "appassets.androidplatform.net";
    private static final String CSP = "default-src 'self' data: blob: 'unsafe-inline'; "
        + "connect-src 'self' data: blob: https://generativelanguage.googleapis.com; "
        + "img-src 'self' data: blob: https://cdn.rebrickable.com; "
        + "object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";

    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        current = this;
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(result, new IntentFilter(DONE), Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(result, new IntentFilter(DONE));
        web = new WebView(this);
        web.setBackgroundColor(0xFFFFCF00);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "Steinwerk");
        web.setWebViewClient(new Client());
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath() == null ? "" : u.getPath().substring(1);
            Map<String, String> head = new HashMap<>();
            head.put("Content-Security-Policy", CSP);
            try {
                String type = path.endsWith(".html") ? "text/html"
                    : path.endsWith(".js") ? "text/javascript"
                    : path.endsWith(".css") ? "text/css" : "application/octet-stream";
                return new WebResourceResponse(type, "utf-8", 200, "OK", head, getAssets().open("www/" + path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", head, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException | SecurityException e) {
                    // Kein Browser erlaubt, dann passiert nichts.
                }
            }
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    /* ---------- Updates ---------- */

    private static final String DONE = "app.steinwerk.UPDATE";
    private static final long PAUSE = 30 * 60 * 1000L;
    // Gemeinsam für alle Instanzen: Android baut die Oberfläche manchmal neu
    // auf, dann darf trotzdem nur einmal geladen und installiert werden.
    private static volatile File ready;
    private static volatile boolean busy;
    private static volatile long looked;
    private static volatile int tries;
    private static boolean quiet = true;
    private static volatile MainActivity current;
    private boolean visible, asked;
    private static final String TAG = "Steinwerk";

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        return c;
    }

    private static void copy(InputStream in, OutputStream out) throws IOException {
        byte[] b = new byte[65536];
        for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
    }

    private interface Task { void run(MainActivity m); }

    private static void onCurrent(Task t) {
        MainActivity m = current;
        if (m != null) m.runOnUiThread(() -> { if (!m.isDestroyed()) t.run(m); });
    }

    /** Neueste Version laut Weiterleitung. Anders als die API ohne Limit je Anschluss. */
    private static String latest() throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL("https://github.com/" + BuildConfig.REPO + "/releases/latest").openConnection();
        c.setInstanceFollowRedirects(false);
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        try {
            String to = c.getHeaderField("Location");
            if (to == null) throw new IOException("Keine Version gefunden, HTTP " + c.getResponseCode());
            return to.substring(to.lastIndexOf('/') + 1);
        } finally {
            c.disconnect();
        }
    }

    /** Sucht im Hintergrund nach einer neuen Version und lädt sie. */
    private void look() {
        long now = System.currentTimeMillis();
        if (busy || ready != null || BuildConfig.REPO.isEmpty() || now - looked < PAUSE) return;
        looked = now;
        busy = true;
        new Thread(() -> {
            try {
                String tag = latest();
                if (!tag.matches("v\\d{1,8}") || Integer.parseInt(tag.substring(1)) <= BuildConfig.VERSION_CODE) return;
                File done = new File(getCacheDir(), "update-" + tag + ".apk");
                if (!done.exists()) {
                    File[] old = getCacheDir().listFiles((d, n) -> n.startsWith("update-"));
                    if (old != null) for (File f : old) f.delete();
                    File part = new File(getCacheDir(), "update-teil");
                    try (InputStream in = open("https://github.com/" + BuildConfig.REPO + "/releases/download/" + tag + "/steinwerk.apk").getInputStream(); OutputStream out = new FileOutputStream(part)) { copy(in, out); }
                    if (!part.renameTo(done)) throw new IOException("Umbenennen ging nicht");
                }
                ready = done;
                tries = 0;
                Log.i(TAG, "Bereit: " + tag);
                onCurrent(m -> { m.tell(); if (!m.visible) m.installQuietly(); });
            } catch (Exception e) {
                // Offline oder gestört: erst ein paar Mal bald, dann beim nächsten Öffnen.
                Log.w(TAG, "Suche fehlgeschlagen: " + e);
                looked = 0;
                if (++tries <= 4) onCurrent(m -> m.web.postDelayed(() -> { if (m.visible) m.look(); }, tries * 10000L));
            } finally {
                busy = false;
            }
        }).start();
    }

    private void tell() {
        if (web != null) web.evaluateJavascript("window.steinwerkNews && window.steinwerkNews()", null);
    }

    /** Auf Knopfdruck. Beim ersten Mal fragt Android nach der Erlaubnis. */
    private void askInstall() {
        if (ready == null) return;
        if (getPackageManager().canRequestPackageInstalls()) { install(); return; }
        asked = true;
        try {
            startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
        } catch (ActivityNotFoundException e) {
            asked = false;
        }
    }

    /** Android prüft dabei selbst, dass die neue Version denselben Schlüssel hat. */
    private void install() {
        File f = ready;
        if (f == null || busy) return;
        busy = true;
        new Thread(() -> {
            PackageInstaller pi = getPackageManager().getPackageInstaller();
            int id = -1;
            try {
                PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                p.setAppPackageName(getPackageName());
                if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                id = pi.createSession(p);
                try (PackageInstaller.Session s = pi.openSession(id)) {
                    try (InputStream in = new FileInputStream(f); OutputStream out = s.openWrite("app", 0, f.length())) { copy(in, out); s.fsync(out); }
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                    s.commit(PendingIntent.getBroadcast(this, id, new Intent(DONE).setPackage(getPackageName()), flags).getIntentSender());
                }
            } catch (IOException | RuntimeException e) {
                Log.w(TAG, "Installation fehlgeschlagen: " + e);
                if (id >= 0) try { pi.abandonSession(id); } catch (RuntimeException x) { /* schon weg */ }
            } finally {
                busy = false;
            }
        }).start();
    }

    private final BroadcastReceiver result = new BroadcastReceiver() {
        @Override
        @SuppressWarnings("deprecation")
        public void onReceive(Context c, Intent i) {
            int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            Log.i(TAG, "Installation: " + status + " " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (visible && ask != null) { startActivity(ask); return; }
                // Im Hintergrund darf nichts aufgehen. Dann eben per Knopf.
                quiet = false;
                try { getPackageManager().getPackageInstaller().abandonSession(i.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1)); } catch (RuntimeException e) { /* schon weg */ }
            } else if (status != PackageInstaller.STATUS_SUCCESS) {
                quiet = false;
            }
            tell();
        }
    };

    @Override
    protected void onStart() {
        super.onStart();
        visible = true;
        tries = 0;
        look();
    }

    /** Die App wird verlassen: guter Moment, um still zu aktualisieren. */
    @Override
    protected void onStop() {
        super.onStop();
        visible = false;
        installQuietly();
    }

    private void installQuietly() {
        if (quiet && !asked && ready != null && Build.VERSION.SDK_INT >= 31 && getPackageManager().canRequestPackageInstalls()) install();
    }

    /** Daran erkennt die Web-App, dass sie als Android-App läuft. */
    private class Bridge {
        @JavascriptInterface
        public boolean app() { return true; }

        /** "", "bereit" oder "erlauben". */
        @JavascriptInterface
        public String update() {
            return ready == null ? "" : getPackageManager().canRequestPackageInstalls() ? "bereit" : "erlauben";
        }

        @JavascriptInterface
        public void install() { runOnUiThread(MainActivity.this::askInstall); }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.steinwerkBack ? window.steinwerkBack() : false", done -> {
            if (!"true".equals(done)) finish();
        });
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) {
            web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (asked) {
            asked = false;
            if (getPackageManager().canRequestPackageInstalls()) install();
            tell();
        }
    }

    @Override
    protected void onDestroy() {
        if (current == this) current = null;
        unregisterReceiver(result);
        web.destroy();
        super.onDestroy();
    }
}
