package pl.domowe.memiarnia;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.res.Configuration;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Rect;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.view.View;
import android.view.WindowInsetsController;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLConnection;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import org.json.JSONObject;

/**
 * One WebView showing the bundled page. The page lives on the fake origin app.local:
 * assets come from the APK and /fetch?url=... downloads a listing from an allowed site.
 */
public class MainActivity extends Activity {
    private static final String HOST = "app.local";
    private static final String AGENT = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 "
            + "(KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
    private static final String[] SITES = {
            "9gag.com", "demotywatory.pl", "joemonster.org", "wiocha.pl", "mistrzowie.org", "chamsko.pl",
            "jbzd.com.pl", "kwejk.pl", "jeja.pl", "faktopedia.pl", "memy.pl", "paczaizm.pl",
            "anonimowe.pl", "piekielni.pl", "imgflip.com", "lemmy.world",
    };

    // Hosts serving pictures and films, besides the sites themselves.
    private static final String[] MEDIA = {"9cache.com", "demotywatoryfb.pl", "dmty.pl"};

    private WebView web;
    private FrameLayout root;

    private boolean nightMode() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    // The colour of the page (DESIGN.md), behind the system bars: it follows the theme, not the accent.
    private static int ground(boolean dark) {
        return dark ? 0xff000000 : 0xfff2f6f0;
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        root = new FrameLayout(this);
        root.setBackgroundColor(ground(nightMode()));
        root.addView(web);
        root.setOnApplyWindowInsetsListener((View view, WindowInsets insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        setContentView(root);
        // Android's "back" swipe is kept off the middle of the left edge (the most it allows is 200 dp),
        // so a swipe from the very edge there opens the app's side panel.
        web.addOnLayoutChangeListener((view, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom) -> {
            float dp = getResources().getDisplayMetrics().density;
            int middle = (bottom - top) / 2;
            view.setSystemGestureExclusionRects(java.util.List.of(
                    new Rect(0, middle - (int) (100 * dp), (int) (32 * dp), middle + (int) (100 * dp))));
        });
        // The system bars blend into the page instead of showing a grey strip.
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarContrastEnforced(false);

        web.setBackgroundColor(ground(nightMode()));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        // Lets videos start by themselves (muted) when scrolled into view.
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        web.setWebViewClient(new Client());
        // Only the app's own page runs in this WebView (sites are downloaded, never loaded), so the bridge is safe.
        web.addJavascriptInterface(new Bridge(), "App");
        web.loadUrl("https://" + HOST + "/index.html");
        // How a download of a new version goes, told to the page by window.updateTold.
        Updates.listener = (news) -> runOnUiThread(() -> {
            if (web != null) {
                web.evaluateJavascript("window.updateTold?.('" + news + "')", null);
            }
        });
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
    }

    @Override
    protected void onDestroy() {
        Updates.listener = null;
        ((FrameLayout) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }

    // Back closes an open gallery before it leaves the app.
    @Override
    public void onBackPressed() {
        if (web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private static final int PICK_BACKUP = 1;

    // The page's way into the app: the backup file in Downloads and back, and the app's version.
    private class Bridge {
        @JavascriptInterface
        public String version() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception exc) {
                return "";
            }
        }

        // Downloads a new version from the app's releases on GitHub into Android's installer.
        @JavascriptInterface
        public void update(String address) {
            Updates.install(getApplicationContext(), address);
        }

        // True when Android is in dark mode, for the "as the system" theme.
        @JavascriptInterface
        public boolean nightMode() {
            return MainActivity.this.nightMode();
        }

        // The page's background color behind the system bars, with dark or light bar icons to match.
        @JavascriptInterface
        public void bars(String theme) {
            boolean light = !"dark".equals(theme) && !"comicDark".equals(theme);
            // The comic looks: white paper, or a black page at night.
            int color = "comic".equals(theme) ? 0xffffffff : "comicDark".equals(theme) ? 0xff000000 : ground(!light);
            runOnUiThread(() -> {
                root.setBackgroundColor(color);
                web.setBackgroundColor(color);
                getWindow().setStatusBarColor(color);
                int flags = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                getWindow().getInsetsController().setSystemBarsAppearance(light ? flags : 0, flags);
            });
        }

        // Puts a link or a story's text on the clipboard.
        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class)
                    .setPrimaryClip(ClipData.newPlainText("Memiarnia", text)));
        }

        // True on a network that may cost money (mobile data), for the data saving option.
        @JavascriptInterface
        public boolean metered() {
            ConnectivityManager manager = getSystemService(ConnectivityManager.class);
            return manager != null && manager.isActiveNetworkMetered();
        }

        @JavascriptInterface
        public void save(String json) {
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, "memiarnia-" + LocalDate.now() + ".json");
            values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            String done;
            try {
                Uri item = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (item == null) {
                    throw new IOException("insert");
                }
                try (OutputStream out = getContentResolver().openOutputStream(item)) {
                    out.write(json.getBytes(StandardCharsets.UTF_8));
                }
                done = "Zapisano w Pobranych: " + values.getAsString(MediaStore.MediaColumns.DISPLAY_NAME);
            } catch (IOException | RuntimeException exc) {
                done = "Nie udało się zapisać kopii";
            }
            String text = done;
            runOnUiThread(() -> Toast.makeText(MainActivity.this, text, Toast.LENGTH_LONG).show());
        }

        @JavascriptInterface
        public void pick() {
            Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            runOnUiThread(() -> startActivityForResult(open, PICK_BACKUP));
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != PICK_BACKUP || result != RESULT_OK || data == null || data.getData() == null) {
            return;
        }
        try (InputStream in = getContentResolver().openInputStream(data.getData())) {
            String json = new String(in.readAllBytes(), StandardCharsets.UTF_8);
            web.evaluateJavascript("restoreBackup(" + JSONObject.quote(json) + ")", null);
        } catch (IOException | RuntimeException exc) {
            Toast.makeText(this, "Nie udało się odczytać pliku", Toast.LENGTH_LONG).show();
        }
    }

    // A film in full screen: no system bars, and the phone may be turned.
    private void setFullscreen(boolean on) {
        if (on) {
            getWindow().getInsetsController().hide(WindowInsets.Type.systemBars());
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR);
        } else {
            getWindow().getInsetsController().show(WindowInsets.Type.systemBars());
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        }
    }

    // Listings come from the sites; the GitHub API only tells whether a newer release exists.
    private static boolean allowed(URL url) {
        if (!"https".equals(url.getProtocol())) {
            return false;
        }
        return within(url.getHost(), SITES) || url.getHost().equals("api.github.com");
    }

    // Pictures and films that may be shared or saved: from the sites, their media hosts, and any Lemmy server
    // (Lemmy posts keep pictures on the poster's own server, always under /pictrs/).
    private static boolean media(URL url) {
        if (!"https".equals(url.getProtocol())) {
            return false;
        }
        return within(url.getHost(), SITES) || within(url.getHost(), MEDIA) || url.getPath().startsWith("/pictrs/image/");
    }

    private static boolean within(String host, String[] domains) {
        for (String domain : domains) {
            if (host.equals(domain) || host.endsWith("." + domain)) {
                return true;
            }
        }
        return false;
    }

    // Opens Android's share sheet with a link.
    private WebResourceResponse shareText(String text) {
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
        runOnUiThread(() -> startActivity(Intent.createChooser(send, null)));
        return reply(200, "text/plain", new ByteArrayInputStream("link".getBytes()));
    }

    // Downloads a picture or film and hands the file itself to Android's share sheet.
    private WebResourceResponse shareFile(String address) {
        try {
            URL url = new URL(address);
            if (!media(url)) {
                return error("adres spoza listy");
            }
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            int status = connection.getResponseCode();
            if (status != 200) {
                return error("HTTP " + status);
            }
            File folder = ShareProvider.folder(this);
            folder.mkdirs();
            File[] old = folder.listFiles();
            if (old != null) {
                for (File file : old) {
                    file.delete();
                }
            }
            String path = url.getPath();
            File file = new File(folder, path.substring(path.lastIndexOf('/') + 1).replaceAll("[^A-Za-z0-9._-]", "_"));
            try (InputStream body = connection.getInputStream()) {
                Files.copy(body, file.toPath(), StandardCopyOption.REPLACE_EXISTING);
            }
            file = asJpeg(file);
            Uri uri = new Uri.Builder().scheme("content").authority(ShareProvider.AUTHORITY)
                    .appendPath(file.getName()).build();
            String type = getContentResolver().getType(uri);
            Intent send = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, uri)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newRawUri(null, uri));
            Intent chooser = Intent.createChooser(send, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            String done = type + " " + file.length();
            runOnUiThread(() -> startActivity(chooser));
            return reply(200, "text/plain", new ByteArrayInputStream(done.getBytes()));
        } catch (IOException exc) {
            return error(exc.getClass().getSimpleName());
        }
    }

    // Downloads a picture or film into the phone's gallery: Pictures/Memiarnia or Movies/Memiarnia.
    private WebResourceResponse saveFile(String address) {
        Uri item = null;
        try {
            URL url = new URL(address);
            if (!media(url)) {
                return error("adres spoza listy");
            }
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            int status = connection.getResponseCode();
            if (status != 200) {
                return error("HTTP " + status);
            }
            String path = url.getPath();
            String name = path.substring(path.lastIndexOf('/') + 1).replaceAll("[^A-Za-z0-9._-]", "_");
            String type = URLConnection.guessContentTypeFromName(name);
            if (type == null) {
                type = connection.getContentType() == null ? "image/jpeg" : connection.getContentType().split(";")[0];
            }
            boolean film = type.startsWith("video/");
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            values.put(MediaStore.MediaColumns.MIME_TYPE, type);
            values.put(MediaStore.MediaColumns.RELATIVE_PATH,
                    (film ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Memiarnia");
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri collection = film ? MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
                    : MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            item = getContentResolver().insert(collection, values);
            if (item == null) {
                return error("brak miejsca na plik");
            }
            try (InputStream body = connection.getInputStream();
                 OutputStream out = getContentResolver().openOutputStream(item)) {
                body.transferTo(out);
            }
            values.clear();
            values.put(MediaStore.MediaColumns.IS_PENDING, 0);
            getContentResolver().update(item, values, null, null);
            String where = film ? "Filmy/Memiarnia" : "Obrazy/Memiarnia";
            runOnUiThread(() -> Toast.makeText(this, "Zapisano w " + where, Toast.LENGTH_SHORT).show());
            return reply(200, "text/plain", new ByteArrayInputStream((type + " " + name).getBytes()));
        } catch (IOException | RuntimeException exc) {
            if (item != null) {
                getContentResolver().delete(item, null, null);
            }
            runOnUiThread(() -> Toast.makeText(this, "Nie udało się zapisać", Toast.LENGTH_SHORT).show());
            return error(exc.getClass().getSimpleName());
        }
    }

    // Messengers treat WebP as a sticker or refuse it, so still WebP pictures are sent as JPEG.
    private static File asJpeg(File file) throws IOException {
        if (!file.getName().toLowerCase().endsWith(".webp")) {
            return file;
        }
        Bitmap bitmap = BitmapFactory.decodeFile(file.getPath());
        if (bitmap == null) {
            return file;
        }
        File jpeg = new File(file.getPath().substring(0, file.getPath().length() - 5) + ".jpg");
        try (OutputStream out = Files.newOutputStream(jpeg.toPath())) {
            bitmap.compress(Bitmap.CompressFormat.JPEG, 92, out);
        }
        bitmap.recycle();
        return jpeg;
    }

    private static WebResourceResponse reply(int status, String type, InputStream body) {
        return new WebResourceResponse(type, "utf-8", status, status == 200 ? "OK" : "Error",
                Map.of("Cache-Control", "no-store"), body);
    }

    private static WebResourceResponse error(String text) {
        return reply(502, "text/plain", new ByteArrayInputStream(text.getBytes()));
    }

    private static WebResourceResponse download(String address) {
        try {
            URL url = new URL(address);
            if (!allowed(url)) {
                return error("adres spoza listy");
            }
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            // 9GAG and Jeja reject a browser name coming with a non-browser TLS handshake.
            if (!url.getHost().equals("9gag.com") && !url.getHost().endsWith("jeja.pl")) {
                connection.setRequestProperty("User-Agent", AGENT);
            }
            connection.setRequestProperty("Accept-Language", "pl,en;q=0.8");
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(20000);
            int status = connection.getResponseCode();
            if (status != 200) {
                return error("HTTP " + status);
            }
            return reply(200, "text/plain", connection.getInputStream());
        } catch (IOException exc) {
            return error(exc.getClass().getSimpleName());
        }
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!HOST.equals(uri.getHost())) {
                return null;
            }
            String path = uri.getPath();
            if ("/fetch".equals(path)) {
                return download(uri.getQueryParameter("url"));
            }
            if ("/fullscreen".equals(path)) {
                boolean on = "1".equals(uri.getQueryParameter("on"));
                runOnUiThread(() -> setFullscreen(on));
                return reply(200, "text/plain", new ByteArrayInputStream(new byte[0]));
            }
            if ("/save".equals(path)) {
                return saveFile(uri.getQueryParameter("url"));
            }
            if ("/share".equals(path)) {
                String text = uri.getQueryParameter("text");
                return text != null ? shareText(text) : shareFile(uri.getQueryParameter("url"));
            }
            String name = path == null ? "" : path.substring(1);
            String type = name.endsWith(".html") ? "text/html" : name.endsWith(".js") ? "text/javascript"
                    : name.endsWith(".svg") ? "image/svg+xml" : "text/css";
            try {
                return reply(200, type, getAssets().open(name));
            } catch (IOException exc) {
                return error("brak pliku");
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            // Links to posts open in the phone's browser, never inside the app.
            if (request.hasGesture() && "https".equals(uri.getScheme()) && !HOST.equals(uri.getHost())) {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            }
            return !HOST.equals(uri.getHost());
        }
    }
}
