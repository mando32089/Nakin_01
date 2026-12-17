package com.aethereq.app.presets

import com.aethereq.app.domain.model.BandMode
import com.aethereq.app.domain.model.EnhancementConfig
import com.aethereq.app.domain.model.EqPreset
import com.aethereq.app.utils.FrequencyUtils
import org.json.JSONArray
import org.json.JSONObject

object PresetManager {

    val builtInPresets: List<EqPreset> = listOf(
        EqPreset("normal", "Normal", true, BandMode.BAND_10, listOf(0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f)),
        EqPreset("rock", "Rock", true, BandMode.BAND_10, listOf(4.5f, 3.5f, 1.5f, -1f, -1.5f, 0.5f, 2.5f, 4f, 4.5f, 3.5f), EnhancementConfig(bassBoostPercent = 20, trebleBoostPercent = 25, clarityPercent = 20)),
        EqPreset("pop", "Pop", true, BandMode.BAND_10, listOf(-1f, 1.5f, 3.5f, 4f, 2f, -0.5f, -1f, 1.5f, 2.5f, 2f), EnhancementConfig(vocalPercent = 25, clarityPercent = 15)),
        EqPreset("classical", "Classical", true, BandMode.BAND_10, listOf(3f, 2.5f, 1.5f, 0.5f, -0.5f, -0.5f, 0.5f, 2f, 3f, 3.5f), EnhancementConfig(stereoWidthPercent = 118, clarityPercent = 20, virtualizerPercent = 15)),
        EqPreset("jazz", "Jazz", true, BandMode.BAND_10, listOf(2.5f, 1.5f, 0.5f, 1.5f, -1f, -1f, 1f, 2f, 3f, 2.5f), EnhancementConfig(stereoWidthPercent = 115, vocalPercent = 15)),
        EqPreset("electronic", "Electronic", true, BandMode.BAND_10, listOf(5.5f, 4.5f, 2f, -1.5f, -2f, 0.5f, 2f, 3.5f, 4.5f, 5f), EnhancementConfig(bassBoostPercent = 35, deepBassPercent = 25, trebleBoostPercent = 25, stereoWidthPercent = 125)),
        EqPreset("hip-hop", "Hip-Hop", true, BandMode.BAND_10, listOf(5.5f, 5f, 3f, 1f, -1f, -0.5f, 1.5f, 1f, 2.5f, 3f), EnhancementConfig(bassBoostPercent = 45, deepBassPercent = 35, vocalPercent = 15)),
        EqPreset("bass-boost", "Bass Boost", true, BandMode.BAND_10, listOf(6.5f, 5.5f, 4f, 1.5f, 0f, 0f, 0f, 0.5f, 1f, 1f), EnhancementConfig(bassBoostPercent = 60, deepBassPercent = 30)),
        EqPreset("deep-bass", "Deep Bass", true, BandMode.BAND_10, listOf(8f, 7f, 4.5f, 1f, -1f, -1f, 0f, 1f, 1.5f, 1.5f), EnhancementConfig(bassBoostPercent = 65, deepBassPercent = 75, superBassPercent = 55, preampDb = -2f)),
        EqPreset("vocal", "Vocal", true, BandMode.BAND_10, listOf(-2.5f, -2f, -1f, 1f, 3f, 4.5f, 4f, 2.5f, 1f, 0f), EnhancementConfig(vocalPercent = 55, clarityPercent = 30)),
        EqPreset("acoustic", "Acoustic", true, BandMode.BAND_10, listOf(3f, 2.5f, 1.5f, 0.5f, 1.5f, 1.5f, 2.5f, 3f, 2.5f, 2f), EnhancementConfig(clarityPercent = 25, stereoWidthPercent = 112)),
        EqPreset("dance", "Dance", true, BandMode.BAND_10, listOf(4.5f, 5.5f, 3f, 0f, -1f, 1f, 3f, 3.5f, 4f, 3f), EnhancementConfig(bassBoostPercent = 40, loudnessPercent = 25, stereoWidthPercent = 120)),
        EqPreset("movie", "Movie", true, BandMode.BAND_10, listOf(4f, 3.5f, 1.5f, 0f, 1.5f, 2.5f, 3f, 2f, 2.5f, 3f), EnhancementConfig(deepBassPercent = 35, virtualizerPercent = 55, surroundPercent = 60, vocalPercent = 35)),
        EqPreset("gaming", "Gaming", true, BandMode.BAND_10, listOf(3.5f, 2f, -1f, -1.5f, 0.5f, 2f, 4f, 5f, 4f, 2.5f), EnhancementConfig(virtualizerPercent = 65, surroundPercent = 70, clarityPercent = 45, bassBoostPercent = 20)),
        EqPreset("custom", "Custom", true, BandMode.BAND_10, listOf(1.5f, 1f, 0.5f, 0f, 0f, 0.5f, 1f, 1.5f, 2f, 1.5f))
    )

    fun mapGainsToBandMode(preset: EqPreset, targetMode: BandMode): List<Float> {
        val srcFreqs = FrequencyUtils.frequenciesFor(preset.bandMode)
        val dstFreqs = FrequencyUtils.frequenciesFor(targetMode)
        return FrequencyUtils.resampleGainsLog(preset.gainsDb, srcFreqs, dstFreqs)
    }

    fun exportToJson(preset: EqPreset): String {
        val json = JSONObject()
        json.put("schema", "aethereq.preset.v1")
        json.put("name", preset.name)
        json.put("bandCount", preset.bandMode.count)
        json.put("gainsDb", JSONArray(preset.gainsDb))
        val enh = JSONObject().apply {
            put("bassBoost", preset.enhancements.bassBoostPercent)
            put("deepBass", preset.enhancements.deepBassPercent)
            put("superBass", preset.enhancements.superBassPercent)
            put("trebleBoost", preset.enhancements.trebleBoostPercent)
            put("virtualizer", preset.enhancements.virtualizerPercent)
            put("stereoWidth", preset.enhancements.stereoWidthPercent)
            put("preampDb", preset.enhancements.preampDb.toDouble())
        }
        json.put("enhancements", enh)
        return json.toString(2)
    }

    fun importFromJson(raw: String): Result<EqPreset> = runCatching {
        val obj = JSONObject(raw)
        val name = obj.getString("name").trim().ifEmpty { error("Preset name is required") }
        val count = obj.getInt("bandCount")
        val mode = BandMode.entries.firstOrNull { it.count == count }
            ?: error("Unsupported bandCount: $count")
        val arr = obj.getJSONArray("gainsDb")
        require(arr.length() == count) { "Expected $count gains" }
        val gains = List(count) { i -> arr.getDouble(i).toFloat().coerceIn(-15f, 15f) }
        val enhJson = obj.optJSONObject("enhancements")
        val enh = if (enhJson != null) {
            EnhancementConfig(
                bassBoostPercent = enhJson.optInt("bassBoost", 0),
                deepBassPercent = enhJson.optInt("deepBass", 0),
                superBassPercent = enhJson.optInt("superBass", 0),
                trebleBoostPercent = enhJson.optInt("trebleBoost", 0),
                virtualizerPercent = enhJson.optInt("virtualizer", 0),
                stereoWidthPercent = enhJson.optInt("stereoWidth", 100),
                preampDb = enhJson.optDouble("preampDb", 0.0).toFloat()
            )
        } else EnhancementConfig()

        EqPreset(
            id = "custom-${System.currentTimeMillis()}",
            name = name,
            builtIn = false,
            bandMode = mode,
            gainsDb = gains,
            enhancements = enh
        )
    }
}
