package com.aethereq.app.engine

import android.media.audiofx.Virtualizer
import kotlin.math.roundToInt

class VirtualizerEngine {

    private var virtualizer: Virtualizer? = null

    fun attach(sessionId: Int, virtualizerPercent: Int, surroundPercent: Int, enabled: Boolean) {
        release()
        runCatching {
            val virt = Virtualizer(100, sessionId)
            val strength = ((virtualizerPercent * 0.65f + surroundPercent * 0.35f) * 10f)
                .roundToInt()
                .coerceIn(0, 1000)
                .toShort()
            if (virt.strengthSupported) {
                virt.setStrength(strength)
            }
            virt.enabled = enabled && strength > 0
            virtualizer = virt
        }
    }

    fun update(virtualizerPercent: Int, surroundPercent: Int, enabled: Boolean) {
        runCatching {
            virtualizer?.let { virt ->
                val strength = ((virtualizerPercent * 0.65f + surroundPercent * 0.35f) * 10f)
                    .roundToInt()
                    .coerceIn(0, 1000)
                    .toShort()
                if (virt.strengthSupported) virt.setStrength(strength)
                virt.enabled = enabled && strength > 0
            }
        }
    }

    fun release() {
        runCatching { virtualizer?.release() }
        virtualizer = null
    }
}
