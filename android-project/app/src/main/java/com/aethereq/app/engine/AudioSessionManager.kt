package com.aethereq.app.engine

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.media.AudioPlaybackConfiguration
import android.media.audiofx.AudioEffect
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

data class ActiveAudioSession(
    val sessionId: Int,
    val packageName: String
)

object AudioSessionRegistry {
    private val _activeSessions = MutableStateFlow<List<ActiveAudioSession>>(emptyList())
    val activeSessions: StateFlow<List<ActiveAudioSession>> = _activeSessions.asStateFlow()

    fun onSessionOpened(sessionId: Int, packageName: String) {
        if (sessionId <= 0) return
        val filtered = _activeSessions.value.filterNot { it.sessionId == sessionId }
        _activeSessions.value = filtered + ActiveAudioSession(sessionId, packageName)
    }

    fun onSessionClosed(sessionId: Int) {
        _activeSessions.value = _activeSessions.value.filterNot { it.sessionId == sessionId }
    }
}

class AudioSessionBroadcastReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val sessionId = intent.getIntExtra(AudioEffect.EXTRA_AUDIO_SESSION, -1)
        val pkg = intent.getStringExtra(AudioEffect.EXTRA_PACKAGE_NAME) ?: "unknown"
        when (intent.action) {
            AudioEffect.ACTION_OPEN_AUDIO_EFFECT_CONTROL_SESSION -> {
                AudioSessionRegistry.onSessionOpened(sessionId, pkg)
            }
            AudioEffect.ACTION_CLOSE_AUDIO_EFFECT_CONTROL_SESSION -> {
                AudioSessionRegistry.onSessionClosed(sessionId)
            }
        }
    }
}

class AudioSessionManager(context: Context) {

    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val _playbackActive = MutableStateFlow(false)
    val playbackActive: StateFlow<Boolean> = _playbackActive.asStateFlow()

    private val playbackCallback = object : AudioManager.AudioPlaybackCallback() {
        override fun onPlaybackConfigChanged(configs: MutableList<AudioPlaybackConfiguration>?) {
            _playbackActive.value = !configs.isNullOrEmpty()
        }
    }

    fun start() {
        audioManager.registerAudioPlaybackCallback(playbackCallback, null)
        _playbackActive.value = audioManager.activePlaybackConfigurations.isNotEmpty()
    }

    fun stop() {
        audioManager.unregisterAudioPlaybackCallback(playbackCallback)
    }
}
