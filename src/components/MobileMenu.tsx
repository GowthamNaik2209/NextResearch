"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ACCOUNT_MENU_EVENT } from "./KeyboardShortcuts";
import { isSectionActive, phoneMenuFor, sectionsFor } from "./NavPill";

// Phone-only navigation: the header's text links are hidden below `md`. There the bottom tab bar
// (PhoneTabBar) holds the main places, so this hamburger lists only the sections without a tab
// (phoneMenuFor). The 3D explorer has no tab bar, so it passes `full` for every section.
// Closes on a pick, outside tap or Escape.

// `hideFrom` is the class that hides the menu once the page shows its own nav links: the site
// header shows them from md (768px); the explorer header never does, so it keeps the menu longer.
// `daily` is the Daily's switch (DAILY_ENABLED), read by the server page and passed down.
// The one-shot click swallower outlives the open state (closing the menu re-runs the effect), so it is module state.
let swallowing: { fn: (e: Event) => void; timer: number } | null = null;
function clear() {
  if (!swallowing) return;
  document.removeEventListener("click", swallowing.fn, true);
  window.clearTimeout(swallowing.timer);
  swallowing = null;
}

export function MobileMenu({ hideFrom = "md:hidden", daily, full = false }: { hideFrom?: string; daily: boolean; full?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);

  // ⌥P opens the account menu; close this one so the two dropdowns never overlap.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener(ACCOUNT_MENU_EVENT, close);
    return () => window.removeEventListener(ACCOUNT_MENU_EVENT, close);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      clear(); // a new gesture: an earlier tap that never produced a click must not eat this one
      const t = e.target as Node;
      if (!ref.current || ref.current.contains(t)) return;
      setOpen(false);
      // A tap on the page only closes the menu: the click that follows it (pointerdown, pointerup, click) is
      // swallowed once, so it never also opens what is underneath. The header's own buttons keep their click.
      if ((t as Element).closest?.("header")) return;
      const fn = (ev: Event) => {
        ev.preventDefault();
        ev.stopPropagation();
        clear();
      };
      document.addEventListener("click", fn, true);
      swallowing = { fn, timer: window.setTimeout(clear, 700) };
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${hideFrom}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Menu"
        aria-expanded={open}
        aria-haspopup="menu"
        className="tap-target flex h-9 w-9 flex-none items-center justify-center rounded-sm text-ink hover:bg-accent/10 sm:h-10 sm:w-10"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      {open && (
        // Below sm the ☰ sits mid-header, so a dropdown right-aligned to it ran off the left
        // edge at 360px: there it spans the screen with a 12px gutter, just under the header bar.
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 flex w-56 flex-col border border-btn bg-bg max-sm:fixed max-sm:inset-x-3 max-sm:top-[61px] max-sm:mt-0 max-sm:w-auto">
          {(full ? sectionsFor(daily) : phoneMenuFor(daily)).map((s) => {
            const active = isSectionActive(s.match, pathname);
            return (
              // A ruled list; the open section is bold with a gold line down its left edge.
              <Link
                key={s.href}
                href={s.href}
                role="menuitem"
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={"flex min-h-11 items-center border-b border-line px-4 text-[15px] text-ink last:border-b-0 hover:bg-panel " + (s.phone === false ? "max-sm:hidden " : "") + (active ? "font-semibold shadow-[inset_3px_0_0_var(--gold)]" : "font-medium")}
              >
                {s.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
