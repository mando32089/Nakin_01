package com.aethereq.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.aethereq.app.domain.model.AppAudioProfile
import com.aethereq.app.domain.model.CompatibilityItem
import com.aethereq.app.domain.model.ThemeMode

@Composable
fun AppProfilesScreen(
    profiles: List<AppAudioProfile>,
    onToggleAutoLoad: (AppAudioProfile) -> Unit
) {
    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        items(profiles, key = { it.packageName }) { profile ->
            Card {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(profile.appName, style = MaterialTheme.typography.titleSmall)
                        Text(
                            "${profile.supportStatus.name} · Preset: ${profile.assignedPresetId}",
                            style = MaterialTheme.typography.bodySmall
                        )
                        Text(profile.notes, style = MaterialTheme.typography.bodySmall)
                    }
                    Switch(
                        checked = profile.autoLoad,
                        onCheckedChange = { onToggleAutoLoad(profile.copy(autoLoad = it)) }
                    )
                }
            }
        }
    }
}

@Composable
fun CompatibilityScreen(items: List<CompatibilityItem>) {
    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        items(items, key = { it.id }) { item ->
            Card {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(item.title, style = MaterialTheme.typography.titleSmall)
                    Text("Status: ${item.status.name}", style = MaterialTheme.typography.labelMedium)
                    Text(item.detail, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}

@Composable
fun SettingsScreen(
    themeMode: ThemeMode,
    rootEnabled: Boolean,
    rootStatusNote: String,
    onThemeChange: (ThemeMode) -> Unit,
    onAccentChange: (Long) -> Unit,
    onToggleRoot: (Boolean) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Appearance", style = MaterialTheme.typography.titleMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            ThemeMode.entries.forEach { mode ->
                FilterChip(
                    selected = themeMode == mode,
                    onClick = { onThemeChange(mode) },
                    label = { Text(mode.name) }
                )
            }
        }

        Text("Accent Color", style = MaterialTheme.typography.titleMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(
                "Cyan" to 0xFF06B6D4L,
                "Amber" to 0xFFF59E0BL,
                "Cobalt" to 0xFF2563EBL,
                "Emerald" to 0xFF10B981L
            ).forEach { (label, hex) ->
                OutlinedButton(onClick = { onAccentChange(hex) }) {
                    Text(label)
                }
            }
        }

        Card {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Optional Root Audio Module", style = MaterialTheme.typography.titleSmall)
                    Text(rootStatusNote, style = MaterialTheme.typography.bodySmall)
                }
                Switch(checked = rootEnabled, onCheckedChange = onToggleRoot)
            }
        }
    }
}
