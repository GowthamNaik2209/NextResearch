"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

// The cards of an Analysis list (industries and policies, reports, IPOs) either as the usual grid or,
// on the home page, as one sideways row: about three cards on a laptop, two on a tablet, one and a
// peek on a phone, so the list is a short preview there and the full grid is the Themes page.
// Swipe or scroll it sideways; from md up, Previous / Next buttons (and the arrow keys once the row
// has focus) move it a screen of cards at a time.
export function CardRow({ slider, label, grid, children }: { slider: boolean; label: string; grid: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    if (!slider) return;
    const el = row.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [slider, measure]);
  // A toggle (Industries, Policies, IPOs) changes the cards: measure the new row.
  useEffect(() => {
    if (slider) measure();
  }, [slider, measure, children]);

  if (!slider) return <div className={grid}>{children}</div>;

  const step = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.9, behavior: "smooth" });
  return (
    <div className="relative">
      {/* No buttons when every card already fits. */}
      <div className={"mb-2 hidden justify-end gap-2 " + (edge.start && edge.end ? "" : "md:flex")}>
        <ArrowButton dir={-1} disabled={edge.start} onClick={() => step(-1)} />
        <ArrowButton dir={1} disabled={edge.end} onClick={() => step(1)} />
      </div>
      <div
        ref={row}
        role="region"
        aria-label={label}
        tabIndex={0}
        onScroll={measure}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            step(e.key === "ArrowRight" ? 1 : -1);
          }
        }}
        className={
          "-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain scroll-px-1 px-1 pt-1 pb-3 outline-none [scrollbar-width:thin] focus-visible:ring-2 focus-visible:ring-accent/50 " +
          // Card widths: one and a peek on phones, then 2, 3 and 4 across, the gaps (1rem) shared out.
          "[&>*]:w-[85%] [&>*]:flex-none [&>*]:snap-start sm:[&>*]:w-[calc((100%-1rem)/2)] lg:[&>*]:w-[calc((100%-2rem)/3)] 2xl:[&>*]:w-[calc((100%-3rem)/4)]"
        }
      >
        {children}
      </div>
    </div>
  );
}

function ArrowButton({ dir, disabled, onClick }: { dir: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === 1 ? "Next cards" : "Previous cards"}
      className="tap-target flex h-9 w-9 items-center justify-center rounded-full border border-btn bg-panel text-ink transition hover:bg-accent/10 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-panel"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={dir === 1 ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
      </svg>
    </button>
  );
}
