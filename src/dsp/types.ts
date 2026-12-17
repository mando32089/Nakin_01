export type EqBandCount = 5 | 10 | 15 | 30 | 31 | 35 | 45 | 60;

export type ThemeMode = 'dark' | 'light' | 'amoled';

export type AccentId = 'cyan' | 'amber' | 'cobalt' | 'emerald' | 'rose';

export type VisualizerMode = 'spectrum_curve' | 'waveform' | 'dual';

export type CompatibilityStatus =
  | 'Supported'
  | 'Partially Supported'
  | 'Requires Root'
  | 'Requires OEM Support'
  | 'Unsupported';

export type ConsoleModuleId =
  | 'mix'
  | 'eq'
  | 'par'
  | 'fx'
  | 'dyn'
  | 'spa'
  | 'xov'
  | 'con'
  | 'pre'
  | 'song'
  | 'ktv'
  | 'dj'
  | 'party'
  | 'car'
  | 'mic'
  | 'rta'
  | 'vu'
  | 'sig'
  | 'adv'
  | 'help';

export interface EqBand {
  frequency: number;
  label: string;
  gainDb: number; // -15 to +15 dB
  q: number;
}

export type ParametricFilterType = 'lowshelf' | 'peaking' | 'highshelf';

export interface ParametricPoint {
  id: number;
  frequency: number; // 20..20000 Hz
  gainDb: number;    // -20..+20 dB
  q: number;         // 0.3..10.0
  type: ParametricFilterType;
  enabled: boolean;
}

export interface MultibandDynBand {
  thresholdDb: number; // -50..0 dB
  ratio: number;       // 1..12
  gainDb: number;      // -12..+12 dB
  attackMs: number;    // 1..100 ms
  releaseMs: number;   // 20..600 ms
  extraParam: number;  // Low/Mid Hz, Mid/High Hz, or Gain All dB
}

export type DynPresetId = 'off' | 'gentle' | 'punchy' | 'night' | 'loud';

export type KtvPresetId = 'natural' | 'karaoke' | 'heavy_echo' | 'hall' | 'live';

export interface MixerChannelState {
  id: string;
  label: string;
  subLabel: string;
  color: string;
  on: boolean;
  percent: number; // 0..200 % (except preamp dB & main 0..300 %)
}

export interface EnhancementSettings {
  // Core Tone & FX Rack
  bassBoost: number;        // 0..100 %
  bassBoostEnabled: boolean;
  subBassDb: number;        // 0..12 dB (<55 Hz)
  subBassEnabled: boolean;
  bassPunchDb: number;      // 0..12 dB (90 Hz)
  bassPunchEnabled: boolean;
  contourPercent: number;   // 0..100 %
  contourEnabled: boolean;
  loudnessPlusDb: number;   // 0..12 dB
  loudnessPlusEnabled: boolean;
  deepBass: number;         // 0..100 % (legacy compatibility + car sub)
  superBass: number;        // 0..100 %
  trebleBoost: number;      // 0..100 %
  virtualizer: number;      // 0..100 %
  stereoWidth: number;      // 0..200 %
  surroundEffect: number;   // 0..100 %
  surroundEnabled: boolean;
  loudnessEnhancer: number; // 0..100 %
  vocalEnhancer: number;    // 0..100 %
  clarityBoost: number;     // 0..100 %

  // Spatial L/R & Balance
  balance: number;          // -100..+100 (L..R)
  leftVolDb: number;        // -18..+12 dB
  rightVolDb: number;       // -18..+12 dB
  headCrossfeed: boolean;

  // Dynamics & Gate & Limiter
  gateEnabled: boolean;
  gateThresholdDb: number;  // -80..-10 dB
  gateRatio: number;        // 1..10
  compressorEnabled: boolean;
  compressorThresholdDb: number;
  compressorRatio: number;
  dynPreset: DynPresetId;
  lowDyn: MultibandDynBand;
  midDyn: MultibandDynBand;
  highDyn: MultibandDynBand;
  limiterEnabled: boolean;
  limiterCeilingDb: number; // -12..0 dB
  limiterReleaseMs: number; // 10..500 ms

  // Preamp & Fine & Layers
  preampDb: number;         // -18..+12 dB
  fineTrimDb: number;       // -3..+3 dB
  eqIntensityPercent: number; // 0..200 %
  layer5Scale: number;      // 0..200 %
  layer10Scale: number;     // 0..200 %
  layer15Scale: number;     // 0..200 %
  layer35Scale: number;     // 0..200 %
  layer45Scale: number;     // 0..200 %
  layer60Scale: number;     // 0..200 %
  autoTuneCurveEnabled: boolean;
  autoTuneStrength: number; // 0..200 %
  earTuneEnabled: boolean;
  earTuneScale: number;     // 0..200 %
  paramEnabled: boolean;
  parametricSendPercent: number; // 0..200 %
  parametricPoints: ParametricPoint[];

  // Legacy parametric summary fields (synced with points 2/3/5)
  lowMidDb: number;
  lowMidFreq: number;
  lowMidQ: number;
  midrangeDb: number;
  midrangeFreq: number;
  midrangeQ: number;
  airDb: number;
  airFreq: number;

  // Crossover
  subsonicEnabled: boolean;
  subsonicHz: number;       // 15..50 Hz
  highPassEnabled: boolean;
  highPassHz: number;       // 20..500 Hz
  highPassSlope: 12 | 24;
  lowPassEnabled: boolean;
  lowPassHz: number;        // 1500..20000 Hz
  lowPassSlope: 12 | 24;
  xoverSendEnabled: boolean;
  xoverSendPercent: number; // 0..100 %
  xoverLowHz: number;
  xoverHighHz: number;

  // Master & Output
  masterDrive: number;      // 0.5..2.0 x
  masterVolume: number;     // 0..300 % (100% nominal)
  superDsp: boolean;

  // KTV / Mic Live FX
  ktvMicEnabled: boolean;
  ktvPreset: KtvPresetId;
  ktvMicGain: number;       // 0..150 %
  ktvEchoMix: number;       // 0..100 %
  ktvEchoTimeMs: number;    // 30..500 ms
  ktvEchoRepeat: number;    // 0..85 %
  ktvReverbMix: number;     // 0..100 %
  ktvLowCut: boolean;
  ktvAntiFeedback: boolean;

  // Party Performance FX
  partyKillLow: boolean;
  partySoloLow: boolean;
  partyKillMid: boolean;
  partySoloMid: boolean;
  partyKillHigh: boolean;
  partySoloHigh: boolean;
  partyDjFilter: number;    // -100 (LPF dark) .. 0 (OFF) .. +100 (HPF thin)
  party8dEnabled: boolean;
  party8dPeriodSec: number; // 2..16 s
  partyStrobeEnabled: boolean;
  partyStrobeSensitivity: number; // 10..100 %

  // Advanced Console Preferences
  audioMode: 'auto' | 'all' | 'per_app';
  latencyMode: 'fast' | 'mid' | 'hires';
  rememberPerOutput: boolean;
  autoPreampAntiClip: boolean;
  rotationLock: 'landscape' | 'portrait' | 'auto';
}

export interface EqPreset {
  id: string;
  name: string;
  thaiName?: string;
  builtIn: boolean;
  bandCount: EqBandCount;
  gainsDb: number[];
  enhancements: Partial<EnhancementSettings>;
}

export interface AppAudioProfile {
  id: string;
  appName: string;
  packageName: string;
  category: 'Streaming' | 'Social' | 'Gaming' | 'Browser' | 'Media Player';
  supportStatus: CompatibilityStatus;
  sessionBehavior: string;
  assignedPresetId: string;
  autoLoad: boolean;
  notes: string;
}

export interface CompatibilityFeature {
  id: string;
  category: 'AudioEffect API' | 'System-Wide Routing' | 'OPPO / ColorOS 15' | 'Hardware Output' | 'Root Module';
  feature: string;
  minApi: string;
  status: CompatibilityStatus;
  requiresRoot: boolean;
  requiresOem: boolean;
  summary: string;
  technicalDetail: string;
}
