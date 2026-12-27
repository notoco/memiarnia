package pl.domowe.memiarnia;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInstaller;
import android.os.Build;
import android.util.Log;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

/** Downloads a new version straight into Android's installer, which takes only one signed with the same key. */
public class Updates extends BroadcastReceiver {
    private static final String SOURCE = "https://github.com/notoco/memiarnia/releases/download/";
    private static final int TIMEOUT = 15_000; // ms
    private static final AtomicBoolean busy = new AtomicBoolean();
    static volatile Consumer<String> listener; // hears a number of percents, "ask", "stopped" or "failed"

    static void install(Context context, String address) {
        // A build for tests may take its new version from the computer.
        boolean tested = (context.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (!address.startsWith(SOURCE) && !tested) {
            tell("failed");
            return;
        }
        if (!busy.compareAndSet(false, true)) {
            return;
        }
        new Thread(() -> {
            PackageInstaller installer = context.getPackageManager().getPackageInstaller();
            int id = -1;
            try {
                for (PackageInstaller.SessionInfo old : installer.getMySessions()) {
                    installer.abandonSession(old.getSessionId()); // left by a download that was cut
                }
                PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                params.setAppPackageName(context.getPackageName());
                if (Build.VERSION.SDK_INT >= 31) {
                    params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                }
                id = installer.createSession(params);
                try (PackageInstaller.Session session = installer.openSession(id)) {
                    download(address, session);
                    Intent answer = new Intent(context, Updates.class);
                    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0); // the installer adds its answer
                    session.commit(PendingIntent.getBroadcast(context, id, answer, flags).getIntentSender());
                }
            } catch (IOException | RuntimeException exc) {
                Log.w("Memiarnia", "update", exc);
                if (id >= 0) {
                    try {
                        installer.abandonSession(id);
                    } catch (RuntimeException gone) {
                        Log.w("Memiarnia", "update", gone);
                    }
                }
                tell("failed");
            } finally {
                busy.set(false);
            }
        }, "update").start();
    }

    private static void download(String address, PackageInstaller.Session session) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(address).openConnection();
        connection.setConnectTimeout(TIMEOUT);
        connection.setReadTimeout(TIMEOUT);
        connection.setRequestProperty("User-Agent", "Memiarnia");
        try {
            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
                throw new IOException("answer " + connection.getResponseCode());
            }
            long size = connection.getContentLengthLong();
            try (InputStream from = connection.getInputStream(); OutputStream to = session.openWrite("memiarnia", 0, size)) {
                byte[] part = new byte[32_768];
                long done = 0;
                int shown = -1;
                for (int count; (count = from.read(part)) >= 0; ) {
                    to.write(part, 0, count);
                    done += count;
                    int percent = size > 0 ? (int) (done * 100 / size) : 0;
                    if (percent != shown) {
                        shown = percent;
                        tell(String.valueOf(percent));
                    }
                }
                if (size > 0 && done != size) {
                    throw new IOException("cut at " + done + " of " + size);
                }
                session.fsync(to);
            }
        } finally {
            connection.disconnect();
        }
    }

    private static void tell(String news) {
        Consumer<String> hears = listener;
        if (hears != null) {
            hears.accept(news);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent question = intent.getParcelableExtra(Intent.EXTRA_INTENT);
            if (question != null) {
                tell("ask");
                context.startActivity(question.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            }
        } else if (status != PackageInstaller.STATUS_SUCCESS) {
            Log.w("Memiarnia", "update " + status + " " + intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
            tell(status == PackageInstaller.STATUS_FAILURE_ABORTED ? "stopped" : "failed");
        }
    }
}
