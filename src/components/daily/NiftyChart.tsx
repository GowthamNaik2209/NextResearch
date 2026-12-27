"use client";

import { useLayoutEffect, useRef, useState } from "react";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const tick = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
const fmt = (v: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(v);

/** Gridline step for a range: about three lines. */
function step(range: number): number {
  const raw = range / 3;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? 10 * p;
}

/**
 * The lead story's Nifty 50 line over the past month, drawn at the box's real pixel size (no stretched
 * text): a plain ink line, value gridlines labelled in the right margin, fewer date ticks below 520px,
 * and the last close labelled beside its point (red after a fall, green after a rise).
 */
export function NiftyChart({ points, label }: { points: { day: string; close: number }[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = points.length;
  let svg = null;
  if (size && size.w > 0 && n >= 2) {
    const { w: W, h: H } = size;
    const pad = { l: 2, r: 62, t: 14, b: 26 };
    const closes = points.map((p) => p.close);
    const lo0 = Math.min(...closes);
    const hi0 = Math.max(...closes);
    const s = step(Math.max(hi0 - lo0, 1));
    const lo = Math.floor((lo0 - s * 0.15) / s) * s;
    const hi = Math.ceil((hi0 + s * 0.15) / s) * s;
    const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (n - 1);
    const y = (v: number) => pad.t + ((hi - v) * (H - pad.t - pad.b)) / (hi - lo);
    const pts = points.map((p, i) => `${x(i).toFixed(1)},${y(p.close).toFixed(1)}`).join(" ");
    const grid: number[] = [];
    for (let g = lo + s; g < hi; g += s) grid.push(g);
    const every = W < 520 ? Math.ceil(n / 2) : Math.ceil(n / 5);
    const ticks = points.map((p, i) => ({ i, day: p.day })).filter(({ i }) => i % every === 0 && i <= n - 1 - Math.ceil(every / 2));
    const last = points[n - 1];
    const move = last.close - points[n - 2].close;
    const dot = move > 0 ? "var(--pos)" : move < 0 ? "var(--danger)" : "var(--ink)";
    const yLast = y(last.close);
    svg = (
      <svg width={W} height={H} className="num absolute inset-0 block" aria-hidden="true">
        {grid.map((g) => (
          <g key={g}>
            <line x1={pad.l} x2={W - pad.r} y1={y(g)} y2={y(g)} stroke="var(--line)" />
            {/* A gridline's value gives way to the last close's label when the two would touch. */}
            {Math.abs(y(g) - yLast) >= 16 && (
              <text x={W - pad.r + 8} y={y(g) + 4} fontSize={12} fill="var(--ink-soft)">
                {fmt(g)}
              </text>
            )}
          </g>
        ))}
        {ticks.map(({ i, day }) => (
          <text key={day} x={x(i)} y={H - 6} fontSize={12} fill="var(--ink-soft)" textAnchor={i === 0 ? "start" : "middle"}>
            {tick(day)}
          </text>
        ))}
        <polyline points={pts} fill="none" stroke="var(--ink)" strokeWidth={2} strokeLinejoin="round" />
        <circle cx={x(n - 1)} cy={yLast} r={4.5} fill={dot} />
        <text x={W - pad.r + 8} y={yLast + 4.5} fontSize={13} fontWeight={600} fill="var(--ink)">
          {fmt(last.close)}
        </text>
        <text x={x(n - 1)} y={H - 6} fontSize={12} fill="var(--ink-soft)" textAnchor="end">
          {tick(last.day)}
        </text>
      </svg>
    );
  }

  return (
    <div ref={box} role="img" aria-label={label} className="relative h-[190px] lg:h-[230px]">
      {svg}
    </div>
  );
}
