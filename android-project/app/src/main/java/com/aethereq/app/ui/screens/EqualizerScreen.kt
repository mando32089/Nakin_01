package com.aethereq.app.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.EqPreset
import com.aethereq.app.presentation.EqUiState
import com.aethereq.app.ui.components.EqCurveCanvas

@Composable
fun EqualizerScreen(
    state: EqUiState,
    onToggleEq: (Boolean) -> Unit,
    onBandModeChange: (BandMode) -> Unit,
    onBandGainChange: (Int, Float) -> Unit,
    onSelectPreset: (EqPreset) -> Unit,
    onBassChange: (Int) -> Unit,
    onVirtualizerChange: (Int) -> Unit,
    onTrebleChange: (Int) -> Unit,
    onPreampChange: (Float) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Power + Engine Status Header
        Card {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("AetherEQ Engine", style = MaterialTheme.typography.titleMedium)
                    Text(
                        text = "${state.processingMode.name} · ${state.outputRoute.name}",
                        style = MaterialTheme.typography.bodySmall
                    )
                }
                Switch(checked = state.eqEnabled, onCheckedChange = onToggleEq)
            }
        }

        // Band Count Selector (5 / 10 / 15 / 31)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            BandMode.entries.forEach { mode ->
                FilterChip(
                    selected = state.bandMode == mode,
                    onClick = { onBandModeChange(mode) },
                    label = { Text("${mode.count} Band") }
                )
            }
        }

        // Real-time Curve + Visualizer Canvas
        Card {
            Column(modifier = Modifier.padding(12.dp)) {
                Text(
                    text = if (state.isLiveSignal) "Live Audio Signal (${state.rmsDb.toInt()} dBFS)" else "Idle — Waiting for Audio Session",
                    style = MaterialTheme.typography.labelMedium
                )
                Spacer(Modifier.height(8.dp))
                EqCurveCanvas(
                    responseDb = state.responseCurveDb,
                    spectrumBars = state.spectrumBars,
                    isLiveSignal = state.isLiveSignal,
                    enabled = state.eqEnabled
                )
            }
        }

        // Horizontal Scrollable Frequency Band Sliders
        Card {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState())
                    .padding(12.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                state.bands.forEachIndexed { idx, band ->
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.width(62.dp)
                    ) {
                        Text(String.format("%+.1f", band.gainDb), style = MaterialTheme.typography.labelSmall)
                        Slider(
                            value = band.gainDb,
                            onValueChange = { onBandGainChange(idx, it) },
                            valueRange = -15f..15f,
                            modifier = Modifier.width(60.dp)
                        )
                        Text("${band.label}Hz", style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
        }

        // Presets
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            state.allPresets.forEach { preset ->
                FilterChip(
                    selected = state.activePresetId == preset.id,
                    onClick = { onSelectPreset(preset) },
                    label = { Text(preset.name) }
                )
            }
        }

        // Enhancements: Preamp, Bass Boost, Virtualizer, Treble
        Card {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Audio Enhancement Rack", style = MaterialTheme.typography.titleSmall)
                Text("Preamp: ${String.format("%+.1f dB", state.enhancements.preampDb)}")
                Slider(
                    value = state.enhancements.preampDb,
                    onValueChange = onPreampChange,
                    valueRange = -12f..12f
                )
                Text("Bass Boost: ${state.enhancements.bassBoostPercent}%")
                Slider(
                    value = state.enhancements.bassBoostPercent.toFloat(),
                    onValueChange = { onBassChange(it.toInt()) },
                    valueRange = 0f..100f
                )
                Text("Virtualizer: ${state.enhancements.virtualizerPercent}%")
                Slider(
                    value = state.enhancements.virtualizerPercent.toFloat(),
                    onValueChange = { onVirtualizerChange(it.toInt()) },
                    valueRange = 0f..100f
                )
                Text("Treble Boost: ${state.enhancements.trebleBoostPercent}%")
                Slider(
                    value = state.enhancements.trebleBoostPercent.toFloat(),
                    onValueChange = { onTrebleChange(it.toInt()) },
                    valueRange = 0f..100f
                )
            }
        }
    }
}
