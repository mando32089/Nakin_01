#include "aether_dsp.h"
#include <algorithm>
#include <cmath>

namespace aethereq {

namespace {
constexpr double kPi = 3.14159265358979323846;

inline float clampf(float v, float lo, float hi) {
    return std::max(lo, std::min(hi, v));
}

inline double dbToLinear(double db) {
    return std::pow(10.0, db / 20.0);
}
} // namespace

AetherDspProcessor::AetherDspProcessor(float sampleRate) : sampleRate_(sampleRate) {
    resetStates();
}

void AetherDspProcessor::setSampleRate(float sampleRate) {
    sampleRate_ = std::max(8000.0f, sampleRate);
    updateConfig(config_);
}

void AetherDspProcessor::resetStates() {
    for (auto& b : bandFilters_) {
        b.z1L = b.z2L = b.z1R = b.z2R = 0.0;
    }
    bassShelf_.z1L = bassShelf_.z2L = bassShelf_.z1R = bassShelf_.z2R = 0.0;
    trebleShelf_.z1L = trebleShelf_.z2L = trebleShelf_.z1R = trebleShelf_.z2R = 0.0;
    limiterEnvelope_ = 1.0f;
}

BiquadState AetherDspProcessor::designBiquad(
    FilterType type, float freq, float q, float gainDb, float sampleRate
) {
    BiquadState s;
    if (std::abs(gainDb) < 0.001f) {
        return s;
    }
    const double clampedFreq = clampf(freq, 15.0f, sampleRate * 0.45f);
    const double w0 = (2.0 * kPi * clampedFreq) / sampleRate;
    const double A = std::pow(10.0, gainDb / 40.0);
    const double sinW0 = std::sin(w0);
    const double cosW0 = std::cos(w0);
    const double alpha = sinW0 / (2.0 * std::max(0.1, static_cast<double>(q)));

    double b0 = 1.0, b1 = 0.0, b2 = 0.0;
    double a0 = 1.0, a1 = 0.0, a2 = 0.0;

    if (type == FilterType::Peaking) {
        b0 = 1.0 + alpha * A;
        b1 = -2.0 * cosW0;
        b2 = 1.0 - alpha * A;
        a0 = 1.0 + alpha / A;
        a1 = -2.0 * cosW0;
        a2 = 1.0 - alpha / A;
    } else if (type == FilterType::LowShelf) {
        const double k = 2.0 * std::sqrt(A) * alpha;
        b0 = A * ((A + 1.0) - (A - 1.0) * cosW0 + k);
        b1 = 2.0 * A * ((A - 1.0) - (A + 1.0) * cosW0);
        b2 = A * ((A + 1.0) - (A - 1.0) * cosW0 - k);
        a0 = (A + 1.0) + (A - 1.0) * cosW0 + k;
        a1 = -2.0 * ((A - 1.0) + (A + 1.0) * cosW0);
        a2 = (A + 1.0) + (A - 1.0) * cosW0 - k;
    } else {
        const double k = 2.0 * std::sqrt(A) * alpha;
        b0 = A * ((A + 1.0) + (A - 1.0) * cosW0 + k);
        b1 = -2.0 * A * ((A - 1.0) + (A + 1.0) * cosW0);
        b2 = A * ((A + 1.0) + (A - 1.0) * cosW0 - k);
        a0 = (A + 1.0) - (A - 1.0) * cosW0 + k;
        a1 = 2.0 * ((A - 1.0) - (A + 1.0) * cosW0);
        a2 = (A + 1.0) - (A - 1.0) * cosW0 - k;
    }

    s.b0 = b0 / a0;
    s.b1 = b1 / a0;
    s.b2 = b2 / a0;
    s.a1 = a1 / a0;
    s.a2 = a2 / a0;
    return s;
}

void AetherDspProcessor::updateConfig(const DspConfig& config) {
    config_ = config;
    const int count = std::max(5, std::min(MAX_EQ_BANDS, config_.bandCount));
    const float q = (count >= 31) ? 4.32f : (count >= 15) ? 2.15f : (count >= 10) ? 1.41f : 0.90f;

    for (int i = 0; i < count; ++i) {
        auto next = designBiquad(FilterType::Peaking, config_.freqs[i], q, config_.gainsDb[i], sampleRate_);
        next.z1L = bandFilters_[i].z1L;
        next.z2L = bandFilters_[i].z2L;
        next.z1R = bandFilters_[i].z1R;
        next.z2R = bandFilters_[i].z2R;
        bandFilters_[i] = next;
    }

    auto nextBass = designBiquad(FilterType::LowShelf, 90.0f, 0.75f, config_.bassBoostGainDb, sampleRate_);
    nextBass.z1L = bassShelf_.z1L; nextBass.z2L = bassShelf_.z2L;
    nextBass.z1R = bassShelf_.z1R; nextBass.z2R = bassShelf_.z2R;
    bassShelf_ = nextBass;

    auto nextTreble = designBiquad(FilterType::HighShelf, 9500.0f, 0.75f, config_.trebleBoostGainDb, sampleRate_);
    nextTreble.z1L = trebleShelf_.z1L; nextTreble.z2L = trebleShelf_.z2L;
    nextTreble.z1R = trebleShelf_.z1R; nextTreble.z2R = trebleShelf_.z2R;
    trebleShelf_ = nextTreble;
}

void AetherDspProcessor::processStereoInterleaved(float* buffer, int frameCount) {
    if (!config_.enabled || buffer == nullptr || frameCount <= 0) {
        return;
    }

    const int bands = std::max(5, std::min(MAX_EQ_BANDS, config_.bandCount));
    const double preamp = dbToLinear(config_.preampDb);
    const double leftBalance = config_.balance > 0.0f ? (1.0 - config_.balance) : 1.0;
    const double rightBalance = config_.balance < 0.0f ? (1.0 + config_.balance) : 1.0;
    const double width = clampf(config_.stereoWidth, 0.0f, 2.0f);
    const float ceiling = static_cast<float>(dbToLinear(config_.limiterCeilingDb));

    auto runBiquad = [](BiquadState& b, double& l, double& r) {
        double outL = b.b0 * l + b.z1L;
        b.z1L = b.b1 * l - b.a1 * outL + b.z2L;
        b.z2L = b.b2 * l - b.a2 * outL;
        l = outL;

        double outR = b.b0 * r + b.z1R;
        b.z1R = b.b1 * r - b.a1 * outR + b.z2R;
        b.z2R = b.b2 * r - b.a2 * outR;
        r = outR;
    };

    for (int f = 0; f < frameCount; ++f) {
        double l = static_cast<double>(buffer[f * 2]) * preamp;
        double r = static_cast<double>(buffer[f * 2 + 1]) * preamp;

        for (int i = 0; i < bands; ++i) {
            runBiquad(bandFilters_[i], l, r);
        }
        runBiquad(bassShelf_, l, r);
        runBiquad(trebleShelf_, l, r);

        // Mid/Side Stereo Width Processing
        const double mid = 0.5 * (l + r);
        const double side = 0.5 * (l - r) * width;
        l = (mid + side) * leftBalance;
        r = (mid - side) * rightBalance;

        if (config_.limiterEnabled) {
            const float peak = std::max(std::abs(static_cast<float>(l)), std::abs(static_cast<float>(r)));
            const float targetGain = (peak > ceiling && peak > 1e-6f) ? (ceiling / peak) : 1.0f;
            const float coeff = (targetGain < limiterEnvelope_) ? 0.35f : 0.002f;
            limiterEnvelope_ += coeff * (targetGain - limiterEnvelope_);
            l *= limiterEnvelope_;
            r *= limiterEnvelope_;
        }

        buffer[f * 2] = clampf(static_cast<float>(l), -1.0f, 1.0f);
        buffer[f * 2 + 1] = clampf(static_cast<float>(r), -1.0f, 1.0f);
    }
}

double AetherDspProcessor::magnitudeDbAt(const BiquadState& b, float freq, float sampleRate) {
    const double w = (2.0 * kPi * clampf(freq, 10.0f, sampleRate * 0.49f)) / sampleRate;
    const double cosW = std::cos(w);
    const double cos2W = std::cos(2.0 * w);
    const double sinW = std::sin(w);
    const double sin2W = std::sin(2.0 * w);

    const double numRe = b.b0 + b.b1 * cosW + b.b2 * cos2W;
    const double numIm = -b.b1 * sinW - b.b2 * sin2W;
    const double denRe = 1.0 + b.a1 * cosW + b.a2 * cos2W;
    const double denIm = -b.a1 * sinW - b.a2 * sin2W;
    const double magSq = (numRe * numRe + numIm * numIm) / std::max(denRe * denRe + denIm * denIm, 1e-12);
    return 10.0 * std::log10(std::max(magSq, 1e-12));
}

void AetherDspProcessor::computeFrequencyResponse(const float* freqs, float* outDb, int count) const {
    if (!config_.enabled) {
        std::fill(outDb, outDb + count, 0.0f);
        return;
    }
    const int bands = std::max(5, std::min(MAX_EQ_BANDS, config_.bandCount));
    for (int i = 0; i < count; ++i) {
        double db = config_.preampDb;
        for (int b = 0; b < bands; ++b) {
            db += magnitudeDbAt(bandFilters_[b], freqs[i], sampleRate_);
        }
        db += magnitudeDbAt(bassShelf_, freqs[i], sampleRate_);
        db += magnitudeDbAt(trebleShelf_, freqs[i], sampleRate_);
        outDb[i] = clampf(static_cast<float>(db), -24.0f, 24.0f);
    }
}

} // namespace aethereq
