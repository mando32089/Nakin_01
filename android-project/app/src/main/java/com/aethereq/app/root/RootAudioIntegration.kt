package com.aethereq.app.root

class RootAudioIntegration {

    private var moduleEnabledByUser: Boolean = false
    private var rootVerified: Boolean = false

    fun enableWithUserConsent(): RootStatus {
        val status = RootManager.probeRootAvailability(requestSuperuser = true)
        rootVerified = status.superuserGranted
        moduleEnabledByUser = status.superuserGranted
        return status
    }

    fun disable() {
        moduleEnabledByUser = false
    }

    fun isRootProcessingActive(): Boolean = moduleEnabledByUser && rootVerified

    /**
     * Generates a safe Magisk systemless module descriptor rather than mutating /system.
     */
    fun buildSystemlessModuleGuidance(): String = """
        # AetherEQ Systemless Audio HAL Module (Optional)
        # Target: /data/adb/modules/aethereq_hal/
        # Never flashes or modifies /system directly without user consent.
        # Note: On ColorOS 15 / Qualcomm or MediaTek offload devices,
        # vendor.audio.offload.disable=true may be required for global DSP.
    """.trimIndent()
}
