package com.aethereq.app.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.aethereq.app.MainActivity
import com.aethereq.app.R
import com.aethereq.app.audio.AudioOutputRouter
import com.aethereq.app.engine.AudioSessionManager
import com.aethereq.app.engine.AudioSessionRegistry
import com.aethereq.app.engine.HybridAudioEngine
import com.aethereq.app.root.RootAudioIntegration
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

class EqForegroundService : Service() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private lateinit var outputRouter: AudioOutputRouter
    private lateinit var sessionManager: AudioSessionManager
    private lateinit var hybridEngine: HybridAudioEngine

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        val rootIntegration = RootAudioIntegration()
        hybridEngine = HybridAudioEngine(this, rootIntegration)
        outputRouter = AudioOutputRouter(this)
        sessionManager = AudioSessionManager(this)

        outputRouter.startMonitoring()
        sessionManager.start()

        scope.launch {
            AudioSessionRegistry.activeSessions.collectLatest { sessions ->
                val latest = sessions.lastOrNull()
                if (latest != null) {
                    hybridEngine.attachToSession(latest.sessionId)
                    updateNotification("Active on ${latest.packageName} · ${outputRouter.currentRoute.value.name}")
                }
            }
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification = buildNotification("Monitoring Audio Sessions (${outputRouter.currentRoute.value.name})")
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
        return START_STICKY
    }

    override fun onDestroy() {
        outputRouter.stopMonitoring()
        sessionManager.stop()
        hybridEngine.release()
        scope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.service_notification_channel),
                NotificationManager.IMPORTANCE_LOW
            )
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(statusText: String): Notification {
        val openIntent = Intent(this, MainActivity::class.java)
        val pending = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_silent_mode_off)
            .setContentTitle(getString(R.string.service_notification_title))
            .setContentText(statusText)
            .setOngoing(true)
            .setContentIntent(pending)
            .build()
    }

    private fun updateNotification(statusText: String) {
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(NOTIFICATION_ID, buildNotification(statusText))
    }

    companion object {
        private const val CHANNEL_ID = "aethereq_audio_service"
        private const val NOTIFICATION_ID = 1042
    }
}
