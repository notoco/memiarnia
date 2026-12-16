package pl.domowe.memiarnia;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Map;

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
            "jbzd.com.pl", "kwejk.pl", "jeja.pl",
    };

    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xff101010);
        root.addView(web);
        root.setOnApplyWindowInsetsListener((View view, WindowInsets insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        setContentView(root);

        web.setBackgroundColor(0xff101010);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        // Lets videos start by themselves (muted) when scrolled into view.
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        web.setWebViewClient(new Client());
        web.loadUrl("https://" + HOST + "/index.html");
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

    private static boolean allowed(URL url) {
        if (!"https".equals(url.getProtocol())) {
            return false;
        }
        String host = url.getHost();
        for (String site : SITES) {
            if (host.equals(site) || host.endsWith("." + site)) {
                return true;
            }
        }
        return false;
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
            String name = path == null ? "" : path.substring(1);
            String type = name.endsWith(".html") ? "text/html" : name.endsWith(".js") ? "text/javascript" : "text/css";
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
