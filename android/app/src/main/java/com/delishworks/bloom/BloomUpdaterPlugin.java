package com.delishworks.bloom;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

@CapacitorPlugin(name = "BloomUpdater")
public class BloomUpdaterPlugin extends Plugin {
    private static final String PREFS = "bloom_updater";
    private static final String KEY_URL = "url";
    private static final String KEY_SIZE = "size";

    private File pendingFile() {
        return new File(getContext().getCacheDir(), "bloom-update.apk");
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    @PluginMethod
    public void getVersion(PluginCall call) {
        JSObject out = new JSObject();
        try {
            PackageInfo pi = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            out.put("versionCode", (int) (Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode));
            out.put("versionName", pi.versionName);
        } catch (Exception e) {
            out.put("versionCode", 0);
            out.put("versionName", "");
        }
        call.resolve(out);
    }

    @PluginMethod
    public void getPendingUpdate(PluginCall call) {
        JSObject out = new JSObject();
        File f = pendingFile();
        String url = prefs().getString(KEY_URL, "");
        if (f.exists() && f.length() > 0 && url.length() > 0) {
            out.put("available", true);
            out.put("url", url);
            out.put("size", f.length());
        } else {
            out.put("available", false);
        }
        call.resolve(out);
    }

    @PluginMethod
    public void downloadUpdate(PluginCall call) {
        String urlStr = call.getString("url");
        String expectedSha = call.getString("sha256", "");
        if (urlStr == null || urlStr.isEmpty()) {
            call.reject("missing url");
            return;
        }
        new Thread(() -> {
            try {
                File tmp = new File(getContext().getCacheDir(), "bloom-update.apk.tmp");
                File dest = pendingFile();
                HttpURLConnection conn = (HttpURLConnection) new URL(urlStr).openConnection();
                conn.setInstanceFollowRedirects(true);
                conn.setConnectTimeout(20000);
                conn.setReadTimeout(120000);
                int code = conn.getResponseCode();
                if (code < 200 || code >= 300) throw new Exception("http " + code);
                try (InputStream in = conn.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
                }
                if (expectedSha != null && !expectedSha.isEmpty() && !sha256Hex(tmp).equalsIgnoreCase(expectedSha)) {
                    tmp.delete();
                    call.reject("checksum mismatch");
                    return;
                }
                if (dest.exists()) dest.delete();
                if (!tmp.renameTo(dest)) throw new Exception("could not store download");
                prefs().edit().putString(KEY_URL, urlStr).putLong(KEY_SIZE, dest.length()).apply();
                JSObject out = new JSObject();
                out.put("status", "downloaded");
                out.put("size", dest.length());
                call.resolve(out);
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()));
            }
        }).start();
    }

    @PluginMethod
    public void installDownloadedUpdate(PluginCall call) {
        Context ctx = getContext();
        File f = pendingFile();
        if (!f.exists() || f.length() == 0) {
            call.reject("no downloaded update");
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {
            try {
                Intent intent = new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + ctx.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            } catch (Exception ignored) {
            }
            JSObject out = new JSObject();
            out.put("status", "needsPermission");
            call.resolve(out);
            return;
        }
        try {
            Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            ctx.startActivity(intent);
            JSObject out = new JSObject();
            out.put("status", "installing");
            call.resolve(out);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    private static String sha256Hex(File file) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(file)) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) != -1) md.update(buf, 0, n);
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) sb.append(String.format("%02x", b));
        return sb.toString();
    }
}
