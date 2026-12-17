import React, { useRef } from 'react';

export interface ChannelStripProps {
  id: string;
  title: string;
  subtitle: string;
  accentColor: string;
  active: boolean;
  locked: boolean;
  value: number;
  min: number;
  max: number;
  step?: number;
  displayValue: string;
  vuLevel: number; // 0..1 real signal level
  vuEnabled: boolean;
  highlightThreshold?: number; // optional normalized 0..1 orange/red tick lines (e.g. MAIN strip)
  compact?: boolean;
  rotatedLandscape?: boolean;
  flexibleWidth?: boolean;
  onChange: (val: number) => void;
  onToggleActive: () => void;
  onSetClick: () => void;
}

const ScrewHead: React.FC<{ className: string }> = ({ className }) => (
  <span
    aria-hidden="true"
    className={`absolute ${className} w-1.5 h-1.5 rounded-full bg-[#3a4452] border border-[#0d1117] shadow-inner flex items-center justify-center`}
  >
    <span className="w-1 h-[1px] bg-[#141920] rotate-45 block" />
  </span>
);

export const ChannelStrip: React.FC<ChannelStripProps> = ({
  id,
  title,
  subtitle,
  accentColor,
  active,
  locked,
  value,
  min,
  max,
  step = 1,
  displayValue,
  vuLevel,
  vuEnabled,
  highlightThreshold,
  compact = false,
  rotatedLandscape = false,
  flexibleWidth = true,
  onChange,
  onToggleActive,
  onSetClick,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const norm = Math.max(0, Math.min(1, (value - min) / Math.max(0.0001, max - min)));

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (locked || !trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = rotatedLandscape
      ? Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)))
      : 1 - Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    const raw = min + ratio * (max - min);
    const snapped = Math.round(raw / step) * step;
    const clamped = Math.max(min, Math.min(max, Number(snapped.toFixed(2))));
    onChange(clamped);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (locked) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || locked) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const segments = compact ? 14 : 18;
  const activeSegments = vuEnabled && active ? Math.round(Math.max(0, Math.min(1, vuLevel)) * segments) : 0;

  return (
    <div
      data-testid={`channel-strip-${id}`}
      className={`relative channel-strip-metal console-strip-compact rounded-md border border-[#323d4d] flex flex-col items-center justify-between select-none transition-opacity ${
        compact ? 'pt-1.5 pb-1 px-1' : 'pt-2 pb-1.5 px-1 sm:px-1.5'
      } ${
        flexibleWidth
          ? 'flex-1 min-w-[49px] sm:min-w-[50px] lg:min-w-[74px]'
          : 'w-[50px] sm:w-[52px] lg:w-[88px] shrink-0'
      } ${active ? 'opacity-100' : 'opacity-65'}`}
    >
      <ScrewHead className="top-1 left-1" />
      <ScrewHead className="top-1 right-1" />
      <ScrewHead className="bottom-1 left-1" />
      <ScrewHead className="bottom-1 right-1" />

      {/* Top colored bar */}
      <span
        className={`h-[3px] rounded-full shrink-0 ${compact ? 'w-5 mb-1' : 'w-6 mb-1.5'}`}
        style={{ backgroundColor: active ? accentColor : '#475569' }}
      />

      {/* Channel Title (Tap to Mute/Bypass) */}
      <button
        type="button"
        onClick={onToggleActive}
        title="Tap channel title to toggle ON/OFF"
        className={`flex flex-col items-center text-center leading-tight cursor-pointer group ${
          compact ? 'mb-0.5' : 'mb-1'
        }`}
      >
        <span className="text-[10px] sm:text-[10.5px] lg:text-[11px] font-bold tracking-tight text-slate-100 group-hover:text-white whitespace-nowrap">
          {title}
        </span>
        <span
          className={`text-[7.5px] sm:text-[8px] lg:text-[8.5px] font-mono uppercase tracking-wider mt-0.5 whitespace-nowrap ${
            active ? 'text-slate-400' : 'text-rose-400 font-semibold'
          }`}
        >
          {active ? subtitle : 'OFF'}
        </span>
      </button>

      {/* SET Button with LED Ring */}
      <button
        type="button"
        onClick={onSetClick}
        aria-label={`Open ${title} settings`}
        className={`inline-flex items-center gap-1 text-[8.5px] sm:text-[9px] font-mono font-semibold text-slate-300 hover:text-white px-1 py-0.5 rounded hover:bg-white/5 cursor-pointer ${
          compact ? 'mb-0.5' : 'mb-1.5'
        }`}
      >
        <span>SET</span>
        <span
          className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border-2 flex items-center justify-center"
          style={{ borderColor: accentColor }}
        >
          <span
            className="w-1 h-1 rounded-full"
            style={{ backgroundColor: active ? accentColor : '#475569' }}
          />
        </span>
      </button>

      {/* Middle Fader + Left Segmented LED Meter + Right Scale Ticks */}
      <div
        className={`flex items-stretch justify-center gap-1 sm:gap-1.5 w-full flex-1 px-0.5 ${
          compact ? 'min-h-[104px] py-0.5' : 'min-h-[112px] lg:min-h-[210px] py-1'
        }`}
      >
        {/* Segmented LED level column */}
        <div className="flex flex-col justify-between py-0.5 w-1.5 sm:w-2 lg:w-2.5 shrink-0" aria-hidden="true">
          {Array.from({ length: segments }).map((_, idx) => {
            const segFromBottom = segments - 1 - idx;
            const lit = segFromBottom < activeSegments;
            let color = '#121820';
            if (lit) {
              color =
                segFromBottom >= Math.floor(segments * 0.82)
                  ? '#ef4444'
                  : segFromBottom >= Math.floor(segments * 0.6)
                    ? '#f59e0b'
                    : '#22c55e';
            }
            return (
              <span
                key={idx}
                className="console-vu-seg w-full h-[3.5px] lg:h-[5px] rounded-[1px]"
                style={{
                  backgroundColor: color,
                  boxShadow: lit ? `0 0 4px ${color}99` : 'inset 0 1px 0 rgba(0,0,0,0.6)',
                }}
              />
            );
          })}
        </div>

        {/* Interactive Fader Slot */}
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`relative flex-1 flex items-center justify-center touch-none ${
            locked ? 'cursor-not-allowed' : 'cursor-ns-resize'
          }`}
        >
          {/* Recessed vertical slot */}
          <div className="w-[3px] lg:w-[4px] h-full rounded-full bg-[#06080b] border border-[#2d3644] shadow-inner" />

          {/* Reference lines if present (e.g. MAIN strip orange/red lines) */}
          {highlightThreshold !== undefined && (
            <>
              <span
                className="absolute left-0 right-0 h-[1.5px] bg-amber-500/80 pointer-events-none"
                style={{ bottom: `${highlightThreshold * 100}%` }}
              />
              <span
                className="absolute left-0 right-0 h-[1.5px] bg-rose-500/80 pointer-events-none"
                style={{ bottom: '78%' }}
              />
            </>
          )}

          {/* Accessible range input overlaid transparently for keyboard & Playwright */}
          <input
            type="range"
            aria-label={`${title} fader`}
            min={min}
            max={max}
            step={step}
            disabled={locked}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="eq-slider-vertical absolute inset-0 w-full h-full opacity-0 cursor-inherit z-20"
          />

          {/* Metallic Hardware Fader Cap */}
          <div
            aria-hidden="true"
            className="fader-cap-hardware pointer-events-none absolute left-1/2 -translate-x-1/2 w-[22px] sm:w-[25px] lg:w-[30px] h-[16px] lg:h-[22px] rounded-[3px] border border-[#0e131a] z-10 flex items-center justify-center"
            style={{
              bottom: `calc(${norm * 100}% - ${compact ? 8 : 10}px)`,
            }}
          >
            <span className="w-full h-[1.5px] lg:h-[2px] bg-white/90" />
            <span
              className="absolute -right-0.5 lg:-right-1 w-1 h-[2px]"
              style={{ backgroundColor: '#f59e0b' }}
            />
          </div>
        </div>

        {/* Right Scale Ticks */}
        <div className="flex flex-col justify-between py-1 w-1 lg:w-1.5 shrink-0" aria-hidden="true">
          {Array.from({ length: 11 }).map((_, i) => (
            <span
              key={i}
              className={`h-[1px] self-end ${
                i === 5 ? 'w-1.5 bg-amber-400/70' : 'w-1 bg-slate-500/60'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Digital Readout Box */}
      <div className="w-full mt-1 px-0.5 py-0.5 lg:py-1 rounded bg-[#070a0f] border border-[#283240] text-center font-mono text-[8.5px] sm:text-[9px] lg:text-[11px] tracking-tight font-semibold tabular-nums text-slate-100 shadow-inner whitespace-nowrap truncate">
        {displayValue}
      </div>
    </div>
  );
};
