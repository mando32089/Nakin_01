import React, { useEffect, useState } from 'react';
import {
  Activity,
  AudioLines,
  Car,
  Disc,
  Gauge,
  HelpCircle,
  Lock,
  Mic,
  MonitorSmartphone,
  Music,
  Pause,
  Play,
  Radio,
  Settings,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Unlock,
  Waves,
  Waypoints,
} from 'lucide-react';
import type { ConsoleModuleId, EqBandCount, EqPreset } from '../dsp/types';

interface ConsoleHeaderProps {
  activeModule: ConsoleModuleId;
  eqEnabled: boolean;
  superDsp: boolean;
  headCrossfeed: boolean;
  limiterEnabled: boolean;
  vuEnabled: boolean;
  fadersLocked: boolean;
  isPlaying: boolean;
  bandCount: EqBandCount;
  outputRouteLabel: string;
  audioStatusText: string;
  presets: EqPreset[];
  activePresetId: string;
  lang: 'th' | 'en';
  compact?: boolean;
  isLandscapeMode?: boolean;
  onSelectModule: (id: ConsoleModuleId) => void;
  onToggleEq: () => void;
  onToggleSuperDsp: () => void;
  onToggleHead: () => void;
  onToggleLimiter: () => void;
  onToggleVu: () => void;
  onToggleLock: () => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSelectPreset: (id: string) => void;
  onOpenSettings: () => void;
  onToggleLang: () => void;
  onToggleLandscape?: () => void;
}

export const ConsoleHeader: React.FC<ConsoleHeaderProps> = ({
  activeModule,
  eqEnabled,
  superDsp,
  headCrossfeed,
  limiterEnabled,
  vuEnabled,
  fadersLocked,
  isPlaying,
  bandCount,
  outputRouteLabel,
  audioStatusText,
  presets,
  activePresetId,
  lang,
  compact = false,
  isLandscapeMode = false,
  onSelectModule,
  onToggleEq,
  onToggleSuperDsp,
  onToggleHead,
  onToggleLimiter,
  onToggleVu,
  onToggleLock,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSelectPreset,
  onOpenSettings,
  onToggleLang,
  onToggleLandscape,
}) => {
  const [clock, setClock] = useState(() => new Date().toTimeString().slice(0, 8));

  useEffect(() => {
    const t = window.setInterval(() => {
      setClock(new Date().toTimeString().slice(0, 8));
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const iconCls = compact ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5 lg:w-4 lg:h-4';

  const dspButtons: { id: ConsoleModuleId; label: string; icon: React.ReactNode; hasLed?: boolean }[] = [
    { id: 'mix', label: 'MIX', icon: <Sliders className={iconCls} />, hasLed: true },
    { id: 'eq', label: 'EQ', icon: <AudioLines className={iconCls} />, hasLed: eqEnabled },
    { id: 'par', label: 'PAR', icon: <Waves className={iconCls} /> },
    { id: 'fx', label: 'FX', icon: <Sparkles className={iconCls} /> },
    { id: 'dyn', label: 'DYN', icon: <Activity className={iconCls} />, hasLed: limiterEnabled },
    { id: 'spa', label: 'SPA', icon: <Radio className={iconCls} />, hasLed: headCrossfeed },
    { id: 'xov', label: 'XOV', icon: <Waypoints className={iconCls} /> },
    { id: 'con', label: 'CON', icon: <Sliders className={`${iconCls} rotate-90`} />, hasLed: true },
    { id: 'pre', label: 'PRE', icon: <ShieldCheck className={iconCls} /> },
  ];

  const sceneButtons: { id: ConsoleModuleId; label: string; icon: React.ReactNode }[] = [
    { id: 'song', label: 'SONG', icon: <Music className={iconCls} /> },
    { id: 'ktv', label: 'KTV', icon: <Mic className={iconCls} /> },
    { id: 'dj', label: 'DJ', icon: <Disc className={iconCls} /> },
    { id: 'party', label: 'PARTY', icon: <Sparkles className={iconCls} /> },
    { id: 'car', label: 'CAR', icon: <Car className={iconCls} /> },
  ];

  const utilityButtons: { id: ConsoleModuleId; label: string; icon: React.ReactNode; hasLed?: boolean }[] = [
    { id: 'mic', label: 'MIC', icon: <Mic className={iconCls} />, hasLed: isPlaying },
    { id: 'rta', label: 'RTA', icon: <AudioLines className={iconCls} /> },
    { id: 'vu', label: 'VU', icon: <Gauge className={iconCls} />, hasLed: vuEnabled },
    { id: 'sig', label: 'SIG', icon: <Waypoints className={iconCls} /> },
    { id: 'adv', label: 'ADV', icon: <Settings className={iconCls} />, hasLed: true },
    { id: 'help', label: 'HELP', icon: <HelpCircle className={iconCls} /> },
  ];

  const telemetryBanner = eqEnabled
    ? `SESSION 0 (ALL AUDIO) · CONTROL OK · ${isPlaying ? 'SIGNAL ACTIVE' : 'EQ ACTIVE'} · DSP ${bandCount} BANDS L/R${superDsp ? ' · SUPER' : ''}`
    : 'BYPASSED · DIRECT PASSTHROUGH · CONTROL OK';

  const renderTabButton = (
    btn: { id: ConsoleModuleId; label: string; icon: React.ReactNode; hasLed?: boolean },
    isScene = false
  ) => {
    const isActive = activeModule === btn.id;
    return (
      <button
        key={btn.id}
        type="button"
        onClick={() => onSelectModule(btn.id)}
        aria-pressed={isActive}
        className={`relative flex-1 min-w-[33px] rounded-md border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
          compact ? 'h-[34px]' : 'h-[38px] lg:h-[42px]'
        } ${
          isActive
            ? 'bg-[#361519] border-[#ef4444] text-rose-200 shadow-[0_0_10px_rgba(239,68,68,0.35)]'
            : isScene
              ? 'bg-[#161c26] border-[#2d3847] text-amber-400/90 hover:bg-[#1e2634]'
              : 'bg-[#161c26] border-[#2d3847] text-slate-300 hover:bg-[#1d2532] hover:text-white'
        }`}
      >
        {btn.hasLed && (
          <span
            className={`absolute top-0.5 right-0.5 lg:top-1 lg:right-1 w-1.5 h-1.5 rounded-full ${
              btn.id === 'adv' ? 'bg-violet-400' : 'bg-emerald-400'
            }`}
          />
        )}
        {btn.icon}
        <span className="text-[8px] lg:text-[9px] font-mono font-semibold leading-none">{btn.label}</span>
      </button>
    );
  };

  return (
    <header
      className={`console-header-compact w-full bg-[#090c11] border-b border-[#232c39] px-2 lg:px-2.5 flex flex-col select-none shrink-0 ${
        compact ? 'py-1 gap-1' : 'py-1.5 lg:py-2 gap-1.5'
      }`}
    >
      {/* ROW 1: Brand LCD + Red Matrix Telemetry + DSP ON / SUPER DSP */}
      <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-1.5 lg:gap-2">
        <div
          className={`flex items-center justify-between gap-2 px-2 rounded-lg bg-[#0c1118] border border-[#2c3847] shrink-0 ${
            compact ? 'py-1 min-w-[150px]' : 'py-1 lg:py-1.5 min-w-[172px] lg:min-w-[215px]'
          }`}
        >
          <div className="flex flex-col leading-none">
            <span className="text-[8px] lg:text-[9px] font-mono tracking-widest text-slate-400 uppercase">
              DIGITAL SOUND CONSOLE
            </span>
            <div className="flex items-baseline gap-1 mt-0.5 pl-1.5 border-l-2 border-cyan-400">
              <span className="text-sm lg:text-base font-display font-bold text-[#67e8f9] tracking-tight">
                AetherEQ
              </span>
              <span className="text-xs lg:text-sm font-display font-bold text-[#facc15]">PRO</span>
            </div>
          </div>
          <div className="flex items-center gap-0.5 lg:gap-1" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((dot) => (
              <span
                key={dot}
                className={`w-1.5 h-1.5 rounded-full ${
                  eqEnabled && (isPlaying || dot < 5)
                    ? 'bg-emerald-400 shadow-[0_0_5px_#34d399]'
                    : 'bg-emerald-950'
                }`}
              />
            ))}
          </div>
        </div>

        <div
          className={`flex-1 min-w-[200px] px-2.5 rounded-lg bg-[#06080c] border border-[#2a3442] flex flex-col justify-center overflow-hidden shadow-inner ${
            compact ? 'py-0.5' : 'py-1 lg:py-1.5'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[9px] lg:text-[10px] font-mono text-slate-400 whitespace-nowrap truncate">
            <span className={isPlaying ? 'text-emerald-400' : 'text-slate-400'}>
              ● {isPlaying ? 'LIVE' : 'READY'}
            </span>
            <span>· {outputRouteLabel.toUpperCase()}</span>
            <span>· ~12 ms</span>
            <span>· OUT 48kHz</span>
            <span>· {clock}</span>
          </div>
          <div
            data-testid="console-telemetry-text"
            className={`font-mono font-semibold text-[#ef4444] whitespace-nowrap truncate ${
              compact ? 'text-[10px] tracking-normal' : 'text-[11px] lg:text-sm tracking-wider lg:tracking-widest'
            }`}
          >
            {telemetryBanner}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleEq}
            aria-pressed={eqEnabled}
            className={`h-full px-2.5 lg:px-4 rounded-lg border flex items-center gap-2 text-[11px] lg:text-xs font-mono font-bold tracking-wider transition-all whitespace-nowrap cursor-pointer ${
              compact ? 'min-h-[34px]' : 'min-h-[38px] lg:min-h-[44px]'
            } ${
              eqEnabled
                ? 'bg-[#102c22] border-[#22c55e] text-emerald-100 shadow-[0_0_12px_rgba(34,197,94,0.25)]'
                : 'bg-[#11161f] border-[#2c3747] text-slate-400'
            }`}
          >
            <span
              className={`w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full ${
                eqEnabled ? 'bg-emerald-400 shadow-[0_0_6px_#4ade80]' : 'bg-slate-600'
              }`}
            />
            <span>{eqEnabled ? 'DSP ON' : 'DSP OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSuperDsp}
            aria-pressed={superDsp}
            className={`h-full px-2.5 lg:px-4 rounded-lg border flex items-center gap-2 text-[11px] lg:text-xs font-mono font-bold tracking-wider transition-all whitespace-nowrap cursor-pointer ${
              compact ? 'min-h-[34px]' : 'min-h-[38px] lg:min-h-[44px]'
            } ${
              superDsp
                ? 'bg-[#2e1b0d] border-[#f59e0b] text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                : 'bg-[#11161f] border-[#2c3747] text-slate-300'
            }`}
          >
            <span
              className={`w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full ${
                superDsp ? 'bg-amber-400 shadow-[0_0_6px_#fbbf24]' : 'bg-rose-950 border border-rose-800/50'
              }`}
            />
            <span>{superDsp ? 'SUPER DSP ON' : 'SUPER DSP OFF'}</span>
          </button>
        </div>
      </div>

      {/* ROW 2: 20 Dedicated Console Module & Scene Tabs */}
      <div className="console-scroll flex items-center gap-1 overflow-x-auto">
        {dspButtons.map((btn) => renderTabButton(btn, false))}
        <div className="w-[1px] h-7 bg-[#25303e] mx-0.5 shrink-0" aria-hidden="true" />
        {sceneButtons.map((btn) => renderTabButton(btn, true))}
        <div className="w-[1px] h-7 bg-[#25303e] mx-0.5 shrink-0" aria-hidden="true" />
        {utilityButtons.map((btn) => renderTabButton(btn, false))}
      </div>

      {/* ROW 3: Only shown on MIX view (matching hardware console layout) */}
      {activeModule === 'mix' && (
        <div className="console-scroll flex items-center gap-1 lg:gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={onPrevTrack}
            aria-label="Previous audio source"
            className={`rounded-md bg-[#161c26] border border-[#2c3747] text-slate-200 hover:bg-[#1e2634] flex items-center justify-center shrink-0 cursor-pointer ${
              compact ? 'w-8 h-7' : 'w-8 h-8 lg:w-9 lg:h-9'
            }`}
          >
            <SkipBack className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Stop Audio' : 'Play Audio'}
            className={`rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
              compact ? 'w-8 h-7' : 'w-8 h-8 lg:w-9 lg:h-9'
            } ${
              isPlaying
                ? 'bg-[#123026] border-emerald-500 text-emerald-300'
                : 'bg-[#161c26] border-[#2c3747] text-slate-200 hover:bg-[#1e2634]'
            }`}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
            ) : (
              <Play className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onNextTrack}
            aria-label="Next audio source"
            className={`rounded-md bg-[#161c26] border border-[#2c3747] text-slate-200 hover:bg-[#1e2634] flex items-center justify-center shrink-0 cursor-pointer ${
              compact ? 'w-8 h-7' : 'w-8 h-8 lg:w-9 lg:h-9'
            }`}
          >
            <SkipForward className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
          </button>

          <div
            className={`flex-1 min-w-[115px] px-2.5 rounded-md bg-[#10151d] border border-[#273140] flex items-center text-[10px] lg:text-[11px] text-slate-300 whitespace-nowrap truncate ${
              compact ? 'h-7' : 'h-8 lg:h-9'
            }`}
          >
            {isPlaying
              ? audioStatusText
              : lang === 'th'
                ? 'เปิดเพลงแล้วไฟจะวิ่ง · แตะชื่อช่อง = ปิด/เปิด'
                : 'Play audio for live meters · Tap title = ON/OFF'}
          </div>

          <select
            aria-label="Quick preset selector"
            value={activePresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className={`px-2 rounded-md bg-[#161c26] border border-[#2c3747] text-[11px] lg:text-xs text-slate-100 font-medium shrink-0 cursor-pointer ${
              compact ? 'h-7' : 'h-8 lg:h-9'
            }`}
          >
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                ♪ {lang === 'th' && p.thaiName ? p.thaiName : p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className={`rounded-md bg-[#161c26] border border-[#2c3747] text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer ${
              compact ? 'w-7 h-7' : 'w-8 h-8 lg:w-9 lg:h-9'
            }`}
          >
            <Settings className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleLock}
            aria-label={fadersLocked ? 'Unlock faders' : 'Lock faders'}
            aria-pressed={fadersLocked}
            className={`rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
              compact ? 'w-7 h-7' : 'w-8 h-8 lg:w-9 lg:h-9'
            } ${
              fadersLocked
                ? 'bg-[#33270f] border-amber-500 text-amber-300'
                : 'bg-[#161c26] border-[#2c3747] text-amber-400'
            }`}
          >
            {fadersLocked ? (
              <Lock className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
            ) : (
              <Unlock className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
            )}
          </button>

          {[
            { label: 'HEAD', active: headCrossfeed, onClick: onToggleHead, aria: 'Toggle HEAD crossfeed' },
            { label: 'LIMITER', active: limiterEnabled, onClick: onToggleLimiter, aria: 'Toggle LIMITER' },
            { label: 'VU', active: vuEnabled, onClick: onToggleVu, aria: 'Toggle VU meter strips' },
          ].map((pill) => (
            <button
              key={pill.label}
              type="button"
              onClick={pill.onClick}
              aria-label={pill.aria}
              aria-pressed={pill.active}
              className={`px-2 lg:px-3 rounded-md border flex items-center gap-1.5 text-[10px] lg:text-xs font-mono font-bold tracking-wider whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                compact ? 'h-7' : 'h-8 lg:h-9'
              } ${
                pill.active
                  ? 'bg-[#16424a] border-[#2dd4bf] text-teal-100 shadow-[0_0_8px_rgba(45,212,191,0.2)]'
                  : 'bg-[#131820] border-[#2c3747] text-slate-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full ${
                  pill.active ? 'bg-teal-300 shadow-[0_0_5px_#5eead4]' : 'bg-slate-600'
                }`}
              />
              <span>{pill.label}</span>
            </button>
          ))}

          {onToggleLandscape && (
            <button
              type="button"
              onClick={onToggleLandscape}
              aria-pressed={isLandscapeMode}
              title="Toggle Landscape Console Mode"
              className={`px-2 rounded-md border flex items-center gap-1 text-[10px] lg:text-xs font-mono font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                compact ? 'h-7' : 'h-8 lg:h-9'
              } ${
                isLandscapeMode
                  ? 'bg-[#122a36] border-[#22d3ee] text-cyan-200'
                  : 'bg-[#161c26] border-[#2c3747] text-slate-300 hover:bg-[#1e2634]'
              }`}
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              <span>{lang === 'th' ? 'แนวนอน' : 'LAND'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleLang}
            className={`px-2 lg:px-2.5 rounded-md bg-[#161c26] border border-[#2c3747] text-[11px] lg:text-xs font-medium text-slate-100 hover:bg-[#1e2634] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              compact ? 'h-7' : 'h-8 lg:h-9'
            }`}
          >
            <span>{lang === 'th' ? '🇹🇭 ไทย ▾' : '🇺🇸 EN ▾'}</span>
          </button>
        </div>
      )}
    </header>
  );
};
