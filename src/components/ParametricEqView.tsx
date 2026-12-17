import React, { useMemo, useRef, useState } from 'react';
import { computeParametricCurve, DEFAULT_PARAMETRIC_POINTS, generateLogFrequencyGrid } from '../dsp/eqMath';
import type { EnhancementSettings, ParametricFilterType, ParametricPoint } from '../dsp/types';
import { RotaryKnob } from './RotaryKnob';

interface ParametricEqViewProps {
  enhancements: EnhancementSettings;
  eqEnabled: boolean;
  onUpdate: (patch: Partial<EnhancementSettings>) => void;
}

const TYPE_CYCLE: ParametricFilterType[] = ['lowshelf', 'peaking', 'highshelf'];
const TYPE_LABELS: Record<ParametricFilterType, string> = {
  lowshelf: 'LO SHELF',
  peaking: 'PEAKING',
  highshelf: 'HI SHELF',
};

export const ParametricEqView: React.FC<ParametricEqViewProps> = ({
  enhancements,
  onUpdate,
}) => {
  const points = enhancements.parametricPoints?.length
    ? enhancements.parametricPoints
    : DEFAULT_PARAMETRIC_POINTS;

  const [selectedId, setSelectedId] = useState<number>(points[0]?.id ?? 1);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const selectedPoint = points.find((p) => p.id === selectedId) ?? points[0];

  const updatePoint = (id: number, patch: Partial<ParametricPoint>) => {
    const next = points.map((p) => (p.id === id ? { ...p, ...patch } : p));
    const p2 = next[1] ?? next[0];
    const p3 = next[2] ?? next[0];
    const p5 = next[next.length - 1] ?? next[0];
    onUpdate({
      parametricPoints: next,
      lowMidFreq: p2.frequency,
      lowMidDb: p2.gainDb,
      lowMidQ: p2.q,
      midrangeFreq: p3.frequency,
      midrangeDb: p3.gainDb,
      midrangeQ: p3.q,
      airFreq: p5.frequency,
      airDb: p5.gainDb,
    });
  };

  const gridFreqs = useMemo(() => generateLogFrequencyGrid(140, 20, 20000), []);
  const curveDb = useMemo(
    () => computeParametricCurve(points, enhancements.parametricSendPercent ?? 100, gridFreqs),
    [points, enhancements.parametricSendPercent, gridFreqs]
  );

  const W = 720;
  const H = 260;
  const padX = 28;
  const padY = 18;
  const plotW = W - padX * 2;
  const plotH = H - padY * 2;

  const freqToX = (hz: number) => {
    const t = (Math.log10(Math.max(20, Math.min(20000, hz))) - Math.log10(20)) / (Math.log10(20000) - Math.log10(20));
    return padX + t * plotW;
  };
  const xToFreq = (x: number) => {
    const t = Math.max(0, Math.min(1, (x - padX) / plotW));
    const hz = Math.pow(10, Math.log10(20) + t * (Math.log10(20000) - Math.log10(20)));
    return Math.round(hz >= 1000 ? Math.round(hz / 10) * 10 : hz);
  };
  const dbToY = (db: number) => {
    const t = (20 - Math.max(-20, Math.min(20, db))) / 40;
    return padY + t * plotH;
  };
  const yToDb = (y: number) => {
    const t = Math.max(0, Math.min(1, (y - padY) / plotH));
    return Number((20 - t * 40).toFixed(1));
  };

  const curvePath = gridFreqs
    .map((f, i) => `${i === 0 ? 'M' : 'L'} ${freqToX(f).toFixed(1)} ${dbToY(curveDb[i]).toFixed(1)}`)
    .join(' ');

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingId === null || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    updatePoint(draggingId, { frequency: xToFreq(x), gainDb: yToDb(y) });
  };

  const handleAddPoint = () => {
    if (points.length >= 8) return;
    const nextId = Math.max(...points.map((p) => p.id), 0) + 1;
    const newPt: ParametricPoint = { id: nextId, frequency: 1600, gainDb: 0, q: 1.2, type: 'peaking', enabled: true };
    onUpdate({ parametricPoints: [...points, newPt] });
    setSelectedId(nextId);
  };

  const handleRemovePoint = () => {
    if (points.length <= 1 || !selectedPoint) return;
    const filtered = points.filter((p) => p.id !== selectedPoint.id);
    onUpdate({ parametricPoints: filtered });
    setSelectedId(filtered[0].id);
  };

  return (
    <section aria-label="Parametric Equalizer" className="w-full flex-1 min-h-0 flex flex-col gap-1.5">
      {/* Top PAR Bar matching Screenshot 3 */}
      <div className="console-scroll flex items-center gap-1.5 overflow-x-auto shrink-0">
        <button
          type="button"
          onClick={() => onUpdate({ paramEnabled: !enhancements.paramEnabled })}
          className={`flex-1 min-w-[145px] h-8 px-2.5 rounded-md border text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer ${
            enhancements.paramEnabled
              ? 'bg-[#153a40] border-[#2dd4bf] text-teal-100'
              : 'bg-[#161c26] border-[#2d3847] text-slate-400'
          }`}
        >
          PARAM {points.length} · SEND {Math.round(enhancements.parametricSendPercent ?? 100)}%
        </button>

        <button
          type="button"
          onClick={() => {
            const idx = points.findIndex((p) => p.id === selectedPoint.id);
            setSelectedId(points[(idx + 1) % points.length].id);
          }}
          className="flex-1 min-w-[92px] h-8 px-2.5 rounded-md border border-[#2d3847] bg-[#161c26] text-[11px] font-mono font-bold text-slate-100 hover:bg-[#1e2634] cursor-pointer whitespace-nowrap"
        >
          ▸ Point {selectedPoint.id}
        </button>

        <button
          type="button"
          onClick={() => {
            const nextType = TYPE_CYCLE[(TYPE_CYCLE.indexOf(selectedPoint.type) + 1) % TYPE_CYCLE.length];
            updatePoint(selectedPoint.id, { type: nextType });
          }}
          className="flex-1 min-w-[100px] h-8 px-2.5 rounded-md border border-[#2d3847] bg-[#161c26] text-[11px] font-mono font-bold text-slate-100 hover:bg-[#1e2634] cursor-pointer whitespace-nowrap"
        >
          ▸ {TYPE_LABELS[selectedPoint.type]}
        </button>

        <button
          type="button"
          onClick={handleAddPoint}
          className="flex-1 min-w-[78px] h-8 px-2 rounded-md border border-[#2d3847] bg-[#161c26] text-[11px] font-mono font-bold text-slate-200 hover:bg-[#1e2634] cursor-pointer whitespace-nowrap"
        >
          + Point
        </button>

        <button
          type="button"
          onClick={handleRemovePoint}
          className="flex-1 min-w-[78px] h-8 px-2 rounded-md border border-[#2d3847] bg-[#161c26] text-[11px] font-mono font-bold text-slate-200 hover:bg-[#1e2634] cursor-pointer whitespace-nowrap"
        >
          - Point
        </button>

        <button
          type="button"
          onClick={() => onUpdate({ parametricPoints: DEFAULT_PARAMETRIC_POINTS.map((p) => ({ ...p })), paramEnabled: true })}
          className="flex-1 min-w-[74px] h-8 px-2 rounded-md border border-[#2d3847] bg-[#161c26] text-[11px] font-mono font-bold text-slate-200 hover:bg-[#1e2634] cursor-pointer whitespace-nowrap"
        >
          Reset
        </button>
      </div>

      {/* Main Split: Interactive Parametric Graph (Left) + 3 Rotary Knob Cards (Right) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-7 md:col-span-8 rounded-lg border border-[#2c3847] bg-[#0a0f16] p-2 flex flex-col min-h-[160px]">
          <div className="text-[10px] font-mono font-bold text-amber-400 tracking-wider mb-0.5">
            EQ TARGET · {TYPE_LABELS[selectedPoint.type]} · dB
          </div>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="w-full flex-1 min-h-0 select-none touch-none"
            onPointerMove={handleSvgPointerMove}
            onPointerUp={() => setDraggingId(null)}
            onPointerLeave={() => setDraggingId(null)}
          >
            {/* Horizontal dB Grid Lines */}
            {[20, 10, 0, -10, -20].map((db) => {
              const y = dbToY(db);
              return (
                <g key={db}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={W - padX}
                    y2={y}
                    stroke={db === 0 ? '#334155' : '#16202c'}
                    strokeWidth={db === 0 ? 1.5 : 1}
                  />
                  <text x={padX - 6} y={y + 3} textAnchor="end" fill="#64748b" fontSize="10" fontFamily="monospace">
                    {db > 0 ? `+${db}` : db}
                  </text>
                </g>
              );
            })}

            {/* Vertical Frequency Grid Lines */}
            {[20, 100, 1000, 10000, 20000].map((hz) => {
              const x = freqToX(hz);
              const label = hz >= 1000 ? `${hz === 1000 ? '1.0k' : `${hz / 1000}k`}` : `${hz}`;
              return (
                <g key={hz}>
                  <line x1={x} y1={padY} x2={x} y2={H - padY} stroke="#16202c" strokeWidth={1} />
                  <text x={x} y={H - 3} textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">
                    {label}
                  </text>
                </g>
              );
            })}

            {/* Golden Curve */}
            <path
              d={curvePath}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={3}
              strokeLinecap="round"
              style={{ filter: 'drop-shadow(0 0 6px rgba(251, 191, 36, 0.5))' }}
            />

            {/* Draggable Point Nodes */}
            {points.map((pt) => {
              const cx = freqToX(pt.frequency);
              const cy = dbToY(pt.gainDb);
              const active = pt.id === selectedPoint.id;
              return (
                <g
                  key={pt.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select Point ${pt.id} (${pt.frequency} Hz)`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedId(pt.id);
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.target as Element).setPointerCapture?.(e.pointerId);
                    setSelectedId(pt.id);
                    setDraggingId(pt.id);
                  }}
                  className="cursor-grab active:cursor-grabbing outline-none"
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={active ? 15 : 12}
                    fill={active ? 'rgba(245, 158, 11, 0.32)' : 'rgba(148, 163, 184, 0.2)'}
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={9}
                    fill={active ? '#f59e0b' : '#475569'}
                    stroke={active ? '#fef3c7' : '#cbd5e1'}
                    strokeWidth={1.5}
                  />
                  <text
                    x={cx}
                    y={cy + 3.5}
                    textAnchor="middle"
                    fill="#0f172a"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {pt.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right 3 Hardware Rotary Knob Control Panels */}
        <div className="sm:col-span-5 md:col-span-4 flex flex-col gap-1 justify-between min-h-0">
          {/* FREQUENCY */}
          <div className="flex-1 min-h-0 rounded-lg border border-[#2c3847] bg-[#111722] px-2.5 py-1 flex items-center justify-between gap-1.5">
            <div className="flex flex-col items-center">
              <span className="text-[9px] font-mono font-bold text-slate-300 leading-none mb-0.5">FREQUENCY</span>
              <RotaryKnob
                value={selectedPoint.frequency}
                min={20}
                max={20000}
                step={selectedPoint.frequency < 500 ? 5 : 50}
                defaultValue={1000}
                size={42}
                color="#22d3ee"
                ariaLabel="Parametric Frequency Hz"
                onChange={(v) => updatePoint(selectedPoint.id, { frequency: Math.round(v) })}
              />
              <span className="text-[9px] font-mono font-semibold text-slate-200 leading-none">{selectedPoint.frequency} Hz</span>
            </div>
            <span className="text-[11px] font-mono font-bold text-cyan-400">Hz</span>
            <div className="flex-1 h-8 rounded bg-[#080b10] border border-[#243040] flex items-center justify-center text-xs font-mono font-bold text-cyan-300 tabular-nums">
              {selectedPoint.frequency}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Decrease parametric frequency"
                onClick={() => updatePoint(selectedPoint.id, { frequency: Math.max(20, Math.round(selectedPoint.frequency * 0.9)) })}
                className="w-7 h-8 rounded bg-[#18202c] border border-[#2e3a4b] text-slate-100 font-bold cursor-pointer hover:bg-[#232d3d]"
              >
                -
              </button>
              <button
                type="button"
                aria-label="Increase parametric frequency"
                onClick={() => updatePoint(selectedPoint.id, { frequency: Math.min(20000, Math.round(selectedPoint.frequency * 1.1)) })}
                className="w-7 h-8 rounded bg-[#18202c] border border-[#2e3a4b] text-slate-100 font-bold cursor-pointer hover:bg-[#232d3d]"
              >
                +
              </button>
            </div>
          </div>

          {/* GAIN */}
          <div className="flex-1 min-h-0 rounded-lg border border-[#2c3847] bg-[#111722] px-2.5 py-1 flex items-center justify-between gap-1.5">
            <div className="flex flex-col items-center">
              <span className="text-[9px] font-mono font-bold text-slate-300 leading-none mb-0.5">GAIN</span>
              <RotaryKnob
                value={selectedPoint.gainDb}
                min={-20}
                max={20}
                step={0.5}
                defaultValue={0}
                size={42}
                color="#f59e0b"
                ariaLabel="Parametric Gain dB"
                onChange={(v) => updatePoint(selectedPoint.id, { gainDb: Number(v.toFixed(1)) })}
              />
              <span className="text-[9px] font-mono font-semibold text-slate-200 leading-none">
                {selectedPoint.gainDb >= 0 ? `+${selectedPoint.gainDb.toFixed(1)}` : selectedPoint.gainDb.toFixed(1)} dB
              </span>
            </div>
            <span className="text-[11px] font-mono font-bold text-amber-400">dB</span>
            <div className="flex-1 h-8 rounded bg-[#080b10] border border-[#243040] flex items-center justify-center text-xs font-mono font-bold text-amber-300 tabular-nums">
              {selectedPoint.gainDb.toFixed(1)}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Decrease parametric gain"
                onClick={() => updatePoint(selectedPoint.id, { gainDb: Math.max(-20, Number((selectedPoint.gainDb - 0.5).toFixed(1))) })}
                className="w-7 h-8 rounded bg-[#18202c] border border-[#2e3a4b] text-slate-100 font-bold cursor-pointer hover:bg-[#232d3d]"
              >
                -
              </button>
              <button
                type="button"
                aria-label="Increase parametric gain"
                onClick={() => updatePoint(selectedPoint.id, { gainDb: Math.min(20, Number((selectedPoint.gainDb + 0.5).toFixed(1))) })}
                className="w-7 h-8 rounded bg-[#18202c] border border-[#2e3a4b] text-slate-100 font-bold cursor-pointer hover:bg-[#232d3d]"
              >
                +
              </button>
            </div>
          </div>

          {/* Q / WIDTH */}
          <div className="flex-1 min-h-0 rounded-lg border border-[#2c3847] bg-[#111722] px-2.5 py-1 flex items-center justify-between gap-1.5">
            <div className="flex flex-col items-center">
              <span className="text-[9px] font-mono font-bold text-slate-300 leading-none mb-0.5">Q / WIDTH</span>
              <RotaryKnob
                value={selectedPoint.q}
                min={0.3}
                max={10}
                step={0.1}
                defaultValue={1.0}
                size={42}
                color="#3b82f6"
                ariaLabel="Parametric Q Width"
                onChange={(v) => updatePoint(selectedPoint.id, { q: Number(v.toFixed(2)) })}
              />
              <span className="text-[9px] font-mono font-semibold text-slate-200 leading-none">Q {selectedPoint.q.toFixed(2)}</span>
            </div>
            <span className="text-[11px] font-mono font-bold text-blue-400">Q</span>
            <div className="flex-1 h-8 rounded bg-[#080b10] border border-[#243040] flex items-center justify-center text-xs font-mono font-bold text-blue-300 tabular-nums">
              {selectedPoint.q.toFixed(2)}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Decrease parametric Q"
                onClick={() => updatePoint(selectedPoint.id, { q: Math.max(0.3, Number((selectedPoint.q - 0.1).toFixed(2))) })}
                className="w-7 h-8 rounded bg-[#18202c] border border-[#2e3a4b] text-slate-100 font-bold cursor-pointer hover:bg-[#232d3d]"
              >
                -
              </button>
              <button
                type="button"
                aria-label="Increase parametric Q"
                onClick={() => updatePoint(selectedPoint.id, { q: Math.min(10, Number((selectedPoint.q + 0.1).toFixed(2))) })}
                className="w-7 h-8 rounded bg-[#18202c] border border-[#2e3a4b] text-slate-100 font-bold cursor-pointer hover:bg-[#232d3d]"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
