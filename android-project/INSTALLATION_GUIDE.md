# AetherEQ Installation & OPPO ColorOS 15 Setup Guide

## 1. Installing the APK
1. Build or obtain `app-debug.apk` (or signed `app-release.apk`).
2. Transfer the APK to your Android device (Android 8.0 – Android 16).
3. Enable **Install unknown apps** for your file manager when prompted.
4. Open AetherEQ and grant **Notifications** permission (required on Android 13–16 for the MediaPlayback Foreground Service notification).
5. Grant **Microphone / Record Audio** *only* if you want the live Android `Visualizer` FFT bars; EQ processing itself only uses `MODIFY_AUDIO_SETTINGS`.

## 2. OPPO A98 5G (Android 15 / ColorOS 15) Optimization
ColorOS aggressively suspends background services. To prevent EQ drops:
1. Open **Settings > Battery > App battery management > AetherEQ**.
2. Enable **Allow background activity** and **Allow auto-launch**.
3. Open Recent Apps, tap the `⋮` menu on AetherEQ, and tap **Lock** so ColorOS retains the Foreground Service.
4. In **Settings > Sound & vibration > OReality Audio**, set to **Smart** or disable conflicting presets if double-EQ occurs on Spotify / YouTube Music.

## 3. Recommended Player Settings
- **Spotify**: Settings > Playback > Equalizer -> keep disabled so AetherEQ handles DSP cleanly.
- **VLC / MX Player**: Use AudioTrack / PCM output mode (disable HDMI/USB bitstream passthrough).
