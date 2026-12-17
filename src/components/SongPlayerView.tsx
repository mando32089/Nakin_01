import React, { useEffect, useRef, useState } from 'react';
import { FolderOpen, Pause, Play, SkipBack, SkipForward, Trash2 } from 'lucide-react';
import type { BuiltInAudioSourceId, WebAudioDspEngine } from '../audio/WebAudioDspEngine';

export interface PlaylistTrack {
  id: string;
  name: string;
  kind: 'file' | 'builtin';
  file?: File;
  builtinId?: BuiltInAudioSourceId;
}

interface SongPlayerViewProps {
  engine: WebAudioDspEngine | null;
  tracks: PlaylistTrack[];
  activeTrackId: string | null;
  isPlaying: boolean;
  onAddFiles: (files: FileList) => void;
  onAddBuiltInTrack: (id: BuiltInAudioSourceId, label: string) => void;
  onPlayTrack: (trackId: string) => void;
  onRemoveTrack: (trackId: string) => void;
  onClearTracks: () => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '-:--';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const SongPlayerView: React.FC<SongPlayerViewProps> = ({
  engine,
  tracks,
  activeTrackId,
  isPlaying,
  onAddFiles,
  onAddBuiltInTrack,
  onPlayTrack,
  onRemoveTrack,
  onClearTracks,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'all' | 'one' | 'off'>('all');
  const [showDemoPicker, setShowDemoPicker] = useState(false);
  const [timeState, setTimeState] = useState({ currentTime: 0, duration: 0 });

  useEffect(() => {
    const t = window.setInterval(() => {
      if (engine) {
        setTimeState(engine.getAudioElementTime());
      }
    }, 300);
    return () => window.clearInterval(t);
  }, [engine]);

  const activeTrack = tracks.find((t) => t.id === activeTrackId) ?? null;

  return (
    <section aria-label="Built-In Song Playlist Player" className="w-full flex-1 min-h-0 flex flex-col gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onAddFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        accept="audio/*"
        multiple
        {...({ webkitdirectory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onAddFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Toolbar matching Screenshot 10 */}
      <div className="console-scroll flex items-center gap-1.5 overflow-x-auto shrink-0">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-4 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-mono font-bold text-slate-100 whitespace-nowrap cursor-pointer"
        >
          + เพิ่มเพลง MP3
        </button>

        <button
          type="button"
          onClick={() => folderInputRef.current?.click()}
          className="px-4 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-100 whitespace-nowrap cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
          <span>เพิ่มโฟลเดอร์</span>
        </button>

        <button
          type="button"
          onClick={() => setShowDemoPicker((p) => !p)}
          className="px-4 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-mono font-bold text-slate-100 whitespace-nowrap cursor-pointer"
        >
          ▶ แทร็กสตูดิโอ / ทดสอบ
        </button>

        <button
          type="button"
          onClick={() => setShuffle((p) => !p)}
          className={`px-3.5 h-9 rounded-lg border text-xs font-mono font-bold whitespace-nowrap cursor-pointer ${
            shuffle ? 'bg-[#153a40] border-cyan-400 text-cyan-100' : 'bg-[#161c26] border-[#2d3847] text-slate-200'
          }`}
        >
          สุ่มเพลง
        </button>

        <button
          type="button"
          onClick={() => setRepeatMode((r) => (r === 'all' ? 'one' : r === 'one' ? 'off' : 'all'))}
          className="px-3.5 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] text-xs font-mono font-bold text-slate-200 whitespace-nowrap cursor-pointer"
        >
          วน: {repeatMode === 'all' ? 'ทั้งหมด' : repeatMode === 'one' ? 'เพลงเดียว' : 'ปิด'}
        </button>

        <button
          type="button"
          onClick={onClearTracks}
          className="px-3.5 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#2d181c] hover:border-rose-500/60 text-xs font-mono font-bold text-slate-200 whitespace-nowrap cursor-pointer"
        >
          ล้างรายการ
        </button>
      </div>

      {/* Studio Loop Picker Drawer */}
      {showDemoPicker && (
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg border border-cyan-500/40 bg-[#0d1520] shrink-0">
          <span className="text-xs text-slate-300">เพิ่มแทร็กสังเคราะห์เสียงจริงลงเพลย์ลิสต์:</span>
          {[
            { id: 'synth_groove' as BuiltInAudioSourceId, label: 'Synth Groove 125 BPM' },
            { id: 'ambient_pad' as BuiltInAudioSourceId, label: 'Warm Analog Chord Pad' },
            { id: 'pink_noise' as BuiltInAudioSourceId, label: 'Calibration Pink Noise' },
            { id: 'freq_sweep' as BuiltInAudioSourceId, label: '25Hz–18kHz Reference Sweep' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onAddBuiltInTrack(item.id, item.label);
                setShowDemoPicker(false);
              }}
              className="px-3 py-1 rounded bg-[#162736] border border-cyan-400/50 text-xs font-mono text-cyan-100 cursor-pointer hover:bg-[#1d3347]"
            >
              + {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Center Playlist Stage */}
      <div className="flex-1 min-h-0 rounded-xl border border-[#1d2633] bg-[#06090e] p-3 flex flex-col overflow-y-auto">
        {tracks.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 text-slate-400">
            <p className="text-xs lg:text-sm font-medium text-slate-300">
              ยังไม่มีเพลง · กด + เพิ่มเพลง MP3 หรือ 📁 เพิ่มโฟลเดอร์ หรือ ▶ แทร็กสตูดิโอ
            </p>
            <p className="text-[11px] text-slate-500">
              แตะชื่อเพลงเพื่อเล่น · แตะไอคอนถังขยะเพื่อเอาออกจากรายการ
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {tracks.map((track, idx) => {
              const active = track.id === activeTrackId;
              return (
                <div
                  key={track.id}
                  onClick={() => onPlayTrack(track.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#122632] border-cyan-400 text-cyan-100'
                      : 'bg-[#0d121a] border-[#1f2937] text-slate-200 hover:bg-[#141c27]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono text-slate-500 w-5">{idx + 1}.</span>
                    <span className="text-xs lg:text-sm font-medium truncate">{track.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-900 text-slate-400">
                      {track.kind === 'file' ? 'LOCAL' : 'SYNTH'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveTrack(track.id);
                      }}
                      aria-label={`Remove ${track.name}`}
                      className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Transport & Scrub Bar matching Screenshot 10 */}
      <div className="shrink-0 flex flex-col gap-1 px-1 pb-0.5">
        <div className="text-xs font-mono font-bold text-cyan-300 truncate">
          {activeTrack ? activeTrack.name : isPlaying ? 'Studio Audio Active' : 'ยังไม่ได้เล่นเพลง'}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevTrack}
            aria-label="Previous playlist track"
            className="w-11 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] flex items-center justify-center text-slate-100 cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause playlist' : 'Play playlist'}
            className="w-14 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] flex items-center justify-center text-slate-100 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4 text-emerald-400" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onNextTrack}
            aria-label="Next playlist track"
            className="w-11 h-9 rounded-lg border border-[#2d3847] bg-[#161c26] hover:bg-[#1e2634] flex items-center justify-center text-slate-100 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <input
            type="range"
            min={0}
            max={Math.max(1, timeState.duration || 100)}
            step={0.5}
            value={timeState.duration > 0 ? timeState.currentTime : 0}
            aria-label="Track progress"
            onChange={(e) => engine?.seekAudioFile(Number(e.target.value))}
            className="eq-slider-horizontal flex-1"
          />

          <span className="text-xs font-mono text-slate-400 min-w-[44px] text-right tabular-nums">
            {timeState.duration > 0 ? `${formatTime(timeState.currentTime)}` : '-:--'}
          </span>
        </div>
      </div>
    </section>
  );
};
