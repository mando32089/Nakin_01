import type { EnhancementSettings, EqBand, EqBandCount, ParametricPoint } from './types';

function buildLogFrequencies(count: number, minHz = 25, maxHz = 20000): number[] {
  const minLog = Math.log10(minHz);
  const maxLog = Math.log10(maxHz);
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const hz = Math.pow(10, minLog + t * (maxLog - minLog));
    out.push(hz >= 1000 ? Math.round(hz / 10) * 10 : Math.round(hz));
  }
  return out;
}

export const BAND_FREQUENCIES: Record<EqBandCount, number[]> = {
  5: [60, 230, 910, 3600, 14000],
  10: [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000],
  15: [25, 40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000],
  30: [
    25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630,
    800, 1000, 1300, 1600, 2000, 2500, 3200, 4000, 5000, 6300, 8000,
    10000, 12500, 16000, 20000,
  ],
  31: [
    20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500,
    630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000,
    10000, 12500, 16000, 20000,
  ],
  35: buildLogFrequencies(35, 20, 20000),
  45: buildLogFrequencies(45, 20, 20000),
  60: buildLogFrequencies(60, 20, 20000),
};

export const DEFAULT_PARAMETRIC_POINTS: ParametricPoint[] = [
  { id: 1, frequency: 80, gainDb: 0, q: 1.0, type: 'lowshelf', enabled: true },
  { id: 2, frequency: 250, gainDb: 0, q: 1.1, type: 'peaking', enabled: true },
  { id: 3, frequency: 1000, gainDb: 0, q: 1.2, type: 'peaking', enabled: true },
  { id: 4, frequency: 4200, gainDb: 0, q: 1.4, type: 'peaking', enabled: true },
  { id: 5, frequency: 11000, gainDb: 0, q: 0.85, type: 'highshelf', enabled: true },
];

export const DEFAULT_ENHANCEMENTS: EnhancementSettings = {
  bassBoost: 0,
  bassBoostEnabled: false,
  subBassDb: 0,
  subBassEnabled: true,
  bassPunchDb: 0,
  bassPunchEnabled: true,
  contourPercent: 0,
  contourEnabled: false,
  loudnessPlusDb: 3,
  loudnessPlusEnabled: false,
  deepBass: 0,
  superBass: 0,
  trebleBoost: 0,
  virtualizer: 0,
  stereoWidth: 100,
  surroundEffect: 50,
  surroundEnabled: false,
  loudnessEnhancer: 0,
  vocalEnhancer: 0,
  clarityBoost: 0,

  balance: 0,
  leftVolDb: 0,
  rightVolDb: 0,
  headCrossfeed: true,

  gateEnabled: false,
  gateThresholdDb: -60,
  gateRatio: 3.0,
  compressorEnabled: false,
  compressorThresholdDb: -22,
  compressorRatio: 2.0,
  dynPreset: 'gentle',
  lowDyn: { thresholdDb: -24, ratio: 2.0, gainDb: 2.0, attackMs: 30, releaseMs: 200, extraParam: 200 },
  midDyn: { thresholdDb: -22, ratio: 1.8, gainDb: 1.0, attackMs: 20, releaseMs: 150, extraParam: 3000 },
  highDyn: { thresholdDb: -24, ratio: 2.0, gainDb: 1.5, attackMs: 10, releaseMs: 120, extraParam: 0 },
  limiterEnabled: true,
  limiterCeilingDb: -1.0,
  limiterReleaseMs: 60,

  preampDb: -0.2,
  fineTrimDb: 0,
  eqIntensityPercent: 100,
  layer5Scale: 100,
  layer10Scale: 100,
  layer15Scale: 100,
  layer35Scale: 100,
  layer45Scale: 100,
  layer60Scale: 100,
  autoTuneCurveEnabled: true,
  autoTuneStrength: 100,
  earTuneEnabled: false,
  earTuneScale: 100,
  paramEnabled: true,
  parametricSendPercent: 100,
  parametricPoints: DEFAULT_PARAMETRIC_POINTS.map((p) => ({ ...p })),

  lowMidDb: 0,
  lowMidFreq: 250,
  lowMidQ: 1.1,
  midrangeDb: 0,
  midrangeFreq: 1000,
  midrangeQ: 1.2,
  airDb: 0,
  airFreq: 11000,

  subsonicEnabled: false,
  subsonicHz: 25,
  highPassEnabled: false,
  highPassHz: 80,
  highPassSlope: 12,
  lowPassEnabled: false,
  lowPassHz: 16000,
  lowPassSlope: 12,
  xoverSendEnabled: true,
  xoverSendPercent: 100,
  xoverLowHz: 95,
  xoverHighHz: 8500,

  masterDrive: 1.0,
  masterVolume: 88,
  superDsp: false,

  ktvMicEnabled: false,
  ktvPreset: 'natural',
  ktvMicGain: 75,
  ktvEchoMix: 22,
  ktvEchoTimeMs: 120,
  ktvEchoRepeat: 10,
  ktvReverbMix: 2,
  ktvLowCut: true,
  ktvAntiFeedback: true,

  partyKillLow: false,
  partySoloLow: false,
  partyKillMid: false,
  partySoloMid: false,
  partyKillHigh: false,
  partySoloHigh: false,
  partyDjFilter: 0,
  party8dEnabled: false,
  party8dPeriodSec: 8,
  partyStrobeEnabled: false,
  partyStrobeSensitivity: 50,

  audioMode: 'auto',
  latencyMode: 'hires',
  rememberPerOutput: true,
  autoPreampAntiClip: true,
  rotationLock: 'landscape',
};

export function formatFrequencyLabel(hz: number): string {
  if (hz >= 1000) {
    const k = hz / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return Number.isInteger(hz) ? `${hz}` : `${hz.toFixed(1)}`;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function createBandsForCount(count: EqBandCount, gains?: number[]): EqBand[] {
  const freqs = BAND_FREQUENCIES[count];
  const q =
    count >= 60 ? 6.5 :
    count >= 45 ? 5.2 :
    count >= 35 ? 4.6 :
    count >= 30 ? 4.32 :
    count === 15 ? 2.15 :
    count === 10 ? 1.41 : 0.9;
  return freqs.map((frequency, index) => ({
    frequency,
    label: formatFrequencyLabel(frequency),
    gainDb: clamp(gains?.[index] ?? 0, -15, 15),
    q,
  }));
}

export function resampleGainsLog(
  sourceGains: number[],
  sourceFreqs: number[],
  targetFreqs: number[]
): number[] {
  if (sourceGains.length === 0 || sourceFreqs.length === 0) {
    return targetFreqs.map(() => 0);
  }
  if (sourceFreqs.length === targetFreqs.length && sourceFreqs.every((f, i) => f === targetFreqs[i])) {
    return sourceGains.map((g) => clamp(Number(g.toFixed(1)), -15, 15));
  }

  const logSrc = sourceFreqs.map((f) => Math.log10(Math.max(f, 1)));
  return targetFreqs.map((targetF) => {
    const lt = Math.log10(Math.max(targetF, 1));
    if (lt <= logSrc[0]) {
      return clamp(Number(sourceGains[0].toFixed(1)), -15, 15);
    }
    const last = logSrc.length - 1;
    if (lt >= logSrc[last]) {
      return clamp(Number(sourceGains[last].toFixed(1)), -15, 15);
    }
    for (let i = 0; i < last; i++) {
      if (lt >= logSrc[i] && lt <= logSrc[i + 1]) {
        const span = logSrc[i + 1] - logSrc[i] || 1;
        const t = (lt - logSrc[i]) / span;
        const interp = sourceGains[i] + (sourceGains[i + 1] - sourceGains[i]) * t;
        return clamp(Number(interp.toFixed(1)), -15, 15);
      }
    }
    return 0;
  });
}

/**
 * RBJ Audio EQ Cookbook peaking/shelf magnitude response in dB at frequency f.
 */
export function computeBiquadMagnitudeDb(
  type: 'peaking' | 'lowshelf' | 'highshelf',
  freq: number,
  centerFreq: number,
  q: number,
  gainDb: number,
  sampleRate = 48000
): number {
  if (Math.abs(gainDb) < 0.001) return 0;

  const w0 = (2 * Math.PI * clamp(centerFreq, 10, sampleRate * 0.45)) / sampleRate;
  const w = (2 * Math.PI * clamp(freq, 10, sampleRate * 0.49)) / sampleRate;
  const A = Math.pow(10, gainDb / 40);
  const sinW0 = Math.sin(w0);
  const cosW0 = Math.cos(w0);
  const alpha = sinW0 / (2 * Math.max(q, 0.1));

  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  if (type === 'peaking') {
    b0 = 1 + alpha * A;
    b1 = -2 * cosW0;
    b2 = 1 - alpha * A;
    a0 = 1 + alpha / A;
    a1 = -2 * cosW0;
    a2 = 1 - alpha / A;
  } else if (type === 'lowshelf') {
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = 2 * A * (A - 1 - (A + 1) * cosW0);
    b2 = A * (A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = -2 * (A - 1 + (A + 1) * cosW0);
    a2 = A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha;
  } else {
    const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;
    b0 = A * (A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha);
    b1 = -2 * A * (A - 1 + (A + 1) * cosW0);
    b2 = A * (A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha);
    a0 = A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha;
    a1 = 2 * (A - 1 - (A + 1) * cosW0);
    a2 = A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha;
  }

  const cosW = Math.cos(w);
  const cos2W = Math.cos(2 * w);
  const sinW = Math.sin(w);
  const sin2W = Math.sin(2 * w);

  const numRe = (b0 + b1 * cosW + b2 * cos2W) / a0;
  const numIm = (-b1 * sinW - b2 * sin2W) / a0;
  const denRe = 1 + (a1 * cosW + a2 * cos2W) / a0;
  const denIm = (-a1 * sinW - a2 * sin2W) / a0;

  const magSq = (numRe * numRe + numIm * numIm) / Math.max(denRe * denRe + denIm * denIm, 1e-12);
  return 10 * Math.log10(Math.max(magSq, 1e-12));
}

export function computeCrossoverFilterDb(
  freq: number,
  enhancements: EnhancementSettings
): number {
  let db = 0;
  const xSend = enhancements.xoverSendEnabled ? clamp(enhancements.xoverSendPercent / 100, 0, 1) : 0;
  if (xSend <= 0.001) return 0;

  if (enhancements.subsonicEnabled) {
    const ratio = enhancements.subsonicHz / Math.max(10, freq);
    if (ratio > 1) {
      db -= 24 * Math.log2(ratio);
    }
  }
  if (enhancements.highPassEnabled) {
    const ratio = enhancements.highPassHz / Math.max(10, freq);
    if (ratio > 1) {
      db -= enhancements.highPassSlope * Math.log2(ratio);
    }
  }
  if (enhancements.lowPassEnabled) {
    const ratio = freq / Math.max(200, enhancements.lowPassHz);
    if (ratio > 1) {
      db -= enhancements.lowPassSlope * Math.log2(ratio);
    }
  }
  return clamp(db * xSend, -36, 0);
}

export function computeEffectivePreampDb(
  bands: EqBand[],
  enhancements: EnhancementSettings
): number {
  const base = enhancements.preampDb + (enhancements.fineTrimDb ?? 0);
  if (!enhancements.autoPreampAntiClip) return base;
  const maxBand = bands.reduce((m, b) => Math.max(m, b.gainDb), 0);
  const scale = clamp((enhancements.eqIntensityPercent ?? 100) / 100, 0, 2);
  const peakEqBoost = Math.max(0, maxBand * scale);
  const extraFxBoost =
    (enhancements.subBassEnabled ? enhancements.subBassDb * 0.45 : 0) +
    (enhancements.bassPunchEnabled ? enhancements.bassPunchDb * 0.45 : 0) +
    (enhancements.loudnessPlusEnabled ? enhancements.loudnessPlusDb * 0.5 : 0);
  const headroomPenalty = Math.max(0, peakEqBoost + extraFxBoost - 2.0) * 0.4;
  return clamp(base - headroomPenalty, -18, 12);
}

export function generateLogFrequencyGrid(points = 128, minHz = 20, maxHz = 20000): number[] {
  const minLog = Math.log10(minHz);
  const maxLog = Math.log10(maxHz);
  const grid: number[] = [];
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    grid.push(Math.pow(10, minLog + t * (maxLog - minLog)));
  }
  return grid;
}

export function computeParametricCurve(
  points: ParametricPoint[],
  sendPercent: number,
  frequencies: number[],
  sampleRate = 48000
): number[] {
  const scale = clamp(sendPercent / 100, 0, 2);
  return frequencies.map((f) => {
    let db = 0;
    for (const pt of points) {
      if (!pt.enabled) continue;
      db += computeBiquadMagnitudeDb(pt.type, f, pt.frequency, pt.q, pt.gainDb * scale, sampleRate);
    }
    return clamp(db, -24, 24);
  });
}

export function computeCombinedResponseCurve(
  bands: EqBand[],
  enhancements: EnhancementSettings,
  frequencies: number[],
  enabled: boolean,
  sampleRate = 48000
): number[] {
  if (!enabled) {
    return frequencies.map(() => 0);
  }

  const eqScale = clamp((enhancements.eqIntensityPercent ?? 100) / 100, 0, 2);
  const superBoost = enhancements.superDsp ? 2.5 : 0;
  const bassDb = (enhancements.bassBoostEnabled ? (enhancements.bassBoost / 100) * 9 : 0) + superBoost;
  const subBassDb = enhancements.subBassEnabled ? enhancements.subBassDb : 0;
  const bassPunchDb = enhancements.bassPunchEnabled ? enhancements.bassPunchDb : 0;
  const contourFactor = enhancements.contourEnabled ? enhancements.contourPercent / 100 : 0;
  const loudnessPlus = enhancements.loudnessPlusEnabled ? enhancements.loudnessPlusDb : 0;
  const deepBassDb = (enhancements.deepBass / 100) * 8;
  const superBassDb = (enhancements.superBass / 100) * 7;
  const trebleDb = (enhancements.trebleBoost / 100) * 9 + (enhancements.superDsp ? 2.0 : 0);
  const vocalDb = (enhancements.vocalEnhancer / 100) * 6;
  const clarityDb = (enhancements.clarityBoost / 100) * 5.5;
  const loudnessLowDb = (enhancements.loudnessEnhancer / 100) * 5 + contourFactor * 4.5 + loudnessPlus * 0.45;
  const loudnessHighDb = (enhancements.loudnessEnhancer / 100) * 4 + contourFactor * 3.5 + loudnessPlus * 0.35;
  const paramScale = enhancements.paramEnabled ? clamp((enhancements.parametricSendPercent ?? 100) / 100, 0, 2) : 0;

  return frequencies.map((f) => {
    let db = enhancements.preampDb + (enhancements.fineTrimDb ?? 0);

    for (const band of bands) {
      db += computeBiquadMagnitudeDb('peaking', f, band.frequency, band.q, band.gainDb * eqScale, sampleRate);
    }

    if (paramScale > 0 && enhancements.parametricPoints?.length) {
      for (const pt of enhancements.parametricPoints) {
        if (!pt.enabled) continue;
        db += computeBiquadMagnitudeDb(pt.type, f, pt.frequency, pt.q, pt.gainDb * paramScale, sampleRate);
      }
    }

    if (Math.abs(enhancements.lowMidDb ?? 0) > 0.01) {
      db += computeBiquadMagnitudeDb('peaking', f, enhancements.lowMidFreq ?? 250, enhancements.lowMidQ ?? 1.1, enhancements.lowMidDb ?? 0, sampleRate);
    }
    if (Math.abs(enhancements.midrangeDb ?? 0) > 0.01) {
      db += computeBiquadMagnitudeDb('peaking', f, enhancements.midrangeFreq ?? 1200, enhancements.midrangeQ ?? 1.2, enhancements.midrangeDb ?? 0, sampleRate);
    }
    if (Math.abs(enhancements.airDb ?? 0) > 0.01) {
      db += computeBiquadMagnitudeDb('highshelf', f, enhancements.airFreq ?? 12000, 0.75, enhancements.airDb ?? 0, sampleRate);
    }

    if (bassDb > 0) db += computeBiquadMagnitudeDb('lowshelf', f, 95, 0.75, bassDb, sampleRate);
    if (subBassDb > 0) db += computeBiquadMagnitudeDb('lowshelf', f, 55, 0.85, subBassDb, sampleRate);
    if (bassPunchDb > 0) db += computeBiquadMagnitudeDb('peaking', f, 90, 1.35, bassPunchDb, sampleRate);
    if (deepBassDb > 0) db += computeBiquadMagnitudeDb('peaking', f, 50, 1.1, deepBassDb, sampleRate);
    if (superBassDb > 0) db += computeBiquadMagnitudeDb('lowshelf', f, 36, 0.85, superBassDb, sampleRate);
    if (trebleDb > 0) db += computeBiquadMagnitudeDb('highshelf', f, 9500, 0.75, trebleDb, sampleRate);
    if (vocalDb > 0) db += computeBiquadMagnitudeDb('peaking', f, 2600, 1.2, vocalDb, sampleRate);
    if (clarityDb > 0) db += computeBiquadMagnitudeDb('peaking', f, 5800, 1.35, clarityDb, sampleRate);
    if (loudnessLowDb > 0) db += computeBiquadMagnitudeDb('lowshelf', f, 80, 0.7, loudnessLowDb, sampleRate);
    if (loudnessHighDb > 0) db += computeBiquadMagnitudeDb('highshelf', f, 10000, 0.7, loudnessHighDb, sampleRate);

    db += computeCrossoverFilterDb(f, enhancements);

    return clamp(db, -24, 24);
  });
}
