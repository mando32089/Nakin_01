import React, { useMemo } from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import { computeCrossoverFilterDb, generateLogFrequencyGrid } from '../dsp/eqMath';
import type { EnhancementSettings } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface CrossoverViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  enhancements: EnhancementSettings;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
}

export const CrossoverView: React.FC<CrossoverViewProps> = ({ enhancements, onUpdate }) => {
  const freqs = useMemo(() => generateLogFrequencyGrid(140, 20, 20000), []);
  const W = 820;
  const H = 190;
  const padX = 32;
  const padY = 16;
  const plotW = W - padX * 2;
  const plotH = H - padY * 2;

  const freqToX = (hz: number) => {
    const t = (Math.log10(Math.max(20, Math.min(20000, hz))) - Math.log10(20)) / (Math.log10(20000) - Math.log10(20));
    return padX + t * plotW;
  };
  const dbToY = (db: number) => {
    const clamped = Math.max(-36, Math.min(36, db));
    const t = (36 - clamped) / 72;
    return padY + t * plotH;
  };

  const curvePath = useMemo(() => {
    return freqs
      .map((f, i) => {
        const db = computeCrossoverFilterDb(f, enhancements);
        return `${i === 0 ? 'M' : 'L'} ${freqToX(f).toFixed(1)} ${dbToY(db).toFixed(1)}`;
      })
      .join(' ');
  }, [freqs, enhancements]);

  return (
    <section aria-label="Crossover Filters Rack" className="w-full flex-1 min-h-0 flex flex-col gap-1.5">
      {/* Top Crossover Response Curve Graph matching Screenshot 7 */}
      <div className="flex-1 min-h-[110px] rounded-xl border border-[#2c3847] bg-[#0a0f16] p-2 flex flex-col">
        <div className="text-[10px] font-mono font-bold text-amber-400 tracking-wider mb-0.5">CROSSOVER · dB</div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full flex-1 min-h-0">
          {[36, 18, 0, -18, -36].map((db) => {
            const y = dbToY(db);
            return (
              <g key={db}>
                <line x1={padX} y1={y} x2={W - padX} y2={y} stroke={db === 0 ? '#334155' : '#16202c'} strokeWidth={1} />
                <text x={padX - 6} y={y + 3} textAnchor="end" fill="#64748b" fontSize="10" fontFamily="monospace">
                  {db > 0 ? `+${db}` : db}
                </text>
              </g>
            );
          })}
          {[20, 100, 1000, 10000, 20000].map((hz) => {
            const x = freqToX(hz);
            const label = hz >= 1000 ? `${hz === 1000 ? '1.0k' : `${hz / 1000}k`}` : `${hz}`;
            return (
              <g key={hz}>
                <line x1={x} y1={padY} x2={x} y2={H - padY} stroke="#16202c" strokeWidth={1} />
                <text x={x} y={H - 2} textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">
                  {label}
                </text>
              </g>
            );
          })}
          <path
            d={curvePath}
            fill="none"
            stroke="#2dd4bf"
            strokeWidth={3}
            strokeLinecap="round"
            style={{ filter: 'drop-shadow(0 0 6px rgba(45, 212, 191, 0.55))' }}
          />
        </svg>
      </div>

      {/* Bottom 4 Hardware Filter Modules */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0">
        {/* 1: SUBSONIC */}
        <div className="rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex items-center justify-between gap-1.5">
          <div className="flex flex-col items-center flex-1 min-w-0">
            <span className="text-[9px] font-mono font-bold text-slate-300 mb-0.5 truncate">SUBSONIC 24 dB/oct</span>
            <RotaryKnob
              value={enhancements.subsonicHz}
              min={15}
              max={50}
              step={1}
              defaultValue={25}
              size={52}
              color="#60a5fa"
              ariaLabel="Subsonic Filter Frequency"
              onChange={(v) => onUpdate({ subsonicHz: Math.round(v) })}
            />
            <span className="text-[11px] font-mono font-bold text-slate-100 mt-0.5">
              {enhancements.subsonicEnabled ? `${Math.round(enhancements.subsonicHz)} Hz` : 'OFF'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onUpdate({ subsonicEnabled: !enhancements.subsonicEnabled })}
            aria-pressed={enhancements.subsonicEnabled}
            className={`w-16 h-16 rounded-lg border flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold cursor-pointer shrink-0 ${
              enhancements.subsonicEnabled
                ? 'bg-[#1a3352] border-blue-400 text-blue-100'
                : 'bg-[#1c2c3f] border-[#2e445e] text-slate-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${enhancements.subsonicEnabled ? 'bg-cyan-400' : 'bg-blue-400/50'}`} />
            <span>เปิด</span>
          </button>
        </div>

        {/* 2: HIGH PASS */}
        <div className="rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex items-center justify-between gap-1.5">
          <div className="flex flex-col items-center flex-1 min-w-0">
            <span className="text-[9px] font-mono font-bold text-slate-300 mb-0.5">HIGH PASS</span>
            <RotaryKnob
              value={enhancements.highPassHz}
              min={20}
              max={500}
              step={5}
              defaultValue={80}
              size={52}
              color="#fb923c"
              ariaLabel="High Pass Frequency"
              onChange={(v) => onUpdate({ highPassHz: Math.round(v) })}
            />
            <span className="text-[11px] font-mono font-bold text-slate-100 mt-0.5">{Math.round(enhancements.highPassHz)} Hz</span>
          </div>
          <div className="flex flex-col gap-1 w-16 shrink-0">
            <button
              type="button"
              onClick={() => onUpdate({ highPassEnabled: !enhancements.highPassEnabled })}
              aria-pressed={enhancements.highPassEnabled}
              className={`h-8 rounded-lg border flex items-center justify-center gap-1 text-[11px] font-mono font-bold cursor-pointer ${
                enhancements.highPassEnabled
                  ? 'bg-[#332014] border-orange-400 text-orange-100'
                  : 'bg-[#171e28] border-[#2e3a4a] text-slate-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${enhancements.highPassEnabled ? 'bg-orange-400' : 'bg-rose-950 border border-rose-800/60'}`} />
              <span>เปิด</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ highPassSlope: enhancements.highPassSlope === 12 ? 24 : 12 })}
              className="h-8 rounded-lg border border-[#2e3a4a] bg-[#171e28] hover:bg-[#1f2836] text-[11px] font-mono font-bold text-slate-200 cursor-pointer"
            >
              {enhancements.highPassSlope} dB
            </button>
          </div>
        </div>

        {/* 3: LOW PASS */}
        <div className="rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex items-center justify-between gap-1.5">
          <div className="flex flex-col items-center flex-1 min-w-0">
            <span className="text-[9px] font-mono font-bold text-slate-300 mb-0.5">LOW PASS</span>
            <RotaryKnob
              value={enhancements.lowPassHz}
              min={1500}
              max={20000}
              step={250}
              defaultValue={16000}
              size={52}
              color="#a78bfa"
              ariaLabel="Low Pass Frequency"
              onChange={(v) => onUpdate({ lowPassHz: Math.round(v) })}
            />
            <span className="text-[11px] font-mono font-bold text-slate-100 mt-0.5">{Math.round(enhancements.lowPassHz)} Hz</span>
          </div>
          <div className="flex flex-col gap-1 w-16 shrink-0">
            <button
              type="button"
              onClick={() => onUpdate({ lowPassEnabled: !enhancements.lowPassEnabled })}
              aria-pressed={enhancements.lowPassEnabled}
              className={`h-8 rounded-lg border flex items-center justify-center gap-1 text-[11px] font-mono font-bold cursor-pointer ${
                enhancements.lowPassEnabled
                  ? 'bg-[#221836] border-violet-400 text-violet-100'
                  : 'bg-[#171e28] border-[#2e3a4a] text-slate-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${enhancements.lowPassEnabled ? 'bg-violet-400' : 'bg-rose-950 border border-rose-800/60'}`} />
              <span>เปิด</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ lowPassSlope: enhancements.lowPassSlope === 12 ? 24 : 12 })}
              className="h-8 rounded-lg border border-[#2e3a4a] bg-[#171e28] hover:bg-[#1f2836] text-[11px] font-mono font-bold text-slate-200 cursor-pointer"
            >
              {enhancements.lowPassSlope} dB
            </button>
          </div>
        </div>

        {/* 4: XOVER SEND */}
        <div className="rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex items-center justify-between gap-1.5">
          <div className="flex flex-col items-center flex-1 min-w-0">
            <span className="text-[9px] font-mono font-bold text-slate-300 mb-0.5">XOVER SEND</span>
            <RotaryKnob
              value={enhancements.xoverSendPercent}
              min={0}
              max={100}
              step={1}
              defaultValue={100}
              size={52}
              color="#2dd4bf"
              ariaLabel="Crossover Wet Send"
              onChange={(v) => onUpdate({ xoverSendPercent: Math.round(v) })}
            />
            <span className="text-[11px] font-mono font-bold text-slate-100 mt-0.5">{Math.round(enhancements.xoverSendPercent)}%</span>
          </div>
          <button
            type="button"
            onClick={() => onUpdate({ xoverSendEnabled: !enhancements.xoverSendEnabled })}
            aria-pressed={enhancements.xoverSendEnabled}
            className={`w-16 h-16 rounded-lg border flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold cursor-pointer shrink-0 ${
              enhancements.xoverSendEnabled
                ? 'bg-[#153c43] border-teal-400 text-teal-100'
                : 'bg-[#171e28] border-[#2e3a4a] text-slate-400'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${enhancements.xoverSendEnabled ? 'bg-teal-300' : 'bg-slate-600'}`} />
            <span>เปิด</span>
          </button>
        </div>
      </div>
    </section>
  );
};
