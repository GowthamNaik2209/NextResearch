"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

// A small "i" button that opens a short explanation on tap or click (title tooltips never show on
// a phone). The note is fixed-positioned under the button and kept 16px inside the screen; a tap
// outside, Escape, a second tap or scrolling the page closes it (so it never slides under the
// sticky header).
export function InfoTip({ label, children, wide = false }: { label: string; children: ReactNode; /** A longer note (a method explained): wider, and scrolls inside itself. */ wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; width: number; maxHeight: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const place = () => {
      const r = btn.current!.getBoundingClientRect();
      // Inside a stock pop-up (which clips what overflows it) the note stays within the card; elsewhere within the screen.
      const card = btn.current!.closest(".nr-pop-card")?.getBoundingClientRect();
      const [minX, maxX] = card ? [Math.max(0, card.left) + 12, Math.min(window.innerWidth, card.right) - 12] : [16, window.innerWidth - 16];
      const width = Math.min(wide ? 420 : 280, maxX - minX);
      const left = Math.max(minX, Math.min(r.left + r.width / 2 - width / 2, maxX - width));
      // Never past the bottom of the screen (or of the pop-up card): with little room below a button
      // near the bottom it opens upwards; a long note scrolls inside itself.
      const floor = (card ? Math.min(window.innerHeight, card.bottom) : window.innerHeight) - 12;
      const ceil = (card ? Math.max(0, card.top) : 0) + 12;
      const below = floor - r.bottom - 6;
      const above = r.top - 6 - ceil;
      setPos(
        below < 160 && above > below
          ? { bottom: window.innerHeight - r.top + 6, left, width, maxHeight: above }
          : { top: r.bottom + 6, left, width, maxHeight: Math.max(120, below) },
      );
    };
    place();
    // A scroll inside the note itself is fine; the page scrolling closes it.
    const onScroll = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, wide]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    // Capture phase on window, before a pop-up's own Escape handler (ModalShell): Esc closes just
    // this note, not the pop-up it sits in (as the watchlist sign-up prompt does).
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        className="tap-target inline-flex h-5 w-5 flex-none items-center justify-center rounded-full border border-btn font-serif text-[11px] font-bold italic leading-none text-ink-soft hover:border-accent hover:text-ink aria-expanded:border-accent aria-expanded:text-accent"
      >
        i
      </button>
      {open && pos && (
        <div
          ref={box}
          id={id}
          role="note"
          style={{ top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: pos.maxHeight }}
          className="fixed z-50 overflow-y-auto overscroll-contain rounded-md border border-line bg-panel p-3 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-ink shadow-lg"
        >
          {children}
        </div>
      )}
    </>
  );
}
