import React, { useEffect, useState } from 'react';
import { Mic, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import type { EnhancementSettings, KtvPresetId } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface KtvViewProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  enhancements: EnhancementSettings;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
}

const KTV_PRESETS: { id: KtvPresetId; label: string; patch: Partial<EnhancementSettings> }[] = [
  { id: 'natural', label: 'ธรรมชาติ', patch: { ktvPreset: 'natural', ktvEchoMix: 12, ktvEchoTimeMs: 95, ktvEchoRepeat: 8, ktvReverbMix: 5 } },
  { id: 'karaoke', label: 'คาราโอเกะ', patch: { ktvPreset: 'karaoke', ktvEchoMix: 38, ktvEchoTimeMs: 140, ktvEchoRepeat: 24, ktvReverbMix: 28 } },
  { id: 'heavy_echo', label: 'เอคโค่จัด', patch: { ktvPreset: 'heavy_echo', ktvEchoMix: 68, ktvEchoTimeMs: 210, ktvEchoRepeat: 48, ktvReverbMix: 35 } },
  { id: 'hall', label: 'ห้องโถง', patch: { ktvPreset: 'hall', ktvEchoMix: 28, ktvEchoTimeMs: 175, ktvEchoRepeat: 22, ktvReverbMix: 65 } },
  { id: 'live', label: 'เสียงสด', patch: { ktvPreset: 'live', ktvEchoMix: 18, ktvEchoTimeMs: 110, ktvEchoRepeat: 12, ktvReverbMix: 18 } },
];

export const KtvView: React.FC<KtvViewProps> = ({
  engine,
  isPlaying,
  enhancements,
  onUpdate,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
}) => {
  const [micError, setMicError] = useState<string | null>(null);
  const [micMeter, setMicMeter] = useState(0);

  useEffect(() => {
    if (!enhancements.ktvMicEnabled && !isPlaying) {
      setMicMeter(0);
      return;
    }
    let raf = 0;
    const tick = () => {
      if (engine) {
        const m = engine.getLiveMeterData();
        const avg = (m.leftRmsDb + m.rightRmsDb) * 0.5;
        setMicMeter(Math.max(0, Math.min(1, (avg + 55) / 55)));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enhancements.ktvMicEnabled, isPlaying, engine]);

  const handleToggleMic = async () => {
    const target = !enhancements.ktvMicEnabled;
    setMicError(null);
    try {
      await engine?.toggleKtvMic(target, enhancements);
      onUpdate({ ktvMicEnabled: target });
    } catch {
      setMicError('เบราว์เซอร์ไม่ได้รับสิทธิ์ไมโครโฟน');
      onUpdate({ ktvMicEnabled: false });
    }
  };

  return (
    <section aria-label="Karaoke KTV Mic Echo Reverb Console" className="w-full flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 gap-2">
      {/* Left Deck: Open Mic + Meter + Transport matching Screenshot 11 */}
      <div className="sm:col-span-4 flex flex-col justify-between gap-1.5 p-2 rounded-xl border border-[#253040] bg-[#0b1017] min-h-0">
        <button
          type="button"
          onClick={() => void handleToggleMic()}
          aria-pressed={enhancements.ktvMicEnabled}
          className={`w-full h-11 rounded-xl border flex items-center justify-center gap-2 text-sm font-bold cursor-pointer transition-all ${
            enhancements.ktvMicEnabled
              ? 'bg-[#3b1521] border-rose-400 text-rose-100 shadow-[0_0_16px_rgba(244,63,94,0.3)]'
              : 'bg-[#1a222d] border-[#303c4d] text-slate-100 hover:bg-[#222c3a]'
          }`}
        >
          <Mic className={`w-4 h-4 ${enhancements.ktvMicEnabled ? 'text-rose-400' : 'text-slate-300'}`} />
          <span>{enhancements.ktvMicEnabled ? 'ปิดไมค์ (LIVE)' : 'เปิดไมค์'}</span>
        </button>

        {/* Segmented LED Bar */}
        <div className="grid grid-cols-20 gap-0.5 p-1 rounded-lg bg-[#06090e] border border-[#1f2937]">
          {Array.from({ length: 20 }, (_, idx) => {
            const lit = idx < Math.round(micMeter * 20);
            const c = idx > 16 ? 'bg-rose-500' : idx > 12 ? 'bg-amber-400' : 'bg-emerald-400';
            return <span key={idx} className={`h-4 rounded-[2px] ${lit ? c : 'bg-[#141c24]'}`} />;
          })}
        </div>

        <p className="text-[10px] text-slate-400 leading-snug px-0.5">
          {micError ? (
            <span className="text-rose-400">{micError}</span>
          ) : (
            'เปิดเพลงจากแอพไหนก็ได้ แล้วเปิดไมค์ที่นี่ · ใช้สายเสียบดีที่สุด บลูทูธจะได้ยินเสียงตัวเองช้า'
          )}
        </p>

        {/* Playback Transport */}
        <div className="grid grid-cols-3 gap-1.5 mt-auto">
          <button
            type="button"
            onClick={onPrevTrack}
            aria-label="Previous background track"
            className="h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] flex items-center justify-center text-slate-100 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause background track' : 'Play background track'}
            className="h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] flex items-center justify-center text-slate-100 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4 text-emerald-400" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onNextTrack}
            aria-label="Next background track"
            className="h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] flex items-center justify-center text-slate-100 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right Deck: Preset Row + 5 Vocal FX Knobs + Low Cut & Anti-Feedback */}
      <div className="sm:col-span-8 flex flex-col gap-1.5 min-h-0">
        <div className="grid grid-cols-5 gap-1.5 shrink-0">
          {KTV_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onUpdate(p.patch)}
              className={`h-8 rounded-lg border text-[11px] font-bold cursor-pointer ${
                enhancements.ktvPreset === p.id
                  ? 'bg-[#163842] border-cyan-400 text-cyan-100'
                  : 'bg-[#161c26] border-[#2d3847] text-slate-200 hover:bg-[#1e2634]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 rounded-xl border border-[#2d3847] bg-[#0e141d] p-2 flex flex-col justify-between gap-1.5">
          <div className="grid grid-cols-5 gap-1.5 items-center flex-1 min-h-0">
            <RotaryKnob
              label="MIC"
              value={enhancements.ktvMicGain}
              min={0}
              max={150}
              step={1}
              defaultValue={75}
              size={58}
              color="#f472b6"
              valueDisplay={`${Math.round(enhancements.ktvMicGain)}%`}
              onChange={(v) => onUpdate({ ktvMicGain: Math.round(v) })}
            />
            <RotaryKnob
              label="ECHO"
              value={enhancements.ktvEchoMix}
              min={0}
              max={100}
              step={1}
              defaultValue={22}
              size={58}
              color="#fbbf24"
              valueDisplay={`${Math.round(enhancements.ktvEchoMix)}%`}
              onChange={(v) => onUpdate({ ktvEchoMix: Math.round(v) })}
            />
            <RotaryKnob
              label="TIME"
              value={enhancements.ktvEchoTimeMs}
              min={30}
              max={500}
              step={5}
              defaultValue={120}
              size={58}
              color="#2dd4bf"
              valueDisplay={`${Math.round(enhancements.ktvEchoTimeMs)} ms`}
              onChange={(v) => onUpdate({ ktvEchoTimeMs: Math.round(v) })}
            />
            <RotaryKnob
              label="REPEAT"
              value={enhancements.ktvEchoRepeat}
              min={0}
              max={85}
              step={1}
              defaultValue={10}
              size={58}
              color="#60a5fa"
              valueDisplay={`${Math.round(enhancements.ktvEchoRepeat)}%`}
              onChange={(v) => onUpdate({ ktvEchoRepeat: Math.round(v) })}
            />
            <RotaryKnob
              label="REVERB"
              value={enhancements.ktvReverbMix}
              min={0}
              max={100}
              step={1}
              defaultValue={2}
              size={58}
              color="#a78bfa"
              valueDisplay={`${Math.round(enhancements.ktvReverbMix)}%`}
              onChange={(v) => onUpdate({ ktvReverbMix: Math.round(v) })}
            />
          </div>

          <div className="flex flex-col gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onUpdate({ ktvLowCut: !enhancements.ktvLowCut })}
              className={`w-full h-7 rounded-lg border flex items-center justify-center gap-2 text-[11px] font-bold cursor-pointer ${
                enhancements.ktvLowCut
                  ? 'bg-[#123d28] border-emerald-400 text-emerald-100'
                  : 'bg-[#161c26] border-[#2d3847] text-slate-400'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${enhancements.ktvLowCut ? 'bg-emerald-400' : 'bg-slate-600'}`} />
              <span>ตัดเสียงตุบ (LOW CUT)</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdate({ ktvAntiFeedback: !enhancements.ktvAntiFeedback })}
                className={`flex-1 h-7 rounded-lg border flex items-center justify-center gap-2 text-[11px] font-bold cursor-pointer ${
                  enhancements.ktvAntiFeedback
                    ? 'bg-[#153e45] border-teal-400 text-teal-100'
                    : 'bg-[#161c26] border-[#2d3847] text-slate-400'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${enhancements.ktvAntiFeedback ? 'bg-teal-300' : 'bg-slate-600'}`} />
                <span>กันไมค์หอนอัตโนมัติ</span>
              </button>
              <span className="text-[10px] font-mono text-cyan-400 px-1.5 whitespace-nowrap">
                {enhancements.ktvMicEnabled ? 'กำลังกรองความถี่หอน (3.4 kHz Notch)' : 'คอยฟังเสียงหอน · ยังไม่พบ'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
