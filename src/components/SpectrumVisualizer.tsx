import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeCombinedResponseCurve, formatFrequencyLabel, generateLogFrequencyGrid } from '../dsp/eqMath';
import type { EnhancementSettings, EqBand, ThemeMode, VisualizerMode } from '../dsp/types';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';

interface SpectrumVisualizerProps {
  engine: WebAudioDspEngine;
  bands: EqBand[];
  enhancements: EnhancementSettings;
  eqEnabled: boolean;
  visualizerMode: VisualizerMode;
  targetFps: 60 | 120;
  accentColor: string;
  themeMode: ThemeMode;
  isPlaying: boolean;
}

export const SpectrumVisualizer: React.FC<SpectrumVisualizerProps> = ({
  engine,
  bands,
  enhancements,
  eqEnabled,
  visualizerMode,
  targetFps,
  accentColor,
  themeMode,
  isPlaying,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{ freq: number; db: number; x: number; y: number } | null>(null);

  const freqGrid = useMemo(() => generateLogFrequencyGrid(140, 20, 20000), []);
  const curveDb = useMemo(
    () => computeCombinedResponseCurve(bands, enhancements, freqGrid, eqEnabled, 48000),
    [bands, enhancements, freqGrid, eqEnabled]
  );

  const propsRef = useRef({ curveDb, eqEnabled, visualizerMode, targetFps, accentColor, themeMode });
  propsRef.current = { curveDb, eqEnabled, visualizerMode, targetFps, accentColor, themeMode };

  useEffect(() => {
    let rafId = 0;
    let lastRender = 0;

    const renderFrame = (timestamp: number) => {
      rafId = window.requestAnimationFrame(renderFrame);
      const minInterval = propsRef.current.targetFps === 120 ? 7 : 15;
      if (timestamp - lastRender < minInterval) return;
      lastRender = timestamp;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const targetW = Math.floor(rect.width * dpr);
      const targetH = Math.floor(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      const isLight = propsRef.current.themeMode === 'light';
      const isAmoled = propsRef.current.themeMode === 'amoled';

      ctx.fillStyle = isLight ? '#f8fafc' : isAmoled ? '#030406' : '#0d111a';
      ctx.fillRect(0, 0, w, h);

      // Grid lines (Hz vertical, dB horizontal)
      const gridFreqs = [30, 60, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
      const minLog = Math.log10(20);
      const maxLog = Math.log10(20000);

      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillStyle = isLight ? 'rgba(51, 65, 85, 0.7)' : 'rgba(148, 163, 184, 0.65)';

      for (const f of gridFreqs) {
        const x = ((Math.log10(f) - minLog) / (maxLog - minLog)) * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
        ctx.fillText(formatFrequencyLabel(f), x + 3, h - 6);
      }

      const dbLines = [12, 6, 0, -6, -12];
      for (const db of dbLines) {
        const y = h * 0.5 - (db / 18) * (h * 0.42);
        ctx.strokeStyle =
          db === 0
            ? isLight
              ? 'rgba(15, 23, 42, 0.22)'
              : 'rgba(148, 163, 184, 0.28)'
            : isLight
              ? 'rgba(15, 23, 42, 0.07)'
              : 'rgba(148, 163, 184, 0.08)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        ctx.fillText(`${db > 0 ? '+' : ''}${db}dB`, 6, y - 3);
      }

      // Real-time AnalyserNode Spectrum & Waveform (strictly only when real audio is playing)
      const meter = engine.getLiveMeterData();
      const mode = propsRef.current.visualizerMode;
      const accent = propsRef.current.accentColor;

      if (meter.isPlaying && meter.frequencyBins.length > 0 && (mode === 'spectrum_curve' || mode === 'dual')) {
        const barCount = 72;
        const nyquist = meter.sampleRate / 2;
        const binCount = meter.frequencyBins.length;

        ctx.fillStyle = `${accent}38`;
        ctx.strokeStyle = `${accent}88`;
        for (let i = 0; i < barCount; i++) {
          const t0 = i / barCount;
          const t1 = (i + 1) / barCount;
          const f0 = Math.pow(10, minLog + t0 * (maxLog - minLog));
          const f1 = Math.pow(10, minLog + t1 * (maxLog - minLog));
          const idx0 = Math.max(0, Math.floor((f0 / nyquist) * binCount));
          const idx1 = Math.min(binCount - 1, Math.max(idx0, Math.ceil((f1 / nyquist) * binCount)));

          let peak = 0;
          for (let k = idx0; k <= idx1; k++) {
            if (meter.frequencyBins[k] > peak) peak = meter.frequencyBins[k];
          }
          const norm = peak / 255;
          const barH = norm * (h * 0.88);
          const x = t0 * w;
          const bw = Math.max(2, (t1 - t0) * w - 2);
          ctx.fillRect(x + 1, h - barH, bw, barH);
          ctx.fillStyle = accent;
          ctx.fillRect(x + 1, h - barH, bw, 2);
          ctx.fillStyle = `${accent}38`;
        }
      }

      if (meter.isPlaying && meter.timeDomainData.length > 0 && (mode === 'waveform' || mode === 'dual')) {
        ctx.strokeStyle = mode === 'dual' ? (isLight ? '#0f172a' : '#e2e8f0') : accent;
        ctx.lineWidth = mode === 'dual' ? 1.4 : 2.0;
        ctx.beginPath();
        const len = meter.timeDomainData.length;
        const step = Math.max(1, Math.floor(len / 240));
        let first = true;
        for (let i = 0; i < len; i += step) {
          const x = (i / (len - 1)) * w;
          const v = (meter.timeDomainData[i] - 128) / 128;
          const y = h * 0.5 + v * (h * 0.36);
          if (first) {
            ctx.moveTo(x, y);
            first = false;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      // Mathematical Frequency Response Curve
      if (mode !== 'waveform') {
        const pts = propsRef.current.curveDb;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const x = (i / (pts.length - 1)) * w;
          const y = Math.max(6, Math.min(h - 6, h * 0.5 - (pts[i] / 18) * (h * 0.42)));
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = propsRef.current.eqEnabled ? accent : '#64748b';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [engine]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ratio = Math.max(0, Math.min(1, x / Math.max(1, rect.width)));
    const freq = Math.pow(10, Math.log10(20) + ratio * (Math.log10(20000) - Math.log10(20)));
    const idx = Math.min(curveDb.length - 1, Math.round(ratio * (curveDb.length - 1)));
    setHoverInfo({ freq, db: curveDb[idx] ?? 0, x, y });
  };

  return (
    <div className="relative w-full h-56 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
      <canvas
        ref={canvasRef}
        data-testid="spectrum-canvas"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverInfo(null)}
        className="w-full h-full block cursor-crosshair"
      />
      <div className="absolute top-2.5 right-3 flex items-center gap-3 pointer-events-none text-[11px] font-mono">
        <span className={isPlaying ? 'text-emerald-500 font-medium' : 'text-slate-400'}>
          {isPlaying ? '● LIVE WEB AUDIO FFT' : '○ IDLE (NO AUDIO SIGNAL)'}
        </span>
      </div>
      {hoverInfo && (
        <div
          className="absolute pointer-events-none px-2 py-1 rounded bg-slate-950/90 text-slate-100 border border-slate-700 text-[11px] font-mono tabular-nums"
          style={{
            left: Math.min(hoverInfo.x + 12, 320),
            top: Math.max(8, hoverInfo.y - 28),
          }}
        >
          {Math.round(hoverInfo.freq)} Hz · {hoverInfo.db >= 0 ? '+' : ''}
          {hoverInfo.db.toFixed(1)} dB
        </div>
      )}
    </div>
  );
};
