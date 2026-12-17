import { BAND_FREQUENCIES, computeEffectivePreampDb } from '../dsp/eqMath';
import type { EnhancementSettings, EqBand, EqBandCount } from '../dsp/types';

export type BuiltInAudioSourceId = 'synth_groove' | 'ambient_pad' | 'pink_noise' | 'freq_sweep';

export type TestToneId = 'left' | 'right' | 'pink' | 'white' | 'sweep' | '60hz' | '1khz' | '10khz';

export type DjPadId = 'horn' | 'kick' | 'snare' | 'slap' | 'clap' | 'crash' | 'chime' | 'laser';

export interface LiveMeterData {
  isPlaying: boolean;
  sampleRate: number;
  leftRmsDb: number;
  rightRmsDb: number;
  leftPeakDb: number;
  rightPeakDb: number;
  compressorReductionDb: number;
  frequencyBins: Uint8Array;
  timeDomainData: Uint8Array;
}

export interface DjDeckStatus {
  trackName: string;
  playing: boolean;
  currentTime: number;
  duration: number;
  volume: number; // 0..100
  speed: number;  // 50..150 %
}

export class WebAudioDspEngine {
  private ctx: AudioContext | null = null;
  private inputGain: GainNode | null = null;
  private preampNode: GainNode | null = null;

  // Dual Stereo L/R Graphic EQ Chains
  private lrSplitter: ChannelSplitterNode | null = null;
  private eqNodesL: BiquadFilterNode[] = [];
  private eqNodesR: BiquadFilterNode[] = [];
  private leftTrimGain: GainNode | null = null;
  private rightTrimGain: GainNode | null = null;
  private lrMerger: ChannelMergerNode | null = null;

  // 5-Point Parametric + Legacy Nodes
  private paramNodes: BiquadFilterNode[] = [];
  private paramWetGain: GainNode | null = null;
  private paramDryGain: GainNode | null = null;
  private paramSumGain: GainNode | null = null;
  private lowMidNode: BiquadFilterNode | null = null;
  private midrangeNode: BiquadFilterNode | null = null;
  private airNode: BiquadFilterNode | null = null;

  // FX Rack Nodes
  private subBassNode: BiquadFilterNode | null = null;
  private bassPunchNode: BiquadFilterNode | null = null;
  private bassNode: BiquadFilterNode | null = null;
  private deepBassNode: BiquadFilterNode | null = null;
  private superBassNode: BiquadFilterNode | null = null;
  private trebleNode: BiquadFilterNode | null = null;
  private vocalNode: BiquadFilterNode | null = null;
  private clarityNode: BiquadFilterNode | null = null;
  private loudnessLowNode: BiquadFilterNode | null = null;
  private loudnessHighNode: BiquadFilterNode | null = null;

  // Crossover Nodes (Cascaded 12/24 dB/oct + Wet/Dry Send)
  private subsonic1: BiquadFilterNode | null = null;
  private subsonic2: BiquadFilterNode | null = null;
  private hpf1: BiquadFilterNode | null = null;
  private hpf2: BiquadFilterNode | null = null;
  private lpf1: BiquadFilterNode | null = null;
  private lpf2: BiquadFilterNode | null = null;
  private xoverDryGain: GainNode | null = null;
  private xoverWetGain: GainNode | null = null;
  private xoverOutGain: GainNode | null = null;

  // Party 3-Band Kill/Solo + DJ Filter + 8D Pan
  private partyLowNode: BiquadFilterNode | null = null;
  private partyMidNode: BiquadFilterNode | null = null;
  private partyHighNode: BiquadFilterNode | null = null;
  private partyDjFilterNode: BiquadFilterNode | null = null;
  private pan8dLfo: OscillatorNode | null = null;
  private pan8dDepth: GainNode | null = null;

  // Mid-Side Stereo Width & Spatial
  private msSplitter: ChannelSplitterNode | null = null;
  private midSumGain: GainNode | null = null;
  private sideDiffL: GainNode | null = null;
  private sideDiffR: GainNode | null = null;
  private sideWidthGain: GainNode | null = null;
  private msMerger: ChannelMergerNode | null = null;
  private lOutMid: GainNode | null = null;
  private lOutSide: GainNode | null = null;
  private rOutMid: GainNode | null = null;
  private rOutSide: GainNode | null = null;
  private haasDelay: DelayNode | null = null;
  private haasWetGain: GainNode | null = null;

  private pannerNode: StereoPannerNode | null = null;
  private gateGainNode: GainNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private limiterNode: DynamicsCompressorNode | null = null;
  private masterGainNode: GainNode | null = null;

  private bypassGainNode: GainNode | null = null;
  private wetGainNode: GainNode | null = null;

  private mainAnalyser: AnalyserNode | null = null;
  private leftAnalyser: AnalyserNode | null = null;
  private rightAnalyser: AnalyserNode | null = null;
  private meterSplitter: ChannelSplitterNode | null = null;

  // KTV Microphone Live Chain (parallel mic input + echo + reverb)
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micLowCut: BiquadFilterNode | null = null;
  private micNotch: BiquadFilterNode | null = null;
  private micDryGain: GainNode | null = null;
  private micEchoDelay: DelayNode | null = null;
  private micEchoFeedback: GainNode | null = null;
  private micEchoWetGain: GainNode | null = null;
  private micReverbConvolver: ConvolverNode | null = null;
  private micReverbWetGain: GainNode | null = null;
  private micMasterGain: GainNode | null = null;

  // Active music source & Audio Element
  private activeSourceStopper: (() => void) | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private mediaElementSource: MediaElementAudioSourceNode | null = null;
  private isPlayingState = false;
  private currentBandCount: EqBandCount = 30;
  private fftSize = 2048;
  private lastGateThresholdDb = -60;
  private lastGateEnabled = false;

  // Dual DJ Deck Players
  private djDecks: Record<'A' | 'B', {
    trackName: string;
    playing: boolean;
    volume: number;
    speed: number;
    duration: number;
    currentTime: number;
    gainNode: GainNode | null;
    xfadeGain: GainNode | null;
    buffer: AudioBuffer | null;
    bufferSrc: AudioBufferSourceNode | null;
    synthStopper: (() => void) | null;
    startedAt: number;
    pausedOffset: number;
  }> = {
    A: { trackName: '', playing: false, volume: 100, speed: 100, duration: 0, currentTime: 0, gainNode: null, xfadeGain: null, buffer: null, bufferSrc: null, synthStopper: null, startedAt: 0, pausedOffset: 0 },
    B: { trackName: '', playing: false, volume: 100, speed: 100, duration: 0, currentTime: 0, gainNode: null, xfadeGain: null, buffer: null, bufferSrc: null, synthStopper: null, startedAt: 0, pausedOffset: 0 },
  };
  private djCrossfader = 0; // 0 = full A, 1 = full B

  private freqData = new Uint8Array(1024);
  private timeData = new Uint8Array(1024);
  private leftTimeData = new Float32Array(1024);
  private rightTimeData = new Float32Array(1024);

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.buildGraph(this.currentBandCount);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private buildGraph(bandCount: EqBandCount) {
    const ctx = this.ctx;
    if (!ctx) return;

    this.disconnectProcessingNodes();
    this.currentBandCount = bandCount;

    if (!this.inputGain) {
      this.inputGain = ctx.createGain();
      this.inputGain.channelCount = 2;
      this.inputGain.channelCountMode = 'explicit';
      this.inputGain.channelInterpretation = 'speakers';
    }
    this.preampNode = ctx.createGain();
    this.wetGainNode = ctx.createGain();
    this.bypassGainNode = ctx.createGain();

    // Dual L/R EQ chains
    this.lrSplitter = ctx.createChannelSplitter(2);
    this.lrMerger = ctx.createChannelMerger(2);
    this.leftTrimGain = ctx.createGain();
    this.rightTrimGain = ctx.createGain();

    const freqs = BAND_FREQUENCIES[bandCount];
    const q = bandCount >= 60 ? 6.5 : bandCount >= 45 ? 5.2 : bandCount >= 35 ? 4.6 : bandCount >= 30 ? 4.32 : bandCount === 15 ? 2.15 : bandCount === 10 ? 1.41 : 0.9;
    this.eqNodesL = freqs.map((f) => {
      const node = ctx.createBiquadFilter();
      node.type = 'peaking';
      node.frequency.value = f;
      node.Q.value = q;
      return node;
    });
    this.eqNodesR = freqs.map((f) => {
      const node = ctx.createBiquadFilter();
      node.type = 'peaking';
      node.frequency.value = f;
      node.Q.value = q;
      return node;
    });

    // Parametric 5-point chain
    this.paramDryGain = ctx.createGain();
    this.paramWetGain = ctx.createGain();
    this.paramSumGain = ctx.createGain();
    this.paramNodes = [80, 250, 1000, 4200, 11000].map((f, idx) => {
      const node = ctx.createBiquadFilter();
      node.type = idx === 0 ? 'lowshelf' : idx === 4 ? 'highshelf' : 'peaking';
      node.frequency.value = f;
      node.Q.value = 1.0;
      return node;
    });

    this.lowMidNode = ctx.createBiquadFilter();
    this.lowMidNode.type = 'peaking';
    this.midrangeNode = ctx.createBiquadFilter();
    this.midrangeNode.type = 'peaking';
    this.airNode = ctx.createBiquadFilter();
    this.airNode.type = 'highshelf';

    this.subBassNode = ctx.createBiquadFilter();
    this.subBassNode.type = 'lowshelf';
    this.subBassNode.frequency.value = 55;

    this.bassPunchNode = ctx.createBiquadFilter();
    this.bassPunchNode.type = 'peaking';
    this.bassPunchNode.frequency.value = 90;
    this.bassPunchNode.Q.value = 1.35;

    this.bassNode = ctx.createBiquadFilter();
    this.bassNode.type = 'lowshelf';
    this.bassNode.frequency.value = 95;

    this.deepBassNode = ctx.createBiquadFilter();
    this.deepBassNode.type = 'peaking';
    this.deepBassNode.frequency.value = 50;
    this.deepBassNode.Q.value = 1.1;

    this.superBassNode = ctx.createBiquadFilter();
    this.superBassNode.type = 'lowshelf';
    this.superBassNode.frequency.value = 36;

    this.trebleNode = ctx.createBiquadFilter();
    this.trebleNode.type = 'highshelf';
    this.trebleNode.frequency.value = 9500;

    this.vocalNode = ctx.createBiquadFilter();
    this.vocalNode.type = 'peaking';
    this.vocalNode.frequency.value = 2600;
    this.vocalNode.Q.value = 1.2;

    this.clarityNode = ctx.createBiquadFilter();
    this.clarityNode.type = 'peaking';
    this.clarityNode.frequency.value = 5800;
    this.clarityNode.Q.value = 1.35;

    this.loudnessLowNode = ctx.createBiquadFilter();
    this.loudnessLowNode.type = 'lowshelf';
    this.loudnessLowNode.frequency.value = 80;

    this.loudnessHighNode = ctx.createBiquadFilter();
    this.loudnessHighNode.type = 'highshelf';
    this.loudnessHighNode.frequency.value = 10000;

    // Crossover cascade
    this.subsonic1 = ctx.createBiquadFilter();
    this.subsonic2 = ctx.createBiquadFilter();
    this.hpf1 = ctx.createBiquadFilter();
    this.hpf2 = ctx.createBiquadFilter();
    this.lpf1 = ctx.createBiquadFilter();
    this.lpf2 = ctx.createBiquadFilter();
    [this.subsonic1, this.subsonic2, this.hpf1, this.hpf2].forEach((n) => {
      n.type = 'allpass';
      n.frequency.value = 25;
    });
    [this.lpf1, this.lpf2].forEach((n) => {
      n.type = 'allpass';
      n.frequency.value = 16000;
    });
    this.xoverDryGain = ctx.createGain();
    this.xoverWetGain = ctx.createGain();
    this.xoverOutGain = ctx.createGain();

    // Party Kill/Solo + DJ Filter
    this.partyLowNode = ctx.createBiquadFilter();
    this.partyLowNode.type = 'lowshelf';
    this.partyLowNode.frequency.value = 180;
    this.partyMidNode = ctx.createBiquadFilter();
    this.partyMidNode.type = 'peaking';
    this.partyMidNode.frequency.value = 1100;
    this.partyMidNode.Q.value = 0.7;
    this.partyHighNode = ctx.createBiquadFilter();
    this.partyHighNode.type = 'highshelf';
    this.partyHighNode.frequency.value = 4500;
    this.partyDjFilterNode = ctx.createBiquadFilter();
    this.partyDjFilterNode.type = 'allpass';
    this.partyDjFilterNode.frequency.value = 1000;

    // Mid-Side Matrix
    this.msSplitter = ctx.createChannelSplitter(2);
    this.msMerger = ctx.createChannelMerger(2);
    this.midSumGain = ctx.createGain();
    this.midSumGain.gain.value = 0.5;
    this.sideDiffL = ctx.createGain();
    this.sideDiffL.gain.value = 0.5;
    this.sideDiffR = ctx.createGain();
    this.sideDiffR.gain.value = -0.5;
    this.sideWidthGain = ctx.createGain();
    this.sideWidthGain.gain.value = 1.0;

    this.lOutMid = ctx.createGain();
    this.lOutSide = ctx.createGain();
    this.rOutMid = ctx.createGain();
    this.rOutSide = ctx.createGain();
    this.rOutSide.gain.value = -1.0;

    this.haasDelay = ctx.createDelay(0.05);
    this.haasDelay.delayTime.value = 0.011;
    this.haasWetGain = ctx.createGain();
    this.haasWetGain.gain.value = 0;

    this.pannerNode = ctx.createStereoPanner();
    this.pan8dLfo = ctx.createOscillator();
    this.pan8dLfo.type = 'sine';
    this.pan8dLfo.frequency.value = 0.125;
    this.pan8dDepth = ctx.createGain();
    this.pan8dDepth.gain.value = 0;
    this.pan8dLfo.connect(this.pan8dDepth);
    this.pan8dDepth.connect(this.pannerNode.pan);
    this.pan8dLfo.start();

    this.gateGainNode = ctx.createGain();
    this.compressorNode = ctx.createDynamicsCompressor();
    this.limiterNode = ctx.createDynamicsCompressor();
    this.masterGainNode = ctx.createGain();

    this.mainAnalyser = ctx.createAnalyser();
    this.mainAnalyser.fftSize = this.fftSize;
    this.mainAnalyser.smoothingTimeConstant = 0.78;

    this.meterSplitter = ctx.createChannelSplitter(2);
    this.leftAnalyser = ctx.createAnalyser();
    this.leftAnalyser.fftSize = 1024;
    this.rightAnalyser = ctx.createAnalyser();
    this.rightAnalyser.fftSize = 1024;

    this.freqData = new Uint8Array(this.mainAnalyser.frequencyBinCount);
    this.timeData = new Uint8Array(this.mainAnalyser.fftSize);
    this.leftTimeData = new Float32Array(this.leftAnalyser.fftSize);
    this.rightTimeData = new Float32Array(this.rightAnalyser.fftSize);

    // Wire Wet Chain
    this.inputGain.connect(this.preampNode);
    this.preampNode.connect(this.lrSplitter);

    // Left Graphic EQ chain
    let curL: AudioNode = this.lrSplitter;
    this.eqNodesL.forEach((node, i) => {
      if (i === 0) curL.connect(node, 0);
      else curL.connect(node);
      curL = node;
    });
    if (this.eqNodesL.length === 0) {
      this.lrSplitter.connect(this.leftTrimGain, 0);
    } else {
      curL.connect(this.leftTrimGain);
    }
    this.leftTrimGain.connect(this.lrMerger, 0, 0);

    // Right Graphic EQ chain
    let curR: AudioNode = this.lrSplitter;
    this.eqNodesR.forEach((node, i) => {
      if (i === 0) curR.connect(node, 1);
      else curR.connect(node);
      curR = node;
    });
    if (this.eqNodesR.length === 0) {
      this.lrSplitter.connect(this.rightTrimGain, 1);
    } else {
      curR.connect(this.rightTrimGain);
    }
    this.rightTrimGain.connect(this.lrMerger, 0, 1);

    // Parametric wet/dry parallel sum
    this.lrMerger.connect(this.paramDryGain);
    this.paramDryGain.connect(this.paramSumGain);

    let paramCur: AudioNode = this.lrMerger;
    for (const pNode of this.paramNodes) {
      paramCur.connect(pNode);
      paramCur = pNode;
    }
    paramCur.connect(this.paramWetGain);
    this.paramWetGain.connect(this.paramSumGain);

    // FX + Legacy tone filters
    const filterChain: AudioNode[] = [
      this.lowMidNode,
      this.midrangeNode,
      this.airNode,
      this.subBassNode,
      this.bassPunchNode,
      this.bassNode,
      this.deepBassNode,
      this.superBassNode,
      this.trebleNode,
      this.vocalNode,
      this.clarityNode,
      this.loudnessLowNode,
      this.loudnessHighNode,
      this.partyLowNode,
      this.partyMidNode,
      this.partyHighNode,
      this.partyDjFilterNode,
    ];
    let cursor: AudioNode = this.paramSumGain;
    for (const node of filterChain) {
      cursor.connect(node);
      cursor = node;
    }

    // Crossover wet/dry
    cursor.connect(this.xoverDryGain);
    this.xoverDryGain.connect(this.xoverOutGain);
    cursor.connect(this.subsonic1);
    this.subsonic1.connect(this.subsonic2);
    this.subsonic2.connect(this.hpf1);
    this.hpf1.connect(this.hpf2);
    this.hpf2.connect(this.lpf1);
    this.lpf1.connect(this.lpf2);
    this.lpf2.connect(this.xoverWetGain);
    this.xoverWetGain.connect(this.xoverOutGain);

    // M/S matrix
    this.xoverOutGain.connect(this.msSplitter);
    this.msSplitter.connect(this.midSumGain, 0);
    this.msSplitter.connect(this.midSumGain, 1);
    this.msSplitter.connect(this.sideDiffL, 0);
    this.msSplitter.connect(this.sideDiffR, 1);
    this.sideDiffL.connect(this.sideWidthGain);
    this.sideDiffR.connect(this.sideWidthGain);

    this.midSumGain.connect(this.lOutMid);
    this.midSumGain.connect(this.rOutMid);
    this.sideWidthGain.connect(this.lOutSide);
    this.sideWidthGain.connect(this.rOutSide);

    this.lOutMid.connect(this.msMerger, 0, 0);
    this.lOutSide.connect(this.msMerger, 0, 0);
    this.rOutMid.connect(this.msMerger, 0, 1);
    this.rOutSide.connect(this.msMerger, 0, 1);

    this.sideWidthGain.connect(this.haasDelay);
    this.haasDelay.connect(this.haasWetGain);
    this.haasWetGain.connect(this.msMerger, 0, 1);

    this.msMerger.connect(this.pannerNode);
    this.pannerNode.connect(this.gateGainNode);
    this.gateGainNode.connect(this.compressorNode);
    this.compressorNode.connect(this.limiterNode);
    this.limiterNode.connect(this.wetGainNode);

    // Dry Bypass Chain
    this.inputGain.connect(this.bypassGainNode);
    this.wetGainNode.connect(this.masterGainNode);
    this.bypassGainNode.connect(this.masterGainNode);

    this.masterGainNode.connect(this.mainAnalyser);
    this.mainAnalyser.connect(this.meterSplitter);
    this.meterSplitter.connect(this.leftAnalyser, 0);
    this.meterSplitter.connect(this.rightAnalyser, 1);
    this.mainAnalyser.connect(ctx.destination);

    // Connect DJ Decks to inputGain
    (['A', 'B'] as const).forEach((dId) => {
      const deck = this.djDecks[dId];
      if (!deck.gainNode) {
        deck.gainNode = ctx.createGain();
        deck.xfadeGain = ctx.createGain();
        deck.gainNode.connect(deck.xfadeGain);
        deck.xfadeGain.connect(this.inputGain!);
      }
      deck.gainNode.gain.value = deck.volume / 100;
    });
    this.setDjCrossfader(this.djCrossfader);
  }

  private disconnectProcessingNodes() {
    try { this.inputGain?.disconnect(); } catch { /* ignore */ }
    try { this.pan8dLfo?.stop(); } catch { /* ignore */ }
    const nodes: (AudioNode | null)[] = [
      this.preampNode,
      this.lrSplitter,
      ...this.eqNodesL,
      ...this.eqNodesR,
      this.leftTrimGain,
      this.rightTrimGain,
      this.lrMerger,
      this.paramDryGain,
      this.paramWetGain,
      this.paramSumGain,
      ...this.paramNodes,
      this.lowMidNode,
      this.midrangeNode,
      this.airNode,
      this.subBassNode,
      this.bassPunchNode,
      this.bassNode,
      this.deepBassNode,
      this.superBassNode,
      this.trebleNode,
      this.vocalNode,
      this.clarityNode,
      this.loudnessLowNode,
      this.loudnessHighNode,
      this.subsonic1,
      this.subsonic2,
      this.hpf1,
      this.hpf2,
      this.lpf1,
      this.lpf2,
      this.xoverDryGain,
      this.xoverWetGain,
      this.xoverOutGain,
      this.partyLowNode,
      this.partyMidNode,
      this.partyHighNode,
      this.partyDjFilterNode,
      this.msSplitter,
      this.midSumGain,
      this.sideDiffL,
      this.sideDiffR,
      this.sideWidthGain,
      this.lOutMid,
      this.lOutSide,
      this.rOutMid,
      this.rOutSide,
      this.msMerger,
      this.haasDelay,
      this.haasWetGain,
      this.pan8dLfo,
      this.pan8dDepth,
      this.pannerNode,
      this.gateGainNode,
      this.compressorNode,
      this.limiterNode,
      this.wetGainNode,
      this.bypassGainNode,
      this.masterGainNode,
      this.mainAnalyser,
      this.meterSplitter,
    ];
    for (const n of nodes) {
      try { n?.disconnect(); } catch { /* ignore */ }
    }
  }

  public setFftSize(size: 1024 | 2048 | 4096) {
    this.fftSize = size;
    if (this.mainAnalyser) {
      this.mainAnalyser.fftSize = size;
      this.freqData = new Uint8Array(this.mainAnalyser.frequencyBinCount);
      this.timeData = new Uint8Array(this.mainAnalyser.fftSize);
    }
  }

  public applyParameters(
    enabled: boolean,
    bandCount: EqBandCount,
    leftBands: EqBand[],
    rightBands: EqBand[],
    enhancements: EnhancementSettings
  ) {
    if (!this.ctx) return;
    if (bandCount !== this.currentBandCount) {
      this.buildGraph(bandCount);
    }

    const now = this.ctx.currentTime;
    this.lastGateEnabled = enhancements.gateEnabled;
    this.lastGateThresholdDb = enhancements.gateThresholdDb;

    if (this.wetGainNode && this.bypassGainNode) {
      this.wetGainNode.gain.setTargetAtTime(enabled ? 1 : 0, now, 0.015);
      this.bypassGainNode.gain.setTargetAtTime(enabled ? 0 : 1, now, 0.015);
    }

    if (this.preampNode) {
      const effectivePreamp = computeEffectivePreampDb(leftBands, enhancements);
      const preampLin = Math.pow(10, effectivePreamp / 20) * (enhancements.masterDrive ?? 1.0);
      this.preampNode.gain.setTargetAtTime(preampLin, now, 0.015);
    }

    const eqScale = Math.max(0, Math.min(2, (enhancements.eqIntensityPercent ?? 100) / 100));
    leftBands.forEach((b, idx) => {
      const node = this.eqNodesL[idx];
      if (node) {
        node.frequency.setTargetAtTime(b.frequency, now, 0.015);
        node.Q.setTargetAtTime(b.q, now, 0.015);
        node.gain.setTargetAtTime(b.gainDb * eqScale, now, 0.015);
      }
    });
    rightBands.forEach((b, idx) => {
      const node = this.eqNodesR[idx];
      if (node) {
        node.frequency.setTargetAtTime(b.frequency, now, 0.015);
        node.Q.setTargetAtTime(b.q, now, 0.015);
        node.gain.setTargetAtTime(b.gainDb * eqScale, now, 0.015);
      }
    });

    this.leftTrimGain?.gain.setTargetAtTime(Math.pow(10, (enhancements.leftVolDb ?? 0) / 20), now, 0.015);
    this.rightTrimGain?.gain.setTargetAtTime(Math.pow(10, (enhancements.rightVolDb ?? 0) / 20), now, 0.015);

    // 5-Point Parametric
    const pScale = enhancements.paramEnabled ? Math.max(0, Math.min(2, (enhancements.parametricSendPercent ?? 100) / 100)) : 0;
    this.paramWetGain?.gain.setTargetAtTime(pScale > 0 ? 1 : 0, now, 0.015);
    this.paramDryGain?.gain.setTargetAtTime(pScale > 0 ? 0 : 1, now, 0.015);
    enhancements.parametricPoints?.forEach((pt, idx) => {
      const n = this.paramNodes[idx];
      if (n) {
        n.type = pt.type;
        n.frequency.setTargetAtTime(pt.frequency, now, 0.015);
        n.Q.setTargetAtTime(pt.q, now, 0.015);
        n.gain.setTargetAtTime(pt.enabled ? pt.gainDb * pScale : 0, now, 0.015);
      }
    });

    this.lowMidNode?.frequency.setTargetAtTime(enhancements.lowMidFreq ?? 250, now, 0.015);
    this.lowMidNode?.Q.setTargetAtTime(enhancements.lowMidQ ?? 1.1, now, 0.015);
    this.lowMidNode?.gain.setTargetAtTime(enhancements.lowMidDb ?? 0, now, 0.015);
    this.midrangeNode?.frequency.setTargetAtTime(enhancements.midrangeFreq ?? 1000, now, 0.015);
    this.midrangeNode?.Q.setTargetAtTime(enhancements.midrangeQ ?? 1.2, now, 0.015);
    this.midrangeNode?.gain.setTargetAtTime(enhancements.midrangeDb ?? 0, now, 0.015);
    this.airNode?.frequency.setTargetAtTime(enhancements.airFreq ?? 11000, now, 0.015);
    this.airNode?.gain.setTargetAtTime(enhancements.airDb ?? 0, now, 0.015);

    // FX Rack
    const superLow = enhancements.superDsp ? 2.5 : 0;
    const superHigh = enhancements.superDsp ? 2.0 : 0;
    this.subBassNode?.gain.setTargetAtTime(enhancements.subBassEnabled ? enhancements.subBassDb : 0, now, 0.02);
    this.bassPunchNode?.gain.setTargetAtTime(enhancements.bassPunchEnabled ? enhancements.bassPunchDb : 0, now, 0.02);
    this.bassNode?.gain.setTargetAtTime(
      (enhancements.bassBoostEnabled ? (enhancements.bassBoost / 100) * 9 : 0) + superLow,
      now,
      0.02
    );
    this.deepBassNode?.gain.setTargetAtTime((enhancements.deepBass / 100) * 8, now, 0.02);
    this.superBassNode?.gain.setTargetAtTime((enhancements.superBass / 100) * 7, now, 0.02);
    this.trebleNode?.gain.setTargetAtTime((enhancements.trebleBoost / 100) * 9 + superHigh, now, 0.02);
    this.vocalNode?.gain.setTargetAtTime((enhancements.vocalEnhancer / 100) * 6, now, 0.02);
    this.clarityNode?.gain.setTargetAtTime((enhancements.clarityBoost / 100) * 5.5, now, 0.02);

    const contourF = enhancements.contourEnabled ? enhancements.contourPercent / 100 : 0;
    const loudPlus = enhancements.loudnessPlusEnabled ? enhancements.loudnessPlusDb : 0;
    this.loudnessLowNode?.gain.setTargetAtTime((enhancements.loudnessEnhancer / 100) * 5 + contourF * 4.5 + loudPlus * 0.45, now, 0.02);
    this.loudnessHighNode?.gain.setTargetAtTime((enhancements.loudnessEnhancer / 100) * 4 + contourF * 3.5 + loudPlus * 0.35, now, 0.02);

    // Crossover
    const xSend = enhancements.xoverSendEnabled ? enhancements.xoverSendPercent / 100 : 0;
    this.xoverWetGain?.gain.setTargetAtTime(xSend, now, 0.02);
    this.xoverDryGain?.gain.setTargetAtTime(1 - xSend, now, 0.02);
    if (this.subsonic1 && this.subsonic2) {
      const t = enhancements.subsonicEnabled ? 'highpass' : 'allpass';
      this.subsonic1.type = t;
      this.subsonic2.type = t;
      this.subsonic1.frequency.setTargetAtTime(enhancements.subsonicHz, now, 0.02);
      this.subsonic2.frequency.setTargetAtTime(enhancements.subsonicHz, now, 0.02);
    }
    if (this.hpf1 && this.hpf2) {
      this.hpf1.type = enhancements.highPassEnabled ? 'highpass' : 'allpass';
      this.hpf2.type = enhancements.highPassEnabled && enhancements.highPassSlope === 24 ? 'highpass' : 'allpass';
      this.hpf1.frequency.setTargetAtTime(enhancements.highPassHz, now, 0.02);
      this.hpf2.frequency.setTargetAtTime(enhancements.highPassHz, now, 0.02);
    }
    if (this.lpf1 && this.lpf2) {
      this.lpf1.type = enhancements.lowPassEnabled ? 'lowpass' : 'allpass';
      this.lpf2.type = enhancements.lowPassEnabled && enhancements.lowPassSlope === 24 ? 'lowpass' : 'allpass';
      this.lpf1.frequency.setTargetAtTime(enhancements.lowPassHz, now, 0.02);
      this.lpf2.frequency.setTargetAtTime(enhancements.lowPassHz, now, 0.02);
    }

    // Party 3-band kill/solo & DJ filter
    const anySolo = enhancements.partySoloLow || enhancements.partySoloMid || enhancements.partySoloHigh;
    const lowMute = enhancements.partyKillLow || (anySolo && !enhancements.partySoloLow);
    const midMute = enhancements.partyKillMid || (anySolo && !enhancements.partySoloMid);
    const highMute = enhancements.partyKillHigh || (anySolo && !enhancements.partySoloHigh);
    this.partyLowNode?.gain.setTargetAtTime(lowMute ? -36 : 0, now, 0.02);
    this.partyMidNode?.gain.setTargetAtTime(midMute ? -36 : 0, now, 0.02);
    this.partyHighNode?.gain.setTargetAtTime(highMute ? -36 : 0, now, 0.02);

    if (this.partyDjFilterNode) {
      const fVal = enhancements.partyDjFilter;
      if (Math.abs(fVal) < 2) {
        this.partyDjFilterNode.type = 'allpass';
      } else if (fVal < 0) {
        this.partyDjFilterNode.type = 'lowpass';
        const frac = (100 + fVal) / 100; // 0..1
        const hz = 180 * Math.pow(16000 / 180, frac);
        this.partyDjFilterNode.frequency.setTargetAtTime(hz, now, 0.02);
        this.partyDjFilterNode.Q.setTargetAtTime(2.5, now, 0.02);
      } else {
        this.partyDjFilterNode.type = 'highpass';
        const frac = fVal / 100;
        const hz = 30 * Math.pow(7500 / 30, frac);
        this.partyDjFilterNode.frequency.setTargetAtTime(hz, now, 0.02);
        this.partyDjFilterNode.Q.setTargetAtTime(2.5, now, 0.02);
      }
    }

    // 8D Auto-Pan LFO
    if (this.pan8dLfo && this.pan8dDepth) {
      this.pan8dLfo.frequency.setTargetAtTime(1 / Math.max(1, enhancements.party8dPeriodSec), now, 0.05);
      this.pan8dDepth.gain.setTargetAtTime(enhancements.party8dEnabled ? 0.85 : 0, now, 0.05);
    }

    // Spatial Width + Surround
    const surrFactor = enhancements.surroundEnabled ? enhancements.surroundEffect / 100 : 0;
    const headBoost = enhancements.headCrossfeed ? 0.14 : 0;
    const superWidth = enhancements.superDsp ? 0.25 : 0;
    const effectiveWidth =
      (enhancements.stereoWidth / 100) +
      (enhancements.virtualizer / 100) * 0.4 +
      surrFactor * 0.65 +
      headBoost +
      superWidth;
    this.sideWidthGain?.gain.setTargetAtTime(Math.min(2.4, effectiveWidth), now, 0.02);
    this.haasWetGain?.gain.setTargetAtTime(
      surrFactor * 0.28 + (enhancements.virtualizer / 100) * 0.2 + (enhancements.headCrossfeed ? 0.08 : 0),
      now,
      0.02
    );

    this.pannerNode?.pan.setTargetAtTime(enhancements.balance / 100, now, 0.015);

    // Dynamics Multiband Effective Compressor & Limiter
    if (this.compressorNode) {
      const avgThresh = (enhancements.lowDyn.thresholdDb + enhancements.midDyn.thresholdDb + enhancements.highDyn.thresholdDb) / 3;
      const avgRatio = (enhancements.lowDyn.ratio + enhancements.midDyn.ratio + enhancements.highDyn.ratio) / 3;
      const avgAtk = (enhancements.lowDyn.attackMs + enhancements.midDyn.attackMs + enhancements.highDyn.attackMs) / 3000;
      const avgRel = (enhancements.lowDyn.releaseMs + enhancements.midDyn.releaseMs + enhancements.highDyn.releaseMs) / 3000;
      const superComp = enhancements.superDsp && !enhancements.compressorEnabled;

      this.compressorNode.threshold.setTargetAtTime(
        enhancements.compressorEnabled ? avgThresh : superComp ? -18 : 0,
        now,
        0.02
      );
      this.compressorNode.ratio.setTargetAtTime(
        enhancements.compressorEnabled ? avgRatio : superComp ? 2.4 : 1,
        now,
        0.02
      );
      this.compressorNode.attack.setTargetAtTime(Math.max(0.002, avgAtk), now, 0.02);
      this.compressorNode.release.setTargetAtTime(Math.max(0.03, avgRel), now, 0.02);
    }

    if (this.limiterNode) {
      this.limiterNode.threshold.setTargetAtTime(
        enhancements.limiterEnabled ? enhancements.limiterCeilingDb : 0,
        now,
        0.02
      );
      this.limiterNode.ratio.setTargetAtTime(enhancements.limiterEnabled ? 20 : 1, now, 0.02);
      this.limiterNode.attack.setTargetAtTime(0.001, now, 0.01);
      this.limiterNode.release.setTargetAtTime(Math.max(0.01, enhancements.limiterReleaseMs / 1000), now, 0.01);
    }

    if (this.masterGainNode) {
      // Nominal 100% = unity; >100% up to 300% pushes gain smoothly
      const makeupLin = Math.pow(10, (enhancements.highDyn?.extraParam ?? 0) / 20);
      this.masterGainNode.gain.setTargetAtTime((enhancements.masterVolume / 100) * makeupLin, now, 0.02);
    }

    // Update KTV live mic parameters if open
    this.updateKtvMicParams(enhancements);
  }

  public stopCurrentAudio() {
    if (this.activeSourceStopper) {
      this.activeSourceStopper();
      this.activeSourceStopper = null;
    }
    if (this.audioElement) {
      this.audioElement.pause();
    }
    this.isPlayingState = false;
  }

  public async playBuiltInSource(sourceId: BuiltInAudioSourceId) {
    const ctx = this.ensureContext();
    this.stopCurrentAudio();
    if (!this.inputGain) return;

    if (sourceId === 'pink_noise') {
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const out = buffer.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
          b6 = white * 0.115926;
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(this.inputGain);
      src.start();
      this.isPlayingState = true;
      this.activeSourceStopper = () => {
        try { src.stop(); src.disconnect(); } catch { /* ignore */ }
      };
      return;
    }

    if (sourceId === 'freq_sweep') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = 0.22;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(18000, ctx.currentTime + 8);
      osc.connect(gain);
      gain.connect(this.inputGain);
      osc.start();
      const timer = window.setInterval(() => {
        if (!this.ctx) return;
        osc.frequency.cancelScheduledValues(this.ctx.currentTime);
        osc.frequency.setValueAtTime(25, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(18000, this.ctx.currentTime + 8);
      }, 8000);
      this.isPlayingState = true;
      this.activeSourceStopper = () => {
        window.clearInterval(timer);
        try { osc.stop(); osc.disconnect(); gain.disconnect(); } catch { /* ignore */ }
      };
      return;
    }

    if (sourceId === 'ambient_pad') {
      const freqs = [110, 164.81, 220, 277.18, 329.63, 440];
      const oscs: OscillatorNode[] = [];
      const padGain = ctx.createGain();
      padGain.gain.value = 0.08;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      padGain.connect(filter);
      filter.connect(this.inputGain);
      freqs.forEach((f, idx) => {
        const o = ctx.createOscillator();
        o.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        o.frequency.value = f;
        o.detune.value = (idx - 2.5) * 6;
        o.connect(padGain);
        o.start();
        oscs.push(o);
      });
      this.isPlayingState = true;
      this.activeSourceStopper = () => {
        oscs.forEach((o) => { try { o.stop(); o.disconnect(); } catch { /* ignore */ } });
        padGain.disconnect();
        filter.disconnect();
      };
      return;
    }

    // synth_groove: Full-spectrum musical loop
    const masterSynthGain = ctx.createGain();
    masterSynthGain.gain.value = 0.35;
    masterSynthGain.connect(this.inputGain);
    const bassPattern = [55, 55, 65.41, 73.42, 55, 55, 82.41, 65.41];
    let step = 0;

    const triggerStep = () => {
      if (!this.ctx || !this.isPlayingState) return;
      const t = this.ctx.currentTime;
      if (step % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(120, t);
        kick.frequency.exponentialRampToValueAtTime(40, t + 0.14);
        kGain.gain.setValueAtTime(0.65, t);
        kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        kick.connect(kGain);
        kGain.connect(masterSynthGain);
        kick.start(t);
        kick.stop(t + 0.24);
      }

      const bassOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(bassPattern[step % bassPattern.length], t);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, t);
      bGain.gain.setValueAtTime(0.28, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      bassOsc.connect(lp);
      lp.connect(bGain);
      bGain.connect(masterSynthGain);
      bassOsc.start(t);
      bassOsc.stop(t + 0.24);

      const leadNotes = [440, 523.25, 659.25, 880, 587.33, 659.25, 783.99, 1046.5];
      const lead = this.ctx.createOscillator();
      const lGain = this.ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(leadNotes[step % leadNotes.length], t);
      lGain.gain.setValueAtTime(0.14, t);
      lGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      lead.connect(lGain);
      lGain.connect(masterSynthGain);
      lead.start(t);
      lead.stop(t + 0.22);

      const noiseBuf = this.ctx.createBuffer(1, 2048, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const hat = this.ctx.createBufferSource();
      hat.buffer = noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const hGain = this.ctx.createGain();
      hGain.gain.setValueAtTime(step % 2 === 1 ? 0.16 : 0.06, t);
      hGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      hat.connect(hp);
      hp.connect(hGain);
      hGain.connect(masterSynthGain);
      hat.start(t);

      step++;
    };

    this.isPlayingState = true;
    triggerStep();
    const interval = window.setInterval(triggerStep, 240);
    this.activeSourceStopper = () => {
      window.clearInterval(interval);
      try { masterSynthGain.disconnect(); } catch { /* ignore */ }
    };
  }

  public async playTestTone(tone: TestToneId, durationSec = 1.6) {
    const ctx = this.ensureContext();
    this.stopCurrentAudio();
    if (!this.inputGain) return;

    const merger = ctx.createChannelMerger(2);
    const toneGain = ctx.createGain();
    toneGain.gain.value = 0.26;
    merger.connect(this.inputGain);

    let stopper: () => void = () => {};

    if (tone === 'left' || tone === 'right') {
      const ch = tone === 'left' ? 0 : 1;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone === 'left' ? 523.25 : 659.25, ctx.currentTime);
      osc.frequency.setValueAtTime(tone === 'left' ? 783.99 : 987.77, ctx.currentTime + 0.22);
      toneGain.gain.setValueAtTime(0.28, ctx.currentTime);
      toneGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
      osc.connect(toneGain);
      toneGain.connect(merger, 0, ch);
      osc.start();
      osc.stop(ctx.currentTime + 0.95);
      stopper = () => { try { osc.stop(); osc.disconnect(); merger.disconnect(); } catch { /* ignore */ } };
      this.isPlayingState = true;
      this.activeSourceStopper = stopper;
      window.setTimeout(() => {
        if (this.activeSourceStopper === stopper) {
          this.stopCurrentAudio();
        }
      }, 950);
      return;
    }

    if (tone === 'pink' || tone === 'white') {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if (tone === 'white') {
            d[i] = w * 0.04;
          } else {
            b0 = 0.99886 * b0 + w * 0.0555179;
            b1 = 0.99332 * b1 + w * 0.0750759;
            b2 = 0.96900 * b2 + w * 0.1538520;
            b3 = 0.86650 * b3 + w * 0.3104856;
            b4 = 0.55000 * b4 + w * 0.5329522;
            b5 = -0.7616 * b5 - w * 0.0168980;
            d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.04;
            b6 = w * 0.115926;
          }
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(toneGain);
      toneGain.connect(merger, 0, 0);
      toneGain.connect(merger, 0, 1);
      src.start();
      stopper = () => { try { src.stop(); src.disconnect(); merger.disconnect(); } catch { /* ignore */ } };
      this.isPlayingState = true;
      this.activeSourceStopper = stopper;
      return;
    }

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    if (tone === 'sweep') {
      osc.frequency.setValueAtTime(25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(16000, ctx.currentTime + 3.5);
    } else {
      osc.frequency.value = tone === '60hz' ? 60 : tone === '1khz' ? 1000 : 10000;
    }
    osc.connect(toneGain);
    toneGain.connect(merger, 0, 0);
    toneGain.connect(merger, 0, 1);
    osc.start();
    stopper = () => { try { osc.stop(); osc.disconnect(); merger.disconnect(); } catch { /* ignore */ } };
    this.isPlayingState = true;
    this.activeSourceStopper = stopper;

    window.setTimeout(() => {
      if (this.activeSourceStopper === stopper) {
        this.stopCurrentAudio();
      }
    }, (tone === 'sweep' ? 3.5 : durationSec) * 1000);
  }

  public async playAudioFile(file: File, onTimeUpdate?: (cur: number, dur: number) => void, onEnded?: () => void): Promise<string> {
    const ctx = this.ensureContext();
    this.stopCurrentAudio();
    if (!this.inputGain) return '';

    const url = URL.createObjectURL(file);
    const el = new Audio();
    el.src = url;
    el.crossOrigin = 'anonymous';
    this.audioElement = el;

    if (onTimeUpdate) {
      el.ontimeupdate = () => onTimeUpdate(el.currentTime, el.duration || 0);
    }
    if (onEnded) {
      el.onended = onEnded;
    }

    this.mediaElementSource = ctx.createMediaElementSource(el);
    this.mediaElementSource.connect(this.inputGain);
    await el.play();
    this.isPlayingState = true;

    this.activeSourceStopper = () => {
      try {
        el.pause();
        this.mediaElementSource?.disconnect();
        URL.revokeObjectURL(url);
      } catch { /* ignore */ }
    };
    return file.name;
  }

  public seekAudioFile(seconds: number) {
    if (this.audioElement && Number.isFinite(seconds)) {
      this.audioElement.currentTime = Math.max(0, Math.min(this.audioElement.duration || seconds, seconds));
    }
  }

  public getAudioElementTime(): { currentTime: number; duration: number } {
    return {
      currentTime: this.audioElement?.currentTime ?? 0,
      duration: this.audioElement?.duration ?? 0,
    };
  }

  // KTV Microphone Live Stream (Echo + Delay + Reverb + LowCut + AntiFeedback)
  public async toggleKtvMic(enable: boolean, enhancements: EnhancementSettings): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!enable) {
      this.stopKtvMic();
      return false;
    }
    if (this.micStream) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone API unavailable');
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.micStream = stream;
    this.micSource = ctx.createMediaStreamSource(stream);
    this.micLowCut = ctx.createBiquadFilter();
    this.micLowCut.type = 'highpass';
    this.micLowCut.frequency.value = 110;
    this.micNotch = ctx.createBiquadFilter();
    this.micNotch.type = 'notch';
    this.micNotch.frequency.value = 3400;
    this.micNotch.Q.value = 5;

    this.micDryGain = ctx.createGain();
    this.micEchoDelay = ctx.createDelay(1.0);
    this.micEchoFeedback = ctx.createGain();
    this.micEchoWetGain = ctx.createGain();
    this.micReverbConvolver = ctx.createConvolver();
    this.micReverbConvolver.buffer = this.createImpulseResponse(ctx, 1.4, 2.5);
    this.micReverbWetGain = ctx.createGain();
    this.micMasterGain = ctx.createGain();

    this.micSource.connect(this.micLowCut);
    this.micLowCut.connect(this.micNotch);
    this.micNotch.connect(this.micDryGain);
    this.micDryGain.connect(this.micMasterGain);

    this.micNotch.connect(this.micEchoDelay);
    this.micEchoDelay.connect(this.micEchoFeedback);
    this.micEchoFeedback.connect(this.micEchoDelay);
    this.micEchoDelay.connect(this.micEchoWetGain);
    this.micEchoWetGain.connect(this.micMasterGain);

    this.micNotch.connect(this.micReverbConvolver);
    this.micReverbConvolver.connect(this.micReverbWetGain);
    this.micReverbWetGain.connect(this.micMasterGain);

    if (this.inputGain) {
      this.micMasterGain.connect(this.inputGain);
    }
    this.updateKtvMicParams(enhancements);
    this.isPlayingState = true;
    return true;
  }

  private createImpulseResponse(ctx: AudioContext, duration = 1.4, decay = 2.5): AudioBuffer {
    const length = ctx.sampleRate * duration;
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return impulse;
  }

  private updateKtvMicParams(e: EnhancementSettings) {
    if (!this.ctx || !this.micMasterGain) return;
    const now = this.ctx.currentTime;
    this.micMasterGain.gain.setTargetAtTime(e.ktvMicEnabled ? e.ktvMicGain / 100 : 0, now, 0.02);
    this.micLowCut?.frequency.setTargetAtTime(e.ktvLowCut ? 120 : 20, now, 0.02);
    if (this.micNotch) {
      this.micNotch.type = e.ktvAntiFeedback ? 'notch' : 'allpass';
    }
    this.micDryGain?.gain.setTargetAtTime(1.0, now, 0.02);
    this.micEchoDelay?.delayTime.setTargetAtTime(Math.max(0.03, e.ktvEchoTimeMs / 1000), now, 0.02);
    this.micEchoFeedback?.gain.setTargetAtTime(Math.min(0.82, e.ktvEchoRepeat / 100), now, 0.02);
    this.micEchoWetGain?.gain.setTargetAtTime((e.ktvEchoMix / 100) * 0.75, now, 0.02);
    this.micReverbWetGain?.gain.setTargetAtTime((e.ktvReverbMix / 100) * 0.85, now, 0.02);
  }

  public stopKtvMic() {
    try {
      this.micSource?.disconnect();
      this.micMasterGain?.disconnect();
      this.micStream?.getTracks().forEach((t) => t.stop());
    } catch { /* ignore */ }
    this.micStream = null;
    this.micSource = null;
    this.micMasterGain = null;
  }

  // Dual DJ Deck Methods
  public async loadDjDeckFile(deckId: 'A' | 'B', file: File) {
    const ctx = this.ensureContext();
    const ab = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(ab);
    const deck = this.djDecks[deckId];
    this.stopDjDeck(deckId);
    deck.buffer = decoded;
    deck.trackName = file.name;
    deck.duration = decoded.duration;
    deck.pausedOffset = 0;
    deck.currentTime = 0;
  }

  public loadDjDeckDemo(deckId: 'A' | 'B') {
    const ctx = this.ensureContext();
    const dur = 8;
    const len = ctx.sampleRate * dur;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    const bpm = deckId === 'A' ? 124 : 132;
    const beatSamples = Math.floor((60 / bpm) * ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const beatPos = i % beatSamples;
        const env = Math.exp(-beatPos / (ctx.sampleRate * 0.09));
        const freq = deckId === 'A' ? 55 + 65 * env : 65 + 85 * env;
        const kick = Math.sin((2 * Math.PI * freq * beatPos) / ctx.sampleRate) * env * 0.55;
        const chordFreq = deckId === 'A' ? 220 : 293.66;
        const pad = Math.sin((2 * Math.PI * chordFreq * (ch === 0 ? 1 : 1.004) * i) / ctx.sampleRate) * 0.12;
        data[i] = kick + pad;
      }
    }
    this.stopDjDeck(deckId);
    const deck = this.djDecks[deckId];
    deck.buffer = buf;
    deck.trackName = deckId === 'A' ? 'Studio House 124 BPM' : 'Electro Peak 132 BPM';
    deck.duration = dur;
    deck.pausedOffset = 0;
    deck.currentTime = 0;
  }

  public toggleDjDeckPlay(deckId: 'A' | 'B'): boolean {
    const ctx = this.ensureContext();
    const deck = this.djDecks[deckId];
    if (!deck.buffer) {
      this.loadDjDeckDemo(deckId);
    }
    if (deck.playing) {
      deck.pausedOffset = (deck.pausedOffset + (ctx.currentTime - deck.startedAt) * (deck.speed / 100)) % Math.max(0.1, deck.duration);
      this.stopDjDeck(deckId);
      return false;
    }
    if (!deck.buffer || !deck.gainNode) return false;
    const src = ctx.createBufferSource();
    src.buffer = deck.buffer;
    src.loop = true;
    src.playbackRate.value = deck.speed / 100;
    src.connect(deck.gainNode);
    src.start(0, deck.pausedOffset);
    deck.bufferSrc = src;
    deck.startedAt = ctx.currentTime;
    deck.playing = true;
    this.isPlayingState = true;
    return true;
  }

  public cueDjDeck(deckId: 'A' | 'B') {
    const wasPlaying = this.djDecks[deckId].playing;
    this.stopDjDeck(deckId);
    this.djDecks[deckId].pausedOffset = 0;
    this.djDecks[deckId].currentTime = 0;
    if (wasPlaying) {
      this.toggleDjDeckPlay(deckId);
    }
  }

  private stopDjDeck(deckId: 'A' | 'B') {
    const deck = this.djDecks[deckId];
    try {
      deck.bufferSrc?.stop();
      deck.bufferSrc?.disconnect();
    } catch { /* ignore */ }
    deck.bufferSrc = null;
    deck.playing = false;
    if (!this.djDecks.A.playing && !this.djDecks.B.playing && !this.activeSourceStopper && !this.micStream) {
      this.isPlayingState = false;
    }
  }

  public setDjDeckVolume(deckId: 'A' | 'B', volPercent: number) {
    this.djDecks[deckId].volume = volPercent;
    if (this.ctx && this.djDecks[deckId].gainNode) {
      this.djDecks[deckId].gainNode!.gain.setTargetAtTime(volPercent / 100, this.ctx.currentTime, 0.015);
    }
  }

  public setDjDeckSpeed(deckId: 'A' | 'B', speedPercent: number) {
    this.djDecks[deckId].speed = speedPercent;
    if (this.ctx && this.djDecks[deckId].bufferSrc) {
      this.djDecks[deckId].bufferSrc!.playbackRate.setTargetAtTime(speedPercent / 100, this.ctx.currentTime, 0.02);
    }
  }

  public setDjCrossfader(val0to1: number) {
    this.djCrossfader = Math.max(0, Math.min(1, val0to1));
    const gainA = Math.cos(this.djCrossfader * Math.PI * 0.5);
    const gainB = Math.sin(this.djCrossfader * Math.PI * 0.5);
    if (this.ctx) {
      this.djDecks.A.xfadeGain?.gain.setTargetAtTime(gainA, this.ctx.currentTime, 0.015);
      this.djDecks.B.xfadeGain?.gain.setTargetAtTime(gainB, this.ctx.currentTime, 0.015);
    }
  }

  public getDjDeckStatus(deckId: 'A' | 'B'): DjDeckStatus {
    const d = this.djDecks[deckId];
    let cur = d.pausedOffset;
    if (d.playing && this.ctx && d.duration > 0) {
      cur = (d.pausedOffset + (this.ctx.currentTime - d.startedAt) * (d.speed / 100)) % d.duration;
    }
    return {
      trackName: d.trackName,
      playing: d.playing,
      currentTime: cur,
      duration: d.duration,
      volume: d.volume,
      speed: d.speed,
    };
  }

  // Synthesized DJ Soundboard Pads (real Web Audio triggers)
  public triggerDjPad(padId: DjPadId) {
    const ctx = this.ensureContext();
    if (!this.inputGain) return;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0.45;
    out.connect(this.inputGain);

    if (padId === 'kick') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.18);
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g); g.connect(out);
      osc.start(t); osc.stop(t + 0.26);
    } else if (padId === 'horn') {
      [330, 415.3, 493.88].forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.18, t);
        g.gain.setValueAtTime(0.18, t + 0.22);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(g); g.connect(out);
        osc.start(t); osc.stop(t + 0.46);
      });
    } else if (padId === 'laser') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(2200, t);
      osc.frequency.exponentialRampToValueAtTime(120, t + 0.28);
      g.gain.setValueAtTime(0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(g); g.connect(out);
      osc.start(t); osc.stop(t + 0.31);
    } else if (padId === 'chime') {
      [1567.98, 2093].forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.35, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
        osc.connect(g); g.connect(out);
        osc.start(t); osc.stop(t + 0.95);
      });
    } else {
      // Snare / Slap / Clap / Crash synthesized bursts
      const dur = padId === 'crash' || padId === 'clap' ? 0.55 : 0.16;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = padId === 'slap' || padId === 'clap' ? 'bandpass' : 'highpass';
      f.frequency.value = padId === 'snare' ? 1200 : padId === 'clap' ? 1800 : 3200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.65, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(g); g.connect(out);
      src.start(t);
    }
  }

  public getLiveMeterData(): LiveMeterData {
    const active = Boolean(
      this.ctx &&
      this.mainAnalyser &&
      this.leftAnalyser &&
      this.rightAnalyser &&
      (this.isPlayingState || this.djDecks.A.playing || this.djDecks.B.playing || this.micStream)
    );

    if (!active || !this.ctx || !this.mainAnalyser || !this.leftAnalyser || !this.rightAnalyser) {
      return {
        isPlaying: false,
        sampleRate: this.ctx?.sampleRate ?? 48000,
        leftRmsDb: -60,
        rightRmsDb: -60,
        leftPeakDb: -60,
        rightPeakDb: -60,
        compressorReductionDb: 0,
        frequencyBins: new Uint8Array(0),
        timeDomainData: new Uint8Array(0),
      };
    }

    this.mainAnalyser.getByteFrequencyData(this.freqData);
    this.mainAnalyser.getByteTimeDomainData(this.timeData);
    this.leftAnalyser.getFloatTimeDomainData(this.leftTimeData);
    this.rightAnalyser.getFloatTimeDomainData(this.rightTimeData);

    const calcMetrics = (buf: Float32Array) => {
      let sumSq = 0;
      let peak = 0;
      for (let i = 0; i < buf.length; i++) {
        const abs = Math.abs(buf[i]);
        if (abs > peak) peak = abs;
        sumSq += buf[i] * buf[i];
      }
      const rms = Math.sqrt(sumSq / Math.max(1, buf.length));
      const rmsDb = rms > 1e-5 ? Math.max(-60, 20 * Math.log10(rms)) : -60;
      const peakDb = peak > 1e-5 ? Math.max(-60, 20 * Math.log10(peak)) : -60;
      return { rmsDb, peakDb };
    };

    const left = calcMetrics(this.leftTimeData);
    const right = calcMetrics(this.rightTimeData);

    // Envelope Noise Gate
    if (this.gateGainNode && this.lastGateEnabled) {
      const avgRms = (left.rmsDb + right.rmsDb) * 0.5;
      const targetGain = avgRms < this.lastGateThresholdDb ? 0.05 : 1.0;
      this.gateGainNode.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.03);
    } else if (this.gateGainNode) {
      this.gateGainNode.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.02);
    }

    return {
      isPlaying: true,
      sampleRate: this.ctx.sampleRate,
      leftRmsDb: left.rmsDb,
      rightRmsDb: right.rmsDb,
      leftPeakDb: left.peakDb,
      rightPeakDb: right.peakDb,
      compressorReductionDb: this.compressorNode?.reduction ?? 0,
      frequencyBins: this.freqData,
      timeDomainData: this.timeData,
    };
  }

  public dispose() {
    this.stopCurrentAudio();
    this.stopKtvMic();
    this.stopDjDeck('A');
    this.stopDjDeck('B');
    this.disconnectProcessingNodes();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
