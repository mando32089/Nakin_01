package com.aethereq.app.settings

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.ThemeMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.aetherDataStore by preferencesDataStore(name = "aethereq_prefs")

class SettingsDataStore(private val context: Context) {

    private object Keys {
        val EQ_ENABLED = booleanPreferencesKey("eq_enabled")
        val BAND_MODE = intPreferencesKey("band_mode")
        val GAINS_CSV = stringPreferencesKey("gains_csv")
        val PRESET_ID = stringPreferencesKey("preset_id")
        val CUSTOM_PRESETS_JSON = stringPreferencesKey("custom_presets_json")
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val ACCENT_HEX = longPreferencesKey("accent_hex")
        val ROOT_ENABLED = booleanPreferencesKey("root_enabled")
        val AUTO_START = booleanPreferencesKey("auto_start")
    }

    val eqEnabled: Flow<Boolean> = context.aetherDataStore.data.map { it[Keys.EQ_ENABLED] ?: true }
    val bandMode: Flow<BandMode> = context.aetherDataStore.data.map { prefs ->
        val count = prefs[Keys.BAND_MODE] ?: 10
        BandMode.entries.firstOrNull { it.count == count } ?: BandMode.BAND_10
    }
    val gainsCsv: Flow<List<Float>> = context.aetherDataStore.data.map { prefs ->
        prefs[Keys.GAINS_CSV]?.split(",")?.mapNotNull { it.toFloatOrNull() }
            ?: List(10) { 0f }
    }
    val activePresetId: Flow<String> = context.aetherDataStore.data.map { it[Keys.PRESET_ID] ?: "normal" }
    val customPresetsJson: Flow<String> = context.aetherDataStore.data.map { it[Keys.CUSTOM_PRESETS_JSON] ?: "[]" }
    val themeMode: Flow<ThemeMode> = context.aetherDataStore.data.map { prefs ->
        runCatching { ThemeMode.valueOf(prefs[Keys.THEME_MODE] ?: "DARK") }.getOrDefault(ThemeMode.DARK)
    }
    val accentHex: Flow<Long> = context.aetherDataStore.data.map { it[Keys.ACCENT_HEX] ?: 0xFF06B6D4L }
    val rootEnabled: Flow<Boolean> = context.aetherDataStore.data.map { it[Keys.ROOT_ENABLED] ?: false }

    suspend fun setEqEnabled(enabled: Boolean) {
        context.aetherDataStore.edit { it[Keys.EQ_ENABLED] = enabled }
    }

    suspend fun setBandMode(mode: BandMode) {
        context.aetherDataStore.edit { it[Keys.BAND_MODE] = mode.count }
    }

    suspend fun setGains(gains: List<Float>) {
        context.aetherDataStore.edit { it[Keys.GAINS_CSV] = gains.joinToString(",") }
    }

    suspend fun setPresetId(id: String) {
        context.aetherDataStore.edit { it[Keys.PRESET_ID] = id }
    }

    suspend fun setCustomPresetsJson(json: String) {
        context.aetherDataStore.edit { it[Keys.CUSTOM_PRESETS_JSON] = json }
    }

    suspend fun setThemeMode(mode: ThemeMode) {
        context.aetherDataStore.edit { it[Keys.THEME_MODE] = mode.name }
    }

    suspend fun setAccentHex(hex: Long) {
        context.aetherDataStore.edit { it[Keys.ACCENT_HEX] = hex }
    }

    suspend fun setRootEnabled(enabled: Boolean) {
        context.aetherDataStore.edit { it[Keys.ROOT_ENABLED] = enabled }
    }
}
