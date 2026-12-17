package com.aethereq.app.root

import java.io.File

data class RootStatus(
    val suBinaryFound: Boolean,
    val superuserGranted: Boolean,
    val magiskDetected: Boolean,
    val audioEffectsXmlWritable: Boolean,
    val compatibilityNotes: String
)

/**
 * Isolated optional Root verification utility.
 * NEVER modifies /system or vendor partitions without explicit user authorization.
 */
object RootManager {

    private val suPaths = listOf(
        "/system/bin/su",
        "/system/xbin/su",
        "/sbin/su",
        "/su/bin/su",
        "/data/adb/ksu/bin/su",
        "/data/adb/magisk/magisk"
    )

    fun probeRootAvailability(requestSuperuser: Boolean = false): RootStatus {
        val binaryFound = suPaths.any { File(it).exists() }
        val magiskFound = File("/data/adb/magisk").exists() || File("/data/adb/modules").exists()

        var granted = false
        if (binaryFound && requestSuperuser) {
            granted = runCatching {
                val proc = Runtime.getRuntime().exec(arrayOf("su", "-c", "id"))
                val out = proc.inputStream.bufferedReader().readText()
                proc.waitFor() == 0 && out.contains("uid=0")
            }.getOrDefault(false)
        }

        val effectsConfigExists = File("/vendor/etc/audio_effects.xml").exists() ||
            File("/system/etc/audio_effects.conf").exists()

        val note = when {
            !binaryFound -> "Device is not rooted. Standard non-root AudioEffect mode active."
            !granted -> "Root binary detected; superuser access has not been requested or granted."
            else -> "Root verified. System-wide processing still depends on ROM Audio HAL and disabling offload."
        }

        return RootStatus(
            suBinaryFound = binaryFound,
            superuserGranted = granted,
            magiskDetected = magiskFound,
            audioEffectsXmlWritable = effectsConfigExists && granted,
            compatibilityNotes = note
        )
    }
}
