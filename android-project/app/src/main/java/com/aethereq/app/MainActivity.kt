package com.aethereq.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.Equalizer
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import com.aethereq.app.presentation.MainViewModel
import com.aethereq.app.service.EqForegroundService
import com.aethereq.app.ui.screens.AppProfilesScreen
import com.aethereq.app.ui.screens.CompatibilityScreen
import com.aethereq.app.ui.screens.EqualizerScreen
import com.aethereq.app.ui.screens.SettingsScreen
import com.aethereq.app.ui.theme.AetherEqTheme

class MainActivity : ComponentActivity() {

    private val viewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        ContextCompat.startForegroundService(
            this,
            Intent(this, EqForegroundService::class.java)
        )

        setContent {
            val state by viewModel.uiState.collectAsState()
            var selectedTab by remember { mutableIntStateOf(0) }

            AetherEqTheme(
                themeMode = state.themeMode,
                accentHex = state.accentHex
            ) {
                Scaffold(
                    bottomBar = {
                        NavigationBar {
                            NavigationBarItem(
                                selected = selectedTab == 0,
                                onClick = { selectedTab = 0 },
                                icon = { Icon(Icons.Default.Equalizer, contentDescription = "Equalizer") },
                                label = { Text("EQ") }
                            )
                            NavigationBarItem(
                                selected = selectedTab == 1,
                                onClick = { selectedTab = 1 },
                                icon = { Icon(Icons.Default.Apps, contentDescription = "Apps") },
                                label = { Text("Apps") }
                            )
                            NavigationBarItem(
                                selected = selectedTab == 2,
                                onClick = { selectedTab = 2 },
                                icon = { Icon(Icons.Default.VerifiedUser, contentDescription = "Compatibility") },
                                label = { Text("Compat") }
                            )
                            NavigationBarItem(
                                selected = selectedTab == 3,
                                onClick = { selectedTab = 3 },
                                icon = { Icon(Icons.Default.Settings, contentDescription = "Settings") },
                                label = { Text("Settings") }
                            )
                        }
                    }
                ) { padding ->
                    Box(modifier = Modifier.padding(padding)) {
                        when (selectedTab) {
                            0 -> EqualizerScreen(
                                state = state,
                                onToggleEq = viewModel::toggleEq,
                                onBandModeChange = viewModel::changeBandMode,
                                onBandGainChange = viewModel::updateBandGain,
                                onSelectPreset = viewModel::selectPreset,
                                onBassChange = { v ->
                                    viewModel.updateEnhancements(state.enhancements.copy(bassBoostPercent = v))
                                },
                                onVirtualizerChange = { v ->
                                    viewModel.updateEnhancements(state.enhancements.copy(virtualizerPercent = v))
                                },
                                onTrebleChange = { v ->
                                    viewModel.updateEnhancements(state.enhancements.copy(trebleBoostPercent = v))
                                },
                                onPreampChange = { v ->
                                    viewModel.updateEnhancements(state.enhancements.copy(preampDb = v))
                                }
                            )
                            1 -> AppProfilesScreen(
                                profiles = state.appProfiles,
                                onToggleAutoLoad = viewModel::updateAppProfile
                            )
                            2 -> CompatibilityScreen(items = state.compatibilityItems)
                            3 -> SettingsScreen(
                                themeMode = state.themeMode,
                                rootEnabled = state.rootEnabled,
                                rootStatusNote = state.rootStatusNote,
                                onThemeChange = viewModel::setThemeMode,
                                onAccentChange = viewModel::setAccentHex,
                                onToggleRoot = viewModel::toggleRootModule
                            )
                        }
                    }
                }
            }
        }
    }
}
