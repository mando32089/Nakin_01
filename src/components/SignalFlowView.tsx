import React, { useState } from 'react';
import { Pause, Play, Square } from 'lucide-react';
import type { TestToneId, WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import type { ConsoleModuleId, EnhancementSettings, EqBandCount } from '../dsp/types';

interface SignalFlowViewProps {
  engine: WebAudioDspEngine | null;
  eqEnabled: boolean;
  isPlaying: boolean;
  bandCount: EqBandCount;
  outputRouteLabel: string;
  enhancements: EnhancementSettings;
  audioTitle: string;
  onJumpModule: (id: ConsoleModuleId) => void;
  onTogglePlay: () => void;
  onStopAudio: () => void;
  onSelectLocalFile: () => void;
  onChangeRoute: (route: 'Phone Speaker' | 'Wired Headset' | 'Bluetooth A2DP' | 'USB DAC') => void;
}

const TEST_TONES: { id: TestToneId; label: string }[] = [
  { id: 'left', label: 'LEFT' },
  { id: 'right', label: 'RIGHT' },
  { id: 'pink', label: 'PINK' },
  { id: 'white', label: 'WHITE' },
  { id: 'sweep', label: 'SWEEP' },
  { id: '60hz', label: '60 Hz' },
  { id: '1khz', label: '1 kHz' },
  { id: '10khz', label: '10 kHz' },
];

const ROUTES: { value: 'Phone Speaker' | 'Wired Headset' | 'Bluetooth A2DP' | 'USB DAC'; label: string }[] = [
  { value: 'Phone Speaker', label: 'ลำโพงเครื่อง' },
  { value: 'Wired Headset', label: 'หูฟังมีสาย 3.5mm' },
  { value: 'Bluetooth A2DP', label: 'Bluetooth A2DP' },
  { value: 'USB DAC', label: 'USB-C Hi-Res DAC' },
];

export const SignalFlowView: React.FC<SignalFlowViewProps> = ({
  engine,
  eqEnabled,
  isPlaying,
  bandCount,
  outputRouteLabel,
  enhancements,
  audioTitle,
  onJumpModule,
  onTogglePlay,
  onStopAudio,
  onSelectLocalFile,
  onChangeRoute,
}) => {
  const [activeTone, setActiveTone] = useState<TestToneId | null>(null);
  const [routeOpen, setRouteOpen] = useState(false);

  const routeThai = ROUTES.find((r) => r.value === outputRouteLabel)?.label ?? outputRouteLabel;

  const topBlocks: { id: ConsoleModuleId; title: string; sub: string; active: boolean }[] = [
    { id: 'mic', title: 'SOURCE', sub: isPlaying ? 'LIVE AUDIO' : 'APPS', active: true },
    { id: 'con', title: 'PREAMP', sub: `${enhancements.preampDb.toFixed(1)} dB`, active: true },
    { id: 'eq', title: 'GRAPHIC', sub: eqEnabled ? `${bandCount} BAND` : 'BYPASS', active: eqEnabled },
    { id: 'par', title: 'PARAM', sub: `${enhancements.parametricPoints?.length ?? 5} PT`, active: enhancements.paramEnabled },
    { id: 'fx', title: 'TONE / BASS', sub: enhancements.subBassEnabled || enhancements.bassBoostEnabled ? 'ACTIVE' : 'FLAT', active: enhancements.subBassEnabled || enhancements.bassBoostEnabled || enhancements.superDsp },
    { id: 'xov', title: 'XOVER', sub: enhancements.highPassEnabled || enhancements.lowPassEnabled ? 'FILTER' : 'OPEN', active: enhancements.highPassEnabled || enhancements.lowPassEnabled || enhancements.subsonicEnabled },
  ];

  // Bottom row visual order is right-to-left in signal path (GATE -> COMP -> LIMITER -> FX -> OUTPUT)
  const bottomBlocks: { id: ConsoleModuleId; title: string; sub: string; active: boolean }[] = [
    { id: 'spa', title: 'OUTPUT', sub: outputRouteLabel.toUpperCase(), active: true },
    { id: 'fx', title: 'FX', sub: 'BASS·3D·LOUD', active: enhancements.surroundEnabled || enhancements.loudnessPlusEnabled },
    { id: 'dyn', title: 'LIMITER', sub: `${enhancements.limiterCeilingDb.toFixed(0)} dB`, active: enhancements.limiterEnabled },
    { id: 'dyn', title: 'COMP', sub: '3 BAND', active: enhancements.compressorEnabled },
    { id: 'dyn', title: 'GATE', sub: `${enhancements.gateThresholdDb} dB`, active: enhancements.gateEnabled },
  ];

  const renderBlock = (b: { id: ConsoleModuleId; title: string; sub: string; active: boolean }, key: string) => (
    <button
      key={key}
      type="button"
      onClick={() => onJumpModule(b.id)}
      className={`flex-1 min-w-[54px] h-[68px] md:h-24 rounded-lg border px-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
        b.active
          ? 'bg-gradient-to-b from-[#133339] to-[#0c1b20] border-[#2dd4bf] text-cyan-200 shadow-[0_0_10px_rgba(45,212,191,0.16)]'
          : 'bg-[#121821] border-[#2d3847] text-slate-300 hover:border-slate-500'
      }`}
    >
      <span className="text-[10px] md:text-[11px] font-mono font-bold text-slate-100 leading-tight text-center">{b.title}</span>
      <span className="text-[8px] md:text-[9px] font-mono text-cyan-300/90 text-center leading-tight">{b.sub}</span>
    </button>
  );

  return (
    <section aria-label="Signal Chain Block Diagram and Test Tones" className="w-full flex-1 min-h-0 flex flex-col gap-1">
      <div className="text-[11px] font-bold text-amber-400 shrink-0 leading-tight">เสียงออกที่: {routeThai}</div>

      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 gap-2">
        {/* Left: Interactive 2-Row DSP Signal Path */}
        <div className="sm:col-span-8 rounded-xl border border-[#2c3847] bg-[#0b1017] p-2.5 flex flex-col justify-center gap-1.5 relative min-h-0">
          {/* Top Row: SOURCE -> PREAMP -> GRAPHIC -> PARAM -> TONE -> XOVER */}
          <div className="flex items-center">
            {topBlocks.map((b, idx) => (
              <React.Fragment key={b.title}>
                {renderBlock(b, b.title)}
                {idx < topBlocks.length - 1 && (
                  <div className="w-2 md:w-3 h-[2px] bg-amber-400/80 shrink-0" aria-hidden="true" />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Right Vertical Drop Connector */}
          <div className="flex justify-end pr-[7%]" aria-hidden="true">
            <div className="w-[2px] h-3 bg-amber-400/80" />
          </div>

          {/* Bottom Row: OUTPUT <- FX <- LIMITER <- COMP <- GATE */}
          <div className="flex items-center pl-[14%]">
            {bottomBlocks.map((b, idx) => (
              <React.Fragment key={b.title}>
                {renderBlock(b, `bot-${b.title}`)}
                {idx < bottomBlocks.length - 1 && (
                  <div className="w-2 md:w-3 h-[2px] bg-amber-400/80 shrink-0" aria-hidden="true" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Right: Test Tones (4x2), Mini Player, Bluetooth / Settings */}
        <div className="sm:col-span-4 flex flex-col gap-1.5 justify-between min-h-0">
          {/* Test Tone Panel */}
          <div className="rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex flex-col gap-1">
            <div className="text-[11px] font-mono font-bold text-cyan-300 leading-tight">เสียงทดสอบ (เช็กสาย / ลำโพง)</div>
            <div className="grid grid-cols-4 gap-1">
              {TEST_TONES.map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => {
                    setActiveTone(tone.id);
                    void engine?.playTestTone(tone.id);
                    window.setTimeout(() => setActiveTone((c) => (c === tone.id ? null : c)), 1400);
                  }}
                  className={`h-8 rounded-md border text-[10px] font-mono font-bold cursor-pointer ${
                    activeTone === tone.id
                      ? 'bg-[#153a40] border-cyan-400 text-cyan-100'
                      : 'bg-[#161c26] border-[#2d3847] text-slate-100 hover:bg-[#1e2634]'
                  }`}
                >
                  {tone.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mini Player Panel */}
          <div className="rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex flex-col gap-1">
            <div className="text-[11px] font-mono font-bold text-cyan-300 truncate leading-tight">
              เครื่องเล่น · {isPlaying ? audioTitle : 'ยังไม่ได้เลือกเพลง'}
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={onSelectLocalFile}
                className="h-8 rounded-md border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-[11px] font-bold text-slate-100 cursor-pointer"
              >
                เลือกเพลง
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label="Toggle player"
                className="h-8 rounded-md border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] flex items-center justify-center text-slate-100 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 text-emerald-400" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onStopAudio}
                aria-label="Stop playback"
                className="h-8 rounded-md border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] flex items-center justify-center text-slate-100 cursor-pointer"
              >
                <Square className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Output Routing Popover + Bottom Action Row */}
          {routeOpen && (
            <div className="grid grid-cols-2 gap-1 p-1.5 rounded-lg border border-cyan-500/40 bg-[#0d1520]">
              {ROUTES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => {
                    onChangeRoute(r.value);
                    setRouteOpen(false);
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                    outputRouteLabel === r.value
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                      : 'bg-[#161c26] text-slate-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setRouteOpen((p) => !p)}
              className="h-8 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-[11px] font-mono font-bold text-slate-100 cursor-pointer"
            >
              BLUETOOTH...
            </button>
            <button
              type="button"
              onClick={() => onJumpModule('adv')}
              className="h-8 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-[11px] font-bold text-slate-100 cursor-pointer"
            >
              ตั้งค่าเสียง...
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Hardware Status Footer */}
      <div className="text-[10px] font-mono text-slate-300 shrink-0 truncate leading-tight">
        SESSION 0 (ALL AUDIO) · CONTROL OK · {eqEnabled ? 'EQ ACTIVE' : 'BYPASS'} · DSP {bandCount} BANDS L/R · {enhancements.compressorEnabled ? 'MBC ON' : 'MBC OFF'} · {enhancements.limiterEnabled ? 'LIMITER ON' : 'LIMITER OFF'} · FRAME {enhancements.latencyMode === 'fast' ? '10 ms' : enhancements.latencyMode === 'mid' ? '20 ms' : '40 ms'}
      </div>
    </section>
  );
};
