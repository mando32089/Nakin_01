import React, { useEffect, useState } from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import type { EnhancementSettings } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface OutputControlViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  eqEnabled: boolean;
  enhancements: EnhancementSettings;
  onToggleEq: () => void;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
}

const CreamSubMeter: React.FC<{ label: string; db: number }> = ({ label, db }) => {
  const clamped = Math.max(-36, Math.min(3, db));
  const norm = (clamped + 36) / 39;
  const angleDeg = -48 + norm * 96;

  return (
    <div className="relative w-[78px] md:w-24 h-[58px] md:h-[68px] rounded-md border border-[#524632] bg-gradient-to-b from-[#fbf1d4] to-[#e7c98f] p-1 flex flex-col justify-between shadow-inner overflow-hidden shrink-0">
      <div className="flex items-center justify-between px-1">
        <span className="text-[7px] font-mono font-bold text-[#3f321e]">-18</span>
        <span className="text-[7px] font-mono font-bold text-[#3f321e]">-12</span>
        <span className="text-[7px] font-mono font-bold text-[#b91c1c]">-6</span>
        <span className="w-1.5 h-1.5 rounded-full bg-[#3f321e]" />
      </div>
      <div className="flex justify-between px-1 text-[7px] font-mono font-bold">
        <span className="text-[#3f321e]">-30</span>
        <span className="text-[#b91c1c]">0</span>
      </div>
      {/* Pivot + Needle */}
      <div
        style={{ transform: `rotate(${angleDeg}deg)` }}
        className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 origin-bottom transition-transform duration-75"
      >
        <div className="w-[1.5px] h-[44px] md:h-[52px] bg-[#1c1917]" />
      </div>
      <div className="text-center text-[8px] font-mono font-bold text-[#453620] z-10 mt-auto">{label}</div>
    </div>
  );
};

export const OutputControlView: React.FC<OutputControlViewProps> = ({
  engine,
  isPlaying,
  eqEnabled,
  enhancements,
  onToggleEq,
  onUpdate,
}) => {
  const [selectedId, setSelectedId] = useState<string>('graphic');
  const [busLevels, setBusLevels] = useState({ rmsDb: -60, peakDb: -60, subRmsDb: -36, subPeakDb: -36 });

  useEffect(() => {
    if (!isPlaying) {
      setBusLevels({ rmsDb: -60, peakDb: -60, subRmsDb: -36, subPeakDb: -36 });
      return;
    }
    let raf = 0;
    const loop = () => {
      if (engine) {
        const m = engine.getLiveMeterData();
        const rmsDb = (m.leftRmsDb + m.rightRmsDb) * 0.5;
        const peakDb = Math.max(m.leftPeakDb, m.rightPeakDb);
        let subSum = 0;
        if (m.frequencyBins.length >= 6) {
          for (let i = 1; i <= 5; i++) subSum += m.frequencyBins[i];
        }
        const subAvg = subSum / 5 / 255;
        const subRmsDb = -36 + subAvg * 35;
        setBusLevels({
          rmsDb,
          peakDb,
          subRmsDb,
          subPeakDb: Math.min(2, subRmsDb + 3),
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, engine]);

  const busChannels = [
    {
      id: 'preamp',
      label: 'PREAMP',
      color: '#22d3ee',
      value: enhancements.preampDb,
      min: -18,
      max: 12,
      step: 0.2,
      unit: 'dB',
      readout: `${enhancements.preampDb.toFixed(1)} dB`,
      on: true,
      onToggle: () => onUpdate({ preampDb: enhancements.preampDb === 0 ? -0.2 : 0 }),
      onChange: (v: number) => onUpdate({ preampDb: Number(v.toFixed(1)) }),
    },
    {
      id: 'graphic',
      label: '1 GRAPHIC',
      color: '#22d3ee',
      value: enhancements.eqIntensityPercent,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.eqIntensityPercent)}%`,
      on: eqEnabled,
      onToggle: onToggleEq,
      onChange: (v: number) => onUpdate({ eqIntensityPercent: Math.round(v) }),
    },
    {
      id: 'eq5',
      label: '2 EQ 5',
      color: '#22c55e',
      value: enhancements.layer5Scale,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.layer5Scale)}%`,
      on: enhancements.layer5Scale > 0,
      onToggle: () => onUpdate({ layer5Scale: enhancements.layer5Scale > 0 ? 0 : 100 }),
      onChange: (v: number) => onUpdate({ layer5Scale: Math.round(v) }),
    },
    {
      id: 'eq15',
      label: '3 EQ 15',
      color: '#2dd4bf',
      value: enhancements.layer15Scale,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.layer15Scale)}%`,
      on: enhancements.layer15Scale > 0,
      onToggle: () => onUpdate({ layer15Scale: enhancements.layer15Scale > 0 ? 0 : 100 }),
      onChange: (v: number) => onUpdate({ layer15Scale: Math.round(v) }),
    },
    {
      id: 'eq10',
      label: '4 EQ 10',
      color: '#3b82f6',
      value: enhancements.layer10Scale,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.layer10Scale)}%`,
      on: enhancements.layer10Scale > 0,
      onToggle: () => onUpdate({ layer10Scale: enhancements.layer10Scale > 0 ? 0 : 100 }),
      onChange: (v: number) => onUpdate({ layer10Scale: Math.round(v) }),
    },
    {
      id: 'eq35',
      label: '5 EQ 35',
      color: '#a855f7',
      value: enhancements.layer35Scale,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.layer35Scale)}%`,
      on: enhancements.layer35Scale > 0,
      onToggle: () => onUpdate({ layer35Scale: enhancements.layer35Scale > 0 ? 0 : 100 }),
      onChange: (v: number) => onUpdate({ layer35Scale: Math.round(v) }),
    },
    {
      id: 'eq45',
      label: '6 EQ 45',
      color: '#f59e0b',
      value: enhancements.layer45Scale,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.layer45Scale)}%`,
      on: enhancements.layer45Scale > 0,
      onToggle: () => onUpdate({ layer45Scale: enhancements.layer45Scale > 0 ? 0 : 100 }),
      onChange: (v: number) => onUpdate({ layer45Scale: Math.round(v) }),
    },
    {
      id: 'eq60',
      label: '7 EQ 60',
      color: '#38bdf8',
      value: enhancements.layer60Scale,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.layer60Scale)}%`,
      on: enhancements.layer60Scale > 0,
      onToggle: () => onUpdate({ layer60Scale: enhancements.layer60Scale > 0 ? 0 : 100 }),
      onChange: (v: number) => onUpdate({ layer60Scale: Math.round(v) }),
    },
    {
      id: 'fine',
      label: '8 FINE',
      color: '#ec4899',
      value: enhancements.fineTrimDb,
      min: -3,
      max: 3,
      step: 0.1,
      unit: 'dB',
      readout: `${enhancements.fineTrimDb.toFixed(1)} dB`,
      on: true,
      onToggle: () => onUpdate({ fineTrimDb: 0 }),
      onChange: (v: number) => onUpdate({ fineTrimDb: Number(v.toFixed(1)) }),
    },
    {
      id: 'auto',
      label: '9 AUTO',
      color: '#eab308',
      value: enhancements.autoTuneStrength,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.autoTuneStrength)}%`,
      on: enhancements.autoTuneCurveEnabled,
      onToggle: () => onUpdate({ autoTuneCurveEnabled: !enhancements.autoTuneCurveEnabled }),
      onChange: (v: number) => onUpdate({ autoTuneStrength: Math.round(v) }),
    },
    {
      id: 'ear',
      label: '10 EAR',
      color: '#2dd4bf',
      value: enhancements.earTuneScale,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.earTuneScale)}%`,
      on: enhancements.earTuneEnabled,
      onToggle: () => onUpdate({ earTuneEnabled: !enhancements.earTuneEnabled }),
      onChange: (v: number) => onUpdate({ earTuneScale: Math.round(v) }),
    },
    {
      id: 'param',
      label: '11 PARAM',
      color: '#f59e0b',
      value: enhancements.parametricSendPercent,
      min: 0,
      max: 200,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.parametricSendPercent)}%`,
      on: enhancements.paramEnabled,
      onToggle: () => onUpdate({ paramEnabled: !enhancements.paramEnabled }),
      onChange: (v: number) => onUpdate({ parametricSendPercent: Math.round(v) }),
    },
    {
      id: 'mic',
      label: '12 MIC',
      color: '#fb923c',
      value: enhancements.ktvMicGain,
      min: 0,
      max: 150,
      step: 1,
      unit: '%',
      readout: `${Math.round(enhancements.ktvMicGain)}%`,
      on: enhancements.ktvMicEnabled,
      onToggle: () => onUpdate({ ktvMicEnabled: !enhancements.ktvMicEnabled }),
      onChange: (v: number) => onUpdate({ ktvMicGain: Math.round(v) }),
    },
  ];

  const mainChannel = {
    id: 'main',
    label: 'MAIN',
    color: '#ef4444',
    value: enhancements.masterVolume,
    min: 0,
    max: 300,
    step: 1,
    unit: '%',
    readout: `${Math.round(enhancements.masterVolume)}%`,
    on: eqEnabled,
    onToggle: onToggleEq,
    onChange: (v: number) => onUpdate({ masterVolume: Math.round(v) }),
  };

  const selectedChannel = [...busChannels, mainChannel].find((c) => c.id === selectedId) ?? busChannels[1];

  const renderSegRow = (label: string, db: number) => {
    const segs = 22;
    const ratio = isPlaying ? Math.max(0, Math.min(1, (db + 60) / 60)) : 0;
    const litCount = Math.round(ratio * segs);
    return (
      <div className="flex items-center gap-2">
        <span className="w-8 text-[9px] font-mono text-slate-300">{label}</span>
        <div className="flex-1 grid grid-cols-22 gap-0.5">
          {Array.from({ length: segs }, (_, idx) => {
            const lit = idx < litCount;
            const c = idx > 18 ? 'bg-rose-500' : idx > 14 ? 'bg-amber-400' : 'bg-emerald-400';
            return <span key={idx} className={`h-3.5 rounded-[1px] ${lit ? c : 'bg-[#122019]'}`} />;
          })}
        </div>
      </div>
    );
  };

  return (
    <section aria-label="Console Bus Matrix and Sub VU" className="w-full flex-1 min-h-0 flex flex-col gap-1.5">
      {/* Top Overview Console Row matching Screenshot 8 */}
      <div className="rounded-xl border border-[#2c3847] bg-[#0b1017] p-2 flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
        {/* Selected Channel Mini Curve Scope */}
        <div className="w-full sm:w-[170px] md:w-[220px] shrink-0 flex flex-col gap-1">
          <div className="text-[10px] font-mono font-bold text-cyan-300 truncate">
            CH {selectedChannel.label} &nbsp; {selectedChannel.readout}
          </div>
          <div className="h-[52px] md:h-[64px] rounded bg-[#070a0f] border border-[#243040] flex items-center justify-center relative overflow-hidden">
            <svg viewBox="0 0 240 60" className="w-full h-full">
              {[15, 30, 45].map((y) => (
                <line key={y} x1="0" y1={y} x2="240" y2={y} stroke="#16202c" strokeWidth="1" />
              ))}
              {[40, 80, 120, 160, 200].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="60" stroke="#16202c" strokeWidth="1" />
              ))}
              <path
                d={`M 0 ${30 - ((selectedChannel.value - selectedChannel.min) / (selectedChannel.max - selectedChannel.min) - 0.5) * 26} Q 120 ${30 - ((selectedChannel.value - selectedChannel.min) / (selectedChannel.max - selectedChannel.min) - 0.5) * 34} 240 ${30 - ((selectedChannel.value - selectedChannel.min) / (selectedChannel.max - selectedChannel.min) - 0.5) * 22}`}
                fill="none"
                stroke="#2dd4bf"
                strokeWidth="2.5"
              />
            </svg>
          </div>
        </div>

        {/* MIX BUS LED Bar Meters */}
        <div className="flex-1 min-w-[160px] flex flex-col gap-1">
          <div className="text-[9px] font-mono font-bold text-slate-300">MIX BUS</div>
          {renderSegRow('RMS', busLevels.rmsDb)}
          {renderSegRow('PEAK', busLevels.peakDb)}
          <div className="flex justify-between pl-10 text-[8px] font-mono text-slate-400">
            <span>-60</span><span>-45</span><span>-30</span><span>-15</span><span>0</span>
          </div>
        </div>

        {/* Dual Cream Analog SUB VU 25-80 Hz */}
        <div className="flex flex-col gap-0.5 shrink-0">
          <div className="text-[9px] font-mono font-bold text-slate-300">SUB VU 25–80 Hz</div>
          <div className="flex items-center gap-1.5">
            <CreamSubMeter label="RMS" db={busLevels.subRmsDb} />
            <CreamSubMeter label="PEAK" db={busLevels.subPeakDb} />
          </div>
        </div>

        {/* Bound ADJUST Rotary Knob */}
        <div className="flex flex-col items-center shrink-0 pl-2 border-l border-[#222d3c]">
          <RotaryKnob
            label="ADJUST"
            value={selectedChannel.value}
            min={selectedChannel.min}
            max={selectedChannel.max}
            step={selectedChannel.step}
            size={48}
            color="#2dd4bf"
            valueDisplay={selectedChannel.readout}
            onChange={selectedChannel.onChange}
          />
        </div>
      </div>

      {/* Bottom SEL / ON Console Bus Fader Strips */}
      <div className="flex-1 min-h-0 flex items-stretch gap-1.5">
        <div className="console-scroll flex-1 min-w-0 flex items-stretch gap-1 overflow-x-auto pb-0.5">
          {busChannels.map((ch) => {
            const isSel = selectedId === ch.id;
            const norm = (ch.value - ch.min) / (ch.max - ch.min);
            return (
              <div
                key={ch.id}
                className={`min-w-[66px] flex-1 rounded-lg border p-1 flex flex-col items-center justify-between transition-colors ${
                  isSel
                    ? 'bg-[#121e28] border-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.2)]'
                    : 'channel-strip-metal border-[#2d3847]'
                }`}
              >
                <div className="text-center leading-tight">
                  <div className="text-[10px] font-mono font-bold whitespace-nowrap" style={{ color: ch.color }}>
                    {ch.label}
                  </div>
                  <div className="text-[10px] font-mono font-semibold text-slate-100 tabular-nums">{ch.readout}</div>
                </div>

                <div className="grid grid-cols-2 gap-1 w-full my-1">
                  <button
                    type="button"
                    onClick={() => setSelectedId(ch.id)}
                    className={`h-6 rounded text-[9px] font-mono font-bold border cursor-pointer ${
                      isSel
                        ? 'bg-[#155e63] border-teal-300 text-white'
                        : 'bg-[#171e28] border-[#2e3a4a] text-slate-300'
                    }`}
                  >
                    SEL
                  </button>
                  <button
                    type="button"
                    onClick={ch.onToggle}
                    className={`h-6 rounded text-[9px] font-mono font-bold border cursor-pointer ${
                      ch.on
                        ? 'bg-gradient-to-b from-amber-600 to-amber-800 border-amber-400 text-white'
                        : 'bg-[#171e28] border-[#2e3a4a] text-slate-500'
                    }`}
                  >
                    ON
                  </button>
                </div>

                <div className="relative flex-1 w-full min-h-[64px] flex items-center justify-center my-0.5">
                  <div className="w-1 h-full bg-[#090d13] rounded" />
                  <div
                    style={{ bottom: `calc(${norm * 100}% - 10px)` }}
                    className="pointer-events-none fader-cap-hardware absolute w-7 h-4 rounded-[3px] border border-black"
                  />
                  <input
                    type="range"
                    min={ch.min}
                    max={ch.max}
                    step={ch.step}
                    value={ch.value}
                    aria-label={`${ch.label} bus fader`}
                    onChange={(e) => ch.onChange(Number(e.target.value))}
                    className="eq-slider-vertical absolute inset-0 w-full h-full opacity-0 cursor-ns-resize z-10"
                  />
                </div>

                <span className="text-[9px] font-mono text-slate-400">{ch.unit}</span>
              </div>
            );
          })}
        </div>

        {/* Pinned MAIN Output Strip */}
        <div
          className={`w-[72px] shrink-0 rounded-lg border p-1 flex flex-col items-center justify-between shadow-[-4px_0_10px_rgba(0,0,0,0.45)] ${
            selectedId === 'main'
              ? 'bg-[#2a1518] border-rose-400'
              : 'channel-strip-metal border-[#3a282e]'
          }`}
        >
          <div className="text-center leading-tight">
            <div className="text-[10px] font-mono font-bold text-rose-400">{mainChannel.label}</div>
            <div className="text-[10px] font-mono font-semibold text-slate-100 tabular-nums">{mainChannel.readout}</div>
          </div>

          <div className="grid grid-cols-2 gap-1 w-full my-1">
            <button
              type="button"
              onClick={() => setSelectedId('main')}
              className={`h-6 rounded text-[9px] font-mono font-bold border cursor-pointer ${
                selectedId === 'main'
                  ? 'bg-[#155e63] border-teal-300 text-white'
                  : 'bg-[#171e28] border-[#2e3a4a] text-slate-300'
              }`}
            >
              SEL
            </button>
            <button
              type="button"
              onClick={onToggleEq}
              className={`h-6 rounded text-[9px] font-mono font-bold border cursor-pointer ${
                eqEnabled
                  ? 'bg-[#68181f] border-rose-400 text-rose-100'
                  : 'bg-[#171e28] border-[#2e3a4a] text-slate-500'
              }`}
            >
              DSP
            </button>
          </div>

          <div className="relative flex-1 w-full min-h-[64px] flex items-center justify-center my-0.5">
            <div className="w-1 h-full bg-[#090d13] rounded" />
            <div
              style={{ bottom: `calc(${(mainChannel.value / mainChannel.max) * 100}% - 10px)` }}
              className="pointer-events-none fader-cap-hardware absolute w-7 h-4 rounded-[3px] border border-red-950"
            />
            <input
              type="range"
              min={mainChannel.min}
              max={mainChannel.max}
              step={mainChannel.step}
              value={mainChannel.value}
              aria-label="MAIN output volume bus fader"
              onChange={(e) => mainChannel.onChange(Number(e.target.value))}
              className="eq-slider-vertical absolute inset-0 w-full h-full opacity-0 cursor-ns-resize z-10"
            />
          </div>

          <span className="text-[9px] font-mono text-slate-400">%</span>
        </div>
      </div>
    </section>
  );
};
