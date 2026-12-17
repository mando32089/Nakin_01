# AetherEQ Build Instructions (Debug & Release APK)

## Prerequisites
- **Android Studio Ladybug (2024.2.1)** or newer
- **JDK 17**
- **Android SDK Platform 35** (Android 15)
- **Android NDK** (`26.x` or `27.x`) + **CMake 3.22.1** (installed via Android Studio SDK Manager > SDK Tools)

## Building in Android Studio
1. Extract `AetherEQ-AndroidStudio.zip`.
2. Open Android Studio -> **File > Open** -> select the `AetherEQ-Android` directory.
3. Wait for Gradle Sync and CMake native configuration (`aether_dsp`) to finish.
4. Build Debug APK: **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
   - Output: `app/build/outputs/apk/debug/app-debug.apk`

## Building via Command Line
```bash
# Debug APK
./gradlew assembleDebug

# Release APK (requires keystore configured in signingConfigs)
./gradlew assembleRelease
```

## Signing Release APK
1. Generate a keystore:
   ```bash
   keytool -genkey -v -keystore aethereq-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias aethereq
   ```
2. Add `signingConfigs` in `app/build.gradle.kts` or use **Build > Generate Signed Bundle / APK** in Android Studio.
