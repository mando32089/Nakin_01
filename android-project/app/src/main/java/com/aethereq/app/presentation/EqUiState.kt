package com.aethereq.app.presentation

import com.aethereq.app.domain.model.AppAudioProfile
import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.CompatibilityItem
import com.aethereq.app.domain.model.EnhancementConfig
import com.aethereq.app.domain.model.EqBand
import com.aethereq.app.domain.model.EqPreset
import com.aethereq.app.domain.model.OutputRouteType
import com.aethereq.app.domain.model.ProcessingMode
import com.aethereq.app.domain.model.ThemeMode

data class EqUiState(
    val eqEnabled: Boolean = true,
    val bandMode: BandMode = BandMode.BAND_10,
    val bands: List<EqBand> = emptyList(),
    val responseCurveDb: List<Float> = emptyList(),
    val activePresetId: String = "normal",
    val allPresets: List<EqPreset> = emptyList(),
    val enhancements: EnhancementConfig = EnhancementConfig(),
    val processingMode: ProcessingMode = ProcessingMode.IDLE,
    val attachedSessionId: Int? = null,
    val outputRoute: OutputRouteType = OutputRouteType.SPEAKER,
    val appProfiles: List<AppAudioProfile> = emptyList(),
    val compatibilityItems: List<CompatibilityItem> = emptyList(),
    val themeMode: ThemeMode = ThemeMode.DARK,
    val accentHex: Long = 0xFF06B6D4L,
    val rootEnabled: Boolean = false,
    val rootStatusNote: String = "Root module disabled",
    val isLiveSignal: Boolean = false,
    val spectrumBars: FloatArray = FloatArray(32),
    val rmsDb: Float = -60f
)
