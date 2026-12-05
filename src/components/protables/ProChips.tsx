"use client";

import { useRef, useState } from "react";
import { PRO_METRIC_BY_ID } from "@/lib/protables/catalogue";
import { moveChip, toggleChip, type ProPref } from "@/lib/protables/state";

// Pro tables: the picked metrics as chips, in column order. Tapping a chip (or its ✕ / +) hides or
// shows its column and keeps the chip; dragging a chip onto another moves its column there. The drag
// uses pointer events, so it works with a finger on an iPad as well as a mouse.

const DRAG_PX = 6;

export function ProChips({ pref, onChange }: { pref: ProPref; onChange: (p: ProPref) => void }) {
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const press = useRef<{ i: number; x: number; y: number; dragging: boolean } | null>(null);
  // A drag ends with a click on the chip it started on: that click must not also toggle the chip.
  const swallowClick = useRef(false);

  const overIndex = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-chip]");
    const i = el ? Number(el.dataset.chip) : NaN;
    return Number.isInteger(i) ? i : null;
  };
  const end = () => {
    press.current = null;
    setDrag(null);
  };

  return (
    <div role="group" className="flex flex-wrap gap-1.5" aria-label="Picked metrics, in column order">
      {pref.chips.map((c, i) => {
        const m = PRO_METRIC_BY_ID.get(c.id);
        if (!m) return null;
        const filter = !!m.pass;
        const toggle = () => onChange(toggleChip(pref, c.id));
        return (
          <span
            key={c.id}
            data-chip={i}
            className={
              "inline-flex min-h-7 items-center gap-0.5 whitespace-nowrap rounded-full border border-btn py-0 pl-2.5 pr-0.5 text-xs transition " +
              (c.on ? "bg-accent/15 font-semibold text-ink " : "border-dashed font-normal text-ink-soft ") +
              (drag && drag.over === i && drag.from !== i ? "outline-2 outline-accent " : "") +
              (drag?.from === i ? "opacity-60" : "")
            }
          >
            <button
              type="button"
              onClick={() => {
                if (swallowClick.current) {
                  swallowClick.current = false;
                  return;
                }
                toggle();
              }}
              onPointerDown={(e) => {
                swallowClick.current = false;
                if (e.button !== 0) return;
                press.current = { i, x: e.clientX, y: e.clientY, dragging: false };
              }}
              onPointerMove={(e) => {
                const p = press.current;
                if (!p) return;
                if (!p.dragging) {
                  if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_PX) return;
                  p.dragging = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                }
                const over = overIndex(e.clientX, e.clientY) ?? p.i;
                setDrag((d) => (d && d.from === p.i && d.over === over ? d : { from: p.i, over }));
              }}
              onPointerUp={(e) => {
                const p = press.current;
                if (p?.dragging) {
                  swallowClick.current = true;
                  const to = overIndex(e.clientX, e.clientY);
                  if (to != null && to !== p.i) onChange(moveChip(pref, p.i, to));
                }
                end();
              }}
              onPointerCancel={end}
              onKeyDown={() => {
                swallowClick.current = false;
              }}
              title={c.on ? "Shown: tap to hide this column, or drag to move it" : "Hidden: tap to show again"}
              className="inline-flex min-h-7 cursor-grab touch-none select-none items-center gap-1 active:cursor-grabbing"
            >
              {filter && (
                <span aria-hidden className={"text-[10px] " + (c.on ? "text-accent" : "")}>
                  ⏷
                </span>
              )}
              <span aria-hidden className={"text-[11px] " + (c.on ? "text-accent" : "")}>
                {c.on ? "✓" : "○"}
              </span>
              {m.label}
              <span className="sr-only">{c.on ? " (shown)" : " (hidden)"}</span>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={`${c.on ? "Hide" : "Show"} ${m.label}`}
              title={c.on ? "Hide this column (the chip stays)" : "Show it again"}
              className="flex size-6 items-center justify-center rounded-full text-[13px] leading-none text-ink-soft hover:bg-accent/20 hover:text-ink"
            >
              {c.on ? "✕" : "+"}
            </button>
          </span>
        );
      })}
    </div>
  );
}
