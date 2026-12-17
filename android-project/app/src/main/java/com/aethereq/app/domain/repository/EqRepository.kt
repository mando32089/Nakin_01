package com.aethereq.app.domain.repository

import com.aethereq.app.domain.model.AppAudioProfile
import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.EnhancementConfig
import com.aethereq.app.domain.model.EqPreset
import com.aethereq.app.domain.model.ThemeMode
import kotlinx.coroutines.flow.Flow

interface EqRepository {
    val eqEnabled: Flow<Boolean>
    val bandMode: Flow<BandMode>
    val currentGains: Flow<List<Float>>
    val activePresetId: Flow<String>
    val customPresets: Flow<List<EqPreset>>
    val enhancements: Flow<EnhancementConfig>
    val appProfiles: Flow<List<AppAudioProfile>>
    val themeMode: Flow<ThemeMode>
    val accentHex: Flow<Long>
    val rootModuleEnabled: Flow<Boolean>

    suspend fun setEqEnabled(enabled: Boolean)
    suspend fun setBandMode(mode: BandMode)
    suspend fun setGains(gains: List<Float>)
    suspend fun setActivePreset(presetId: String)
    suspend fun saveCustomPreset(preset: EqPreset)
    suspend fun deleteCustomPreset(presetId: String)
    suspend fun setEnhancements(config: EnhancementConfig)
    suspend fun updateAppProfile(profile: AppAudioProfile)
    suspend fun setThemeMode(mode: ThemeMode)
    suspend fun setAccentHex(argb: Long)
    suspend fun setRootModuleEnabled(enabled: Boolean)
}
