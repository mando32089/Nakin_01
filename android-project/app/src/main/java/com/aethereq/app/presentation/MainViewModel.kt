package com.aethereq.app.presentation

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.aethereq.app.AetherEqApplication
import com.aethereq.app.audio.AudioOutputRouter
import com.aethereq.app.compatibility.CompatibilityDetector
import com.aethereq.app.domain.model.AppAudioProfile
import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.EnhancementConfig
import com.aethereq.app.domain.model.EqBand
import com.aethereq.app.domain.model.EqPreset
import com.aethereq.app.domain.model.ThemeMode
import com.aethereq.app.engine.HybridAudioEngine
import com.aethereq.app.presets.PresetManager
import com.aethereq.app.root.RootAudioIntegration
import com.aethereq.app.utils.FrequencyUtils
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val repo = (application as AetherEqApplication).repository
    private val rootIntegration = RootAudioIntegration()
    private val engine = HybridAudioEngine(application, rootIntegration)
    private val outputRouter = AudioOutputRouter(application)
    private val responseGrid = FrequencyUtils.buildLogGrid(96)

    private val _uiState = MutableStateFlow(
        EqUiState(
            compatibilityItems = CompatibilityDetector.runDiagnostics(application)
        )
    )
    val uiState: StateFlow<EqUiState> = _uiState.asStateFlow()

    init {
        outputRouter.startMonitoring()

        viewModelScope.launch {
            combine(
                repo.eqEnabled,
                repo.bandMode,
                repo.currentGains,
                repo.activePresetId,
                repo.customPresets
            ) { enabled, mode, gains, presetId, custom ->
                val freqs = FrequencyUtils.frequenciesFor(mode)
                val q = FrequencyUtils.qFactorFor(mode)
                val normalizedGains = List(freqs.size) { i -> gains.getOrElse(i) { 0f } }
                val bands = freqs.mapIndexed { idx, f ->
                    EqBand(f, FrequencyUtils.formatHz(f), normalizedGains[idx], q)
                }
                val enhancements = _uiState.value.enhancements
                engine.applySettings(enabled, mode, normalizedGains, enhancements)
                val curve = engine.computeCurveDb(responseGrid).toList()

                _uiState.value.copy(
                    eqEnabled = enabled,
                    bandMode = mode,
                    bands = bands,
                    responseCurveDb = curve,
                    activePresetId = presetId,
                    allPresets = PresetManager.builtInPresets + custom
                )
            }.collect { next ->
                _uiState.value = next
            }
        }

        viewModelScope.launch {
            combine(
                repo.enhancements,
                repo.appProfiles,
                repo.themeMode,
                repo.accentHex,
                outputRouter.currentRoute
            ) { enh, profiles, theme, accent, route ->
                _uiState.value.copy(
                    enhancements = enh,
                    appProfiles = profiles,
                    themeMode = theme,
                    accentHex = accent,
                    outputRoute = route
                )
            }.collect { next ->
                _uiState.value = next
                engine.applySettings(
                    next.eqEnabled,
                    next.bandMode,
                    next.bands.map { it.gainDb },
                    next.enhancements
                )
            }
        }

        viewModelScope.launch {
            engine.visualizerBridge.frame.collect { frame ->
                _uiState.update {
                    it.copy(
                        isLiveSignal = frame.isLiveAudioSignal,
                        spectrumBars = frame.spectrumMagnitudes.copyOfRange(0, 32),
                        rmsDb = frame.rmsDb
                    )
                }
            }
        }

        viewModelScope.launch {
            engine.processingMode.collect { mode ->
                _uiState.update { it.copy(processingMode = mode) }
            }
        }
    }

    fun toggleEq(enabled: Boolean) {
        viewModelScope.launch { repo.setEqEnabled(enabled) }
    }

    fun changeBandMode(newMode: BandMode) {
        viewModelScope.launch {
            val oldFreqs = FrequencyUtils.frequenciesFor(_uiState.value.bandMode)
            val oldGains = _uiState.value.bands.map { it.gainDb }
            val resampled = FrequencyUtils.resampleGainsLog(
                oldGains,
                oldFreqs,
                FrequencyUtils.frequenciesFor(newMode)
            )
            repo.setBandMode(newMode)
            repo.setGains(resampled)
        }
    }

    fun updateBandGain(index: Int, gainDb: Float) {
        viewModelScope.launch {
            val updated = _uiState.value.bands.mapIndexed { idx, band ->
                if (idx == index) gainDb.coerceIn(-15f, 15f) else band.gainDb
            }
            repo.setGains(updated)
            repo.setActivePreset("custom")
        }
    }

    fun selectPreset(preset: EqPreset) {
        viewModelScope.launch {
            val mappedGains = PresetManager.mapGainsToBandMode(preset, _uiState.value.bandMode)
            repo.setActivePreset(preset.id)
            repo.setGains(mappedGains)
            repo.setEnhancements(preset.enhancements)
        }
    }

    fun saveCustomPreset(name: String) {
        viewModelScope.launch {
            val preset = EqPreset(
                id = "custom-${System.currentTimeMillis()}",
                name = name.trim(),
                builtIn = false,
                bandMode = _uiState.value.bandMode,
                gainsDb = _uiState.value.bands.map { it.gainDb },
                enhancements = _uiState.value.enhancements
            )
            repo.saveCustomPreset(preset)
            repo.setActivePreset(preset.id)
        }
    }

    fun deleteCustomPreset(presetId: String) {
        viewModelScope.launch { repo.deleteCustomPreset(presetId) }
    }

    fun updateEnhancements(config: EnhancementConfig) {
        viewModelScope.launch { repo.setEnhancements(config) }
    }

    fun updateAppProfile(profile: AppAudioProfile) {
        viewModelScope.launch { repo.updateAppProfile(profile) }
    }

    fun setThemeMode(mode: ThemeMode) {
        viewModelScope.launch { repo.setThemeMode(mode) }
    }

    fun setAccentHex(argb: Long) {
        viewModelScope.launch { repo.setAccentHex(argb) }
    }

    fun toggleRootModule(enable: Boolean) {
        viewModelScope.launch {
            if (enable) {
                val status = rootIntegration.enableWithUserConsent()
                repo.setRootModuleEnabled(status.superuserGranted)
                _uiState.update {
                    it.copy(
                        rootEnabled = status.superuserGranted,
                        rootStatusNote = status.compatibilityNotes
                    )
                }
            } else {
                rootIntegration.disable()
                repo.setRootModuleEnabled(false)
                _uiState.update {
                    it.copy(rootEnabled = false, rootStatusNote = "Root module disabled")
                }
            }
        }
    }

    override fun onCleared() {
        outputRouter.stopMonitoring()
        engine.release()
        super.onCleared()
    }
}
