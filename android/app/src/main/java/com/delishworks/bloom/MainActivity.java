package com.delishworks.bloom;

import android.content.SharedPreferences;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

/* JADX INFO: loaded from: classes.dex */
public class MainActivity extends BridgeActivity {
    @Override // com.getcapacitor.BridgeActivity, androidx.fragment.app.FragmentActivity, androidx.activity.ComponentActivity, androidx.core.app.ComponentActivity, android.app.Activity
    protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        try {
            BloomWidgetPlugin.refreshAll(this, true, true);
        } catch (Exception unused) {
        }
        try {
            int i = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            SharedPreferences sharedPreferences = getSharedPreferences("bloom_build", 0);
            if (sharedPreferences.getInt("vc", -1) != i) {
                WebView webView = getBridge().getWebView();
                if (webView != null) {
                    webView.clearCache(true);
                    webView.clearHistory();
                    WebSettings settings = webView.getSettings();
                    if (settings != null) {
                        settings.setCacheMode(2);
                    }
                    webView.reload();
                }
                sharedPreferences.edit().putInt("vc", i).apply();
            }
        } catch (Exception unused2) {
        }
    }

    @Override // com.getcapacitor.BridgeActivity, androidx.fragment.app.FragmentActivity, android.app.Activity
    public void onResume() {
        super.onResume();
        try {
            BloomWidgetPlugin.refreshAll(this, true, true);
        } catch (Exception unused) {
        }
    }

    @Override // com.getcapacitor.BridgeActivity
    protected void load() {
        
        registerPlugin(BloomWidgetPlugin.class);
        registerPlugin(BloomUpdaterPlugin.class);
        super.load();
    }
}
