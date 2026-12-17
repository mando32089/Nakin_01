package com.aethereq.app.utils

import com.aethereq.app.domain.model.BandMode
import kotlin.math.log10
import kotlin.math.pow

object FrequencyUtils {
    val FREQS_5 = listOf(60f, 230f, 910f, 3600f, 14000f)
    val FREQS_10 = listOf(31f, 62f, 125f, 250f, 500f, 1000f, 2000f, 4000f, 8000f, 16000f)
    val FREQS_15 = listOf(
        25f, 40f, 63f, 100f, 160f, 250f, 400f, 630f,
        1000f, 1600f, 2500f, 4000f, 6300f, 10000f, 16000f
    )
    val FREQS_31 = listOf(
        20f, 25f, 31.5f, 40f, 50f, 63f, 80f, 100f, 125f, 160f,
        200f, 250f, 315f, 400f, 500f, 630f, 800f, 1000f, 1250f, 1600f,
        2000f, 2500f, 3150f, 4000f, 5000f, 6300f, 8000f, 10000f, 12500f, 16000f, 20000f
    )

    fun frequenciesFor(mode: BandMode): List<Float> = when (mode) {
        BandMode.BAND_5 -> FREQS_5
        BandMode.BAND_10 -> FREQS_10
        BandMode.BAND_15 -> FREQS_15
        BandMode.BAND_31 -> FREQS_31
    }

    fun qFactorFor(mode: BandMode): Float = when (mode) {
        BandMode.BAND_5 -> 0.90f
        BandMode.BAND_10 -> 1.41f
        BandMode.BAND_15 -> 2.15f
        BandMode.BAND_31 -> 4.32f
    }

    fun formatHz(hz: Float): String {
        return if (hz >= 1000f) {
            val k = hz / 1000f
            if (k % 1f == 0f) "${k.toInt()}k" else String.format("%.1fk", k)
        } else {
            if (hz % 1f == 0f) "${hz.toInt()}" else String.format("%.1f", hz)
        }
    }

    fun resampleGainsLog(
        sourceGains: List<Float>,
        sourceFreqs: List<Float>,
        targetFreqs: List<Float>
    ): List<Float> {
        if (sourceGains.isEmpty() || sourceFreqs.isEmpty()) {
            return targetFreqs.map { 0f }
        }
        val logSrc = sourceFreqs.map { log10(it.coerceAtLeast(1f)) }
        return targetFreqs.map { target ->
            val lt = log10(target.coerceAtLeast(1f))
            when {
                lt <= logSrc.first() -> sourceGains.first().coerceIn(-15f, 15f)
                lt >= logSrc.last() -> sourceGains.last().coerceIn(-15f, 15f)
                else -> {
                    var result = 0f
                    for (i in 0 until logSrc.lastIndex) {
                        if (lt >= logSrc[i] && lt <= logSrc[i + 1]) {
                            val span = (logSrc[i + 1] - logSrc[i]).takeIf { it > 0f } ?: 1f
                            val t = (lt - logSrc[i]) / span
                            result = sourceGains[i] + (sourceGains[i + 1] - sourceGains[i]) * t
                            break
                        }
                    }
                    result.coerceIn(-15f, 15f)
                }
            }
        }
    }

    fun buildLogGrid(points: Int = 96, minHz: Float = 20f, maxHz: Float = 20000f): FloatArray {
        val minL = log10(minHz)
        val maxL = log10(maxHz)
        return FloatArray(points) { i ->
            val t = i.toFloat() / (points - 1).coerceAtLeast(1)
            10f.pow(minL + t * (maxL - minL))
        }
    }
}
