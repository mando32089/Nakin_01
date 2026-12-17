package com.aethereq.app.engine

import android.media.audiofx.DynamicsProcessing
import android.media.audiofx.Equalizer
import android.os.Build
import androidx.annotation.RequiresApi
import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.EnhancementConfig
import com.aethereq.app.utils.FrequencyUtils
import kotlin.math.roundToInt

/**
 * Manages Android Equalizer DSP:
 * - API 28+ (Android 9–16): Uses DynamicsProcessing with true 5/10/15/31 bands, Preamp, MBC, and Limiter.
 * - API 26–27 (Android 8.0–8.1): Falls back to standard hardware Equalizer (typically 5 bands).
 */
class EqualizerEngine {

    private var dynamicsProcessing: DynamicsProcessing? = null
    private var legacyEqualizer: Equalizer? = null
    private var currentBandMode: BandMode = BandMode.BAND_10
    private var attachedSessionId: Int = -1

    fun attach(
        sessionId: Int,
        bandMode: BandMode,
        gainsDb: List<Float>,
        enhancements: EnhancementConfig,
        enabled: Boolean
    ): Boolean {
        release()
        attachedSessionId = sessionId
        currentBandMode = bandMode

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val dpResult = runCatching {
                createDynamicsProcessing(sessionId, bandMode, gainsDb, enhancements, enabled)
            }
            if (dpResult.isSuccess) return true
        }

        return runCatching {
            val eq = Equalizer(100, sessionId)
            applyLegacyEqualizer(eq, bandMode, gainsDb, enabled)
            legacyEqualizer = eq
            true
        }.getOrElse {
            release()
            false
        }
    }

    @RequiresApi(Build.VERSION_CODES.P)
    private fun createDynamicsProcessing(
        sessionId: Int,
        bandMode: BandMode,
        gainsDb: List<Float>,
        enhancements: EnhancementConfig,
        enabled: Boolean
    ) {
        val freqs = FrequencyUtils.frequenciesFor(bandMode)
        val builder = DynamicsProcessing.Config.Builder(
            DynamicsProcessing.VARIANT_FAVOR_FREQUENCY_RESOLUTION,
            2, // stereo channels
            true,
            bandMode.count,
            true,
            1, // MBC single broadband compressor stage
            true,
            bandMode.count,
            enhancements.limiterEnabled
        )

        val config = builder.build()
        config.setAllChannelsTo(
            DynamicsProcessing.Channel(
                enhancements.preampDb,
                true,
                bandMode.count,
                true,
                1,
                true,
                bandMode.count,
                enhancements.limiterEnabled
            )
        )

        val dp = DynamicsProcessing(100, sessionId, config)
        applyDynamicsParameters(dp, freqs, gainsDb, enhancements)
        dp.enabled = enabled
        dynamicsProcessing = dp
    }

    @RequiresApi(Build.VERSION_CODES.P)
    private fun applyDynamicsParameters(
        dp: DynamicsProcessing,
        freqs: List<Float>,
        gainsDb: List<Float>,
        enhancements: EnhancementConfig
    ) {
        val channelCount = 2
        for (ch in 0 until channelCount) {
            dp.setInputGainbyChannel(ch, enhancements.preampDb)
            for (i in freqs.indices) {
                val cutoff = if (i < freqs.lastIndex) (freqs[i] + freqs[i + 1]) * 0.5f else 20000f
                val gain = gainsDb.getOrElse(i) { 0f }.coerceIn(-15f, 15f)
                val band = DynamicsProcessing.EqBand(true, cutoff, gain)
                dp.setPreEqBandByChannelIndex(ch, i, band)
            }
            if (enhancements.compressorEnabled) {
                val mbcBand = DynamicsProcessing.MbcBand(
                    true,
                    20000f,
                    5f,
                    40f,
                    enhancements.compressorRatio.coerceIn(1f, 20f),
                    enhancements.compressorThresholdDb.coerceIn(-60f, 0f),
                    3f,
                    -60f,
                    1f,
                    0f,
                    0f
                )
                dp.setMbcBandByChannelIndex(ch, 0, mbcBand)
            }
            if (enhancements.limiterEnabled) {
                val limiter = DynamicsProcessing.Limiter(
                    true,
                    true,
                    0,
                    1f,
                    60f,
                    10f,
                    enhancements.limiterCeilingDb.coerceIn(-10f, 0f),
                    0f
                )
                dp.setLimiterByChannelIndex(ch, limiter)
            }
        }
    }

    private fun applyLegacyEqualizer(
        eq: Equalizer,
        bandMode: BandMode,
        gainsDb: List<Float>,
        enabled: Boolean
    ) {
        val numBands = eq.numberOfBands.toInt()
        val range = eq.bandLevelRange
        val minMb = range[0].toInt()
        val maxMb = range[1].toInt()
        val sourceFreqs = FrequencyUtils.frequenciesFor(bandMode)

        for (i in 0 until numBands) {
            val centerHz = eq.getCenterFreq(i.toShort()) / 1000f
            val mapped = FrequencyUtils.resampleGainsLog(gainsDb, sourceFreqs, listOf(centerHz)).first()
            val mb = (mapped * 100f).roundToInt().coerceIn(minMb, maxMb).toShort()
            eq.setBandLevel(i.toShort(), mb)
        }
        eq.enabled = enabled
    }

    fun updateParameters(
        bandMode: BandMode,
        gainsDb: List<Float>,
        enhancements: EnhancementConfig,
        enabled: Boolean
    ) {
        if (bandMode != currentBandMode && attachedSessionId >= 0) {
            attach(attachedSessionId, bandMode, gainsDb, enhancements, enabled)
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            dynamicsProcessing?.let { dp ->
                runCatching {
                    applyDynamicsParameters(dp, FrequencyUtils.frequenciesFor(bandMode), gainsDb, enhancements)
                    dp.enabled = enabled
                }
                return
            }
        }
        legacyEqualizer?.let { eq ->
            runCatching { applyLegacyEqualizer(eq, bandMode, gainsDb, enabled) }
        }
    }

    fun isDynamicsProcessingActive(): Boolean = dynamicsProcessing != null

    fun release() {
        runCatching { dynamicsProcessing?.release() }
        runCatching { legacyEqualizer?.release() }
        dynamicsProcessing = null
        legacyEqualizer = null
        attachedSessionId = -1
    }
}
