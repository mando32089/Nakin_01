# AetherEQ — Android System-Wide Equalizer & Native DSP Engine

AetherEQ is an original, clean-architecture Android equalizer built with **Kotlin**, **Jetpack Compose (Material 3)**, **Android AudioEffect / DynamicsProcessing APIs**, and a **Native C++17 Biquad DSP Engine**.

## Architecture Overview
- **Minimum SDK**: Android 8.0 (API 26)
- **Target SDK**: Android 15 (API 35, forward-compatible with Android 16)
- **UI**: Jetpack Compose + Material 3 (Dark, Light, AMOLED Black, Custom Accent)
- **DSP & Audio**:
  - `HybridAudioEngine`: Selects `DynamicsProcessing` (API 28+, true 5/10/15/31 bands, MBC, Limiter) with automatic fallback to `Equalizer` on Android 8.0–8.1.
  - `aether_dsp.cpp`: Native C++17 RBJ Biquad cascade (up to 31 bands, 20 Hz – 20 kHz), Preamp, Low/High Shelf Bass/Treble, M/S Stereo Width, and Soft-Knee Limiter.
  - `AudioSessionManager`: Tracks `OPEN_AUDIO_EFFECT_CONTROL_SESSION` / `CLOSE_AUDIO_EFFECT_CONTROL_SESSION` and `AudioPlaybackCallback`.
  - `AudioPlaybackCaptureModule`: Optional API 29+ capture strictly respecting `ALLOW_CAPTURE_BY_ALL` (never bypasses DRM or protected streams).
  - `RootManager` & `RootAudioIntegration`: Isolated optional module requiring explicit user consent; never mutates `/system` directly.

## Honest Android Limitations
1. **Session 0 (Global Output Mix)**: Deprecated and blocked on most Android 9–16 and ColorOS 15 ROMs. Non-root processing requires players to emit an AudioSession ID or permit AudioPlaybackCapture.
2. **Low-Latency Games (PUBG Mobile, ROV)**: Wwise/FMOD/AAudio FastMixer paths typically bypass third-party non-root `AudioEffect` hooks.
3. **OPPO / ColorOS 15**: Built-in OReality/Dirac post-processing can override third-party effects unless disabled or paired per-session, and ColorOS battery killer requires explicit background exemption.
