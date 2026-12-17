import React, { useEffect, useRef, useState } from 'react';
import type { DjDeckStatus, DjPadId, WebAudioDspEngine } from '../audio/WebAudioDspEngine';

interface DjDeckViewProps {
  engine: WebAudioDspEngine | null;
}

const SFX_PADS: { id: DjPadId; label: string }[] = [
  { id: 'horn', label: 'แตรลม' },
  { id: 'kick', label: 'กลองใหญ่' },
  { id: 'snare', label: 'สแนร์' },
  { id: 'slap', label: 'ตบมือ' },
  { id: 'clap', label: 'ปรบมือ' },
  { id: 'crash', label: 'ฉาบ' },
  { id: 'chime', label: 'ฉิ่ง' },
  { id: 'laser', label: 'เลเซอร์' },
];

function fmtTime(s: number): string {
  if (!Number.isFinite(s) || s <= 0) return '-:--';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

export const DjDeckView: React.FC<DjDeckViewProps> = ({ engine }) => {
  const fileRefA = useRef<HTMLInputElement | null>(null);
  const fileRefB = useRef<HTMLInputElement | null>(null);
  const [deckA, setDeckA] = useState<DjDeckStatus>({ trackName: '', playing: false, currentTime: 0, duration: 0, volume: 100, speed: 100 });
  const [deckB, setDeckB] = useState<DjDeckStatus>({ trackName: '', playing: false, currentTime: 0, duration: 0, volume: 100, speed: 100 });
  const [xfade, setXfade] = useState(0);
  const [autoFading, setAutoFading] = useState(false);
  const [activePad, setActivePad] = useState<DjPadId | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!engine) return;
      setDeckA(engine.getDjDeckStatus('A'));
      setDeckB(engine.getDjDeckStatus('B'));
    }, 150);
    return () => window.clearInterval(id);
  }, [engine]);

  const handleLoadFile = async (deckId: 'A' | 'B', file: File) => {
    await engine?.loadDjDeckFile(deckId, file);
    if (deckId === 'A') setDeckA(engine!.getDjDeckStatus('A'));
    else setDeckB(engine!.getDjDeckStatus('B'));
  };

  const handleAutoFade = () => {
    if (autoFading) return;
    setAutoFading(true);
    const startVal = xfade;
    const targetVal = startVal < 0.5 ? 1 : 0;
    const startTs = performance.now();
    const duration = 2200;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTs) / duration);
      const val = startVal + (targetVal - startVal) * t;
      setXfade(val);
      engine?.setDjCrossfader(val);
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        setAutoFading(false);
      }
    };
    requestAnimationFrame(step);
  };

  const renderDeck = (deckId: 'A' | 'B', state: DjDeckStatus, accent: 'cyan' | 'orange', fileRef: React.RefObject<HTMLInputElement | null>) => {
    const colorHex = accent === 'cyan' ? '#2dd4bf' : '#fb923c';
    const textCls = accent === 'cyan' ? 'text-cyan-300' : 'text-orange-300';
    return (
      <div className="rounded-xl border border-[#2c3847] bg-[#0b1017] p-2 flex flex-col justify-between gap-1.5 min-h-0">
        <div className="flex items-center justify-between gap-2">
          <div className={`text-[11px] font-mono font-bold truncate ${textCls}`}>
            DECK {deckId} · {state.trackName || 'ยังไม่ได้เลือกเพลง (กด ▶ เพื่อโหลดเดโม่)'}
          </div>
          <button
            type="button"
            onClick={() => {
              engine?.loadDjDeckDemo(deckId);
              if (deckId === 'A') setDeckA(engine!.getDjDeckStatus('A'));
              else setDeckB(engine!.getDjDeckStatus('B'));
            }}
            className="text-[10px] font-mono text-slate-400 hover:text-white underline shrink-0 cursor-pointer"
          >
            DEMO
          </button>
        </div>

        {/* Scrubber */}
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={Math.max(1, state.duration || 100)}
            step={0.1}
            value={state.currentTime}
            readOnly
            aria-label={`Deck ${deckId} track position`}
            className="eq-slider-horizontal flex-1"
          />
          <span className="text-[10px] font-mono text-slate-400 w-10 text-right tabular-nums">
            {fmtTime(state.duration > 0 ? state.currentTime : 0)}
          </span>
        </div>

        {/* 3 Action Buttons: เลือกเพลง, ⏮ CUE, ▶ || */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-8 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-[11px] font-bold text-slate-100 cursor-pointer"
          >
            เลือกเพลง
          </button>
          <button
            type="button"
            onClick={() => engine?.cueDjDeck(deckId)}
            className="h-8 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-[11px] font-mono font-bold text-slate-100 cursor-pointer"
          >
            ⏮ CUE
          </button>
          <button
            type="button"
            onClick={() => {
              const playing = engine?.toggleDjDeckPlay(deckId) ?? false;
              const status = engine?.getDjDeckStatus(deckId);
              if (status) {
                if (deckId === 'A') setDeckA({ ...status, playing });
                else setDeckB({ ...status, playing });
              }
            }}
            aria-pressed={state.playing}
            className={`h-8 rounded-lg border flex items-center justify-center gap-1.5 text-[11px] font-mono font-bold cursor-pointer ${
              state.playing
                ? 'bg-[#123026] border-emerald-400 text-emerald-100'
                : 'bg-[#161c26] border-[#2d3847] text-slate-100 hover:bg-[#1e2634]'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${state.playing ? 'bg-emerald-400' : 'bg-rose-950 border border-rose-800'}`} />
            <span>▶ ||</span>
          </button>
        </div>

        {/* VOL Slider */}
        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between text-[10px] font-mono text-slate-300">
            <span>VOL {Math.round(state.volume)}%</span>
          </div>
          <div className="relative h-5 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-[#151e28] overflow-hidden">
              <div style={{ width: `${state.volume}%`, backgroundColor: colorHex }} className="h-full" />
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={state.volume}
              aria-label={`Deck ${deckId} volume`}
              onChange={(e) => {
                const v = Number(e.target.value);
                engine?.setDjDeckVolume(deckId, v);
                if (deckId === 'A') setDeckA((p) => ({ ...p, volume: v }));
                else setDeckB((p) => ({ ...p, volume: v }));
              }}
              className="eq-slider-horizontal absolute inset-0 w-full opacity-90 cursor-pointer"
            />
          </div>
        </div>

        {/* SPEED Slider */}
        <div className="flex flex-col gap-0.5">
          <div className="flex justify-between text-[10px] font-mono text-slate-300">
            <span className="ml-auto">SPEED {Math.round(state.speed)}%</span>
          </div>
          <div className="relative h-5 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-[#151e28] overflow-hidden">
              <div style={{ width: `${((state.speed - 50) / 100) * 100}%`, backgroundColor: '#f59e0b' }} className="h-full" />
            </div>
            <input
              type="range"
              min={50}
              max={150}
              step={1}
              value={state.speed}
              aria-label={`Deck ${deckId} speed`}
              onChange={(e) => {
                const s = Number(e.target.value);
                engine?.setDjDeckSpeed(deckId, s);
                if (deckId === 'A') setDeckA((p) => ({ ...p, speed: s }));
                else setDeckB((p) => ({ ...p, speed: s }));
              }}
              className="eq-slider-horizontal absolute inset-0 w-full opacity-90 cursor-pointer"
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <section aria-label="Dual DJ Turntable Console" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      <input
        ref={fileRefA}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleLoadFile('A', f);
          e.target.value = '';
        }}
      />
      <input
        ref={fileRefB}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleLoadFile('B', f);
          e.target.value = '';
        }}
      />

      {/* Top Side-by-Side Deck A & Deck B */}
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {renderDeck('A', deckA, 'cyan', fileRefA)}
        {renderDeck('B', deckB, 'orange', fileRefB)}
      </div>

      {/* Middle Full-Width Crossfader + AUTO FADE */}
      <div className="h-9 rounded-xl border border-[#2c3847] bg-[#0b1017] px-3 flex items-center gap-3 shrink-0">
        <span className="text-xs font-mono font-bold text-cyan-400">A</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={xfade}
          aria-label="DJ Crossfader A to B"
          onChange={(e) => {
            const v = Number(e.target.value);
            setXfade(v);
            engine?.setDjCrossfader(v);
          }}
          className="eq-slider-horizontal flex-1"
        />
        <span className="text-xs font-mono font-bold text-orange-400">B</span>
        <button
          type="button"
          onClick={handleAutoFade}
          className={`px-3 h-7 rounded-lg border text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer ${
            autoFading
              ? 'bg-[#153a40] border-cyan-400 text-cyan-100'
              : 'bg-[#161c26] border-[#2d3847] text-slate-100 hover:bg-[#1e2634]'
          }`}
        >
          {autoFading ? 'FADING...' : 'AUTO FADE'}
        </button>
      </div>

      {/* Bottom 8 Live Soundboard Pads matching Screenshot 12 */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 shrink-0">
        {SFX_PADS.map((pad) => (
          <button
            key={pad.id}
            type="button"
            onClick={() => {
              setActivePad(pad.id);
              engine?.triggerDjPad(pad.id);
              window.setTimeout(() => setActivePad((c) => (c === pad.id ? null : c)), 180);
            }}
            className={`h-9 rounded-lg border text-[11px] font-bold cursor-pointer transition-all ${
              activePad === pad.id
                ? 'bg-[#1d3b4a] border-cyan-400 text-cyan-100 scale-[0.98]'
                : 'bg-[#161c26] border-[#2d3847] text-slate-100 hover:bg-[#1e2634]'
            }`}
          >
            {pad.label}
          </button>
        ))}
      </div>
    </section>
  );
};
