#include <jni.h>
#include <algorithm>
#include <vector>
#include "aether_dsp.h"

extern "C" {

JNIEXPORT jlong JNICALL
Java_com_aethereq_app_dsp_NativeDspEngine_nativeCreate(JNIEnv*, jobject, jfloat sampleRate) {
    auto* processor = new aethereq::AetherDspProcessor(sampleRate);
    return reinterpret_cast<jlong>(processor);
}

JNIEXPORT void JNICALL
Java_com_aethereq_app_dsp_NativeDspEngine_nativeDestroy(JNIEnv*, jobject, jlong handle) {
    delete reinterpret_cast<aethereq::AetherDspProcessor*>(handle);
}

JNIEXPORT void JNICALL
Java_com_aethereq_app_dsp_NativeDspEngine_nativeUpdateConfig(
    JNIEnv* env,
    jobject,
    jlong handle,
    jboolean enabled,
    jfloatArray freqsArray,
    jfloatArray gainsArray,
    jfloat preampDb,
    jfloat balance,
    jfloat stereoWidth,
    jfloat bassBoostDb,
    jfloat trebleBoostDb,
    jboolean limiterEnabled,
    jfloat limiterCeilingDb
) {
    auto* processor = reinterpret_cast<aethereq::AetherDspProcessor*>(handle);
    if (!processor) return;

    const jsize count = std::min(env->GetArrayLength(freqsArray), env->GetArrayLength(gainsArray));
    const int clampedCount = std::min(static_cast<int>(count), aethereq::MAX_EQ_BANDS);

    jfloat* freqsPtr = env->GetFloatArrayElements(freqsArray, nullptr);
    jfloat* gainsPtr = env->GetFloatArrayElements(gainsArray, nullptr);

    aethereq::DspConfig cfg;
    cfg.enabled = enabled == JNI_TRUE;
    cfg.bandCount = clampedCount;
    for (int i = 0; i < clampedCount; ++i) {
        cfg.freqs[i] = freqsPtr[i];
        cfg.gainsDb[i] = gainsPtr[i];
    }
    cfg.preampDb = preampDb;
    cfg.balance = balance;
    cfg.stereoWidth = stereoWidth;
    cfg.bassBoostGainDb = bassBoostDb;
    cfg.trebleBoostGainDb = trebleBoostDb;
    cfg.limiterEnabled = limiterEnabled == JNI_TRUE;
    cfg.limiterCeilingDb = limiterCeilingDb;

    env->ReleaseFloatArrayElements(freqsArray, freqsPtr, JNI_ABORT);
    env->ReleaseFloatArrayElements(gainsArray, gainsPtr, JNI_ABORT);

    processor->updateConfig(cfg);
}

JNIEXPORT void JNICALL
Java_com_aethereq_app_dsp_NativeDspEngine_nativeProcessStereo(
    JNIEnv* env,
    jobject,
    jlong handle,
    jfloatArray pcmBuffer,
    jint frameCount
) {
    auto* processor = reinterpret_cast<aethereq::AetherDspProcessor*>(handle);
    if (!processor) return;
    jfloat* buf = env->GetFloatArrayElements(pcmBuffer, nullptr);
    processor->processStereoInterleaved(buf, frameCount);
    env->ReleaseFloatArrayElements(pcmBuffer, buf, 0);
}

JNIEXPORT void JNICALL
Java_com_aethereq_app_dsp_NativeDspEngine_nativeComputeResponse(
    JNIEnv* env,
    jobject,
    jlong handle,
    jfloatArray freqsArray,
    jfloatArray outDbArray
) {
    auto* processor = reinterpret_cast<aethereq::AetherDspProcessor*>(handle);
    if (!processor) return;
    const int count = env->GetArrayLength(freqsArray);
    jfloat* freqs = env->GetFloatArrayElements(freqsArray, nullptr);
    jfloat* outDb = env->GetFloatArrayElements(outDbArray, nullptr);
    processor->computeFrequencyResponse(freqs, outDb, count);
    env->ReleaseFloatArrayElements(freqsArray, freqs, JNI_ABORT);
    env->ReleaseFloatArrayElements(outDbArray, outDb, 0);
}

} // extern "C"
