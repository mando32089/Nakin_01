package com.aethereq.app.audio

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.media.audiofx.Visualizer
import androidx.core.content.ContextCompat
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlin.math.hypot

data class VisualizerFrame(
    val isLiveAudioSignal: Boolean,
    val spectrumMagnitudes: FloatArray,
    val waveform: FloatArray,
    val rmsDb: Float
)

/**
 * Attaches Android's hardware/system Visualizer strictly when RECORD_AUDIO is granted
 * and an active AudioSession is playing. Never fabricates fake visualizer energy.
 */
class VisualizerBridge(private val context: Context) {

    private var visualizer: Visualizer? = null
    private val _frame = MutableStateFlow(
        VisualizerFrame(
            isLiveAudioSignal = false,
            spectrumMagnitudes = FloatArray(64),
            waveform = FloatArray(64),
            rmsDb = -60f
        )
    )
    val frame: StateFlow<VisualizerFrame> = _frame.asStateFlow()

    fun attachToSession(audioSessionId: Int): Boolean {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO)
            != PackageManager.PERMISSION_GRANTED
        ) {
            release()
            return false
        }
        release()
        return runCatching {
            val vis = Visualizer(audioSessionId).apply {
                captureSize = Visualizer.getCaptureSizeRange()[1].coerceAtMost(1024)
                setDataCaptureListener(
                    object : Visualizer.OnDataCaptureListener {
                        override fun onWaveFormDataCapture(
                            visualizer: Visualizer?,
                            waveform: ByteArray?,
                            samplingRate: Int
                        ) {
                            if (waveform == null || waveform.isEmpty()) return
                            val step = (waveform.size / 64).coerceAtLeast(1)
                            var sumSq = 0.0
                            val normalized = FloatArray(64) { i ->
                                val idx = (i * step).coerceAtMost(waveform.lastIndex)
                                val sample = ((waveform[idx].toInt() and 0xFF) - 128) / 128f
                                sumSq += sample * sample
                                sample
                            }
                            val rms = kotlin.math.sqrt(sumSq / 64.0).coerceAtLeast(1e-5)
                            val rmsDb = (20.0 * kotlin.math.log10(rms)).toFloat().coerceIn(-60f, 0f)
                            _frame.value = _frame.value.copy(
                                isLiveAudioSignal = rms > 0.0005,
                                waveform = normalized,
                                rmsDb = rmsDb
                            )
                        }

                        override fun onFftDataCapture(
                            visualizer: Visualizer?,
                            fft: ByteArray?,
                            samplingRate: Int
                        ) {
                            if (fft == null || fft.size < 4) return
                            val bins = 64
                            val mags = FloatArray(bins) { idx ->
                                val k = (idx * 2 + 2).coerceAtMost(fft.size - 2)
                                val re = fft[k].toFloat()
                                val im = fft[k + 1].toFloat()
                                (hypot(re, im) / 128f).coerceIn(0f, 1f)
                            }
                            _frame.value = _frame.value.copy(spectrumMagnitudes = mags)
                        }
                    },
                    Visualizer.getMaxCaptureRate(),
                    true,
                    true
                )
                enabled = true
            }
            visualizer = vis
            true
        }.getOrElse {
            release()
            false
        }
    }

    fun release() {
        runCatching {
            visualizer?.enabled = false
            visualizer?.release()
        }
        visualizer = null
        _frame.value = VisualizerFrame(false, FloatArray(64), FloatArray(64), -60f)
    }
}
