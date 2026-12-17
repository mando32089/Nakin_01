package com.aethereq.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.aethereq.app.domain.model.ThemeMode

@Composable
fun AetherEqTheme(
    themeMode: ThemeMode,
    accentHex: Long,
    content: @Composable () -> Unit
) {
    val accent = Color(accentHex)
    val colorScheme = when (themeMode) {
        ThemeMode.AMOLED -> darkColorScheme(
            primary = accent,
            background = Color(0xFF000000),
            surface = Color(0xFF090B0F),
            surfaceVariant = Color(0xFF12161E),
            onBackground = Color(0xFFF1F5F9),
            onSurface = Color(0xFFF1F5F9)
        )
        ThemeMode.DARK -> darkColorScheme(
            primary = accent,
            background = Color(0xFF0B0E14),
            surface = Color(0xFF121722),
            surfaceVariant = Color(0xFF1A2130),
            onBackground = Color(0xFFF1F5F9),
            onSurface = Color(0xFFF1F5F9)
        )
        ThemeMode.LIGHT -> lightColorScheme(
            primary = accent,
            background = Color(0xFFF8FAFC),
            surface = Color(0xFFFFFFFF),
            surfaceVariant = Color(0xFFE2E8F0),
            onBackground = Color(0xFF0F172A),
            onSurface = Color(0xFF0F172A)
        )
    }

    MaterialTheme(
        colorScheme = colorScheme,
        content = content
    )
}
