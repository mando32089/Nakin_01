import React from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import type { DynPresetId, EnhancementSettings } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface DynamicsViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  enhancements: EnhancementSettings;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
}

const DYN_PRESETS: { id: DynPresetId; label: string; patch: Partial<EnhancementSettings> }[] = [
  { id: 'off', label: 'OFF', patch: { gateEnabled: false, compressorEnabled: false, limiterEnabled: false, dynPreset: 'off' } },
  {
    id: 'gentle',
    label: 'GENTLE',
    patch: {
      compressorEnabled: true,
      limiterEnabled: true,
      dynPreset: 'gentle',
      lowDyn: { thresholdDb: -24, ratio: 2.0, gainDb: 2.0, attackMs: 30, releaseMs: 200, extraParam: 200 },
      midDyn: { thresholdDb: -22, ratio: 1.8, gainDb: 1.0, attackMs: 20, releaseMs: 150, extraParam: 3000 },
      highDyn: { thresholdDb: -24, ratio: 2.0, gainDb: 1.5, attackMs: 10, releaseMs: 120, extraParam: 0 },
    },
  },
  {
    id: 'punchy',
    label: 'PUNCHY',
    patch: {
      compressorEnabled: true,
      limiterEnabled: true,
      dynPreset: 'punchy',
      lowDyn: { thresholdDb: -20, ratio: 3.5, gainDb: 3.5, attackMs: 18, releaseMs: 140, extraParam: 180 },
      midDyn: { thresholdDb: -18, ratio: 2.6, gainDb: 2.0, attackMs: 14, releaseMs: 120, extraParam: 2800 },
      highDyn: { thresholdDb: -20, ratio: 2.8, gainDb: 2.5, attackMs: 8, releaseMs: 100, extraParam: 1.5 },
    },
  },
  {
    id: 'night',
    label: 'NIGHT',
    patch: {
      gateEnabled: true,
      compressorEnabled: true,
      limiterEnabled: true,
      dynPreset: 'night',
      lowDyn: { thresholdDb: -28, ratio: 4.0, gainDb: 3.0, attackMs: 10, releaseMs: 240, extraParam: 200 },
      midDyn: { thresholdDb: -26, ratio: 3.5, gainDb: 3.5, attackMs: 10, releaseMs: 220, extraParam: 3000 },
      highDyn: { thresholdDb: -28, ratio: 3.5, gainDb: 2.5, attackMs: 8, releaseMs: 180, extraParam: 2.0 },
      limiterCeilingDb: -2.0,
    },
  },
  {
    id: 'loud',
    label: 'LOUD',
    patch: {
      compressorEnabled: true,
      limiterEnabled: true,
      dynPreset: 'loud',
      lowDyn: { thresholdDb: -16, ratio: 4.5, gainDb: 4.5, attackMs: 8, releaseMs: 100, extraParam: 220 },
      midDyn: { thresholdDb: -15, ratio: 4.0, gainDb: 4.0, attackMs: 6, releaseMs: 90, extraParam: 3200 },
      highDyn: { thresholdDb: -16, ratio: 4.0, gainDb: 3.5, attackMs: 5, releaseMs: 80, extraParam: 3.5 },
      limiterCeilingDb: -0.5,
    },
  },
];

export const DynamicsView: React.FC<DynamicsViewProps> = ({ enhancements, onUpdate }) => {
  const renderTransferCurve = (color: string, ratio: number, thresholdDb: number, mode: 'gate' | 'comp' | 'limit') => {
    let path = 'M 5 55 L 95 5';
    if (mode === 'gate') {
      path = 'M 5 58 L 32 45 L 40 33 L 95 5';
    } else if (mode === 'limit') {
      const cy = 12 + ((-thresholdDb) / 12) * 14;
      path = `M 5 55 L 65 ${cy.toFixed(1)} L 95 ${cy.toFixed(1)}`;
    } else {
      const kneeX = Math.max(20, Math.min(80, 100 + thresholdDb * 1.4));
      const kneeY = 55 - (kneeX / 100) * 45;
      const endY = kneeY - ((95 - kneeX) / Math.max(1.2, ratio)) * 0.55;
      path = `M 5 55 L ${kneeX.toFixed(1)} ${kneeY.toFixed(1)} L 95 ${endY.toFixed(1)}`;
    }
    return (
      <svg viewBox="0 0 100 60" className="w-full h-10 rounded bg-[#0c1118] border border-[#1f2937] shrink-0">
        <line x1="50" y1="0" x2="50" y2="60" stroke="#1e293b" strokeWidth="1" />
        <line x1="0" y1="30" x2="100" y2="30" stroke="#1e293b" strokeWidth="1" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  };

  const renderBandCard = (
    title: string,
    color: string,
    bandKey: 'lowDyn' | 'midDyn' | 'highDyn',
    extraLabel: string,
    extraMin: number,
    extraMax: number,
    extraStep: number,
    extraFormat: (v: number) => string
  ) => {
    const b = enhancements[bandKey];
    const patchBand = (p: Partial<typeof b>) => onUpdate({ [bandKey]: { ...b, ...p } });

    return (
      <div className="flex-1 min-w-[205px] rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex flex-col gap-1 min-h-0">
        <div className="text-[11px] font-mono font-bold text-cyan-300 leading-tight">{title}</div>
        {renderTransferCurve(color, b.ratio, b.thresholdDb, 'comp')}
        <div className="grid grid-cols-3 gap-x-1 gap-y-1 flex-1 items-center min-h-0">
          <RotaryKnob label="THRESH" value={b.thresholdDb} min={-50} max={0} step={1} defaultValue={-24} size={40} color={color} valueDisplay={`${b.thresholdDb} dB`} onChange={(v) => patchBand({ thresholdDb: v })} />
          <RotaryKnob label="RATIO" value={b.ratio} min={1} max={12} step={0.2} defaultValue={2} size={40} color={color} valueDisplay={`${b.ratio.toFixed(1)}:1`} onChange={(v) => patchBand({ ratio: v })} />
          <RotaryKnob label="GAIN" value={b.gainDb} min={-12} max={12} step={0.5} defaultValue={0} size={40} color={color} valueDisplay={`${b.gainDb >= 0 ? '+' : ''}${b.gainDb.toFixed(1)}`} onChange={(v) => patchBand({ gainDb: v })} />
          <RotaryKnob label="ATTACK" value={b.attackMs} min={1} max={100} step={1} defaultValue={20} size={40} color={color} valueDisplay={`${Math.round(b.attackMs)} ms`} onChange={(v) => patchBand({ attackMs: v })} />
          <RotaryKnob label="RELEASE" value={b.releaseMs} min={20} max={500} step={5} defaultValue={150} size={40} color={color} valueDisplay={`${Math.round(b.releaseMs)} ms`} onChange={(v) => patchBand({ releaseMs: v })} />
          <RotaryKnob label={extraLabel} value={b.extraParam} min={extraMin} max={extraMax} step={extraStep} defaultValue={extraMin} size={40} color="#94a3b8" valueDisplay={extraFormat(b.extraParam)} onChange={(v) => patchBand({ extraParam: v })} />
        </div>
      </div>
    );
  };

  return (
    <section aria-label="Multiband Dynamics Gate Compressor Limiter" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      {/* Top Toolbar matching Screenshot 5 */}
      <div className="console-scroll flex items-center gap-1.5 overflow-x-auto shrink-0">
        {[
          { label: 'GATE', active: enhancements.gateEnabled, onClick: () => onUpdate({ gateEnabled: !enhancements.gateEnabled }) },
          { label: 'COMPRESSOR', active: enhancements.compressorEnabled, onClick: () => onUpdate({ compressorEnabled: !enhancements.compressorEnabled }) },
          { label: 'LIMITER', active: enhancements.limiterEnabled, onClick: () => onUpdate({ limiterEnabled: !enhancements.limiterEnabled }) },
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={btn.onClick}
            aria-pressed={btn.active}
            className={`px-3 h-8 rounded-md border flex items-center gap-2 text-xs font-mono font-bold whitespace-nowrap cursor-pointer ${
              btn.active
                ? 'bg-[#361c1d] border-[#ef4444] text-rose-100'
                : 'bg-[#161c26] border-[#2d3847] text-slate-300'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${btn.active ? 'bg-rose-400' : 'bg-rose-950 border border-rose-800'}`} />
            <span>{btn.label}</span>
          </button>
        ))}

        {DYN_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onUpdate(p.patch)}
            className={`flex-1 min-w-[72px] h-8 px-2.5 rounded-md border text-xs font-mono font-bold whitespace-nowrap cursor-pointer ${
              enhancements.dynPreset === p.id
                ? 'bg-[#163640] border-cyan-400 text-cyan-100'
                : 'bg-[#161c26] border-[#2d3847] text-slate-200 hover:bg-[#1e2634]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Horizontal 5-Card Dynamics Rack */}
      <div className="console-scroll flex-1 min-h-0 flex items-stretch gap-2 overflow-x-auto pb-1">
        {/* Card 1: Noise Gate */}
        <div className="w-[180px] shrink-0 rounded-xl border border-[#2c3847] bg-[#0e141d] p-2.5 flex flex-col justify-between gap-2">
          <div className="text-[11px] font-mono font-bold text-cyan-300">เกต · ตัดเสียงซ่า</div>
          {renderTransferCurve('#94a3b8', enhancements.gateRatio, enhancements.gateThresholdDb, 'gate')}
          <div className="grid grid-cols-2 gap-1.5 items-center flex-1">
            <RotaryKnob
              label="THRESH"
              value={enhancements.gateThresholdDb}
              min={-80}
              max={-10}
              step={1}
              defaultValue={-60}
              size={54}
              color="#2dd4bf"
              valueDisplay={`${enhancements.gateThresholdDb} dB`}
              onChange={(v) => onUpdate({ gateThresholdDb: v })}
            />
            <RotaryKnob
              label="RATIO"
              value={enhancements.gateRatio}
              min={1}
              max={10}
              step={0.5}
              defaultValue={3}
              size={54}
              color="#2dd4bf"
              valueDisplay={`${enhancements.gateRatio.toFixed(1)}:1`}
              onChange={(v) => onUpdate({ gateRatio: v })}
            />
          </div>
        </div>

        {/* Cards 2, 3, 4: Low, Mid, High Bands */}
        {renderBandCard('LOW BAND', '#fb923c', 'lowDyn', 'LOW / MID', 80, 500, 10, (v) => `${Math.round(v)} Hz`)}
        {renderBandCard('MID BAND', '#22c55e', 'midDyn', 'MID / HIGH', 1200, 8000, 100, (v) => `${Math.round(v)} Hz`)}
        {renderBandCard('HIGH BAND', '#38bdf8', 'highDyn', 'GAIN ALL', -6, 6, 0.5, (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`)}

        {/* Card 5: Brickwall Limiter */}
        <div className="w-[180px] shrink-0 rounded-xl border border-[#2c3847] bg-[#0e141d] p-2.5 flex flex-col justify-between gap-2">
          <div className="text-[11px] font-mono font-bold text-cyan-300">LIMITER</div>
          {renderTransferCurve('#ef4444', 20, enhancements.limiterCeilingDb, 'limit')}
          <div className="flex flex-col items-center gap-2 flex-1 justify-center">
            <RotaryKnob
              label="CEILING"
              value={enhancements.limiterCeilingDb}
              min={-12}
              max={0}
              step={0.5}
              defaultValue={-1.0}
              size={56}
              color="#ef4444"
              valueDisplay={`${enhancements.limiterCeilingDb.toFixed(1)} dB`}
              onChange={(v) => onUpdate({ limiterCeilingDb: v })}
            />
            <RotaryKnob
              label="RELEASE"
              value={enhancements.limiterReleaseMs}
              min={10}
              max={500}
              step={5}
              defaultValue={60}
              size={56}
              color="#ef4444"
              valueDisplay={`${Math.round(enhancements.limiterReleaseMs)} ms`}
              onChange={(v) => onUpdate({ limiterReleaseMs: v })}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
