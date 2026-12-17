package com.aethereq.app.data.repository

import com.aethereq.app.domain.model.AppAudioProfile
import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.CompatibilityStatus
import com.aethereq.app.domain.model.EnhancementConfig
import com.aethereq.app.domain.model.EqPreset
import com.aethereq.app.domain.model.ThemeMode
import com.aethereq.app.domain.repository.EqRepository
import com.aethereq.app.presets.PresetManager
import com.aethereq.app.settings.SettingsDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.json.JSONArray
import org.json.JSONObject

class EqRepositoryImpl(
    private val dataStore: SettingsDataStore
) : EqRepository {

    private val enhancementsFlow = MutableStateFlow(EnhancementConfig())
    private val profilesFlow = MutableStateFlow(defaultAppProfiles())

    override val eqEnabled: Flow<Boolean> = dataStore.eqEnabled
    override val bandMode: Flow<BandMode> = dataStore.bandMode
    override val currentGains: Flow<List<Float>> = dataStore.gainsCsv
    override val activePresetId: Flow<String> = dataStore.activePresetId
    override val enhancements: Flow<EnhancementConfig> = enhancementsFlow
    override val appProfiles: Flow<List<AppAudioProfile>> = profilesFlow
    override val themeMode: Flow<ThemeMode> = dataStore.themeMode
    override val accentHex: Flow<Long> = dataStore.accentHex
    override val rootModuleEnabled: Flow<Boolean> = dataStore.rootEnabled

    override val customPresets: Flow<List<EqPreset>> = dataStore.customPresetsJson.map { raw ->
        parsePresetsArray(raw)
    }

    override suspend fun setEqEnabled(enabled: Boolean) = dataStore.setEqEnabled(enabled)
    override suspend fun setBandMode(mode: BandMode) = dataStore.setBandMode(mode)
    override suspend fun setGains(gains: List<Float>) = dataStore.setGains(gains)
    override suspend fun setActivePreset(presetId: String) = dataStore.setPresetId(presetId)

    override suspend fun saveCustomPreset(preset: EqPreset) {
        val existing = customPresets.first().filterNot { it.id == preset.id }
        val updated = existing + preset.copy(builtIn = false)
        dataStore.setCustomPresetsJson(encodePresetsArray(updated))
    }

    override suspend fun deleteCustomPreset(presetId: String) {
        val updated = customPresets.first().filterNot { it.id == presetId }
        dataStore.setCustomPresetsJson(encodePresetsArray(updated))
    }

    override suspend fun setEnhancements(config: EnhancementConfig) {
        enhancementsFlow.value = config
    }

    override suspend fun updateAppProfile(profile: AppAudioProfile) {
        profilesFlow.value = profilesFlow.value.map {
            if (it.packageName == profile.packageName) profile else it
        }
    }

    override suspend fun setThemeMode(mode: ThemeMode) = dataStore.setThemeMode(mode)
    override suspend fun setAccentHex(argb: Long) = dataStore.setAccentHex(argb)
    override suspend fun setRootModuleEnabled(enabled: Boolean) = dataStore.setRootModuleEnabled(enabled)

    private fun parsePresetsArray(raw: String): List<EqPreset> = runCatching {
        val arr = JSONArray(raw)
        List(arr.length()) { i ->
            val obj = arr.getJSONObject(i)
            val parsed = PresetManager.importFromJson(obj.toString()).getOrThrow()
            parsed.copy(id = obj.optString("id", parsed.id))
        }
    }.getOrDefault(emptyList())

    private fun encodePresetsArray(list: List<EqPreset>): String {
        val arr = JSONArray()
        list.forEach { preset ->
            val obj = JSONObject(PresetManager.exportToJson(preset))
            obj.put("id", preset.id)
            arr.put(obj)
        }
        return arr.toString()
    }

    companion object {
        fun defaultAppProfiles(): List<AppAudioProfile> = listOf(
            AppAudioProfile("com.google.android.youtube", "YouTube", CompatibilityStatus.SUPPORTED, "vocal", true, "AudioSession binding via ExoPlayer"),
            AppAudioProfile("com.google.android.apps.youtube.music", "YouTube Music", CompatibilityStatus.SUPPORTED, "rock", true, "Full DynamicsProcessing support"),
            AppAudioProfile("com.spotify.music", "Spotify", CompatibilityStatus.SUPPORTED, "electronic", true, "Disable Spotify internal EQ to prevent double EQ"),
            AppAudioProfile("com.zhiliaoapp.musically", "TikTok", CompatibilityStatus.PARTIALLY_SUPPORTED, "bass-boost", true, "Short-lived feed sessions require active session monitor"),
            AppAudioProfile("com.facebook.katana", "Facebook", CompatibilityStatus.PARTIALLY_SUPPORTED, "normal", false, "Inline player sessions vary by build"),
            AppAudioProfile("com.instagram.android", "Instagram", CompatibilityStatus.PARTIALLY_SUPPORTED, "pop", false, "Reels rapidly cycle session IDs"),
            AppAudioProfile("com.garena.game.kgth", "ROV (Arena of Valor)", CompatibilityStatus.REQUIRES_ROOT, "gaming", false, "Low-latency FMOD/AAudio bypasses third-party AudioEffect without Root"),
            AppAudioProfile("com.tencent.ig", "PUBG Mobile", CompatibilityStatus.REQUIRES_ROOT, "gaming", false, "Wwise/AAudio FastMixer requires Root Audio HAL"),
            AppAudioProfile("com.mojang.minecraftpe", "Minecraft", CompatibilityStatus.PARTIALLY_SUPPORTED, "gaming", false, "AudioTrack path works on compatible ROMs"),
            AppAudioProfile("com.android.chrome", "Web Browsers", CompatibilityStatus.PARTIALLY_SUPPORTED, "movie", false, "HTML5 video supported; DRM Widevine blocked"),
            AppAudioProfile("org.videolan.vlc", "Music Players (VLC)", CompatibilityStatus.SUPPORTED, "jazz", true, "Standard AudioTrack with Effect intents"),
            AppAudioProfile("com.mxtech.videoplayer.ad", "Video Players (MX)", CompatibilityStatus.SUPPORTED, "movie", true, "Use SW/PCM audio mode instead of bitstream passthrough")
        )
    }
}
