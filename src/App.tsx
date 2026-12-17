import React, { useEffect, useMemo, useRef, useState } from 'react';
import { WebAudioDspEngine, type BuiltInAudioSourceId } from './audio/WebAudioDspEngine';
import { AdvancedSettingsView } from './components/AdvancedSettingsView';
import { AndroidSourceView } from './components/AndroidSourceView';
import { CarView } from './components/CarView';
import { ConsoleHeader } from './components/ConsoleHeader';
import { CrossoverView } from './components/CrossoverView';
import { DjDeckView } from './components/DjDeckView';
import { DynamicsView } from './components/DynamicsView';
import { EnhancementRack } from './components/EnhancementRack';
import { EqualizerRack } from './components/EqualizerRack';
import { KtvView } from './components/KtvView';
import { MicCalibrationView } from './components/MicCalibrationView';
import { MixerConsoleRack } from './components/MixerConsoleRack';
import { OutputControlView } from './components/OutputControlView';
import { ParametricEqView } from './components/ParametricEqView';
import { PartyView } from './components/PartyView';
import { PresetsManagerView } from './components/PresetsManagerView';
import { RtaView } from './components/RtaView';
import { ACCENT_COLORS, SettingsModal } from './components/SettingsModal';
import { SignalFlowView } from './components/SignalFlowView';
import { SongPlayerView, type PlaylistTrack } from './components/SongPlayerView';
import { SpatialView } from './components/SpatialView';
import { VuMeterView } from './components/VuMeterView';
import { DEFAULT_APP_PROFILES } from './dsp/compatibilityData';
import {
  BAND_FREQUENCIES,
  createBandsForCount,
  DEFAULT_ENHANCEMENTS,
  resampleGainsLog,
} from './dsp/eqMath';
import { BUILT_IN_PRESETS, getPresetGainsForBandCount, parseImportedPresetJson } from './dsp/presets';
import type {
  AccentId,
  AppAudioProfile,
  ConsoleModuleId,
  EnhancementSettings,
  EqBandCount,
  EqPreset,
  ThemeMode,
} from './dsp/types';

const STORAGE_KEYS = {
  EQ_ENABLED: 'aethereq.enabled.v2',
  BAND_COUNT: 'aethereq.bandCount.v2',
  GAINS_L: 'aethereq.gainsL.v2',
  GAINS_R: 'aethereq.gainsR.v2',
  LINK_LR: 'aethereq.linkLR.v2',
  PRESET_ID: 'aethereq.presetId.v2',
  CUSTOM_PRESETS: 'aethereq.customPresets.v2',
  ENHANCEMENTS: 'aethereq.enhancements.v2',
  APP_PROFILES: 'aethereq.appProfiles.v2',
  THEME: 'aethereq.theme.v2',
  ACCENT: 'aethereq.accent.v2',
  LANG: 'aethereq.lang.v2',
};

const BUILT_IN_SOURCES: BuiltInAudioSourceId[] = ['synth_groove', 'ambient_pad', 'pink_noise', 'freq_sweep'];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeModule, setActiveModule] = useState<ConsoleModuleId>('mix');

  // Persisted DSP & UI State
  const [eqEnabled, setEqEnabled] = useState<boolean>(() => readStorage(STORAGE_KEYS.EQ_ENABLED, true));
  const [bandCount, setBandCount] = useState<EqBandCount>(() => readStorage(STORAGE_KEYS.BAND_COUNT, 30));
  const [leftGainsDb, setLeftGainsDb] = useState<number[]>(() =>
    readStorage(STORAGE_KEYS.GAINS_L, Array(30).fill(0))
  );
  const [rightGainsDb, setRightGainsDb] = useState<number[]>(() =>
    readStorage(STORAGE_KEYS.GAINS_R, Array(30).fill(0))
  );
  const [linkLR, setLinkLR] = useState<boolean>(() => readStorage(STORAGE_KEYS.LINK_LR, true));

  const [activePresetId, setActivePresetId] = useState<string>(() =>
    readStorage(STORAGE_KEYS.PRESET_ID, 'normal')
  );
  const [customPresets, setCustomPresets] = useState<EqPreset[]>(() =>
    readStorage(STORAGE_KEYS.CUSTOM_PRESETS, [])
  );
  const [enhancements, setEnhancements] = useState<EnhancementSettings>(() => ({
    ...DEFAULT_ENHANCEMENTS,
    ...readStorage<Partial<EnhancementSettings>>(STORAGE_KEYS.ENHANCEMENTS, {}),
  }));
  const [appProfiles, setAppProfiles] = useState<AppAudioProfile[]>(() =>
    readStorage(STORAGE_KEYS.APP_PROFILES, DEFAULT_APP_PROFILES)
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => readStorage(STORAGE_KEYS.THEME, 'dark'));
  const [accentId, setAccentId] = useState<AccentId>(() => readStorage(STORAGE_KEYS.ACCENT, 'cyan'));
  const [lang, setLang] = useState<'th' | 'en'>(() => readStorage(STORAGE_KEYS.LANG, 'th'));

  // Runtime Hardware Console Controls
  const [vuEnabled, setVuEnabled] = useState(true);
  const [fadersLocked, setFadersLocked] = useState(false);
  const [bypassHold, setBypassHold] = useState(false);
  const [sweepActive, setSweepActive] = useState(false);
  const [targetFps, setTargetFps] = useState<60 | 120>(60);
  const [fftSize, setFftSize] = useState<1024 | 2048 | 4096>(2048);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Audio Transport & Playlist State
  const [selectedSource, setSelectedSource] = useState<BuiltInAudioSourceId>('synth_groove');
  const [playlist, setPlaylist] = useState<PlaylistTrack[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioStatusMsg, setAudioStatusMsg] = useState<string>('Synth Groove (48 kHz)');
  const [outputRouteLabel, setOutputRouteLabel] = useState<'Phone Speaker' | 'Wired Headset' | 'Bluetooth A2DP' | 'USB DAC'>('Phone Speaker');
  const [landscapeForced, setLandscapeForced] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isPortraitViewport = viewport.h > viewport.w;
  const rotatedLandscape = isPortraitViewport && landscapeForced;
  const effectiveWidth = rotatedLandscape ? viewport.h : viewport.w;
  const effectiveHeight = rotatedLandscape ? viewport.w : viewport.h;
  const isCompactLandscape = effectiveWidth > effectiveHeight && effectiveHeight <= 540;

  const handleToggleLandscape = async () => {
    const next = !landscapeForced;
    setLandscapeForced(next);
    try {
      const orientation = (window.screen as unknown as {
        orientation?: { lock?: (mode: string) => Promise<void>; unlock?: () => void };
      })?.orientation;
      if (next && orientation?.lock) {
        await orientation.lock('landscape');
      } else if (!next && orientation?.unlock) {
        orientation.unlock();
      }
    } catch {
      // Fallback CSS orientation handles portrait phones cleanly
    }
  };

  const engineRef = useRef<WebAudioDspEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new WebAudioDspEngine();
  }
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allPresets = useMemo(() => [...BUILT_IN_PRESETS, ...customPresets], [customPresets]);
  const leftBands = useMemo(() => createBandsForCount(bandCount, leftGainsDb), [bandCount, leftGainsDb]);
  const rightBands = useMemo(() => createBandsForCount(bandCount, rightGainsDb), [bandCount, rightGainsDb]);
  const accentHex = ACCENT_COLORS[accentId].hex;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', themeMode !== 'light');
    root.style.setProperty('--aether-accent', accentHex);
    window.localStorage.setItem(STORAGE_KEYS.THEME, JSON.stringify(themeMode));
    window.localStorage.setItem(STORAGE_KEYS.ACCENT, JSON.stringify(accentId));
    window.localStorage.setItem(STORAGE_KEYS.LANG, JSON.stringify(lang));
  }, [themeMode, accentId, accentHex, lang]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.EQ_ENABLED, JSON.stringify(eqEnabled));
    window.localStorage.setItem(STORAGE_KEYS.BAND_COUNT, JSON.stringify(bandCount));
    window.localStorage.setItem(STORAGE_KEYS.GAINS_L, JSON.stringify(leftGainsDb));
    window.localStorage.setItem(STORAGE_KEYS.GAINS_R, JSON.stringify(rightGainsDb));
    window.localStorage.setItem(STORAGE_KEYS.LINK_LR, JSON.stringify(linkLR));
    window.localStorage.setItem(STORAGE_KEYS.PRESET_ID, JSON.stringify(activePresetId));
    window.localStorage.setItem(STORAGE_KEYS.CUSTOM_PRESETS, JSON.stringify(customPresets));
    window.localStorage.setItem(STORAGE_KEYS.ENHANCEMENTS, JSON.stringify(enhancements));
    window.localStorage.setItem(STORAGE_KEYS.APP_PROFILES, JSON.stringify(appProfiles));
  }, [eqEnabled, bandCount, leftGainsDb, rightGainsDb, linkLR, activePresetId, customPresets, enhancements, appProfiles]);

  useEffect(() => {
    engineRef.current?.applyParameters(eqEnabled && !bypassHold, bandCount, leftBands, rightBands, enhancements);
  }, [eqEnabled, bypassHold, bandCount, leftBands, rightBands, enhancements]);

  useEffect(() => {
    engineRef.current?.setFftSize(fftSize);
  }, [fftSize]);

  useEffect(() => {
    const eng = engineRef.current;
    return () => {
      eng?.dispose();
    };
  }, []);

  const updateEnhancements = (patch: Partial<EnhancementSettings>) => {
    setEnhancements((prev) => ({ ...prev, ...patch }));
  };

  const handleBandCountChange = (nextCount: EqBandCount) => {
    if (nextCount === bandCount) return;
    const srcFreqs = BAND_FREQUENCIES[bandCount];
    const dstFreqs = BAND_FREQUENCIES[nextCount];
    setLeftGainsDb(resampleGainsLog(leftGainsDb, srcFreqs, dstFreqs));
    setRightGainsDb(resampleGainsLog(rightGainsDb, srcFreqs, dstFreqs));
    setBandCount(nextCount);
  };

  const handleLeftBandGainChange = (index: number, gainDb: number) => {
    setLeftGainsDb((prev) => prev.map((g, i) => (i === index ? gainDb : g)));
    if (linkLR) {
      setRightGainsDb((prev) => prev.map((g, i) => (i === index ? gainDb : g)));
    }
    setActivePresetId('custom');
  };

  const handleRightBandGainChange = (index: number, gainDb: number) => {
    setRightGainsDb((prev) => prev.map((g, i) => (i === index ? gainDb : g)));
    if (linkLR) {
      setLeftGainsDb((prev) => prev.map((g, i) => (i === index ? gainDb : g)));
    }
    setActivePresetId('custom');
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = allPresets.find((p) => p.id === presetId);
    if (!preset) return;
    const mappedGains = getPresetGainsForBandCount(preset, bandCount);
    setActivePresetId(preset.id);
    setLeftGainsDb(mappedGains);
    setRightGainsDb([...mappedGains]);
    setEnhancements((prev) => ({
      ...prev,
      bassBoost: 0,
      subBassDb: 0,
      bassPunchDb: 0,
      contourPercent: 0,
      loudnessPlusDb: 0,
      trebleBoost: 0,
      virtualizer: 0,
      vocalEnhancer: 0,
      clarityBoost: 0,
      ...preset.enhancements,
    }));
  };

  const handleSaveCustomPreset = (name: string) => {
    const newPreset: EqPreset = {
      id: `custom-${Date.now()}`,
      name,
      builtIn: false,
      bandCount,
      gainsDb: [...leftGainsDb],
      enhancements: { ...enhancements },
    };
    setCustomPresets((prev) => [...prev, newPreset]);
    setActivePresetId(newPreset.id);
  };

  const handleDeleteCustomPreset = (presetId: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== presetId));
    if (activePresetId === presetId) {
      handleSelectPreset('normal');
    }
  };

  const handleImportPresetJson = (rawJson: string) => {
    const imported = parseImportedPresetJson(rawJson);
    setCustomPresets((prev) => [...prev, imported]);
    const mapped = getPresetGainsForBandCount(imported, bandCount);
    setLeftGainsDb(mapped);
    setRightGainsDb([...mapped]);
    setActivePresetId(imported.id);
    if (imported.enhancements) {
      setEnhancements((prev) => ({ ...prev, ...imported.enhancements }));
    }
  };

  const startBuiltInSource = async (srcId: BuiltInAudioSourceId) => {
    setSelectedSource(srcId);
    setUploadedFileName(null);
    await engineRef.current?.playBuiltInSource(srcId);
    engineRef.current?.applyParameters(eqEnabled && !bypassHold, bandCount, leftBands, rightBands, enhancements);
    setIsPlaying(true);
    const labelMap: Record<BuiltInAudioSourceId, string> = {
      synth_groove: 'Synth Groove (48 kHz)',
      ambient_pad: 'Ambient Pad (Harmonics)',
      pink_noise: 'Pink Noise (-14 dBFS)',
      freq_sweep: '25 Hz – 18 kHz Sweep',
    };
    setAudioStatusMsg(labelMap[srcId]);
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      engineRef.current?.stopCurrentAudio();
      setIsPlaying(false);
    } else if (activeTrackId) {
      const tr = playlist.find((t) => t.id === activeTrackId);
      if (tr) {
        await playPlaylistTrack(tr.id);
        return;
      }
      await startBuiltInSource(selectedSource);
    } else {
      await startBuiltInSource(selectedSource);
    }
  };

  const cycleSource = async (dir: -1 | 1) => {
    const idx = BUILT_IN_SOURCES.indexOf(selectedSource);
    const nextIdx = (idx + dir + BUILT_IN_SOURCES.length) % BUILT_IN_SOURCES.length;
    await startBuiltInSource(BUILT_IN_SOURCES[nextIdx]);
  };

  const playPlaylistTrack = async (trackId: string) => {
    const tr = playlist.find((t) => t.id === trackId);
    if (!tr) return;
    setActiveTrackId(trackId);
    if (tr.kind === 'file' && tr.file) {
      const name = await engineRef.current?.playAudioFile(tr.file);
      engineRef.current?.applyParameters(eqEnabled, bandCount, leftBands, rightBands, enhancements);
      setUploadedFileName(name || tr.name);
      setIsPlaying(true);
      setAudioStatusMsg(name || tr.name);
    } else if (tr.kind === 'builtin' && tr.builtinId) {
      await startBuiltInSource(tr.builtinId);
    }
  };

  const handleAddFilesToPlaylist = (files: FileList) => {
    const added: PlaylistTrack[] = Array.from(files).map((file, idx) => ({
      id: `file-${Date.now()}-${idx}`,
      name: file.name,
      kind: 'file',
      file,
    }));
    setPlaylist((prev) => [...prev, ...added]);
    if (added[0]) {
      setTimeout(() => void playPlaylistTrack(added[0].id), 0);
    }
  };

  const handleSingleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    handleAddFilesToPlaylist(files);
    e.target.value = '';
  };

  const chassisBg =
    themeMode === 'amoled'
      ? 'bg-black text-slate-100'
      : themeMode === 'light'
        ? 'bg-slate-100 text-slate-900'
        : 'console-chassis text-slate-100';

  const stageStyle: React.CSSProperties | undefined = rotatedLandscape
    ? {
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: `${viewport.h}px`,
        height: `${viewport.w}px`,
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
        zIndex: 40,
      }
    : undefined;

  return (
    <div
      style={stageStyle}
      className={`${rotatedLandscape ? 'flex flex-col overflow-hidden' : 'h-dvh flex flex-col overflow-hidden'} ${chassisBg}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={(e) => void handleSingleFileUpload(e)}
        className="hidden"
      />

      <div className="w-full flex-1 min-h-0 flex flex-col mx-auto max-w-[1600px]">
        <ConsoleHeader
          activeModule={activeModule}
          eqEnabled={eqEnabled}
          superDsp={enhancements.superDsp}
          headCrossfeed={enhancements.headCrossfeed}
          limiterEnabled={enhancements.limiterEnabled}
          vuEnabled={vuEnabled}
          fadersLocked={fadersLocked}
          isPlaying={isPlaying}
          bandCount={bandCount}
          outputRouteLabel={outputRouteLabel}
          audioStatusText={uploadedFileName ?? audioStatusMsg}
          presets={allPresets}
          activePresetId={activePresetId}
          lang={lang}
          compact={isCompactLandscape}
          isLandscapeMode={rotatedLandscape || effectiveWidth > effectiveHeight}
          onSelectModule={setActiveModule}
          onToggleEq={() => setEqEnabled((p) => !p)}
          onToggleSuperDsp={() => updateEnhancements({ superDsp: !enhancements.superDsp })}
          onToggleHead={() => updateEnhancements({ headCrossfeed: !enhancements.headCrossfeed })}
          onToggleLimiter={() => updateEnhancements({ limiterEnabled: !enhancements.limiterEnabled })}
          onToggleVu={() => setVuEnabled((p) => !p)}
          onToggleLock={() => setFadersLocked((p) => !p)}
          onTogglePlay={() => void handleTogglePlay()}
          onPrevTrack={() => void cycleSource(-1)}
          onNextTrack={() => void cycleSource(1)}
          onSelectPreset={handleSelectPreset}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleLang={() => setLang((p) => (p === 'th' ? 'en' : 'th'))}
          onToggleLandscape={() => void handleToggleLandscape()}
        />

        <main
          className={`flex-1 min-h-0 w-full flex flex-col ${
            isCompactLandscape ? 'px-1.5 py-1.5' : 'px-2 lg:px-2.5 py-2'
          } overflow-hidden`}
        >
          {activeModule === 'mix' && (
            <MixerConsoleRack
              engine={engineRef.current}
              isPlaying={isPlaying}
              vuEnabled={vuEnabled}
              fadersLocked={fadersLocked}
              eqEnabled={eqEnabled}
              bandCount={bandCount}
              enhancements={enhancements}
              compact={isCompactLandscape}
              rotatedLandscape={rotatedLandscape}
              onUpdateEnhancements={updateEnhancements}
              onToggleEq={() => setEqEnabled((p) => !p)}
              onOpenModule={setActiveModule}
            />
          )}

          {activeModule === 'eq' && (
            <EqualizerRack
              bandCount={bandCount}
              leftGainsDb={leftGainsDb}
              rightGainsDb={rightGainsDb}
              leftVolDb={enhancements.leftVolDb}
              rightVolDb={enhancements.rightVolDb}
              linkLR={linkLR}
              eqEnabled={eqEnabled}
              sweepActive={sweepActive}
              autoActive={enhancements.autoTuneCurveEnabled}
              earActive={enhancements.earTuneEnabled}
              onBandCountChange={handleBandCountChange}
              onLeftBandGainChange={handleLeftBandGainChange}
              onRightBandGainChange={handleRightBandGainChange}
              onLeftVolChange={(db) => updateEnhancements({ leftVolDb: db })}
              onRightVolChange={(db) => updateEnhancements({ rightVolDb: db })}
              onToggleLinkLR={() => setLinkLR((p) => !p)}
              onToggleEnabled={() => setEqEnabled((p) => !p)}
              onTriggerSweep={() => {
                if (sweepActive) {
                  engineRef.current?.stopCurrentAudio();
                  setSweepActive(false);
                  setIsPlaying(false);
                } else {
                  setSweepActive(true);
                  setIsPlaying(true);
                  void engineRef.current?.playTestTone('sweep', 3.6);
                  window.setTimeout(() => setSweepActive(false), 3600);
                }
              }}
              onToggleAuto={() => updateEnhancements({ autoTuneCurveEnabled: !enhancements.autoTuneCurveEnabled })}
              onToggleEar={() => updateEnhancements({ earTuneEnabled: !enhancements.earTuneEnabled })}
              onFineTuneZero={() => {
                const flat = Array(bandCount).fill(0);
                setLeftGainsDb(flat);
                setRightGainsDb(flat);
              }}
              onOpenSpa={() => setActiveModule('spa')}
            />
          )}

          {activeModule === 'par' && (
            <ParametricEqView enhancements={enhancements} eqEnabled={eqEnabled} onUpdate={updateEnhancements} />
          )}

          {activeModule === 'fx' && (
            <EnhancementRack enhancements={enhancements} onChange={setEnhancements} />
          )}

          {activeModule === 'dyn' && (
            <DynamicsView engine={engineRef.current} isPlaying={isPlaying} enhancements={enhancements} onUpdate={updateEnhancements} />
          )}

          {activeModule === 'spa' && (
            <SpatialView engine={engineRef.current} isPlaying={isPlaying} enhancements={enhancements} onUpdate={updateEnhancements} />
          )}

          {activeModule === 'xov' && (
            <CrossoverView engine={engineRef.current} isPlaying={isPlaying} enhancements={enhancements} onUpdate={updateEnhancements} />
          )}

          {activeModule === 'con' && (
            <OutputControlView
              engine={engineRef.current}
              isPlaying={isPlaying}
              eqEnabled={eqEnabled}
              enhancements={enhancements}
              onToggleEq={() => setEqEnabled((p) => !p)}
              onUpdate={updateEnhancements}
            />
          )}

          {activeModule === 'pre' && (
            <PresetsManagerView
              presets={allPresets}
              activePresetId={activePresetId}
              bandCount={bandCount}
              currentGains={leftGainsDb}
              currentEnhancements={enhancements}
              eqEnabled={eqEnabled}
              onSelectPreset={handleSelectPreset}
              onSaveCustomPreset={handleSaveCustomPreset}
              onDeleteCustomPreset={handleDeleteCustomPreset}
              onImportPresetJson={handleImportPresetJson}
              onApplySnapshot={(snap) => {
                setBandCount(snap.bandCount);
                setLeftGainsDb(snap.gainsDb);
                setRightGainsDb(snap.gainsDb);
                setEnhancements(snap.enhancements);
              }}
              onHoldFlat={setBypassHold}
            />
          )}

          {activeModule === 'song' && (
            <SongPlayerView
              engine={engineRef.current}
              tracks={playlist}
              activeTrackId={activeTrackId}
              isPlaying={isPlaying}
              onAddFiles={handleAddFilesToPlaylist}
              onAddBuiltInTrack={(builtinId, label) => {
                const tr: PlaylistTrack = { id: `builtin-${Date.now()}`, name: label, kind: 'builtin', builtinId };
                setPlaylist((prev) => [...prev, tr]);
                setTimeout(() => void playPlaylistTrack(tr.id), 0);
              }}
              onPlayTrack={(id) => void playPlaylistTrack(id)}
              onRemoveTrack={(id) => setPlaylist((prev) => prev.filter((t) => t.id !== id))}
              onClearTracks={() => {
                engineRef.current?.stopCurrentAudio();
                setPlaylist([]);
                setActiveTrackId(null);
                setIsPlaying(false);
              }}
              onTogglePlay={() => void handleTogglePlay()}
              onPrevTrack={() => void cycleSource(-1)}
              onNextTrack={() => void cycleSource(1)}
            />
          )}

          {activeModule === 'ktv' && (
            <KtvView
              engine={engineRef.current}
              isPlaying={isPlaying}
              enhancements={enhancements}
              onUpdate={updateEnhancements}
              onTogglePlay={() => void handleTogglePlay()}
              onPrevTrack={() => void cycleSource(-1)}
              onNextTrack={() => void cycleSource(1)}
            />
          )}

          {activeModule === 'dj' && <DjDeckView engine={engineRef.current} />}

          {activeModule === 'party' && (
            <PartyView engine={engineRef.current} isPlaying={isPlaying} enhancements={enhancements} onUpdate={updateEnhancements} />
          )}

          {activeModule === 'car' && (
            <CarView
              enhancements={enhancements}
              onUpdate={updateEnhancements}
              onApplyCarAuxPreset={() => handleSelectPreset('car-aux')}
            />
          )}

          {activeModule === 'mic' && (
            <MicCalibrationView
              engine={engineRef.current}
              isPlaying={isPlaying}
              enhancements={enhancements}
              onUpdate={updateEnhancements}
              onApplyAutoTuneGains={(gains10) => {
                const mapped = resampleGainsLog(gains10, BAND_FREQUENCIES[10], BAND_FREQUENCIES[bandCount]);
                setLeftGainsDb(mapped);
                setRightGainsDb([...mapped]);
              }}
            />
          )}

          {activeModule === 'rta' && <RtaView engine={engineRef.current} isPlaying={isPlaying} />}

          {activeModule === 'vu' && (
            <VuMeterView
              engine={engineRef.current}
              isPlaying={isPlaying}
              onCaptureTrigger={() => void handleTogglePlay()}
              onCycleSource={(src) => void startBuiltInSource(src)}
            />
          )}

          {activeModule === 'sig' && (
            <SignalFlowView
              engine={engineRef.current}
              eqEnabled={eqEnabled}
              isPlaying={isPlaying}
              bandCount={bandCount}
              outputRouteLabel={outputRouteLabel}
              enhancements={enhancements}
              audioTitle={uploadedFileName ?? audioStatusMsg}
              onJumpModule={setActiveModule}
              onTogglePlay={() => void handleTogglePlay()}
              onStopAudio={() => {
                engineRef.current?.stopCurrentAudio();
                setIsPlaying(false);
              }}
              onSelectLocalFile={() => fileInputRef.current?.click()}
              onChangeRoute={setOutputRouteLabel}
            />
          )}

          {activeModule === 'adv' && (
            <AdvancedSettingsView
              enhancements={enhancements}
              appProfiles={appProfiles}
              presets={allPresets}
              onUpdate={updateEnhancements}
              onUpdateProfile={(updated) =>
                setAppProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
              }
              onApplyPresetToWorkbench={(presetId) => {
                handleSelectPreset(presetId);
                setActiveModule('mix');
              }}
            />
          )}

          {activeModule === 'help' && (
            <div className="flex-1 min-h-0 overflow-y-auto">
              <AndroidSourceView />
            </div>
          )}
        </main>
      </div>

      <SettingsModal
        open={settingsOpen}
        themeMode={themeMode}
        accentId={accentId}
        targetFps={targetFps}
        fftSize={fftSize}
        onClose={() => setSettingsOpen(false)}
        onThemeChange={setThemeMode}
        onAccentChange={setAccentId}
        onFpsChange={setTargetFps}
        onFftChange={setFftSize}
      />
    </div>
  );
}
