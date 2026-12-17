import React from 'react';
import { X } from 'lucide-react';
import type { AccentId, ThemeMode } from '../dsp/types';

export const ACCENT_COLORS: Record<AccentId, { label: string; hex: string }> = {
  cyan: { label: 'Cyan', hex: '#06b6d4' },
  amber: { label: 'Amber', hex: '#f59e0b' },
  cobalt: { label: 'Cobalt', hex: '#2563eb' },
  emerald: { label: 'Emerald', hex: '#10b981' },
  rose: { label: 'Rose', hex: '#e11d48' },
};

interface SettingsModalProps {
  open: boolean;
  themeMode: ThemeMode;
  accentId: AccentId;
  targetFps: 60 | 120;
  fftSize: 1024 | 2048 | 4096;
  onClose: () => void;
  onThemeChange: (mode: ThemeMode) => void;
  onAccentChange: (id: AccentId) => void;
  onFpsChange: (fps: 60 | 120) => void;
  onFftChange: (size: 1024 | 2048 | 4096) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  themeMode,
  accentId,
  targetFps,
  fftSize,
  onClose,
  onThemeChange,
  onAccentChange,
  onFpsChange,
  onFftChange,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="DSP Studio Settings"
    >
      <div className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 flex flex-col gap-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Workspace &amp; Engine Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Theme Mode */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Theme Surface</span>
          <div className="grid grid-cols-3 gap-2">
            {(['dark', 'light', 'amoled'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onThemeChange(mode)}
                className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors capitalize ${
                  themeMode === mode
                    ? 'border-cyan-500 bg-cyan-500/10 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {mode === 'amoled' ? 'AMOLED Black' : `${mode} Mode`}
              </button>
            ))}
          </div>
        </div>

        {/* Accent Color */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Accent Phosphor</span>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ACCENT_COLORS) as AccentId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onAccentChange(id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border ${
                  accentId === id
                    ? 'border-slate-900 dark:border-white text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: ACCENT_COLORS[id].hex }}
                />
                {ACCENT_COLORS[id].label}
              </button>
            ))}
          </div>
        </div>

        {/* Visualizer Settings */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="settings-fps" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Visualizer Refresh
            </label>
            <select
              id="settings-fps"
              value={targetFps}
              onChange={(e) => onFpsChange(Number(e.target.value) as 60 | 120)}
              className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value={60}>60 FPS</option>
              <option value={120}>120 FPS (High Refresh)</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="settings-fft" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              FFT Resolution
            </label>
            <select
              id="settings-fft"
              value={fftSize}
              onChange={(e) => onFftChange(Number(e.target.value) as 1024 | 2048 | 4096)}
              className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value={1024}>1024 Bins</option>
              <option value={2048}>2048 Bins</option>
              <option value={4096}>4096 Bins (Fine)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
