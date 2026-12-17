import React, { useState } from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import type { EnhancementSettings } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface SpatialViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  enhancements: EnhancementSettings;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
}

const CornerScrews = () => (
  <>
    <span className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-slate-600/80 border border-slate-900" aria-hidden="true" />
    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-slate-600/80 border border-slate-900" aria-hidden="true" />
    <span className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-slate-600/80 border border-slate-900" aria-hidden="true" />
    <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-slate-600/80 border border-slate-900" aria-hidden="true" />
  </>
);

export const SpatialView: React.FC<SpatialViewProps> = ({
  engine,
  enhancements,
  onUpdate,
}) => {
  const [testingCh, setTestingCh] = useState<'left' | 'right' | null>(null);

  const balanceLabel =
    Math.abs(enhancements.balance) < 2
      ? 'C'
      : enhancements.balance < 0
        ? `L ${Math.abs(Math.round(enhancements.balance))}`
        : `R ${Math.round(enhancements.balance)}`;

  const orbXPercent = 50 + (enhancements.balance / 100) * 32;
  const waveScale = enhancements.surroundEnabled ? 0.8 + (enhancements.surroundEffect / 100) * 0.5 : 0.75;

  const triggerTestTone = (ch: 'left' | 'right') => {
    setTestingCh(ch);
    void engine?.playTestTone(ch);
    window.setTimeout(() => setTestingCh((cur) => (cur === ch ? null : cur)), 950);
  };

  return (
    <section
      aria-label="Spatial Stage Balance and Channel Trim"
      className="w-full flex-1 min-h-0 grid grid-cols-2 md:grid-cols-5 gap-2"
    >
      {/* 1: 3D SURROUND */}
      <div className="relative channel-strip-metal rounded-xl border border-[#2d3847] px-3 py-3 flex flex-col items-center justify-between gap-2">
        <CornerScrews />
        <div className="text-xs font-mono font-bold text-cyan-300 tracking-wider">3D SURROUND</div>
        <div className="flex-1 flex items-center justify-center">
          <RotaryKnob
            value={enhancements.surroundEffect}
            min={0}
            max={100}
            step={1}
            defaultValue={50}
            size={82}
            color="#a78bfa"
            ariaLabel="3D Surround Effect"
            onChange={(v) => onUpdate({ surroundEffect: Math.round(v) })}
          />
        </div>
        <div className="text-center">
          <div className="text-sm font-mono font-bold text-slate-100">{Math.round(enhancements.surroundEffect)}%</div>
          <div className="text-[10px] text-slate-400">เหมาะกับหูฟัง</div>
        </div>
        <button
          type="button"
          onClick={() => onUpdate({ surroundEnabled: !enhancements.surroundEnabled })}
          aria-pressed={enhancements.surroundEnabled}
          className={`w-full h-9 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer ${
            enhancements.surroundEnabled
              ? 'bg-[#201633] border-violet-400 text-violet-100'
              : 'bg-[#171e28] border-[#2e3a4a] text-slate-300'
          }`}
        >
          <span className={`w-2.5 h-2.5 rounded-full ${enhancements.surroundEnabled ? 'bg-violet-400' : 'bg-rose-950 border border-rose-800/60'}`} />
          <span>เปิด</span>
        </button>
      </div>

      {/* 2: BALANCE */}
      <div className="relative channel-strip-metal rounded-xl border border-[#2d3847] px-3 py-3 flex flex-col items-center justify-between gap-2">
        <CornerScrews />
        <div className="text-xs font-mono font-bold text-cyan-300 tracking-wider">BALANCE</div>
        <div className="flex-1 flex items-center justify-center">
          <RotaryKnob
            value={enhancements.balance}
            min={-100}
            max={100}
            step={1}
            defaultValue={0}
            size={82}
            color="#f59e0b"
            ariaLabel="Stereo Balance"
            onChange={(v) => onUpdate({ balance: Math.round(v) })}
          />
        </div>
        <div className="text-center">
          <div className="text-sm font-mono font-bold text-slate-100">{balanceLabel}</div>
          <div className="text-[10px] text-slate-400">แตะสองครั้ง = กลาง</div>
        </div>
        <button
          type="button"
          onClick={() => onUpdate({ balance: 0 })}
          className="w-full h-9 rounded-lg border border-[#2e3a4a] bg-[#171e28] hover:bg-[#1f2836] text-xs font-mono font-bold text-slate-100 cursor-pointer"
        >
          กลาง
        </button>
      </div>

      {/* 3: STEREO IMAGE CENTER VISUALIZER */}
      <div className="relative col-span-2 md:col-span-1 rounded-xl border border-[#2d3847] bg-[#0b1017] px-2.5 py-2 flex flex-col items-center justify-between overflow-hidden min-h-0">
        <CornerScrews />
        <div className="text-[11px] font-mono font-bold text-slate-300 tracking-wider">STEREO IMAGE</div>

        <div className="relative w-full flex-1 min-h-[120px] flex flex-col items-center justify-between py-2">
          {/* Glowing Soundstage Orb */}
          <div
            style={{ left: `${orbXPercent}%` }}
            className="absolute top-1/4 -translate-x-1/2 -translate-y-1/2 transition-all duration-150"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-amber-400 shadow-[0_0_16px_#f59e0b]" />
            </div>
          </div>

          {/* Acoustic Wave Arcs + L / R Speakers */}
          <div className="mt-auto w-full flex flex-col items-center">
            <svg viewBox="0 0 180 95" className="w-full max-w-[175px] h-28 overflow-visible">
              {/* Left Cyan Waves */}
              {[1, 2, 3].map((ring) => (
                <path
                  key={`lw-${ring}`}
                  d={`M ${42 - ring * 10 * waveScale} ${48 - ring * 10 * waveScale} Q 65 ${32 - ring * 9 * waveScale} ${86} ${48 - ring * 7 * waveScale}`}
                  fill="none"
                  stroke="#22d3ee"
                  strokeOpacity={testingCh === 'left' ? 0.95 : 0.32}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              ))}
              {/* Right Orange Waves */}
              {[1, 2, 3].map((ring) => (
                <path
                  key={`rw-${ring}`}
                  d={`M ${138 + ring * 10 * waveScale} ${48 - ring * 10 * waveScale} Q 115 ${32 - ring * 9 * waveScale} ${94} ${48 - ring * 7 * waveScale}`}
                  fill="none"
                  stroke="#fb923c"
                  strokeOpacity={testingCh === 'right' ? 0.95 : 0.32}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              ))}

              {/* Left Speaker Enclosure */}
              <rect x="34" y="54" width="24" height="36" rx="4" fill="#132530" stroke="#22d3ee" strokeWidth="2" />
              <circle cx="46" cy="64" r="3" fill="#22d3ee" />
              <circle cx="46" cy="78" r="6" fill="#22d3ee" />

              {/* Right Speaker Enclosure */}
              <rect x="122" y="54" width="24" height="36" rx="4" fill="#2c1d13" stroke="#fb923c" strokeWidth="2" />
              <circle cx="134" cy="64" r="3" fill="#fb923c" />
              <circle cx="134" cy="78" r="6" fill="#fb923c" />
            </svg>
          </div>
        </div>
      </div>

      {/* 4: L VOL */}
      <div className="relative channel-strip-metal rounded-xl border border-[#2d3847] px-3 py-3 flex flex-col items-center justify-between gap-2">
        <CornerScrews />
        <div className="text-xs font-mono font-bold text-cyan-300 tracking-wider">L VOL</div>
        <div className="flex-1 flex items-center justify-center">
          <RotaryKnob
            value={enhancements.leftVolDb}
            min={-18}
            max={12}
            step={0.5}
            defaultValue={0}
            size={82}
            color="#22d3ee"
            ariaLabel="Left Channel Volume dB"
            onChange={(v) => onUpdate({ leftVolDb: Number(v.toFixed(1)) })}
          />
        </div>
        <div className="text-center">
          <div className="text-sm font-mono font-bold text-slate-100">
            {enhancements.leftVolDb >= 0 ? `+${enhancements.leftVolDb.toFixed(1)}` : enhancements.leftVolDb.toFixed(1)} dB
          </div>
          <div className="text-[10px] text-slate-400">ช่องซ้าย</div>
        </div>
        <button
          type="button"
          onClick={() => triggerTestTone('left')}
          className={`w-full h-9 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer ${
            testingCh === 'left'
              ? 'bg-[#10303a] border-cyan-400 text-cyan-100'
              : 'bg-[#171e28] border-[#2e3a4a] text-slate-200 hover:bg-[#1f2836]'
          }`}
        >
          <span className={`w-2.5 h-2.5 rounded-full ${testingCh === 'left' ? 'bg-cyan-400' : 'bg-rose-950 border border-rose-800/60'}`} />
          <span>TEST L</span>
        </button>
      </div>

      {/* 5: R VOL */}
      <div className="relative channel-strip-metal rounded-xl border border-[#2d3847] px-3 py-3 flex flex-col items-center justify-between gap-2">
        <CornerScrews />
        <div className="text-xs font-mono font-bold text-cyan-300 tracking-wider">R VOL</div>
        <div className="flex-1 flex items-center justify-center">
          <RotaryKnob
            value={enhancements.rightVolDb}
            min={-18}
            max={12}
            step={0.5}
            defaultValue={0}
            size={82}
            color="#fb923c"
            ariaLabel="Right Channel Volume dB"
            onChange={(v) => onUpdate({ rightVolDb: Number(v.toFixed(1)) })}
          />
        </div>
        <div className="text-center">
          <div className="text-sm font-mono font-bold text-slate-100">
            {enhancements.rightVolDb >= 0 ? `+${enhancements.rightVolDb.toFixed(1)}` : enhancements.rightVolDb.toFixed(1)} dB
          </div>
          <div className="text-[10px] text-slate-400">ช่องขวา</div>
        </div>
        <button
          type="button"
          onClick={() => triggerTestTone('right')}
          className={`w-full h-9 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer ${
            testingCh === 'right'
              ? 'bg-[#332014] border-orange-400 text-orange-100'
              : 'bg-[#171e28] border-[#2e3a4a] text-slate-200 hover:bg-[#1f2836]'
          }`}
        >
          <span className={`w-2.5 h-2.5 rounded-full ${testingCh === 'right' ? 'bg-orange-400' : 'bg-rose-950 border border-rose-800/60'}`} />
          <span>TEST R</span>
        </button>
      </div>
    </section>
  );
};
