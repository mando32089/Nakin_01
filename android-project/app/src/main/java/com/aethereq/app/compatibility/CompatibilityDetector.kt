package com.aethereq.app.compatibility

import android.content.Context
import android.media.audiofx.AudioEffect
import android.os.Build
import android.os.PowerManager
import com.aethereq.app.domain.model.CompatibilityItem
import com.aethereq.app.domain.model.CompatibilityStatus
import com.aethereq.app.engine.SystemAudioIntegration
import com.aethereq.app.root.RootManager
import java.util.UUID

object CompatibilityDetector {

    private val UUID_DYNAMICS_PROCESSING = UUID.fromString("7261676f-6d75-7369-6364-28e2fd3ac39e")
    private val UUID_EQUALIZER = UUID.fromString("0bed4300-ddd6-11db-8f34-0002a5d5c51b")
    private val UUID_BASS_BOOST = UUID.fromString("0634f220-ddd4-11db-a0fc-0002a5d5c51b")
    private val UUID_VIRTUALIZER = UUID.fromString("37cc2c00-dddd-11db-8577-0002a5d5c51b")

    fun runDiagnostics(context: Context): List<CompatibilityItem> {
        val effects = runCatching { AudioEffect.queryEffects()?.toList().orEmpty() }.getOrDefault(emptyList())
        val hasDp = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P &&
            effects.any { it.type == UUID_DYNAMICS_PROCESSING }
        val hasEq = effects.any { it.type == UUID_EQUALIZER }
        val hasBass = effects.any { it.type == UUID_BASS_BOOST }
        val hasVirt = effects.any { it.type == UUID_VIRTUALIZER }

        val sysCaps = SystemAudioIntegration.probeCapabilities()
        val rootStatus = RootManager.probeRootAvailability(requestSuperuser = false)

        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        val batteryIgnored = pm.isIgnoringBatteryOptimizations(context.packageName)

        return listOf(
            CompatibilityItem(
                id = "dynamics_processing",
                title = "DynamicsProcessing (5–31 Band EQ & Limiter)",
                status = if (hasDp) CompatibilityStatus.SUPPORTED else CompatibilityStatus.PARTIALLY_SUPPORTED,
                detail = if (hasDp) "Native API 28+ multi-band DSP available." else "Fallback to 5-band Equalizer API."
            ),
            CompatibilityItem(
                id = "equalizer_api",
                title = "AudioEffect Equalizer",
                status = if (hasEq) CompatibilityStatus.SUPPORTED else CompatibilityStatus.UNSUPPORTED,
                detail = if (hasEq) "Standard AudioEffect Equalizer descriptor found." else "No Equalizer descriptor reported by Audio HAL."
            ),
            CompatibilityItem(
                id = "bass_boost",
                title = "BassBoost & Virtualizer",
                status = if (hasBass && hasVirt) CompatibilityStatus.SUPPORTED else CompatibilityStatus.PARTIALLY_SUPPORTED,
                detail = "BassBoost=$hasBass, Virtualizer=$hasVirt on ${sysCaps.oemName}."
            ),
            CompatibilityItem(
                id = "session_zero",
                title = "Global Session 0 Mix",
                status = if (sysCaps.globalSessionZeroUsable) CompatibilityStatus.PARTIALLY_SUPPORTED else CompatibilityStatus.REQUIRES_OEM_SUPPORT,
                detail = sysCaps.notes,
                requiresOem = true
            ),
            CompatibilityItem(
                id = "battery_lifecycle",
                title = "Background / ColorOS Battery Policy",
                status = if (batteryIgnored) CompatibilityStatus.SUPPORTED else CompatibilityStatus.PARTIALLY_SUPPORTED,
                detail = if (batteryIgnored) {
                    "Battery optimization ignored; Foreground Service persists reliably."
                } else {
                    "Disable battery optimization / enable 'Allow background activity' in ColorOS settings."
                }
            ),
            CompatibilityItem(
                id = "root_hal",
                title = "Root Audio HAL Module",
                status = CompatibilityStatus.REQUIRES_ROOT,
                detail = rootStatus.compatibilityNotes,
                requiresRoot = true
            )
        )
    }
}
