package com.aethereq.app.engine

import android.os.Build

data class SystemIntegrationCapabilities(
    val globalSessionZeroUsable: Boolean,
    val oemName: String,
    val colorOsDetected: Boolean,
    val notes: String
)

object SystemAudioIntegration {

    fun probeCapabilities(): SystemIntegrationCapabilities {
        val manufacturer = Build.MANUFACTURER.orEmpty()
        val brand = Build.BRAND.orEmpty()
        val isOppoFamily = manufacturer.equals("OPPO", ignoreCase = true) ||
            brand.equals("OPPO", ignoreCase = true) ||
            brand.equals("realme", ignoreCase = true) ||
            brand.equals("OnePlus", ignoreCase = true)

        val colorOsVersion = readSystemProperty("ro.build.version.oplusrom")
            .ifEmpty { readSystemProperty("ro.build.version.opporom") }

        val isColorOs = colorOsVersion.isNotEmpty() || isOppoFamily
        // Android 9+ restricted global session 0 attachment on most OEM AudioFlinger policies.
        val sessionZeroLikelyRestricted = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P

        return SystemIntegrationCapabilities(
            globalSessionZeroUsable = !sessionZeroLikelyRestricted,
            oemName = "$manufacturer ${Build.MODEL}".trim(),
            colorOsDetected = isColorOs,
            notes = if (isColorOs) {
                "ColorOS / Oplus audio stack detected ($colorOsVersion). Session 0 global mix is restricted; per-session AudioEffect binding is used."
            } else {
                "Standard AOSP AudioFlinger policy. Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})."
            }
        )
    }

    private fun readSystemProperty(prop: String): String = runCatching {
        val proc = Runtime.getRuntime().exec(arrayOf("getprop", prop))
        proc.inputStream.bufferedReader().readText().trim()
    }.getOrDefault("")
}
