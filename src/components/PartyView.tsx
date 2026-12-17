import React, { useEffect, useState } from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import type { EnhancementSettings } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface PartyViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  enhancements: EnhancementSettings;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
}

export const PartyView: React.FC<PartyViewProps> = ({
  engine,
  isPlaying,
  enhancements,
  onUpdate,
}) => {
  const [strobeFlash, setStrobeFlash] = useState(false);

  useEffect(() => {
    if (!enhancements.partyStrobeEnabled || !isPlaying) {
      setStrobeFlash(false);
      return;
    }
    let raf = 0;
    const tick = () => {
      if (engine) {
        const m = engine.getLiveMeterData();
        let bass = 0;
        if (m.frequencyBins.length >= 6) {
          for (let i = 0; i < 6; i++) bass += m.frequencyBins[i];
          bass /= 6;
        }
        const threshold = 240 - (enhancements.partyStrobeSensitivity / 100) * 165;
        setStrobeFlash(bass > threshold);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enhancements.partyStrobeEnabled, enhancements.partyStrobeSensitivity, isPlaying, engine]);

  const djFilterStatus =
    Math.abs(enhancements.partyDjFilter) < 2
      ? 'ปิด'
      : enhancements.partyDjFilter < 0
        ? `ทุ้มอู้ ${Math.round(enhancements.partyDjFilter)}%`
        : `เสียงบาง +${Math.round(enhancements.partyDjFilter)}%`;

  const killRows = [
    {
      label: 'ตัดเบส',
      kill: enhancements.partyKillLow,
      solo: enhancements.partySoloLow,
      onKill: () => onUpdate({ partyKillLow: !enhancements.partyKillLow }),
      onSolo: () => onUpdate({ partySoloLow: !enhancements.partySoloLow }),
    },
    {
      label: 'ตัดกลาง (เสียงร้อง)',
      kill: enhancements.partyKillMid,
      solo: enhancements.partySoloMid,
      onKill: () => onUpdate({ partyKillMid: !enhancements.partyKillMid }),
      onSolo: () => onUpdate({ partySoloMid: !enhancements.partySoloMid }),
    },
    {
      label: 'ตัดแหลม',
      kill: enhancements.partyKillHigh,
      solo: enhancements.partySoloHigh,
      onKill: () => onUpdate({ partyKillHigh: !enhancements.partyKillHigh }),
      onSolo: () => onUpdate({ partySoloHigh: !enhancements.partySoloHigh }),
    },
  ];

  return (
    <section
      aria-label="Party DJ Isolator 8D and Beat Strobe"
      className={`w-full flex-1 min-h-0 flex flex-col gap-1.5 rounded-xl transition-colors duration-75 ${
        strobeFlash ? 'ring-4 ring-amber-400/90 bg-amber-500/10' : ''
      }`}
    >
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 gap-1.5">
        {/* Left: 3x2 Cut & Solo Matrix */}
        <div className="sm:col-span-4 flex flex-col gap-1.5 justify-between min-h-0">
          {killRows.map((row) => (
            <div key={row.label} className="flex-1 grid grid-cols-3 gap-1.5 min-h-0">
              <button
                type="button"
                onClick={row.onKill}
                aria-pressed={row.kill}
                className={`col-span-2 rounded-xl border flex items-center justify-center gap-1.5 px-2 text-xs md:text-sm font-bold cursor-pointer ${
                  row.kill
                    ? 'bg-[#3b151a] border-rose-500 text-rose-100'
                    : 'bg-[#141a24] border-[#2c3847] text-slate-100 hover:bg-[#1a222f]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${row.kill ? 'bg-rose-400' : 'bg-rose-950 border border-rose-800'}`} />
                <span className="truncate">{row.label}</span>
              </button>
              <button
                type="button"
                onClick={row.onSolo}
                aria-pressed={row.solo}
                className={`rounded-xl border flex items-center justify-center gap-1 px-1.5 text-[11px] font-bold cursor-pointer ${
                  row.solo
                    ? 'bg-[#153a40] border-cyan-400 text-cyan-100'
                    : 'bg-[#141a24] border-[#2c3847] text-slate-200 hover:bg-[#1a222f]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${row.solo ? 'bg-cyan-400' : 'bg-rose-950 border border-rose-800'}`} />
                <span>ฟังเฉพาะ</span>
              </button>
            </div>
          ))}
        </div>

        {/* Center: Giant DJ FILTER Knob */}
        <div className="sm:col-span-4 rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex flex-col items-center justify-between gap-1 min-h-0">
          <div className="text-[11px] font-mono font-bold text-slate-200 tracking-wider">DJ FILTER</div>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <RotaryKnob
              value={enhancements.partyDjFilter}
              min={-100}
              max={100}
              step={2}
              defaultValue={0}
              size={92}
              color="#f59e0b"
              ariaLabel="Party DJ Filter Sweep"
              onChange={(v) => onUpdate({ partyDjFilter: Math.round(v) })}
            />
          </div>
          <div className="text-center leading-tight">
            <div className="text-xs font-bold text-slate-100">{djFilterStatus}</div>
            <div className="text-[9px] text-slate-400">◄ ทุ้มอู้ · เสียงบาง ►</div>
          </div>
          <button
            type="button"
            onClick={() => onUpdate({ partyDjFilter: 0 })}
            className="w-full h-7 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-[11px] font-bold text-slate-100 cursor-pointer shrink-0"
          >
            กลับกลาง
          </button>
        </div>

        {/* Right: 8D Auto-Pan + Bass Beat Flash */}
        <div className="sm:col-span-4 flex flex-col gap-1.5 min-h-0">
          {/* 8D Loop Pan Card */}
          <div className="flex-1 min-h-0 rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex flex-col justify-between gap-1">
            <button
              type="button"
              onClick={() => onUpdate({ party8dEnabled: !enhancements.party8dEnabled })}
              aria-pressed={enhancements.party8dEnabled}
              className={`w-full flex-1 min-h-[38px] rounded-xl border flex items-center justify-center gap-2 text-xs md:text-sm font-bold cursor-pointer ${
                enhancements.party8dEnabled
                  ? 'bg-[#221738] border-violet-400 text-violet-100'
                  : 'bg-[#161c26] border-[#2d3847] text-slate-100'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${enhancements.party8dEnabled ? 'bg-violet-400' : 'bg-rose-950 border border-rose-800'}`} />
              <span>🎧 8D วนซ้าย ⇄ ขวา</span>
            </button>

            <div className="flex flex-col gap-0.5">
              <div className="text-right text-[10px] font-mono text-slate-300">รอบละ {Math.round(enhancements.party8dPeriodSec)} วิ</div>
              <input
                type="range"
                min={2}
                max={16}
                step={1}
                value={enhancements.party8dPeriodSec}
                aria-label="8D Pan Loop Period Seconds"
                onChange={(e) => onUpdate({ party8dPeriodSec: Number(e.target.value) })}
                className="eq-slider-horizontal w-full"
              />
            </div>
          </div>

          {/* Beat Strobe Card */}
          <div className="flex-1 min-h-0 rounded-xl border border-[#2c3847] bg-[#0e141d] p-2 flex flex-col justify-between gap-1">
            <button
              type="button"
              onClick={() => onUpdate({ partyStrobeEnabled: !enhancements.partyStrobeEnabled })}
              aria-pressed={enhancements.partyStrobeEnabled}
              className={`w-full flex-1 min-h-[38px] rounded-xl border flex items-center justify-center gap-2 text-xs md:text-sm font-bold cursor-pointer ${
                enhancements.partyStrobeEnabled
                  ? 'bg-[#33270f] border-amber-400 text-amber-100'
                  : 'bg-[#161c26] border-[#2d3847] text-slate-100'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${enhancements.partyStrobeEnabled ? 'bg-amber-400' : 'bg-rose-950 border border-rose-800'}`} />
              <span>🔦 ไฟแฟลชตามเบส</span>
            </button>

            <div className="flex flex-col gap-0.5">
              <div className="text-[10px] font-mono text-slate-300">ความไว {Math.round(enhancements.partyStrobeSensitivity)}%</div>
              <input
                type="range"
                min={10}
                max={100}
                step={1}
                value={enhancements.partyStrobeSensitivity}
                aria-label="Beat flash sensitivity"
                onChange={(e) => onUpdate({ partyStrobeSensitivity: Number(e.target.value) })}
                className="eq-slider-horizontal w-full"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar matching Screenshot 13 */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex-1 h-8 px-3 rounded-lg border border-[#2c3847] bg-[#0b1017] flex items-center justify-center text-[11px] text-slate-400 truncate">
          {enhancements.party8dEnabled || enhancements.partyKillLow || enhancements.partyDjFilter !== 0
            ? 'เปิดใช้เอฟเฟกต์ PARTY แล้ว · ปรับสดระหว่างเล่นเพลงได้ทันที'
            : 'เปิดเพลงจากแอพไหนก็ได้'}
        </div>
        <button
          type="button"
          onClick={() => {
            if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
            else void document.exitFullscreen?.();
          }}
          className="px-4 h-8 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-[11px] font-bold text-slate-100 cursor-pointer whitespace-nowrap"
        >
          🌈 เต็มจอ
        </button>
        <button
          type="button"
          onClick={() =>
            onUpdate({
              partyKillLow: false,
              partySoloLow: false,
              partyKillMid: false,
              partySoloMid: false,
              partyKillHigh: false,
              partySoloHigh: false,
              partyDjFilter: 0,
              party8dEnabled: false,
              partyStrobeEnabled: false,
            })
          }
          className="px-4 h-8 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-[11px] font-bold text-slate-100 cursor-pointer whitespace-nowrap"
        >
          ล้างลูกเล่น
        </button>
      </div>
    </section>
  );
};
