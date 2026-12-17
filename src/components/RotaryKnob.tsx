import React, { useRef, useState } from 'react';

interface RotaryKnobProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  size?: number;
  color?: string;
  label?: string;
  valueDisplay?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
  ariaLabel?: string;
}

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  value,
  min,
  max,
  step = 0.5,
  defaultValue = 0,
  size = 64,
  color = '#22d3ee',
  label,
  valueDisplay,
  disabled = false,
  onChange,
  ariaLabel,
}) => {
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ y: number; startVal: number } | null>(null);

  const clamped = Math.min(max, Math.max(min, value));
  const norm = max === min ? 0 : (clamped - min) / (max - min);
  // Map 0..1 -> -135 deg .. +135 deg (0 deg is top 12 o'clock)
  const angleDeg = -135 + norm * 270;

  const snapStep = (v: number) => {
    const clampedV = Math.min(max, Math.max(min, v));
    const rounded = Math.round(clampedV / step) * step;
    const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
    return Number(rounded.toFixed(decimals));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { y: e.clientY, startVal: clamped };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current || disabled) return;
    const dy = dragStartRef.current.y - e.clientY;
    const span = max - min;
    const delta = (dy / 130) * span;
    onChange(snapStep(dragStartRef.current.startVal + delta));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setDragging(false);
      dragStartRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    onChange(snapStep(clamped + dir * step * 2));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(snapStep(clamped + step));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(snapStep(clamped - step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(snapStep(defaultValue));
    }
  };

  const r = size * 0.43;
  const cx = size / 2;
  const cy = size / 2;
  const trackRadius = r;
  const startAngle = (-225 * Math.PI) / 180;
  const endAngle = (45 * Math.PI) / 180;
  const valAngle = ((-225 + norm * 270) * Math.PI) / 180;

  const arcPath = (a0: number, a1: number) => {
    const x0 = cx + trackRadius * Math.cos(a0);
    const y0 = cy + trackRadius * Math.sin(a0);
    const x1 = cx + trackRadius * Math.cos(a1);
    const y1 = cy + trackRadius * Math.sin(a1);
    const largeArc = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${trackRadius.toFixed(2)} ${trackRadius.toFixed(2)} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };

  const pointerRad = ((angleDeg - 90) * Math.PI) / 180;
  const innerR = size * 0.14;
  const outerR = size * 0.34;
  const px0 = cx + innerR * Math.cos(pointerRad);
  const py0 = cy + innerR * Math.sin(pointerRad);
  const px1 = cx + outerR * Math.cos(pointerRad);
  const py1 = cy + outerR * Math.sin(pointerRad);

  const gradId = `knob-cap-${size}-${color.replace('#', '')}`;

  return (
    <div className="flex flex-col items-center select-none">
      {label && (
        <span className="text-[9px] lg:text-[10px] font-mono font-bold tracking-wider text-slate-300 uppercase mb-0.5 text-center leading-tight">
          {label}
        </span>
      )}
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel ?? label ?? 'Rotary knob'}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => !disabled && onChange(snapStep(defaultValue))}
        onWheel={handleWheel}
        onKeyDown={handleKeyDown}
        style={{ width: size, height: size, touchAction: 'none' }}
        className={`relative flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-ns-resize'
        }`}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
          <defs>
            <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="48%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1e293b" />
            </radialGradient>
          </defs>
          {/* Dark recessed arc track */}
          <path
            d={arcPath(startAngle, endAngle)}
            fill="none"
            stroke="#0d1117"
            strokeWidth={Math.max(3, size * 0.065)}
            strokeLinecap="round"
          />
          {/* Colored active progress arc */}
          {norm > 0.005 && (
            <path
              d={arcPath(startAngle, valAngle)}
              fill="none"
              stroke={color}
              strokeWidth={Math.max(3, size * 0.065)}
              strokeLinecap="round"
              style={{ filter: `drop-shadow(0 0 4px ${color}aa)` }}
            />
          )}
          {/* Metallic spherical hardware cap */}
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.36}
            fill={`url(#${gradId})`}
            stroke="#0f172a"
            strokeWidth={1.5}
          />
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.345}
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth={0.8}
          />
          {/* Glowing indicator line */}
          <line
            x1={px0}
            y1={py0}
            x2={px1}
            y2={py1}
            stroke={color}
            strokeWidth={Math.max(2, size * 0.04)}
            strokeLinecap="round"
          />
        </svg>
      </div>
      {valueDisplay !== undefined && (
        <span className="mt-0.5 text-[10px] lg:text-[11px] font-mono font-semibold text-slate-200 tabular-nums leading-tight">
          {valueDisplay}
        </span>
      )}
    </div>
  );
};
