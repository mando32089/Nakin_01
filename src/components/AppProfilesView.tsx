import React, { useState } from 'react';
import type { AppAudioProfile, CompatibilityStatus, EqPreset } from '../dsp/types';

interface AppProfilesViewProps {
  profiles: AppAudioProfile[];
  presets: EqPreset[];
  onUpdateProfile: (profile: AppAudioProfile) => void;
  onApplyPresetToWorkbench: (presetId: string) => void;
}

const STATUS_STYLE: Record<CompatibilityStatus, string> = {
  Supported: 'text-emerald-600 dark:text-emerald-400',
  'Partially Supported': 'text-amber-600 dark:text-amber-400',
  'Requires Root': 'text-rose-600 dark:text-rose-400',
  'Requires OEM Support': 'text-sky-600 dark:text-sky-400',
  Unsupported: 'text-slate-500 dark:text-slate-400',
};

export const AppProfilesView: React.FC<AppProfilesViewProps> = ({
  profiles,
  presets,
  onUpdateProfile,
  onApplyPresetToWorkbench,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const categories = ['All', 'Streaming', 'Social', 'Gaming', 'Browser', 'Media Player'];

  const visible =
    categoryFilter === 'All'
      ? profiles
      : profiles.filter((p) => p.category === categoryFilter);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            App Detection &amp; Audio Profiles
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
            Assign per-app EQ presets for Android AudioSession monitoring. Apps using low-latency AAudio FastMixer or
            DRM are explicitly marked as Partial or Requires Root rather than simulated.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4 font-medium">Application</th>
              <th className="py-3 px-4 font-medium">Android 15 / ColorOS 15 Status</th>
              <th className="py-3 px-4 font-medium">Audio Session Behavior</th>
              <th className="py-3 px-4 font-medium">Assigned Preset</th>
              <th className="py-3 px-4 font-medium text-right">Auto-Load</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {visible.map((profile) => (
              <tr key={profile.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                <td className="py-3 px-4 align-top">
                  <div className="font-medium text-slate-900 dark:text-white">{profile.appName}</div>
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    {profile.packageName} · {profile.category}
                  </div>
                </td>
                <td className="py-3 px-4 align-top">
                  <div className={`text-xs font-semibold ${STATUS_STYLE[profile.supportStatus]}`}>
                    {profile.supportStatus}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                    {profile.notes}
                  </div>
                </td>
                <td className="py-3 px-4 align-top text-xs text-slate-600 dark:text-slate-300 max-w-xs">
                  {profile.sessionBehavior}
                </td>
                <td className="py-3 px-4 align-top">
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Preset for ${profile.appName}`}
                      value={profile.assignedPresetId}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, assignedPresetId: e.target.value })
                      }
                      className="px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {presets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onApplyPresetToWorkbench(profile.assignedPresetId)}
                      className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
                    >
                      Test Curve
                    </button>
                  </div>
                </td>
                <td className="py-3 px-4 align-top text-right">
                  <input
                    type="checkbox"
                    aria-label={`Auto-load preset for ${profile.appName}`}
                    checked={profile.autoLoad}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, autoLoad: e.target.checked })
                    }
                    className="h-4 w-4 accent-cyan-500"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
