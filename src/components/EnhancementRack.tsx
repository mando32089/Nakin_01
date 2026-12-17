import React from 'react';
import type { EnhancementSettings } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface EnhancementRackProps {
  enhancements: EnhancementSettings;
  onChange: (next: EnhancementSettings) => void;
}

const CornerScrews = () => (
  <>
    <span className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-slate-600/80 border border-slate-900" aria-hidden="true" />
    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-slate-600/80 border border-slate-900" aria-hidden="true" />
    <span className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-slate-600/80 border border-slate-900" aria-hidden="true" />
    <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-slate-600/80 border border-slate-900" aria-hidden="true" />
  </>
);

export const EnhancementRack: React.FC<EnhancementRackProps> = ({ enhancements, onChange }) => {
  const patch = (p: Partial<EnhancementSettings>) => onChange({ ...enhancements, ...p });

  const fxCards = [
    {
      id: 'subBass',
      title: 'SUB BASS',
      value: enhancements.subBassDb,
      min: 0,
      max: 12,
      step: 0.5,
      color: '#22d3ee',
      readout: `+${enhancements.subBassDb.toFixed(1)} dB`,
      subtitle: 'เบสลึกต่ำกว่า 55 Hz',
      active: enhancements.subBassEnabled,
      activeBorder: 'border-amber-500/70 bg-[#2c2112]',
      activeDot: 'bg-amber-400',
      onKnob: (v: number) => patch({ subBassDb: v }),
      onToggle: () => patch({ subBassEnabled: !enhancements.subBassEnabled }),
    },
    {
      id: 'bassPunch',
      title: 'BASS PUNCH',
      value: enhancements.bassPunchDb,
      min: 0,
      max: 12,
      step: 0.5,
      color: '#fb923c',
      readout: `+${enhancements.bassPunchDb.toFixed(1)} dB`,
      subtitle: 'ย่านกระเดื่อง 90 Hz',
      active: enhancements.bassPunchEnabled,
      activeBorder: 'border-orange-500/70 bg-[#2e1c13]',
      activeDot: 'bg-orange-400',
      onKnob: (v: number) => patch({ bassPunchDb: v }),
      onToggle: () => patch({ bassPunchEnabled: !enhancements.bassPunchEnabled }),
    },
    {
      id: 'bassBoost',
      title: 'BASS BOOST',
      value: enhancements.bassBoost,
      min: 0,
      max: 100,
      step: 1,
      color: '#f87171',
      readout: `${Math.round(enhancements.bassBoost)}%`,
      subtitle: 'ตัวบูสต์เบสของ Android',
      active: enhancements.bassBoostEnabled,
      activeBorder: 'border-rose-500/70 bg-[#2e1419]',
      activeDot: 'bg-rose-400',
      onKnob: (v: number) => patch({ bassBoost: Math.round(v) }),
      onToggle: () => patch({ bassBoostEnabled: !enhancements.bassBoostEnabled }),
    },
    {
      id: 'contour',
      title: 'CONTOUR',
      value: enhancements.contourPercent,
      min: 0,
      max: 100,
      step: 1,
      color: '#a78bfa',
      readout: `${Math.round(enhancements.contourPercent)}%`,
      subtitle: 'เปิดเบาแล้วยังแน่น',
      active: enhancements.contourEnabled,
      activeBorder: 'border-violet-500/70 bg-[#201633]',
      activeDot: 'bg-violet-400',
      onKnob: (v: number) => patch({ contourPercent: Math.round(v) }),
      onToggle: () => patch({ contourEnabled: !enhancements.contourEnabled }),
    },
    {
      id: 'loudnessPlus',
      title: 'LOUDNESS +',
      value: enhancements.loudnessPlusDb,
      min: 0,
      max: 12,
      step: 0.5,
      color: '#f472b6',
      readout: `+${enhancements.loudnessPlusDb.toFixed(1)} dB`,
      subtitle: 'ดังขึ้น ระวังเสียงแตก',
      active: enhancements.loudnessPlusEnabled,
      activeBorder: 'border-pink-500/70 bg-[#2d1323]',
      activeDot: 'bg-pink-400',
      onKnob: (v: number) => patch({ loudnessPlusDb: v }),
      onToggle: () => patch({ loudnessPlusEnabled: !enhancements.loudnessPlusEnabled }),
    },
  ];

  return (
    <section
      aria-label="Tone FX Rack"
      className="w-full flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-6 gap-1.5"
    >
      {fxCards.map((card) => (
        <div
          key={card.id}
          className="relative channel-strip-metal rounded-xl border border-[#2d3847] px-2 py-2 flex flex-col items-center justify-between gap-1 min-h-0"
        >
          <CornerScrews />
          <div className="text-[11px] font-mono font-bold text-cyan-300 tracking-wider text-center">{card.title}</div>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <RotaryKnob
              value={card.value}
              min={card.min}
              max={card.max}
              step={card.step}
              defaultValue={card.id === 'loudnessPlus' ? 3 : 0}
              size={78}
              color={card.color}
              ariaLabel={card.title}
              onChange={card.onKnob}
            />
          </div>

          <div className="text-center leading-tight">
            <div className="text-xs font-mono font-bold text-slate-100 tabular-nums">{card.readout}</div>
            <div className="text-[9px] text-slate-400 mt-0.5 truncate max-w-[115px]">{card.subtitle}</div>
          </div>

          <button
            type="button"
            onClick={card.onToggle}
            aria-pressed={card.active}
            className={`w-full h-8 rounded-lg border flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold cursor-pointer transition-colors shrink-0 ${
              card.active
                ? `${card.activeBorder} text-amber-100`
                : 'bg-[#171e28] border-[#2e3a4a] text-slate-300 hover:bg-[#1e2633]'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${card.active ? card.activeDot : 'bg-rose-950 border border-rose-800/60'}`} />
            <span>เปิด</span>
          </button>
        </div>
      ))}

      {/* 6th Card: SUPER DSP */}
      <div className="relative channel-strip-metal rounded-xl border border-[#2d3847] px-2.5 py-2 flex flex-col items-center justify-between gap-1.5 min-h-0">
        <CornerScrews />
        <div className="text-[11px] font-mono font-bold text-amber-400 tracking-wider text-center">SUPER DSP</div>

        <div className="flex-1 flex items-center justify-center text-center px-0.5">
          <p className="text-[10px] md:text-xs text-slate-200 leading-snug">
            กดครั้งเดียว: คอมเพรสเบาๆ เพิ่มความแน่น เวทีกว้างขึ้น และดังขึ้น 2.5 dB ค่าที่ตั้งไว้ไม่ถูกแก้
          </p>
        </div>

        <button
          type="button"
          onClick={() => patch({ superDsp: !enhancements.superDsp })}
          aria-pressed={enhancements.superDsp}
          className={`w-full h-8 rounded-lg border flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold cursor-pointer transition-colors shrink-0 ${
            enhancements.superDsp
              ? 'bg-[#2e1b0d] border-[#f59e0b] text-amber-100'
              : 'bg-[#171e28] border-[#2e3a4a] text-slate-200 hover:bg-[#1e2633]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              enhancements.superDsp ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]' : 'bg-rose-950 border border-rose-800/60'
            }`}
          />
          <span>SUPER DSP</span>
        </button>
      </div>
    </section>
  );
};
