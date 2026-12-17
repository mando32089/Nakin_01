import React, { useEffect, useRef, useState } from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';

interface RtaViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
}

const FREQ_MARKS = ['20', '40', '80', '160', '315', '630', '1.3k', '2.5k', '5.0k', '10k', '20k'];
const BANDS = 40;

export const RtaView: React.FC<RtaViewProps> = ({ engine, isPlaying }) => {
  const [levels, setLevels] = useState<number[]>(Array(BANDS).fill(0));
  const peaksRef = useRef<number[]>(Array(BANDS).fill(0));

  useEffect(() => {
    if (!isPlaying) {
      peaksRef.current = Array(BANDS).fill(0);
      setLevels(Array(BANDS).fill(0));
      return;
    }
    let raf = 0;
    const tick = () => {
      if (engine) {
        const m = engine.getLiveMeterData();
        if (m.frequencyBins.length > 0) {
          const next: number[] = [];
          const maxBin = m.frequencyBins.length - 1;
          for (let i = 0; i < BANDS; i++) {
            const idx = Math.min(maxBin, Math.floor(Math.pow(maxBin, i / (BANDS - 1))));
            const v = m.frequencyBins[idx] / 255;
            next.push(v);
            peaksRef.current[i] = Math.max(v, Math.max(0, peaksRef.current[i] - 0.012));
          }
          setLevels(next);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, engine]);

  return (
    <section aria-label="Full-Screen Real-Time FFT Spectrum Analyzer" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      {/* Main Dark RTA Grid matching Screenshot 15 */}
      <div className="relative flex-1 min-h-[220px] rounded-xl border border-[#2c3847] bg-[#0a0f16] p-3 flex flex-col justify-between overflow-hidden">
        {/* Background Horizontal Grid */}
        <div
          className="flex-1 flex items-end gap-1 px-1 relative"
          style={{
            backgroundImage: 'linear-gradient(to bottom, rgba(30,41,59,0.28) 1px, transparent 1px)',
            backgroundSize: '100% 12.5%',
          }}
        >
          {levels.map((val, i) => {
            const peak = peaksRef.current[i] ?? 0;
            return (
              <div key={i} className="flex-1 h-full relative flex items-end">
                {val > 0.01 && (
                  <div
                    style={{ height: `${Math.round(val * 100)}%` }}
                    className="w-full rounded-t bg-gradient-to-t from-cyan-500 via-teal-400 to-amber-400 transition-[height] duration-75"
                  />
                )}
                {peak > 0.02 && (
                  <div
                    style={{ bottom: `${Math.round(peak * 100)}%` }}
                    className="absolute left-0 right-0 h-[2px] bg-white/80"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-between px-1 pt-2 text-[10px] font-mono text-slate-400">
          {FREQ_MARKS.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      </div>

      {/* Bottom Status & Fullscreen Toggle matching Screenshot 15 */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <span className={`text-xs font-medium ${isPlaying ? 'text-emerald-400' : 'text-amber-400'}`}>
          {isPlaying ? 'LIVE · Real-Time 40-Band Logarithmic FFT' : 'ยังไม่มีเสียง'}
        </span>
        <button
          type="button"
          onClick={() => {
            if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
            else void document.exitFullscreen?.();
          }}
          className="px-5 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-bold text-slate-100 cursor-pointer"
        >
          🌈 เต็มจอ
        </button>
      </div>
    </section>
  );
};
