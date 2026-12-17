import React, { useEffect, useState } from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';

interface StereoLevelMeterProps {
  engine: WebAudioDspEngine;
  isPlaying: boolean;
}

export const StereoLevelMeter: React.FC<StereoLevelMeterProps> = ({ engine, isPlaying }) => {
  const [levels, setLevels] = useState({ leftRms: -60, rightRms: -60, leftPeak: -60, rightPeak: -60 });

  useEffect(() => {
    if (!isPlaying) {
      setLevels({ leftRms: -60, rightRms: -60, leftPeak: -60, rightPeak: -60 });
      return;
    }
    let raf = 0;
    const tick = () => {
      const m = engine.getLiveMeterData();
      setLevels({
        leftRms: m.leftRmsDb,
        rightRms: m.rightRmsDb,
        leftPeak: m.leftPeakDb,
        rightPeak: m.rightPeakDb,
      });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [engine, isPlaying]);

  const toPercent = (db: number) => Math.max(0, Math.min(100, ((db + 60) / 60) * 100));

  return (
    <div className="flex flex-col gap-1.5 text-xs font-mono tabular-nums" data-testid="stereo-level-meter">
      <div className="flex items-center gap-2">
        <span className="w-4 text-slate-500 dark:text-slate-400">L</span>
        <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-800 rounded-sm overflow-hidden">
          <div
            className="h-full transition-[width] duration-75"
            style={{
              width: `${toPercent(levels.leftRms)}%`,
              backgroundColor: levels.leftPeak > -1.5 ? '#ef4444' : 'var(--aether-accent)',
            }}
          />
        </div>
        <span className="w-16 text-right text-slate-600 dark:text-slate-300">
          {levels.leftRms <= -59 ? '-∞' : levels.leftRms.toFixed(1)} dB
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="w-4 text-slate-500 dark:text-slate-400">R</span>
        <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-800 rounded-sm overflow-hidden">
          <div
            className="h-full transition-[width] duration-75"
            style={{
              width: `${toPercent(levels.rightRms)}%`,
              backgroundColor: levels.rightPeak > -1.5 ? '#ef4444' : 'var(--aether-accent)',
            }}
          />
        </div>
        <span className="w-16 text-right text-slate-600 dark:text-slate-300">
          {levels.rightRms <= -59 ? '-∞' : levels.rightRms.toFixed(1)} dB
        </span>
      </div>
    </div>
  );
};
