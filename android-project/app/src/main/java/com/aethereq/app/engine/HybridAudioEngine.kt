package com.aethereq.app.engine

import android.content.Context
import com.aethereq.app.audio.VisualizerBridge
import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.EnhancementConfig
import com.aethereq.app.domain.model.ProcessingMode
import com.aethereq.app.dsp.NativeDspEngine
import com.aethereq.app.root.RootAudioIntegration
import com.aethereq.app.utils.FrequencyUtils
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Coordinates the multi-tier Hybrid Audio Engine:
 * 1. Per-Session AudioEffect / DynamicsProcessing (Primary non-root path)
 * 2. Native C++ Biquad DSP (for response verification & AudioPlaybackCapture PCM path)
 * 3. Optional Root Audio HAL Integration (when explicitly authorized by user)
 * 4. Recovery & fallback if an AudioEffect fails to attach
 */
class HybridAudioEngine(
    context: Context,
    private val rootIntegration: RootAudioIntegration
) {
    private val eqEngine = EqualizerEngine()
    private val bassEngine = BassEngine()
    private val virtualizerEngine = VirtualizerEngine()
    private val nativeDsp = NativeDspEngine(48000f)
    val visualizerBridge = VisualizerBridge(context)

    private val _processingMode = MutableStateFlow(ProcessingMode.IDLE)
    val processingMode: StateFlow<ProcessingMode> = _processingMode.asStateFlow()

    private val _attachedSessionId = MutableStateFlow<Int?>(null)
    val attachedSessionId: StateFlow<Int?> = _attachedSessionId.asStateFlow()

    private val _lastError = MutableStateFlow<String?>(null)
    val lastError: StateFlow<String?> = _lastError.asStateFlow()

    private var lastBandMode: BandMode = BandMode.BAND_10
    private var lastGains: List<Float> = List(10) { 0f }
    private var lastEnhancements: EnhancementConfig = EnhancementConfig()
    private var isEnabled: Boolean = true

    fun attachToSession(sessionId: Int): Boolean {
        if (sessionId <= 0) {
            _processingMode.value = ProcessingMode.IDLE
            return false
        }
        val ok = eqEngine.attach(sessionId, lastBandMode, lastGains, lastEnhancements, isEnabled)
        if (!ok) {
            _lastError.value = "AudioEffect rejected session $sessionId on this device/ROM."
            _processingMode.value = ProcessingMode.ERROR_FALLBACK
            _attachedSessionId.value = null
            return false
        }

        bassEngine.attach(
            sessionId,
            lastEnhancements.bassBoostPercent,
            lastEnhancements.deepBassPercent,
            lastEnhancements.superBassPercent,
            lastEnhancements.loudnessPercent,
            isEnabled
        )
        virtualizerEngine.attach(
            sessionId,
            lastEnhancements.virtualizerPercent,
            lastEnhancements.surroundPercent,
            isEnabled
        )
        visualizerBridge.attachToSession(sessionId)

        _attachedSessionId.value = sessionId
        _lastError.value = null
        _processingMode.value = when {
            rootIntegration.isRootProcessingActive() -> ProcessingMode.ACTIVE_ROOT_HAL
            eqEngine.isDynamicsProcessingActive() -> ProcessingMode.ACTIVE_DYNAMICS_PROCESSING
            else -> ProcessingMode.ACTIVE_LEGACY_EFFECTS
        }
        return true
    }

    fun applySettings(
        enabled: Boolean,
        bandMode: BandMode,
        gainsDb: List<Float>,
        enhancements: EnhancementConfig
    ) {
        isEnabled = enabled
        lastBandMode = bandMode
        lastGains = gainsDb
        lastEnhancements = enhancements

        val freqs = FrequencyUtils.frequenciesFor(bandMode).toFloatArray()
        nativeDsp.updateConfig(enabled, freqs, gainsDb.toFloatArray(), enhancements)

        if (_attachedSessionId.value != null) {
            eqEngine.updateParameters(bandMode, gainsDb, enhancements, enabled)
            bassEngine.update(
                enhancements.bassBoostPercent,
                enhancements.deepBassPercent,
                enhancements.superBassPercent,
                enhancements.loudnessPercent,
                enabled
            )
            virtualizerEngine.update(
                enhancements.virtualizerPercent,
                enhancements.surroundPercent,
                enabled
            )
        }
    }

    fun computeCurveDb(freqs: FloatArray): FloatArray = nativeDsp.computeFrequencyResponse(freqs)

    fun release() {
        eqEngine.release()
        bassEngine.release()
        virtualizerEngine.release()
        visualizerBridge.release()
        nativeDsp.release()
        _attachedSessionId.value = null
        _processingMode.value = ProcessingMode.IDLE
    }
}
