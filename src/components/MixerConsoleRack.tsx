import React, { useEffect, useState } from 'react';
import type { WebAudioDspEngine } from '../audio/WebAudioDspEngine';
import type { ConsoleModuleId, EnhancementSettings, EqBandCount } from '../dsp/types';
import { ChannelStrip } from './ChannelStrip';

interface MixerConsoleRackProps {
  engine: WebAudioDspEngine | null;
  isPlaying: boolean;
  vuEnabled: boolean;
  fadersLocked: boolean;
  eqEnabled: boolean;
  bandCount: EqBandCount;
  enhancements: EnhancementSettings;
  compact?: boolean;
  rotatedLandscape?: boolean;
  onUpdateEnhancements: (patch: Partial<EnhancementSettings>) => void;
  onToggleEq: () => void;
  onOpenModule: (module: ConsoleModuleId) => void;
}

export const MixerConsoleRack: React.FC<MixerConsoleRackProps> = ({
  engine,
  isPlaying,
  vuEnabled,
  fadersLocked,
  eqEnabled,
  bandCount,
  enhancements,
  compact = false,
  rotatedLandscape = false,
  onUpdateEnhancements,
  onToggleEq,
  onOpenModule,
}) => {
  const [meterSample, setMeterSample] = useState({ left: -60, right: -60 });

  useEffect(() => {
    if (!vuEnabled || !isPlaying) {
      setMeterSample({ left: -60, right: -60 });
      return;
    }
    let rafId = 0;
    let lastPush = 0;
    const tick = (now: number) => {
      if (now - lastPush >= 40 && engine) {
        const live = engine.getLiveMeterData();
        setMeterSample({ left: live.leftRmsDb, right: live.rightRmsDb });
        lastPush = now;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [vuEnabled, isPlaying, engine]);

  const computeMeterRatio = (channelBiasDb: number, enabled: boolean): number => {
    if (!vuEnabled || !isPlaying || !enabled) return 0;
    const avgDb = (meterSample.left + meterSample.right) * 0.5 + channelBiasDb;
    return Math.min(1, Math.max(0, (avgDb + 54) / 54));
  };

  const clamp0to200 = (n: number) => Math.max(0, Math.min(200, Math.round(n)));

  const channels = [
    {
      id: 'preamp',
      label: 'PREAMP',
      subLabel: 'INPUT GAIN',
      barColor: '#22d3ee',
      active: true,
      value: enhancements.preampDb,
      min: -18,
      max: 12,
      step: 0.2,
      readout: `${enhancements.preampDb >= 0 ? '+' : ''}${enhancements.preampDb.toFixed(1)} dB`,
      onChange: (v: number) => onUpdateEnhancements({ preampDb: Number(v.toFixed(1)) }),
      onToggleActive: () => onUpdateEnhancements({ preampDb: enhancements.preampDb === 0 ? -0.2 : 0 }),
      onSetClick: () => onOpenModule('con'),
      meterBias: 0,
    },
    {
      id: 'graphic',
      label: 'GRAPHIC',
      subLabel: `${bandCount} BAND`,
      barColor: '#22d3ee',
      active: eqEnabled,
      value: enhancements.eqIntensityPercent,
      min: 0,
      max: 200,
      step: 1,
      readout: `${Math.round(enhancements.eqIntensityPercent)}%`,
      onChange: (v: number) => onUpdateEnhancements({ eqIntensityPercent: clamp0to200(v) }),
      onToggleActive: onToggleEq,
      onSetClick: () => onOpenModule('eq'),
      meterBias: -1,
    },
    {
      id: 'eq5',
      label: 'EQ 5',
      subLabel: '5 BAND',
      barColor: '#22c55e',
      active: enhancements.layer5Scale > 0,
      value: enhancements.layer5Scale,
      min: 0,
      max: 200,
      step: 1,
      readout: `${Math.round(enhancements.layer5Scale)}%`,
      onChange: (v: number) => onUpdateEnhancements({ layer5Scale: clamp0to200(v) }),
      onToggleActive: () => onUpdateEnhancements({ layer5Scale: enhancements.layer5Scale > 0 ? 0 : 100 }),
      onSetClick: () => onOpenModule('eq'),
      meterBias: 1,
    },
    {
      id: 'eq15',
      label: 'EQ 15',
      subLabel: '15 BAND',
      barColor: '#2dd4bf',
      active: enhancements.layer15Scale > 0,
      value: enhancements.layer15Scale,
      min: 0,
      max: 200,
      step: 1,
      readout: `${Math.round(enhancements.layer15Scale)}%`,
      onChange: (v: number) => onUpdateEnhancements({ layer15Scale: clamp0to200(v) }),
      onToggleActive: () => onUpdateEnhancements({ layer15Scale: enhancements.layer15Scale > 0 ? 0 : 100 }),
      onSetClick: () => onOpenModule('eq'),
      meterBias: 0,
    },
    {
      id: 'eq10',
      label: 'EQ 10',
      subLabel: '10 BAND',
      barColor: '#3b82f6',
      active: enhancements.layer10Scale > 0,
      value: enhancements.layer10Scale,
      min: 0,
      max: 200,
      step: 1,
      readout: `${Math.round(enhancements.layer10Scale)}%`,
      onChange: (v: number) => onUpdateEnhancements({ layer10Scale: clamp0to200(v) }),
      onToggleActive: () => onUpdateEnhancements({ layer10Scale: enhancements.layer10Scale > 0 ? 0 : 100 }),
      onSetClick: () => onOpenModule('eq'),
      meterBias: -1,
    },
    {
      id: 'eq35',
      label: 'EQ 35',
      subLabel: '35 BAND',
      barColor: '#a855f7',
      active: enhancements.layer35Scale > 0,
      value: enhancements.layer35Scale,
      min: 0,
      max: 200,
      step: 1,
      readout: `${Math.round(enhancements.layer35Scale)}%`,
      onChange: (v: number) => onUpdateEnhancements({ layer35Scale: clamp0to200(v) }),
      onToggleActive: () => onUpdateEnhancements({ layer35Scale: enhancements.layer35Scale > 0 ? 0 : 100 }),
      onSetClick: () => onOpenModule('eq'),
      meterBias: -2,
    },
    {
      id: 'eq45',
      label: 'EQ 45',
      subLabel: '45 BAND',
      barColor: '#f59e0b',
      active: enhancements.layer45Scale > 0,
      value: enhancements.layer45Scale,
      min: 0,
      max: 200,
      step: 1,
      readout: `${Math.round(enhancements.layer45Scale)}%`,
      onChange: (v: number) => onUpdateEnhancements({ layer45Scale: clamp0to200(v) }),
      onToggleActive: () => onUpdateEnhancements({ layer45Scale: enhancements.layer45Scale > 0 ? 0 : 100 }),
      onSetClick: () => onOpenModule('eq'),
      meterBias: -1,
    },
    {
      id: 'eq60',
      label: 'EQ 60',
      subLabel: '60 BAND',
      barColor: '#38bdf8',
      active: enhancements.layer60Scale > 0,
      value: enhancements.layer60Scale,
      min: 0,
      max: 200,
      step: 1,
      readout: `${Math.round(enhancements.layer60Scale)}%`,
      onChange: (v: number) => onUpdateEnhancements({ layer60Scale: clamp0to200(v) }),
      onToggleActive: () => onUpdateEnhancements({ layer60Scale: enhancements.layer60Scale > 0 ? 0 : 100 }),
      onSetClick: () => onOpenModule('eq'),
      meterBias: -2,
    },
    {
      id: 'fine',
      label: 'FINE',
      subLabel: '±3 dB',
      barColor: '#ec4899',
      active: Math.abs(enhancements.fineTrimDb) > 0.01,
      value: enhancements.fineTrimDb,
      min: -3,
      max: 3,
      step: 0.1,
      readout: `${enhancements.fineTrimDb >= 0 ? '+' : ''}${enhancements.fineTrimDb.toFixed(1)} dB`,
      onChange: (v: number) => onUpdateEnhancements({ fineTrimDb: Number(v.toFixed(1)) }),
      onToggleActive: () => onUpdateEnhancements({ fineTrimDb: 0 }),
      onSetClick: () => onOpenModule('par'),
      meterBias: 0,
    },
    {
      id: 'auto',
      label: 'AUTO',
      subLabel: 'MIC TUNE',
      barColor: '#eab308',
      active: enhancements.autoTuneCurveEnabled,
      value: enhancements.autoTuneStrength,
      min: 0,
      max: 200,
      step: 1,
      readout: `${Math.round(enhancements.autoTuneStrength)}%`,
      onChange: (v: number) => onUpdateEnhancements({ autoTuneStrength: clamp0to200(v) }),
      onToggleActive: () => onUpdateEnhancements({ autoTuneCurveEnabled: !enhancements.autoTuneCurveEnabled }),
      onSetClick: () => onOpenModule('mic'),
      meterBias: -1,
    },
  ];

  const masterChannels = [
    {
      id: 'mic',
      label: 'MIC',
      subLabel: enhancements.ktvMicEnabled ? 'LIVE' : 'OFF',
      barColor: '#ec4899',
      active: enhancements.ktvMicEnabled,
      value: enhancements.ktvMicGain,
      min: 0,
      max: 150,
      step: 1,
      readout: `${Math.round(enhancements.ktvMicGain)}%`,
      onChange: (v: number) => onUpdateEnhancements({ ktvMicGain: Math.round(v) }),
      onToggleActive: () => onUpdateEnhancements({ ktvMicEnabled: !enhancements.ktvMicEnabled }),
      onSetClick: () => onOpenModule('ktv'),
      meterBias: -2,
    },
    {
      id: 'master',
      label: 'MASTER',
      subLabel: enhancements.superDsp ? 'SUPER' : 'DRIVE',
      barColor: '#ef4444',
      active: enhancements.superDsp,
      value: enhancements.masterDrive,
      min: 0.5,
      max: 2.0,
      step: 0.05,
      readout: `x${enhancements.masterDrive.toFixed(1)}`,
      onChange: (v: number) => onUpdateEnhancements({ masterDrive: Number(v.toFixed(2)) }),
      onToggleActive: () => onUpdateEnhancements({ superDsp: !enhancements.superDsp }),
      onSetClick: () => onOpenModule('fx'),
      meterBias: 1,
    },
    {
      id: 'main',
      label: 'MAIN',
      subLabel: 'VOL 300%',
      barColor: '#f87171',
      active: true,
      value: enhancements.masterVolume,
      min: 0,
      max: 300,
      step: 1,
      readout: `${Math.round(enhancements.masterVolume)}%`,
      onChange: (v: number) => onUpdateEnhancements({ masterVolume: Math.round(v) }),
      onToggleActive: () => onUpdateEnhancements({ masterVolume: enhancements.masterVolume > 0 ? 0 : 100 }),
      onSetClick: () => onOpenModule('con'),
      meterBias: 2,
      isMain: true,
    },
  ];

  return (
    <section
      aria-label="Multi-Channel Hardware Console Mixer"
      className="w-full h-full flex-1 min-h-0 flex items-stretch gap-1 lg:gap-1.5 select-none"
    >
      <div className="console-scroll flex-1 min-w-0 min-h-0 flex items-stretch gap-1 lg:gap-1.5 overflow-x-auto pb-0.5">
        {channels.map((ch) => (
          <ChannelStrip
            key={ch.id}
            id={ch.id}
            title={ch.label}
            subtitle={ch.subLabel}
            accentColor={ch.barColor}
            active={ch.active}
            value={ch.value}
            min={ch.min}
            max={ch.max}
            step={ch.step}
            displayValue={ch.readout}
            vuLevel={computeMeterRatio(ch.meterBias, ch.active)}
            vuEnabled={vuEnabled}
            locked={fadersLocked}
            compact={compact}
            rotatedLandscape={rotatedLandscape}
            onChange={ch.onChange}
            onToggleActive={ch.onToggleActive}
            onSetClick={ch.onSetClick}
          />
        ))}
      </div>

      <div className="flex items-stretch gap-1 lg:gap-1.5 shrink-0 pl-1 border-l border-[#232e3d] min-h-0">
        {masterChannels.map((ch) => (
          <ChannelStrip
            key={ch.id}
            id={ch.id}
            title={ch.label}
            subtitle={ch.subLabel}
            accentColor={ch.barColor}
            active={ch.active}
            value={ch.value}
            min={ch.min}
            max={ch.max}
            step={ch.step}
            displayValue={ch.readout}
            vuLevel={computeMeterRatio(ch.meterBias, ch.active)}
            vuEnabled={vuEnabled}
            locked={fadersLocked}
            flexibleWidth={false}
            highlightThreshold={ch.isMain ? 0.34 : undefined}
            compact={compact}
            rotatedLandscape={rotatedLandscape}
            onChange={ch.onChange}
            onToggleActive={ch.onToggleActive}
            onSetClick={ch.onSetClick}
          />
        ))}
      </div>
    </section>
  );
};
