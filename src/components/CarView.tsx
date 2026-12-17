import React, { useState } from 'react';
import { Car } from 'lucide-react';
import type { EnhancementSettings } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface CarViewProps {
  enhancements: EnhancementSettings;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
  onApplyCarAuxPreset: () => void;
}

const CABIN_TYPES = [
  { id: 'sedan', label: 'Sedan Cabin', subGain: 4.5, punch: 3.5, xov: 70 },
  { id: 'suv', label: 'SUV / Pickup', subGain: 6.0, punch: 4.5, xov: 60 },
  { id: 'hatch', label: 'Compact Hatch', subGain: 3.5, punch: 4.0, xov: 80 },
  { id: 'van', label: 'VIP Van / Bus', subGain: 7.0, punch: 5.0, xov: 55 },
];

export const CarView: React.FC<CarViewProps> = ({
  enhancements,
  onUpdate,
  onApplyCarAuxPreset,
}) => {
  const [cabinId, setCabinId] = useState('sedan');

  return (
    <section aria-label="Car Audio Cabin Acoustics Console" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      <div className="console-scroll flex items-center gap-1.5 overflow-x-auto shrink-0">
        {CABIN_TYPES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setCabinId(c.id);
              onUpdate({
                subBassEnabled: true,
                subBassDb: c.subGain,
                bassPunchEnabled: true,
                bassPunchDb: c.punch,
                highPassEnabled: false,
                subsonicEnabled: true,
                subsonicHz: 28,
              });
            }}
            className={`flex-1 min-w-[125px] h-9 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer ${
              cabinId === c.id
                ? 'bg-[#332211] border-amber-400 text-amber-100'
                : 'bg-[#161c26] border-[#2d3847] text-slate-200 hover:bg-[#1e2634]'
            }`}
          >
            <Car className="w-3.5 h-3.5 text-amber-400" />
            <span>{c.label}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={onApplyCarAuxPreset}
          className="px-4 h-9 rounded-lg border border-cyan-500/60 bg-[#122e38] text-xs font-mono font-bold text-cyan-100 whitespace-nowrap cursor-pointer"
        >
          โหลดพรีเซ็ต Car AUX
        </button>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="channel-strip-metal rounded-xl border border-[#2d3847] p-2 flex flex-col items-center justify-between min-h-0">
          <span className="text-[11px] font-mono font-bold text-cyan-300">SUBWOOFER GAIN</span>
          <RotaryKnob
            value={enhancements.subBassDb}
            min={0}
            max={12}
            step={0.5}
            defaultValue={4.5}
            size={84}
            color="#22d3ee"
            valueDisplay={`+${enhancements.subBassDb.toFixed(1)} dB`}
            onChange={(v) => onUpdate({ subBassDb: v, subBassEnabled: true })}
          />
          <span className="text-[10px] text-slate-400">ซับท้ายรถ 28–55 Hz</span>
        </div>

        <div className="channel-strip-metal rounded-xl border border-[#2d3847] p-2 flex flex-col items-center justify-between min-h-0">
          <span className="text-[11px] font-mono font-bold text-orange-300">MID-BASS DOOR KICK</span>
          <RotaryKnob
            value={enhancements.bassPunchDb}
            min={0}
            max={12}
            step={0.5}
            defaultValue={3.5}
            size={84}
            color="#fb923c"
            valueDisplay={`+${enhancements.bassPunchDb.toFixed(1)} dB`}
            onChange={(v) => onUpdate({ bassPunchDb: v, bassPunchEnabled: true })}
          />
          <span className="text-[10px] text-slate-400">ลำโพงประตู 90 Hz</span>
        </div>

        <div className="channel-strip-metal rounded-xl border border-[#2d3847] p-2 flex flex-col items-center justify-between min-h-0">
          <span className="text-[11px] font-mono font-bold text-violet-300">ROAD NOISE COMP</span>
          <RotaryKnob
            value={enhancements.contourPercent}
            min={0}
            max={100}
            step={1}
            defaultValue={30}
            size={84}
            color="#a78bfa"
            valueDisplay={`${Math.round(enhancements.contourPercent)}%`}
            onChange={(v) => onUpdate({ contourPercent: Math.round(v), contourEnabled: v > 0 })}
          />
          <span className="text-[10px] text-slate-400">ชดเชยเสียงล้อยาง</span>
        </div>

        <div className="channel-strip-metal rounded-xl border border-[#2d3847] p-2 flex flex-col items-center justify-between min-h-0">
          <span className="text-[11px] font-mono font-bold text-amber-300">DRIVER STAGE L/R</span>
          <RotaryKnob
            value={enhancements.balance}
            min={-100}
            max={100}
            step={1}
            defaultValue={0}
            size={84}
            color="#f59e0b"
            valueDisplay={enhancements.balance === 0 ? 'CENTER' : `${enhancements.balance > 0 ? 'R' : 'L'} ${Math.abs(enhancements.balance)}`}
            onChange={(v) => onUpdate({ balance: Math.round(v) })}
          />
          <span className="text-[10px] text-slate-400">ดึงเวทีเข้าหาคนขับ</span>
        </div>
      </div>
    </section>
  );
};
