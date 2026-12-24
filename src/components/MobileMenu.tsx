"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navHue } from "@/lib/section-colour";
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
        className="tap-target flex h-8 w-8 items-center sm:h-9 sm:w-9 justify-center rounded-full border border-btn bg-panel-2 text-ink-soft hover:border-accent hover:text-ink"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      {open && (
        // Below sm the ☰ sits mid-header, so a 208px dropdown right-aligned to it ran off the left
        // edge at 360px: there it spans the screen with a 12px gutter instead.
        <div role="menu" className="absolute right-0 top-11 z-50 flex w-52 flex-col rounded-xl border border-line bg-panel p-1.5 shadow-xl max-sm:fixed max-sm:inset-x-3 max-sm:top-14 max-sm:w-auto">
          {(full ? sectionsFor(daily) : phoneMenuFor(daily)).map((s) => {
            const active = isSectionActive(s.match, pathname);
            return (
              <Link
                key={s.href}
                href={s.href}
                role="menuitem"
                data-hue={navHue(s.href)}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-ink ${active ? "bg-accent/15 ring-1 ring-accent/40" : "hover:bg-panel-2"}`}
              >
                {/* The phone tab bar calls Analysis "Themes"; the explorer's full list says the same. */}
                {full && s.href === "/docs" ? "Themes" : s.label}
                <span aria-hidden="true" className={"rounded-full bg-accent " + (active ? "h-2.5 w-2.5" : "h-1.5 w-1.5")} />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
