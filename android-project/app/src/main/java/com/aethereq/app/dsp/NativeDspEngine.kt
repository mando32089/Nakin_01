package com.aethereq.app.dsp

import com.aethereq.app.domain.model.EnhancementConfig

class NativeDspEngine(sampleRate: Float = 48000f) {

    private var nativeHandle: Long = 0L

    init {
        nativeHandle = nativeCreate(sampleRate)
    }

    fun updateConfig(
        enabled: Boolean,
        freqs: FloatArray,
        gainsDb: FloatArray,
        enhancements: EnhancementConfig
    ) {
        if (nativeHandle == 0L) return
        val bassBoostDb = (enhancements.bassBoostPercent / 100f) * 9f
        val trebleBoostDb = (enhancements.trebleBoostPercent / 100f) * 9f
        nativeUpdateConfig(
            handle = nativeHandle,
            enabled = enabled,
            freqsArray = freqs,
            gainsArray = gainsDb,
            preampDb = enhancements.preampDb,
            balance = enhancements.balance.coerceIn(-1f, 1f),
            stereoWidth = (enhancements.stereoWidthPercent / 100f).coerceIn(0f, 2f),
            bassBoostDb = bassBoostDb,
            trebleBoostDb = trebleBoostDb,
            limiterEnabled = enhancements.limiterEnabled,
            limiterCeilingDb = enhancements.limiterCeilingDb
        )
    }

    fun processStereoInterleaved(pcmBuffer: FloatArray, frameCount: Int) {
        if (nativeHandle == 0L) return
        nativeProcessStereo(nativeHandle, pcmBuffer, frameCount)
    }

    fun computeFrequencyResponse(freqs: FloatArray): FloatArray {
        val outDb = FloatArray(freqs.size)
        if (nativeHandle != 0L) {
            nativeComputeResponse(nativeHandle, freqs, outDb)
        }
        return outDb
    }

    fun release() {
        if (nativeHandle != 0L) {
            nativeDestroy(nativeHandle)
            nativeHandle = 0L
        }
    }

    private external fun nativeCreate(sampleRate: Float): Long
    private external fun nativeDestroy(handle: Long)
    private external fun nativeUpdateConfig(
        handle: Long,
        enabled: Boolean,
        freqsArray: FloatArray,
        gainsArray: FloatArray,
        preampDb: Float,
        balance: Float,
        stereoWidth: Float,
        bassBoostDb: Float,
        trebleBoostDb: Float,
        limiterEnabled: Boolean,
        limiterCeilingDb: Float
    )
    private external fun nativeProcessStereo(handle: Long, pcmBuffer: FloatArray, frameCount: Int)
    private external fun nativeComputeResponse(handle: Long, freqsArray: FloatArray, outDbArray: FloatArray)

    companion object {
        init {
            System.loadLibrary("aether_dsp")
        }
    }
}
