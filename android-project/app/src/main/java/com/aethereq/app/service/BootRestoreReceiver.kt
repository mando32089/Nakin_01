package com.aethereq.app.service

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat

class BootRestoreReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            // Note: Android 15 restricts starting mediaPlayback FGS directly from BOOT_COMPLETED
            // unless user exempts battery optimization; handled gracefully via runCatching.
            runCatching {
                val serviceIntent = Intent(context, EqForegroundService::class.java)
                ContextCompat.startForegroundService(context, serviceIntent)
            }
        }
    }
}
