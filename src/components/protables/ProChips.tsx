"use client";

import { useEffect, useRef, useState } from "react";
import { PRO_METRIC_BY_ID } from "@/lib/protables/catalogue";
import { dropIndex, dropSpot, moveChip, toggleChip, type ChipRect, type ProPref } from "@/lib/protables/state";

// Pro tables: the picked metrics as chips, in column order. Tapping a chip (or its ✕ / +) hides or
// shows its column and keeps the chip; dragging a chip onto another moves its column there. The drag
// uses pointer events. With a mouse it starts once the pointer moves a few pixels while held. With a
// finger (iPad) it starts after a short hold, or a sideways move while held: an up-or-down swipe that
// begins on a chip still scrolls the page (touch-action pan-y), and a quick tap still toggles. Once a
// touch drag has started, the page is kept from scrolling under it. The dragged chip follows the pointer,
// and it lands in front of or behind the chip nearest where it is let go (a gap between chips or just
// past a line's end counts; an accent bar shows the side); let go far from every chip and nothing moves.

const MOUSE_PX = 6;
const TOUCH_PX = 8;
const HOLD_MS = 250;

type Spot = { i: number; after: boolean };
type Press = { i: number; x: number; y: number; touch: boolean; el: HTMLElement; pointer: number; dragging: boolean; hold?: ReturnType<typeof setTimeout> };

export function ProChips({ pref, onChange }: { pref: ProPref; onChange: (p: ProPref) => void }) {
  const [drag, setDrag] = useState<{ from: number; over: Spot | null; dx: number; dy: number } | null>(null);
  const press = useRef<Press | null>(null);
  // A drag ends with a click on the chip it started on: that click must not also toggle the chip.
  const swallowClick = useRef(false);
  const row = useRef<HTMLDivElement>(null);

  // React's touch handlers are passive, so the scroll block during a touch drag is a native listener.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const block = (e: TouchEvent) => {
      if (press.current?.dragging && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", block, { passive: false });
    return () => {
      el.removeEventListener("touchmove", block);
      clearTimeout(press.current?.hold);
    };
  }, []);

  const overSpot = (x: number, y: number, from: number): Spot | null => {
    const rects: ChipRect[] = [];
    for (const el of row.current?.querySelectorAll<HTMLElement>("[data-chip]") ?? []) {
      const i = Number(el.dataset.chip);
      if (!Number.isInteger(i)) continue;
      // The dragged chip has moved with the pointer: measure it where it sits in the row.
      const r = el.getBoundingClientRect();
      const t = i === from && drag ? { x: drag.dx, y: drag.dy } : { x: 0, y: 0 };
      rects.push({ i, left: r.left - t.x, right: r.right - t.x, top: r.top - t.y, bottom: r.bottom - t.y });
    }
    const spot = dropSpot(rects, x, y);
    // Let go where it already is: no move, so no marker either.
    return spot && dropIndex(from, spot) !== from ? spot : null;
  };
  const end = () => {
    clearTimeout(press.current?.hold);
    press.current = null;
    setDrag(null);
  };
  const startDrag = (p: Press) => {
    clearTimeout(p.hold);
    p.dragging = true;
    try {
      p.el.setPointerCapture(p.pointer);
    } catch {}
    setDrag({ from: p.i, over: null, dx: 0, dy: 0 });
  };

  return (
    <div ref={row} role="group" className="flex flex-wrap gap-1.5 pointer-coarse:gap-2" aria-label="Picked metrics, in column order">
      {pref.chips.map((c, i) => {
        const m = PRO_METRIC_BY_ID.get(c.id);
        if (!m) return null;
        const filter = !!m.pass;
        const toggle = () => onChange(toggleChip(pref, c.id));
        return (
          <span
            key={c.id}
            data-chip={i}
            style={drag?.from === i ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined}
            className={
              "inline-flex min-h-8 items-center gap-0.5 whitespace-nowrap rounded-sm border border-btn py-0 pl-2.5 pr-0.5 text-[13px] pointer-coarse:min-h-10 " +
              (drag?.from === i ? "relative z-10 " : "transition-colors ") +
              (c.on ? "bg-panel font-semibold text-ink " : "border-dashed bg-bg font-normal text-ink-soft ") +
              (drag?.over?.i === i ? (drag.over.after ? "shadow-[5px_0_0_var(--accent)] " : "shadow-[-5px_0_0_var(--accent)] ") : "") +
              (drag?.from === i ? "opacity-80" : "")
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
                clearTimeout(press.current?.hold);
                const p: Press = { i, x: e.clientX, y: e.clientY, touch: e.pointerType === "touch", el: e.currentTarget, pointer: e.pointerId, dragging: false };
                if (p.touch) p.hold = setTimeout(() => press.current === p && startDrag(p), HOLD_MS);
                press.current = p;
              }}
              onPointerMove={(e) => {
                const p = press.current;
                if (!p) return;
                if (!p.dragging) {
                  const dx = Math.abs(e.clientX - p.x);
                  const dy = Math.abs(e.clientY - p.y);
                  if (p.touch) {
                    // Up or down first: a scroll, which the browser takes; no drag from this touch.
                    if (dy > TOUCH_PX && dy >= dx) return end();
                    if (dx <= TOUCH_PX) return;
                  } else if (Math.hypot(dx, dy) < MOUSE_PX) return;
                  startDrag(p);
                }
                const over = overSpot(e.clientX, e.clientY, p.i);
                setDrag({ from: p.i, over, dx: e.clientX - p.x, dy: e.clientY - p.y });
              }}
              onPointerUp={(e) => {
                const p = press.current;
                if (p?.dragging) {
                  swallowClick.current = true;
                  const spot = overSpot(e.clientX, e.clientY, p.i);
                  if (spot) onChange(moveChip(pref, p.i, dropIndex(p.i, spot)));
                }
                end();
              }}
              onContextMenu={(e) => {
                // A held finger can open the long-press menu; not while it is dragging a chip.
                if (press.current?.dragging) e.preventDefault();
              }}
              onPointerCancel={end}
              onKeyDown={() => {
                swallowClick.current = false;
              }}
              title={c.on ? "Shown: tap to hide this column, or drag to move it" : "Hidden: tap to show again"}
              className="inline-flex min-h-8 cursor-grab touch-pan-y select-none items-center gap-1 [-webkit-touch-callout:none] active:cursor-grabbing pointer-coarse:min-h-10"
            >
              {filter && (
                <span aria-hidden className={"text-[13px] " + (c.on ? "text-accent" : "")}>
                  ⏷
                </span>
              )}
              <span aria-hidden className={"text-[13px] " + (c.on ? "text-accent" : "")}>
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
              className="flex size-7 items-center justify-center rounded-sm text-[13px] leading-none text-ink-soft hover:bg-accent/15 hover:text-ink pointer-coarse:size-9"
            >
              {c.on ? "✕" : "+"}
            </button>
          </span>
        );
      })}
    </div>
  );
}
