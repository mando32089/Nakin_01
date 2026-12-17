import React, { useMemo, useRef, useState } from 'react';
import { BAND_FREQUENCIES, computeCombinedResponseCurve, DEFAULT_ENHANCEMENTS, generateLogFrequencyGrid } from '../dsp/eqMath';
import { serializePresetJson } from '../dsp/presets';
import type { EnhancementSettings, EqBandCount, EqPreset } from '../dsp/types';

interface AbSnapshot {
  gainsDb: number[];
  bandCount: EqBandCount;
  enhancements: EnhancementSettings;
}

interface PresetsManagerViewProps {
  presets: EqPreset[];
  activePresetId: string;
  bandCount: EqBandCount;
  currentGains: number[];
  currentEnhancements: EnhancementSettings;
  eqEnabled: boolean;
  onSelectPreset: (presetId: string) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (presetId: string) => void;
  onImportPresetJson: (jsonText: string) => void;
  onApplySnapshot: (snap: AbSnapshot) => void;
  onHoldFlat: (bypassed: boolean) => void;
}

export const PresetsManagerView: React.FC<PresetsManagerViewProps> = ({
  presets,
  activePresetId,
  bandCount,
  currentGains,
  currentEnhancements,
  onSelectPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onImportPresetJson,
  onApplySnapshot,
  onHoldFlat,
}) => {
  const [saveName, setSaveName] = useState('');
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [slotA, setSlotA] = useState<AbSnapshot | null>(null);
  const [slotB, setSlotB] = useState<AbSnapshot | null>(null);
  const [activeSlot, setActiveSlot] = useState<'A' | 'B' | null>(null);
  const [quickSlots, setQuickSlots] = useState<Record<string, AbSnapshot | null>>(() => {
    try {
      const raw = window.localStorage.getItem('aethereq.quickSlots.v1');
      return raw ? (JSON.parse(raw) as Record<string, AbSnapshot | null>) : { S1: null, S2: null, S3: null, S4: null };
    } catch {
      return { S1: null, S2: null, S3: null, S4: null };
    }
  });
  const [saveArm, setSaveArm] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const gridFreqs = useMemo(() => generateLogFrequencyGrid(48, 20, 20000), []);

  const currentSnapshot = (): AbSnapshot => ({
    gainsDb: [...currentGains],
    bandCount,
    enhancements: { ...currentEnhancements },
  });

  const handleSaveSlot = (slot: 'S1' | 'S2' | 'S3' | 'S4') => {
    if (saveArm || !quickSlots[slot]) {
      const next = { ...quickSlots, [slot]: currentSnapshot() };
      setQuickSlots(next);
      window.localStorage.setItem('aethereq.quickSlots.v1', JSON.stringify(next));
      setSaveArm(false);
    } else if (quickSlots[slot]) {
      onApplySnapshot(quickSlots[slot]!);
    }
  };

  const renderMiniCurve = (preset: EqPreset, isActive: boolean) => {
    const freqs = BAND_FREQUENCIES[preset.bandCount];
    const bands = freqs.map((f, i) => ({ frequency: f, label: '', gainDb: preset.gainsDb[i] ?? 0, q: 1.4 }));
    const enh = { ...DEFAULT_ENHANCEMENTS, ...preset.enhancements };
    const curve = computeCombinedResponseCurve(bands, enh, gridFreqs, true);
    const w = 140;
    const h = 34;
    const pts = curve
      .map((db, idx) => {
        const x = (idx / (curve.length - 1)) * w;
        const y = h / 2 - (Math.max(-14, Math.min(14, db)) / 14) * (h / 2 - 4);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
    return (
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-8 overflow-visible">
        <path d={pts} fill="none" stroke={isActive ? '#2dd4bf' : '#f59e0b'} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  };

  const handleExportActive = () => {
    const active = presets.find((p) => p.id === activePresetId) ?? {
      id: 'custom-export',
      name: 'Custom Studio Profile',
      builtIn: false,
      bandCount,
      gainsDb: currentGains,
      enhancements: currentEnhancements,
    };
    const blob = new Blob([serializePresetJson(active)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.name.toLowerCase().replace(/\s+/g, '-')}.aethereq.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="Preset Library A/B Compare and Quick Slots" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          void f.text().then((txt) => onImportPresetJson(txt));
          e.target.value = '';
        }}
      />

      {/* Row 1: Save Preset, A/B Store & Compare, Hold Original, Backup/Share */}
      <div className="console-scroll flex items-center gap-1.5 overflow-x-auto shrink-0">
        <button
          type="button"
          onClick={() => setShowSaveBar((p) => !p)}
          className="px-4 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-mono font-bold text-slate-100 whitespace-nowrap cursor-pointer"
        >
          + บันทึกพรีเซ็ต
        </button>

        <button
          type="button"
          onClick={() => {
            setSlotA(currentSnapshot());
            setActiveSlot('A');
          }}
          className="px-3.5 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-mono font-bold text-slate-200 whitespace-nowrap cursor-pointer"
        >
          เก็บลง A
        </button>

        <button
          type="button"
          disabled={!slotA}
          onClick={() => {
            if (slotA) {
              onApplySnapshot(slotA);
              setActiveSlot('A');
            }
          }}
          className={`px-3.5 h-9 rounded-lg border flex items-center gap-1.5 text-xs font-mono font-bold whitespace-nowrap cursor-pointer ${
            activeSlot === 'A'
              ? 'bg-[#153a40] border-cyan-400 text-cyan-100'
              : 'bg-[#161c26] border-[#2d3847] text-slate-300'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${slotA ? 'bg-cyan-400' : 'bg-rose-950 border border-rose-800'}`} />
          <span>A</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSlotB(currentSnapshot());
            setActiveSlot('B');
          }}
          className="px-3.5 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-mono font-bold text-slate-200 whitespace-nowrap cursor-pointer"
        >
          เก็บลง B
        </button>

        <button
          type="button"
          disabled={!slotB}
          onClick={() => {
            if (slotB) {
              onApplySnapshot(slotB);
              setActiveSlot('B');
            }
          }}
          className={`px-3.5 h-9 rounded-lg border flex items-center gap-1.5 text-xs font-mono font-bold whitespace-nowrap cursor-pointer ${
            activeSlot === 'B'
              ? 'bg-[#332211] border-amber-400 text-amber-100'
              : 'bg-[#161c26] border-[#2d3847] text-slate-300'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${slotB ? 'bg-amber-400' : 'bg-rose-950 border border-rose-800'}`} />
          <span>B</span>
        </button>

        <button
          type="button"
          onPointerDown={() => onHoldFlat(true)}
          onPointerUp={() => onHoldFlat(false)}
          onPointerLeave={() => onHoldFlat(false)}
          className="flex-1 min-w-[165px] h-9 px-3 rounded-lg border border-[#2d3847] bg-[#161c26] active:bg-[#3b1c20] active:border-rose-400 flex items-center justify-center gap-2 text-xs font-mono font-bold text-slate-200 whitespace-nowrap cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-rose-950 border border-rose-800" />
          <span>กดค้าง = ฟังเสียงเดิม</span>
        </button>

        <button
          type="button"
          onClick={() => setShowShareModal((p) => !p)}
          className="px-4 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-mono font-bold text-slate-200 whitespace-nowrap cursor-pointer"
        >
          สำรอง/แชร์ ⇪
        </button>
      </div>

      {/* Row 2: บันทึกลง ▶ + S1 S2 S3 S4 Scene Slots */}
      <div className="grid grid-cols-5 gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setSaveArm((p) => !p)}
          className={`h-9 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
            saveArm
              ? 'bg-[#332211] border-amber-400 text-amber-200'
              : 'bg-[#161c26] border-[#2d3847] text-slate-200 hover:bg-[#1e2634]'
          }`}
        >
          {saveArm ? 'เลือก S1–S4 เพื่อทับ' : 'บันทึกลง ▶'}
        </button>
        {(['S1', 'S2', 'S3', 'S4'] as const).map((slot) => {
          const filled = Boolean(quickSlots[slot]);
          return (
            <button
              key={slot}
              type="button"
              onClick={() => handleSaveSlot(slot)}
              className={`h-9 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer ${
                filled
                  ? 'bg-[#122630] border-cyan-500/60 text-cyan-100'
                  : 'bg-[#161c26] border-[#2d3847] text-slate-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${filled ? 'bg-cyan-400' : 'bg-rose-950 border border-rose-800'}`} />
              <span>{slot} ·</span>
            </button>
          );
        })}
      </div>

      {/* Optional Save Preset Name Drawer */}
      {showSaveBar && (
        <div className="flex items-center gap-2 p-2 rounded-lg border border-cyan-500/40 bg-[#0d1520] shrink-0">
          <input
            type="text"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            placeholder="ชื่อพรีเซ็ต เช่น เบสแน่นกลางคืน..."
            className="flex-1 h-8 px-2.5 rounded bg-[#080c12] border border-[#2a3646] text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="button"
            onClick={() => {
              if (saveName.trim()) {
                onSaveCustomPreset(saveName.trim());
                setSaveName('');
                setShowSaveBar(false);
              }
            }}
            className="px-3 h-8 rounded bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
          >
            บันทึก
          </button>
        </div>
      )}

      {showShareModal && (
        <div className="flex items-center justify-between gap-2 p-2 rounded-lg border border-[#2d3847] bg-[#0d1520] shrink-0 text-xs">
          <span className="text-slate-300">นำเข้า / ส่งออกไฟล์พรีเซ็ต (.aethereq.json)</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportActive}
              className="px-3 py-1 rounded bg-[#153a40] border border-cyan-400/60 text-cyan-100 font-bold cursor-pointer"
            >
              ส่งออก JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-3 py-1 rounded bg-[#161c26] border border-[#2d3847] text-slate-200 font-bold cursor-pointer"
            >
              นำเข้า JSON
            </button>
          </div>
        </div>
      )}

      {/* 5-Column Preset Card Grid with Mini Frequency Curves matching Screenshot 9 */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {presets.map((preset) => {
            const isActive = preset.id === activePresetId;
            return (
              <div
                key={preset.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectPreset(preset.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPreset(preset.id);
                  }
                }}
                className={`rounded-xl border p-2.5 flex flex-col justify-between gap-1.5 cursor-pointer transition-all ${
                  isActive
                    ? 'bg-[#0e1922] border-[#2dd4bf] shadow-[0_0_10px_rgba(45,212,191,0.2)]'
                    : 'bg-[#101620] border-[#273242] hover:border-slate-500'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isActive ? 'bg-teal-300 shadow-[0_0_6px_#5eead4]' : 'bg-rose-950 border border-rose-800/70'
                      }`}
                    />
                    <span className="text-xs font-bold text-slate-100 truncate">{preset.name}</span>
                  </div>
                  {!preset.builtIn && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCustomPreset(preset.id);
                      }}
                      className="text-[10px] text-rose-400 hover:text-rose-300 px-1"
                      aria-label={`Delete preset ${preset.name}`}
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 pl-3.5 truncate">
                  {preset.thaiName ?? (preset.builtIn ? 'DSP Curve' : 'Custom Preset')}
                </div>
                <div className="mt-1">{renderMiniCurve(preset, isActive)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
