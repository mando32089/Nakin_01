import React, { useEffect, useState } from 'react';
import type { BuiltInAudioSourceId, WebAudioDspEngine } from '../audio/WebAudioDspEngine';

interface VuMeterViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  onCaptureTrigger?: () => void;
  onCycleSource?: (src: BuiltInAudioSourceId) => void;
}

const SOURCES: { id: BuiltInAudioSourceId; label: string }[] = [
  { id: 'synth_groove', label: 'อัตโนมัติ (Groove)' },
  { id: 'ambient_pad', label: 'Harmonic Pad' },
  { id: 'pink_noise', label: 'Pink Noise' },
  { id: 'freq_sweep', label: 'Sweep Test' },
];

const CreamVuDial: React.FC<{ label: string; db: number }> = ({ label, db }) => {
  const clamped = Math.max(-36, Math.min(3, db));
  const norm = (clamped + 36) / 39; // 0..1
  const angleDeg = -46 + norm * 92;

  return (
    <div className="relative flex-1 rounded-xl border-2 border-[#2a3442] bg-gradient-to-b from-[#fbf1d4] via-[#f3db9e] to-[#dfbc76] p-2 flex flex-col justify-between overflow-hidden shadow-inner min-h-[120px]">
      {/* Top right pivot screw */}
      <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#3f321e] border border-[#1c1917]" aria-hidden="true" />

      {/* Arc Scale */}
      <svg viewBox="0 0 300 130" className="w-full flex-1 overflow-visible">
        {/* Tick marks */}
        {[
          { label: '-30', angle: -44, red: false },
          { label: '', angle: -31, red: false },
          { label: '-18', angle: -18, red: false },
          { label: '', angle: -7, red: false },
          { label: '-12', angle: 4, red: false },
          { label: '', angle: 14, red: false },
          { label: '-6', angle: 24, red: true },
          { label: '', angle: 34, red: true },
          { label: '0', angle: 44, red: true },
        ].map((tick, idx) => {
          const rad = ((tick.angle - 90) * Math.PI) / 180;
          const cx = 150;
          const cy = 155;
          const r1 = 102;
          const r2 = 114;
          const rt = 126;
          return (
            <g key={idx}>
              <line
                x1={cx + r1 * Math.cos(rad)}
                y1={cy + r1 * Math.sin(rad)}
                x2={cx + r2 * Math.cos(rad)}
                y2={cy + r2 * Math.sin(rad)}
                stroke={tick.red ? '#b91c1c' : '#292524'}
                strokeWidth={tick.red ? 2.6 : 1.8}
              />
              {tick.label && (
                <text
                  x={cx + rt * Math.cos(rad)}
                  y={cy + rt * Math.sin(rad)}
                  textAnchor="middle"
                  fill={tick.red ? '#b91c1c' : '#1c1917'}
                  fontSize="12"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {tick.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Minus badge + Readout */}
        <line x1="145" y1="88" x2="155" y2="88" stroke="#1c1917" strokeWidth="2.5" />

        {/* Needle */}
        <g transform={`rotate(${angleDeg} 150 155)`} style={{ transition: 'transform 60ms linear' }}>
          <line x1="150" y1="155" x2="150" y2="26" stroke="#1c1917" strokeWidth="2.2" />
        </g>
      </svg>

      <div className="text-center text-xs font-mono font-bold text-[#44341e] tracking-wider z-10">
        {label}
      </div>
    </div>
  );
};

export const VuMeterView: React.FC<VuMeterViewProps> = ({
  engine,
  isPlaying,
  onCaptureTrigger,
  onCycleSource,
}) => {
  const [srcIdx, setSrcIdx] = useState(0);
  const [sample, setSample] = useState({ rmsDb: -60, peakDb: -60 });

  useEffect(() => {
    if (!isPlaying) {
      setSample({ rmsDb: -60, peakDb: -60 });
      return;
    }
    let raf = 0;
    const tick = () => {
      if (engine) {
        const m = engine.getLiveMeterData();
        setSample({
          rmsDb: (m.leftRmsDb + m.rightRmsDb) * 0.5,
          peakDb: Math.max(m.leftPeakDb, m.rightPeakDb),
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, engine]);

  const renderSegRow = (label: string, db: number) => {
    const segs = 36;
    const ratio = isPlaying ? Math.max(0, Math.min(1, (db + 60) / 60)) : 0;
    const litCount = Math.round(ratio * segs);
    return (
      <div className="flex items-center gap-2">
        <span className="w-10 text-[10px] font-mono text-slate-300">{label}</span>
        <div className="flex-1 grid grid-cols-36 gap-0.5">
          {Array.from({ length: segs }, (_, idx) => {
            const lit = idx < litCount;
            const c = idx > 30 ? 'bg-rose-500' : idx > 24 ? 'bg-amber-400' : 'bg-emerald-400';
            return <span key={idx} className={`h-4 rounded-[1px] ${lit ? c : 'bg-[#0e1a13]'}`} />;
          })}
        </div>
      </div>
    );
  };

  return (
    <section aria-label="Analog Vintage Cream VU Meters" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      {/* Top Dual Warm Cream Vintage Analog VU Meters */}
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <CreamVuDial label="OUTPUT RMS" db={isPlaying ? sample.rmsDb : -36} />
        <CreamVuDial label="OUTPUT PEAK" db={isPlaying ? sample.peakDb : -36} />
      </div>

      {/* Middle Full-Width Segmented RMS & PEAK LED Bars */}
      <div className="rounded-xl border border-[#2c3847] bg-[#0a0f16] px-3 py-2 flex flex-col gap-1.5 shrink-0">
        {renderSegRow('RMS', sample.rmsDb)}
        {renderSegRow('PEAK', sample.peakDb)}
        <div className="flex justify-between pl-12 text-[10px] font-mono text-slate-400">
          <span>-60</span><span>-45</span><span>-30</span><span>-15</span><span>0</span>
        </div>
      </div>

      {/* Bottom Status & Audio Capture Controls matching Screenshot 16 */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-mono text-slate-400">
          ALL AUDIO · 60 fps {isPlaying ? `· ${sample.rmsDb.toFixed(1)} dBFS` : ''}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCaptureTrigger}
            className="px-5 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-bold text-slate-100 cursor-pointer"
          >
            {isPlaying ? 'จับเสียง: กำลังทำงาน' : 'จับเสียง: กดอนุญาต'}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = (srcIdx + 1) % SOURCES.length;
              setSrcIdx(next);
              onCycleSource?.(SOURCES[next].id);
            }}
            className="px-5 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-bold text-slate-100 cursor-pointer"
          >
            SOURCE: {SOURCES[srcIdx].label}
          </button>
        </div>
      </div>
    </section>
  );
};
