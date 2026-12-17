package com.aethereq.app.domain.model

enum class BandMode(val count: Int) {
    BAND_5(5),
    BAND_10(10),
    BAND_15(15),
    BAND_31(31)
}

enum class ThemeMode {
    DARK,
    LIGHT,
    AMOLED
}

enum class OutputRouteType {
    SPEAKER,
    WIRED_HEADSET,
    BLUETOOTH_A2DP,
    USB_DAC,
    UNKNOWN
}

enum class CompatibilityStatus {
    SUPPORTED,
    PARTIALLY_SUPPORTED,
    REQUIRES_ROOT,
    REQUIRES_OEM_SUPPORT,
    UNSUPPORTED
}

enum class ProcessingMode {
    IDLE,
    ACTIVE_DYNAMICS_PROCESSING,
    ACTIVE_LEGACY_EFFECTS,
    ACTIVE_PLAYBACK_CAPTURE_DSP,
    ACTIVE_ROOT_HAL,
    ERROR_FALLBACK
}

data class EqBand(
    val frequencyHz: Float,
    val label: String,
    val gainDb: Float,
    val q: Float
)

data class EnhancementConfig(
    val bassBoostPercent: Int = 0,
    val deepBassPercent: Int = 0,
    val superBassPercent: Int = 0,
    val trebleBoostPercent: Int = 0,
    val virtualizerPercent: Int = 0,
    val stereoWidthPercent: Int = 100,
    val surroundPercent: Int = 0,
    val loudnessPercent: Int = 0,
    val vocalPercent: Int = 0,
    val clarityPercent: Int = 0,
    val compressorEnabled: Boolean = true,
    val compressorThresholdDb: Float = -14f,
    val compressorRatio: Float = 3.0f,
    val limiterEnabled: Boolean = true,
    val limiterCeilingDb: Float = -0.5f,
    val preampDb: Float = 0f,
    val balance: Float = 0f, // -1f (Left) .. +1f (Right)
    val volumePercent: Int = 85
)

data class EqPreset(
    val id: String,
    val name: String,
    val builtIn: Boolean,
    val bandMode: BandMode,
    val gainsDb: List<Float>,
    val enhancements: EnhancementConfig = EnhancementConfig()
)

data class AppAudioProfile(
    val packageName: String,
    val appName: String,
    val supportStatus: CompatibilityStatus,
    val assignedPresetId: String,
    val autoLoad: Boolean,
    val notes: String
)

data class AudioSessionInfo(
    val sessionId: Int,
    val packageName: String,
    val isActive: Boolean,
    val processingAttached: Boolean,
    val engineType: ProcessingMode
)

data class CompatibilityItem(
    val id: String,
    val title: String,
    val status: CompatibilityStatus,
    val detail: String,
    val requiresRoot: Boolean = false,
    val requiresOem: Boolean = false
)
