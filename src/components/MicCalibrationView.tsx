import React, { useEffect, useState } from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import type { EnhancementSettings } from '../dsp/types';

interface MicCalibrationViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  enhancements: EnhancementSettings;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
  onApplyAutoTuneGains: (gains10: number[]) => void;
}

const LABELS = ['25', '50', '100', '200', '400', '800', '1.6k', '3.2k', '6.3k', '12.5k'];

export const MicCalibrationView: React.FC<MicCalibrationViewProps> = ({
  engine,
  isPlaying,
  enhancements,
  onUpdate,
  onApplyAutoTuneGains,
}) => {
  const [micActive, setMicActive] = useState(false);
  const [pinkActive, setPinkActive] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [earStep, setEarStep] = useState<number | null>(null);
  const [bars, setBars] = useState<number[]>(Array(32).fill(0));
  const [compCurve, setCompCurve] = useState<number[]>([2.5, 2.0, 1.0, -0.5, 0, 0.5, 1.5, 2.0, 1.5, 1.0]);

  useEffect(() => {
    if (!isPlaying && !micActive && !pinkActive) {
      setBars(Array(32).fill(0));
      return;
    }
    let raf = 0;
    const tick = () => {
      if (engine) {
        const m = engine.getLiveMeterData();
        if (m.frequencyBins.length > 0) {
          const next: number[] = [];
          const step = Math.max(1, Math.floor(m.frequencyBins.length / 32));
          for (let i = 0; i < 32; i++) {
            const idx = Math.min(m.frequencyBins.length - 1, Math.floor(Math.pow(1.18, i)));
            const val = m.frequencyBins[Math.min(m.frequencyBins.length - 1, idx + step * 0)] ?? 0;
            next.push(val / 255);
          }
          setBars(next);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, micActive, pinkActive, engine]);

  const handleToggleMic = async () => {
    const next = !micActive;
    try {
      await engine?.toggleKtvMic(next, { ...enhancements, ktvMicEnabled: next });
      setMicActive(next);
    } catch {
      setMicActive(false);
    }
  };

  const handleTogglePink = async () => {
    if (pinkActive) {
      engine?.stopCurrentAudio();
      setPinkActive(false);
    } else {
      await engine?.playTestTone('pink');
      setPinkActive(true);
    }
  };

  const handleAutoTune = async () => {
    setAutoRunning(true);
    await engine?.playTestTone('pink');
    setPinkActive(true);
    window.setTimeout(() => {
      const m = engine?.getLiveMeterData();
      const target = [3.0, 2.5, 1.5, 0, -1.0, 0.5, 1.5, 2.5, 2.0, 1.0];
      if (m && m.frequencyBins.length > 16) {
        for (let i = 0; i < 10; i++) {
          const bin = Math.min(m.frequencyBins.length - 1, Math.floor(Math.pow(2, i + 1)));
          const level = m.frequencyBins[bin] / 255;
          target[i] = Number(((0.5 - level) * 6).toFixed(1));
        }
      }
      setCompCurve(target);
      engine?.stopCurrentAudio();
      setPinkActive(false);
      setAutoRunning(false);
      onUpdate({ autoTuneCurveEnabled: true });
      if (enhancements.autoTuneCurveEnabled) {
        onApplyAutoTuneGains(target);
      }
    }, 1400);
  };

  return (
    <section aria-label="Acoustic Mic Calibration and Auto Tune" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      {/* Top Bar matching Screenshot 14 */}
      <div className="console-scroll flex items-center gap-1.5 overflow-x-auto shrink-0">
        <button
          type="button"
          onClick={() => void handleToggleMic()}
          className={`flex-1 min-w-[90px] h-9 px-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer ${
            micActive ? 'bg-[#361c1d] border-rose-400 text-rose-100' : 'bg-[#161c26] border-[#2d3847] text-slate-200'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${micActive ? 'bg-rose-400' : 'bg-rose-950 border border-rose-800'}`} />
          <span>MIC</span>
        </button>

        <button
          type="button"
          onClick={() => void handleTogglePink()}
          className={`flex-1 min-w-[125px] h-9 px-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer ${
            pinkActive ? 'bg-[#332211] border-amber-400 text-amber-100' : 'bg-[#161c26] border-[#2d3847] text-slate-200'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${pinkActive ? 'bg-amber-400' : 'bg-rose-950 border border-rose-800'}`} />
          <span>PINK NOISE</span>
        </button>

        <button
          type="button"
          onClick={() => void handleAutoTune()}
          className={`flex-1 min-w-[125px] h-9 px-3 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
            autoRunning ? 'bg-[#153a40] border-cyan-400 text-cyan-100' : 'bg-[#161c26] border-[#2d3847] text-slate-100 hover:bg-[#1e2634]'
          }`}
        >
          {autoRunning ? 'MEASURING...' : 'AUTO TUNE'}
        </button>

        <button
          type="button"
          onClick={() => {
            const next = !enhancements.autoTuneCurveEnabled;
            onUpdate({ autoTuneCurveEnabled: next });
            if (next) onApplyAutoTuneGains(compCurve);
          }}
          className={`flex-1 min-w-[115px] h-9 px-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-bold cursor-pointer ${
            enhancements.autoTuneCurveEnabled
              ? 'bg-[#153a40] border-teal-400 text-teal-100'
              : 'bg-[#161c26] border-[#2d3847] text-slate-300'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${enhancements.autoTuneCurveEnabled ? 'bg-teal-300' : 'bg-slate-600'}`} />
          <span>ใช้ผลจูน</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const zeros = Array(10).fill(0);
            setCompCurve(zeros);
            onUpdate({ autoTuneCurveEnabled: false });
            onApplyAutoTuneGains(zeros);
          }}
          className="px-4 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
        >
          ล้างผล
        </button>
      </div>

      {/* Main Dark Calibration Grid */}
      <div className="relative flex-1 min-h-[190px] rounded-xl border border-[#2c3847] bg-[#0a0f16] p-3 flex flex-col justify-between overflow-hidden">
        <div className="text-center text-xs font-semibold text-amber-400 z-10">
          {autoRunning
            ? 'กำลังเปิดพิงค์นอยส์เพื่อวัดการตอบสนองความถี่...'
            : 'AUTO TUNE จะเปิดพิงค์นอยส์แล้วฟังด้วยไมค์ · ห้องต้องเงียบ ถืออุปกรณ์ตรงจุดที่นั่งฟัง'}
        </div>

        {/* Live Bar Columns + Pink Compensation Line */}
        <div className="relative flex-1 my-2 flex items-end gap-1 px-2">
          {bars.map((val, i) => (
            <div key={i} className="flex-1 h-full flex items-end">
              <div
                style={{ height: `${Math.round(val * 100)}%` }}
                className="w-full rounded-t bg-gradient-to-t from-cyan-500/40 to-cyan-300/80 transition-[height] duration-75"
              />
            </div>
          ))}

          {/* Pink target overlay SVG */}
          {enhancements.autoTuneCurveEnabled && (
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 w-full h-full">
              <path
                d={compCurve
                  .map((db, i) => {
                    const x = (i / (compCurve.length - 1)) * 100;
                    const y = 20 - (db / 12) * 16;
                    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#f472b6"
                strokeWidth="0.9"
              />
            </svg>
          )}
        </div>

        <div className="flex justify-between px-2 text-[10px] font-mono text-slate-400">
          {LABELS.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      </div>

      {/* Bottom Legend + Hear Calibration */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs text-slate-400">
          เส้นชมพู = ค่าชดเชยที่ใช้อยู่ {earStep !== null ? `· กำลังทดสอบย่าน ${LABELS[earStep]} Hz` : ''}
        </span>
        <button
          type="button"
          onClick={() => {
            const nextStep = earStep === null ? 0 : (earStep + 1) % 3;
            setEarStep(nextStep);
            void engine?.playTestTone(nextStep === 0 ? '60hz' : nextStep === 1 ? '1khz' : '10khz');
          }}
          className="px-5 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-bold text-slate-100 cursor-pointer"
        >
          👂 จูนตามหู ▶
        </button>
      </div>
    </section>
  );
};
