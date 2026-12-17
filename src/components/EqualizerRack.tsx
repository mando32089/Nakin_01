import React, { useState } from 'react';
import { BAND_FREQUENCIES, formatFrequencyLabel } from '../dsp/eqMath';
import type { EqBandCount } from '../dsp/types';

interface EqualizerRackProps {
  bandCount: EqBandCount;
  leftGainsDb: number[];
  rightGainsDb: number[];
  leftVolDb: number;
  rightVolDb: number;
  linkLR: boolean;
  eqEnabled: boolean;
  sweepActive: boolean;
  autoActive: boolean;
  earActive: boolean;
  onBandCountChange: (count: EqBandCount) => void;
  onLeftBandGainChange: (index: number, gainDb: number) => void;
  onRightBandGainChange: (index: number, gainDb: number) => void;
  onLeftVolChange: (db: number) => void;
  onRightVolChange: (db: number) => void;
  onToggleLinkLR: () => void;
  onToggleEnabled: () => void;
  onTriggerSweep: () => void;
  onToggleAuto: () => void;
  onToggleEar: () => void;
  onFineTuneZero: () => void;
  onOpenSpa: () => void;
}

const EQ_BAND_OPTIONS: { count: EqBandCount; label: string }[] = [
  { count: 5, label: 'EQ 5' },
  { count: 10, label: 'EQ 10' },
  { count: 15, label: 'EQ 15' },
  { count: 30, label: 'EQ 30' },
  { count: 35, label: 'EQ 35' },
  { count: 45, label: 'EQ 45' },
  { count: 60, label: 'EQ 60' },
];

export const EqualizerRack: React.FC<EqualizerRackProps> = ({
  bandCount,
  leftGainsDb,
  rightGainsDb,
  leftVolDb,
  rightVolDb,
  linkLR,
  eqEnabled,
  sweepActive,
  autoActive,
  earActive,
  onBandCountChange,
  onLeftBandGainChange,
  onRightBandGainChange,
  onLeftVolChange,
  onRightVolChange,
  onToggleLinkLR,
  onToggleEnabled,
  onTriggerSweep,
  onToggleAuto,
  onToggleEar,
  onFineTuneZero,
  onOpenSpa,
}) => {
  const [fineStep, setFineStep] = useState(false);
  const freqs = BAND_FREQUENCIES[bandCount];

  const renderChannelRow = (
    channel: 'L' | 'R',
    gains: number[],
    onGainChange: (idx: number, val: number) => void
  ) => {
    const isL = channel === 'L';
    const ledColor = isL ? 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]' : 'bg-orange-400 shadow-[0_0_6px_#fb923c]';
    const textAccent = isL ? 'text-cyan-400' : 'text-orange-400';

    return (
      <div className="flex-1 min-h-0 flex items-stretch rounded-lg border border-[#2a3444] bg-[#0b1017] overflow-hidden">
        {/* Left badge: L / R + band count */}
        <div className="w-11 shrink-0 border-r border-[#1f2836] bg-[#101620] flex flex-col items-center justify-between py-2">
          <span className={`w-2.5 h-2.5 rounded-full ${ledColor}`} />
          <div className="flex flex-col items-center leading-tight">
            <span className={`text-sm font-mono font-bold ${textAccent}`}>{channel}</span>
            <span className="text-[9px] font-mono font-semibold text-cyan-500 mt-0.5">{bandCount}</span>
            <span className="text-[7px] font-mono text-slate-400">BAND</span>
          </div>
          <span className="text-[8px] font-mono text-slate-500">dB</span>
        </div>

        {/* Multi-band horizontal scrollable fader array */}
        <div className="console-scroll flex-1 min-w-0 flex items-stretch overflow-x-auto px-1.5 py-1 gap-0.5">
          {freqs.map((hz, idx) => {
            const val = gains[idx] ?? 0;
            const norm = (val + 15) / 30;
            return (
              <div
                key={`${channel}-${hz}-${idx}`}
                className="flex flex-col items-center justify-between shrink-0 min-w-[26px] flex-1 py-0.5"
              >
                <span className={`text-[9px] font-mono font-semibold tabular-nums ${textAccent}`}>
                  {Math.abs(val) < 0.05 ? '0' : val > 0 ? `+${val.toFixed(fineStep ? 1 : 0)}` : val.toFixed(fineStep ? 1 : 0)}
                </span>

                <div className="relative flex-1 w-full min-h-[58px] flex items-center justify-center my-0.5">
                  <div className="w-[2px] h-full bg-[#1e293b] rounded relative">
                    {/* Center 0 dB tick */}
                    <span className="absolute left-1/2 top-1/2 -translate-x-1/2 w-2.5 h-[1px] bg-slate-600" />
                  </div>
                  <div
                    style={{ bottom: `calc(${norm * 100}% - 5px)` }}
                    className="pointer-events-none absolute w-5 h-2.5 rounded-[3px] border border-slate-900 bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 shadow"
                  />
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={fineStep ? 0.1 : 0.5}
                    value={val}
                    aria-label={`${channel} ${formatFrequencyLabel(hz)}Hz band`}
                    onChange={(e) => onGainChange(idx, Number(e.target.value))}
                    onDoubleClick={() => onGainChange(idx, 0)}
                    className="eq-slider-vertical absolute inset-0 w-full h-full opacity-0 cursor-ns-resize z-10"
                  />
                </div>

                <span className="text-[8px] font-mono text-slate-300 tracking-tighter whitespace-nowrap">
                  {formatFrequencyLabel(hz)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderVolStrip = (label: string, sub: string, db: number, onChange: (v: number) => void, accent: string) => {
    const norm = (db + 18) / 30;
    return (
      <div className="channel-strip-metal w-14 lg:w-16 shrink-0 rounded-lg border border-[#2d3847] flex flex-col items-center justify-between py-2 px-1">
        <div className="text-center leading-tight">
          <div className="text-[10px] font-mono font-bold text-slate-100">{label}</div>
          <div className="text-[8px] font-mono text-slate-400">{sub}</div>
        </div>

        <button
          type="button"
          onClick={onOpenSpa}
          className="text-[8px] font-mono text-slate-300 hover:text-cyan-300 flex items-center gap-0.5 cursor-pointer"
        >
          <span>SET</span>
          <span
            className="w-2.5 h-2.5 rounded-full border inline-flex items-center justify-center"
            style={{ borderColor: accent }}
          >
            <span className="w-1 h-1 rounded-full" style={{ backgroundColor: accent }} />
          </span>
        </button>

        <div className="relative flex-1 w-full min-h-[120px] flex items-center justify-center my-1">
          <div className="w-1 h-full bg-[#090d13] rounded border border-[#1e2736]" />
          <div
            style={{ bottom: `calc(${norm * 100}% - 11px)` }}
            className="pointer-events-none fader-cap-hardware absolute w-7 h-5 rounded-[3px] border border-black"
          />
          <input
            type="range"
            min={-18}
            max={12}
            step={0.5}
            value={db}
            aria-label={`${label} gain`}
            onChange={(e) => onChange(Number(e.target.value))}
            onDoubleClick={() => onChange(0)}
            className="eq-slider-vertical absolute inset-0 w-full h-full opacity-0 cursor-ns-resize z-10"
          />
        </div>

        <div className="w-full py-1 rounded bg-[#090c11] border border-[#25303f] text-center text-[9px] font-mono font-bold text-slate-100 tabular-nums">
          {db >= 0 ? `+${db.toFixed(1)}` : db.toFixed(1)} dB
        </div>
      </div>
    );
  };

  return (
    <section aria-label="Dual Stereo Graphic Equalizer" className="w-full flex-1 min-h-0 flex flex-col gap-1.5">
      {/* Top EQ Band & Utility Toolbar matching Screenshot 2 */}
      <div className="console-scroll flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0">
        {EQ_BAND_OPTIONS.map((opt) => {
          const active = bandCount === opt.count;
          return (
            <button
              key={opt.count}
              type="button"
              onClick={() => onBandCountChange(opt.count)}
              className={`px-2.5 h-8 rounded-md border text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[#361c1d] border-[#ef4444] text-rose-200'
                  : 'bg-[#161c26] border-[#2d3847] text-slate-200 hover:bg-[#1e2634]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setFineStep((p) => !p)}
          onDoubleClick={onFineTuneZero}
          className={`px-2.5 h-8 rounded-md border text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer ${
            fineStep
              ? 'bg-[#173640] border-cyan-400 text-cyan-200'
              : 'bg-[#161c26] border-[#2d3847] text-slate-200 hover:bg-[#1e2634]'
          }`}
        >
          FINE TUNE
        </button>

        <button
          type="button"
          onClick={onToggleAuto}
          className={`px-2.5 h-8 rounded-md border text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer ${
            autoActive
              ? 'bg-[#2a2713] border-amber-400 text-amber-200'
              : 'bg-[#161c26] border-[#2d3847] text-slate-200 hover:bg-[#1e2634]'
          }`}
        >
          AUTO
        </button>

        <button
          type="button"
          onClick={onToggleEar}
          className={`px-2.5 h-8 rounded-md border text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer ${
            earActive
              ? 'bg-[#231936] border-violet-400 text-violet-200'
              : 'bg-[#161c26] border-[#2d3847] text-slate-200 hover:bg-[#1e2634]'
          }`}
        >
          EAR
        </button>

        <button
          type="button"
          onClick={onToggleEnabled}
          aria-pressed={eqEnabled}
          className={`px-2.5 h-8 rounded-md border flex items-center gap-1.5 text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer ${
            eqEnabled
              ? 'bg-[#153b42] border-[#2dd4bf] text-teal-100'
              : 'bg-[#161c26] border-[#2d3847] text-slate-400'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${eqEnabled ? 'bg-teal-300' : 'bg-slate-600'}`} />
          <span>เปิด</span>
        </button>

        <button
          type="button"
          onClick={onTriggerSweep}
          className={`px-2.5 h-8 rounded-md border flex items-center gap-1.5 text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer ${
            sweepActive
              ? 'bg-[#361c1d] border-[#ef4444] text-rose-200'
              : 'bg-[#161c26] border-[#2d3847] text-slate-200'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${sweepActive ? 'bg-rose-400' : 'bg-slate-600'}`} />
          <span>SWEEP</span>
        </button>

        <button
          type="button"
          onClick={onToggleLinkLR}
          aria-pressed={linkLR}
          className={`ml-auto px-3 h-8 rounded-md border flex items-center gap-1.5 text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer ${
            linkLR
              ? 'bg-[#123c2a] border-[#22c55e] text-emerald-100'
              : 'bg-[#161c26] border-[#2d3847] text-slate-400'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${linkLR ? 'bg-emerald-400' : 'bg-slate-600'}`} />
          <span>LINK L/R</span>
        </button>
      </div>

      {/* Main Dual L/R EQ Rack + Left/Right Master Volume Strips */}
      <div className="flex-1 min-h-0 flex items-stretch gap-1.5">
        {renderVolStrip('L VOL', 'LEFT', leftVolDb, onLeftVolChange, '#22d3ee')}

        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5">
          {renderChannelRow('L', leftGainsDb, onLeftBandGainChange)}
          {renderChannelRow('R', rightGainsDb, onRightBandGainChange)}
        </div>

        {renderVolStrip('R VOL', 'RIGHT', rightVolDb, onRightVolChange, '#fb923c')}
      </div>
    </section>
  );
};
