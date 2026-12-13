package com.delishworks.bloom;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import okhttp3.HttpUrl;
import org.json.JSONArray;
import org.json.JSONObject;

/* JADX INFO: loaded from: classes.dex */
final class BloomWidgetStore {
    static final String KEY_ACTIONS = "actions";
    static final String KEY_SNAPSHOT = "snapshot";
    static final String PREFS = "bloom_widget";

    private BloomWidgetStore() {
    }

    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, 0);
    }

    static synchronized JSONObject snapshot(Context context) {
        try {
            return new JSONObject(prefs(context).getString(KEY_SNAPSHOT, "{}"));
        } catch (Exception unused) {
            return new JSONObject();
        }
    }

    static synchronized void saveSnapshot(Context context, JSONObject jSONObject) {
        prefs(context).edit().putString(KEY_SNAPSHOT, jSONObject.toString()).apply();
    }

    static synchronized void queueAction(Context context, JSONObject jSONObject) {
        JSONArray jSONArray;
        SharedPreferences sharedPreferencesPrefs = prefs(context);
        try {
            jSONArray = new JSONArray(sharedPreferencesPrefs.getString(KEY_ACTIONS, HttpUrl.PATH_SEGMENT_ENCODE_SET_URI));
        } catch (Exception unused) {
            jSONArray = new JSONArray();
        }
        if (jSONArray.length() >= 60) {
            JSONArray jSONArray2 = new JSONArray();
            for (int i = 1; i < jSONArray.length(); i++) {
                jSONArray2.put(jSONArray.opt(i));
            }
            jSONArray = jSONArray2;
        }
        jSONArray.put(jSONObject);
        sharedPreferencesPrefs.edit().putString(KEY_ACTIONS, jSONArray.toString()).apply();
    }

    static PendingIntent broadcast(Context context, Class<?> cls, String str, int i, Intent intent) {
        Intent intent2 = new Intent(context, cls);
        intent2.setAction(str);
        if (intent != null) {
            intent2.putExtras(intent);
        }
        return PendingIntent.getBroadcast(context, i, intent2, 201326592);
    }

    static PendingIntent openApp(Context context, int i) {
        Intent intent = new Intent(context, (Class<?>) MainActivity.class);
        intent.setFlags(335544320);
        return PendingIntent.getActivity(context, i, intent, 201326592);
    }
}
