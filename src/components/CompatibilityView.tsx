import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { COMPATIBILITY_MATRIX, filterCompatibilityFeatures } from '../dsp/compatibilityData';
import type { CompatibilityStatus } from '../dsp/types';

const FILTER_OPTIONS: (CompatibilityStatus | 'All')[] = [
  'All',
  'Supported',
  'Partially Supported',
  'Requires Root',
  'Requires OEM Support',
  'Unsupported',
];

const STATUS_TEXT_COLOR: Record<CompatibilityStatus, string> = {
  Supported: 'text-emerald-600 dark:text-emerald-400',
  'Partially Supported': 'text-amber-600 dark:text-amber-400',
  'Requires Root': 'text-rose-600 dark:text-rose-400',
  'Requires OEM Support': 'text-sky-600 dark:text-sky-400',
  Unsupported: 'text-slate-500 dark:text-slate-400',
};

export const CompatibilityView: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<CompatibilityStatus | 'All'>('All');
  const [rootPreviewEnabled, setRootPreviewEnabled] = useState(false);

  const items = filterCompatibilityFeatures(COMPATIBILITY_MATRIX, statusFilter);

  const exportMarkdownReport = () => {
    const lines = [
      '# AetherEQ Device Compatibility Report',
      'Target Reference: OPPO A98 5G · Android 15 · ColorOS 15 (Android 8.0–16 Matrix)',
      '',
      ...COMPATIBILITY_MATRIX.map(
        (item) =>
          `## ${item.feature}\n- **Category**: ${item.category}\n- **Status**: ${item.status}\n- **Min API**: ${item.minApi}\n- **Summary**: ${item.summary}\n- **Technical Detail**: ${item.technicalDetail}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aethereq-compatibility-report.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            Android 8–16 &amp; OPPO A98 5G (ColorOS 15) Compatibility Report
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
            Transparent separation of Non-Root Android AudioEffect capabilities, OEM/ColorOS restrictions, and optional
            Root Audio HAL integration. No Accessibility Service hacks or Microphone Loopback tricks are used.
          </p>
        </div>

        <button
          type="button"
          onClick={exportMarkdownReport}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Report (.md)
        </button>
      </div>

      {/* Reference Target Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Reference Device Profile</div>
          <div className="text-base font-semibold text-slate-900 dark:text-white mt-1">
            OPPO A98 5G · ColorOS 15
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Android 15 (API 35) · Snapdragon 695 · OReality / Dirac Audio HAL
          </div>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Primary Non-Root Engine</div>
          <div className="text-base font-semibold text-slate-900 dark:text-white mt-1">
            DynamicsProcessing (API 28+)
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            True 5/10/15/31-band Pre/PostEQ + MBC + Limiter per AudioSession ID.
          </div>
        </div>
        <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Isolated Root Module Policy</div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
              {rootPreviewEnabled ? 'User Consent Enabled (Systemless)' : 'Disabled (Standard Non-Root)'}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Never modifies /system; depends on device Audio HAL.
            </div>
          </div>
          <input
            type="checkbox"
            aria-label="Toggle optional root module policy preview"
            checked={rootPreviewEnabled}
            onChange={(e) => setRootPreviewEnabled(e.target.checked)}
            className="h-4 w-4 accent-rose-500 shrink-0"
          />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => setStatusFilter(opt)}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === opt
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      {/* Matrix Table */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622]">
        {items.map((item) => (
          <div key={item.id} className="p-4 flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{item.minApi}</span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-1">{item.feature}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{item.summary}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                {item.technicalDetail}
              </p>
            </div>
            <div className="md:w-44 shrink-0 md:text-right">
              <span className={`text-xs font-semibold ${STATUS_TEXT_COLOR[item.status]}`}>{item.status}</span>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {item.requiresRoot
                  ? 'Root / Superuser required'
                  : item.requiresOem
                    ? 'Subject to OEM HAL policy'
                    : 'Non-Root Standard API'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
