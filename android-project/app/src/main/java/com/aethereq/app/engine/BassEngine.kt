package com.aethereq.app.engine

import android.media.audiofx.BassBoost
import android.media.audiofx.LoudnessEnhancer
import kotlin.math.roundToInt

class BassEngine {

    private var bassBoost: BassBoost? = null
    private var loudnessEnhancer: LoudnessEnhancer? = null

    fun attach(
        sessionId: Int,
        bassPercent: Int,
        deepBassPercent: Int,
        superBassPercent: Int,
        loudnessPercent: Int,
        enabled: Boolean
    ) {
        release()
        runCatching {
            val bb = BassBoost(100, sessionId)
            val combinedStrength = ((bassPercent * 0.5f + deepBassPercent * 0.3f + superBassPercent * 0.2f) * 10f)
                .roundToInt()
                .coerceIn(0, 1000)
                .toShort()
            if (bb.strengthSupported) {
                bb.setStrength(combinedStrength)
            }
            bb.enabled = enabled && combinedStrength > 0
            bassBoost = bb
        }
        runCatching {
            val le = LoudnessEnhancer(sessionId)
            val targetGainMb = (loudnessPercent * 10f).roundToInt().coerceIn(0, 1000)
            le.setTargetGain(targetGainMb)
            le.enabled = enabled && loudnessPercent > 0
            loudnessEnhancer = le
        }
    }

    fun update(
        bassPercent: Int,
        deepBassPercent: Int,
        superBassPercent: Int,
        loudnessPercent: Int,
        enabled: Boolean
    ) {
        runCatching {
            bassBoost?.let { bb ->
                val combinedStrength = ((bassPercent * 0.5f + deepBassPercent * 0.3f + superBassPercent * 0.2f) * 10f)
                    .roundToInt()
                    .coerceIn(0, 1000)
                    .toShort()
                if (bb.strengthSupported) bb.setStrength(combinedStrength)
                bb.enabled = enabled && combinedStrength > 0
            }
        }
        runCatching {
            loudnessEnhancer?.let { le ->
                le.setTargetGain((loudnessPercent * 10f).roundToInt().coerceIn(0, 1000))
                le.enabled = enabled && loudnessPercent > 0
            }
        }
    }

    fun release() {
        runCatching { bassBoost?.release() }
        runCatching { loudnessEnhancer?.release() }
        bassBoost = null
        loudnessEnhancer = null
    }
}
