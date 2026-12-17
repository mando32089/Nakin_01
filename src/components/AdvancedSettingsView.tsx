import React, { useState } from 'react';
import type { AppAudioProfile, EnhancementSettings, EqPreset } from '../dsp/types';
import { AppProfilesView } from './AppProfilesView';
import { CompatibilityView } from './CompatibilityView';

interface AdvancedSettingsViewProps {
  enhancements: EnhancementSettings;
  appProfiles: AppAudioProfile[];
  presets: EqPreset[];
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
  onUpdateProfile: (p: AppAudioProfile) => void;
  onApplyPresetToWorkbench: (presetId: string) => void;
}

export const AdvancedSettingsView: React.FC<AdvancedSettingsViewProps> = ({
  enhancements,
  appProfiles,
  presets,
  onUpdate,
  onUpdateProfile,
  onApplyPresetToWorkbench,
}) => {
  const [subTab, setSubTab] = useState<'engine' | 'apps' | 'compat'>('engine');

  const renderRow = <T extends string | boolean>(
    title: string,
    subtitle: string,
    options: { value: T; label: string }[],
    current: T,
    onSelect: (val: T) => void
  ) => (
    <div className="rounded-xl border border-[#2c3847] bg-[#0e141d] px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-xs lg:text-sm font-bold text-cyan-300">{title}</div>
        <div className="text-[11px] text-slate-400 mt-0.5">{subtitle}</div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {options.map((opt) => {
          const active = opt.value === current;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onSelect(opt.value)}
              aria-pressed={active}
              className={`min-w-[84px] h-9 px-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-mono font-bold cursor-pointer transition-colors ${
                active
                  ? 'bg-[#153c43] border-[#2dd4bf] text-teal-100 shadow-[0_0_8px_rgba(45,212,191,0.18)]'
                  : 'bg-[#161c26] border-[#2d3847] text-slate-300 hover:bg-[#1e2634]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  active ? 'bg-teal-300 shadow-[0_0_5px_#5eead4]' : 'bg-rose-950 border border-rose-800/70'
                }`}
              />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section aria-label="Advanced Console Audio Engine Settings" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      {/* Sub-navigation between Hardware Engine Rows, App Session Routing, and OPPO Compatibility */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'engine' as const, label: 'ตั้งค่าเครื่องเสียง (DSP Engine)' },
            { id: 'apps' as const, label: 'โปรไฟล์แยกตามแอพ (Per-App)' },
            { id: 'compat' as const, label: 'ความเข้ากันได้ Android / ColorOS' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 h-8 rounded-lg border text-xs font-bold cursor-pointer ${
                subTab === tab.id
                  ? 'bg-[#153a40] border-cyan-400 text-cyan-100'
                  : 'bg-[#161c26] border-[#2d3847] text-slate-300 hover:bg-[#1e2634]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'engine' && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto pr-0.5">
          {renderRow(
            'โหมดเครื่องเสียง',
            'AUTO คุมทุกเสียง ถ้าเครื่องไม่ยอมจะคุมรายแอพ · PER APP คุมเฉพาะแอพเพลงที่แจ้งเซสชันมา',
            [
              { value: 'auto', label: 'AUTO' },
              { value: 'all', label: 'ALL AUDIO' },
              { value: 'per_app', label: 'PER APP' },
            ],
            enhancements.audioMode,
            (v) => onUpdate({ audioMode: v })
          )}

          {renderRow(
            'ความละเอียด / ความหน่วง',
            'HI-RES ปรับเบสละเอียดกว่า · FAST เหมาะกับดูวิดีโอ/เล่นเกม',
            [
              { value: 'fast', label: 'FAST 10ms' },
              { value: 'mid', label: 'MID 20ms' },
              { value: 'hires', label: 'HI-RES 40ms' },
            ],
            enhancements.latencyMode,
            (v) => onUpdate({ latencyMode: v })
          )}

          {renderRow(
            'จำเสียงแยกตามช่องออก',
            'ลำโพงเครื่อง สายเสียบ USB และบลูทูธแต่ละตัว จำค่าของตัวเอง สลับให้อัตโนมัติ',
            [
              { value: true, label: 'ON' },
              { value: false, label: 'OFF' },
            ],
            enhancements.rememberPerOutput,
            (v) => onUpdate({ rememberPerOutput: v })
          )}

          {renderRow(
            'กันเสียงแตก',
            'ลดระดับขาเข้าเท่ากับที่ EQ บูสต์ขึ้นอัตโนมัติ',
            [
              { value: true, label: 'ON' },
              { value: false, label: 'OFF' },
            ],
            enhancements.autoPreampAntiClip,
            (v) => onUpdate({ autoPreampAntiClip: v })
          )}

          {renderRow(
            'การหมุนจอ',
            'แนวนอนใช้งานconsoleได้ครบทุกปุ่มที่สุด',
            [
              { value: 'landscape', label: 'แนวนอน' },
              { value: 'portrait', label: 'แนวตั้ง' },
              { value: 'auto', label: 'AUTO' },
            ],
            enhancements.rotationLock,
            (v) => onUpdate({ rotationLock: v })
          )}
        </div>
      )}

      {subTab === 'apps' && (
        <div className="flex-1 min-h-0 overflow-y-auto">
          <AppProfilesView
            profiles={appProfiles}
            presets={presets}
            onUpdateProfile={onUpdateProfile}
            onApplyPresetToWorkbench={onApplyPresetToWorkbench}
          />
        </div>
      )}

      {subTab === 'compat' && (
        <div className="flex-1 min-h-0 overflow-y-auto">
          <CompatibilityView />
        </div>
      )}
    </section>
  );
};
