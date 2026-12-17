package com.aethereq.app.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp

@Composable
fun EqCurveCanvas(
    responseDb: List<Float>,
    spectrumBars: FloatArray,
    isLiveSignal: Boolean,
    enabled: Boolean,
    modifier: Modifier = Modifier
) {
    val accent = MaterialTheme.colorScheme.primary
    val gridColor = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.12f)

    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .height(180.dp)
    ) {
        val w = size.width
        val h = size.height
        val zeroY = h * 0.5f

        // 0 dB center line + +/-12 dB lines
        listOf(0.25f, 0.5f, 0.75f).forEach { frac ->
            drawLine(
                color = gridColor,
                start = Offset(0f, h * frac),
                end = Offset(w, h * frac),
                strokeWidth = if (frac == 0.5f) 2f else 1f
            )
        }

        // Real-time FFT spectrum bars (only drawn from real Visualizer signal)
        if (isLiveSignal && spectrumBars.isNotEmpty()) {
            val barW = w / spectrumBars.size
            spectrumBars.forEachIndexed { idx, mag ->
                val barH = mag.coerceIn(0f, 1f) * h * 0.85f
                drawRect(
                    color = accent.copy(alpha = 0.28f),
                    topLeft = Offset(idx * barW + 1f, h - barH),
                    size = androidx.compose.ui.geometry.Size((barW - 2f).coerceAtLeast(1f), barH)
                )
            }
        }

        // Frequency response curve
        if (responseDb.size >= 2) {
            val path = Path()
            responseDb.forEachIndexed { idx, db ->
                val x = (idx.toFloat() / (responseDb.size - 1)) * w
                val y = (zeroY - (db / 24f) * (h * 0.85f)).coerceIn(4f, h - 4f)
                if (idx == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
            drawPath(
                path = path,
                color = if (enabled) accent else gridColor,
                style = Stroke(width = 4f, cap = StrokeCap.Round)
            )
        }
    }
}
