package com.aethereq.app.engine

import android.annotation.SuppressLint
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.projection.MediaProjection
import android.os.Build
import androidx.annotation.RequiresApi

/**
 * Optional Android 10+ (API 29) AudioPlaybackCapture module.
 * Strictly honors Android's ALLOW_CAPTURE_BY_ALL policy: apps with ALLOW_CAPTURE_BY_NONE,
 * Widevine DRM, or protected game streams return silence and are never bypassed.
 */
class AudioPlaybackCaptureModule {

    private var audioRecord: AudioRecord? = null

    fun isSupported(): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q

    @SuppressLint("MissingPermission")
    @RequiresApi(Build.VERSION_CODES.Q)
    fun startCapture(
        mediaProjection: MediaProjection,
        sampleRate: Int = 48000,
        onPcmFrame: (FloatArray, Int) -> Unit
    ): Boolean {
        stopCapture()
        return runCatching {
            val config = AudioPlaybackCaptureConfiguration.Builder(mediaProjection)
                .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
                .addMatchingUsage(AudioAttributes.USAGE_GAME)
                .build()

            val format = AudioFormat.Builder()
                .setEncoding(AudioFormat.ENCODING_PCM_FLOAT)
                .setSampleRate(sampleRate)
                .setChannelMask(AudioFormat.CHANNEL_IN_STEREO)
                .build()

            val minBuf = AudioRecord.getMinBufferSize(
                sampleRate,
                AudioFormat.CHANNEL_IN_STEREO,
                AudioFormat.ENCODING_PCM_FLOAT
            ).coerceAtLeast(4096)

            val recorder = AudioRecord.Builder()
                .setAudioFormat(format)
                .setBufferSizeInBytes(minBuf * 2)
                .setAudioPlaybackCaptureConfig(config)
                .build()

            recorder.startRecording()
            audioRecord = recorder
            // Consumer loop is driven by an explicit DSP coroutine when enabled by user.
            true
        }.getOrElse {
            stopCapture()
            false
        }
    }

    fun stopCapture() {
        runCatching {
            audioRecord?.stop()
            audioRecord?.release()
        }
        audioRecord = null
    }
}
