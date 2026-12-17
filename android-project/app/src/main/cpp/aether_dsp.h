#ifndef AETHER_DSP_H
#define AETHER_DSP_H

#include <array>
#include <atomic>
#include <cstdint>
#include <vector>

namespace aethereq {

constexpr int MAX_EQ_BANDS = 31;

enum class FilterType {
    Peaking = 0,
    LowShelf = 1,
    HighShelf = 2
};

struct BiquadState {
    double b0 = 1.0, b1 = 0.0, b2 = 0.0;
    double a1 = 0.0, a2 = 0.0;
    double z1L = 0.0, z2L = 0.0;
    double z1R = 0.0, z2R = 0.0;
};

struct DspConfig {
    bool enabled = true;
    int bandCount = 10;
    std::array<float, MAX_EQ_BANDS> freqs{};
    std::array<float, MAX_EQ_BANDS> gainsDb{};
    float preampDb = 0.0f;
    float balance = 0.0f;       // -1.0 (Left) to +1.0 (Right)
    float stereoWidth = 1.0f;   // 0.0 to 2.0 (1.0 = normal)
    float bassBoostGainDb = 0.0f;
    float trebleBoostGainDb = 0.0f;
    bool limiterEnabled = true;
    float limiterCeilingDb = -0.5f;
};

class AetherDspProcessor {
public:
    explicit AetherDspProcessor(float sampleRate = 48000.0f);

    void setSampleRate(float sampleRate);
    void updateConfig(const DspConfig& config);
    void processStereoInterleaved(float* interleavedBuffer, int frameCount);
    void computeFrequencyResponse(const float* freqs, float* outDb, int count) const;
    void resetStates();

private:
    float sampleRate_;
    DspConfig config_;
    std::array<BiquadState, MAX_EQ_BANDS> bandFilters_{};
    BiquadState bassShelf_{};
    BiquadState trebleShelf_{};
    float limiterEnvelope_ = 1.0f;

    static BiquadState designBiquad(FilterType type, float freq, float q, float gainDb, float sampleRate);
    static double magnitudeDbAt(const BiquadState& b, float freq, float sampleRate);
};

} // namespace aethereq

#endif // AETHER_DSP_H
