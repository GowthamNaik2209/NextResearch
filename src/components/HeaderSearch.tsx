"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { onAsk } from "./assistant/ask-bus";
import { HeroSearch } from "./HeroSearch";

// The header's search button: on phones, and from laptop width up beside the light/dark toggle.
// It opens the landing page's search (companies, industries, policies, IPOs) over the page, so search
// is one tap away on every page, not only in the home page's hero: the whole screen on phones, a
// panel near the top over a dimmed page from tablet width up. Closes on a pick, the close button,
// Escape (a first Escape only closes an open results list) or, from tablet up, a click outside the
// panel. Rendered on <body>: the header's backdrop blur would otherwise trap a fixed overlay inside
// the header's own box.
export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [openedAt, setOpenedAt] = useState(pathname);
  if (open && pathname !== openedAt) {
    // A result was picked: the page changed under the overlay.
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const button = opener.current;
    box.current?.querySelector("input")?.focus();
    const onKey = (e: KeyboardEvent) => {
      // HeroSearch handles (and marks) an Escape that closes its results list.
      if (e.key === "Escape" && !e.defaultPrevented) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const html = document.documentElement;
    html.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = "";
      // Back to the search button, if it is still on the page (no navigation happened).
      if (button?.isConnected) button.focus();
    };
  }, [open]);

  // A question sent from the box opens the answer panel in this overlay's place.
  useEffect(() => onAsk(() => setOpen(false)), []);

  // Hidden at md only (768-1023 px): there the section links fill the row and a signed-out header
  // (heart + Sign up + account) already uses the rest; the light/dark toggle is hidden there too.
  return (
    <div className="md:hidden lg:block">
      <button
        ref={opener}
        type="button"
        onClick={() => {
          setOpenedAt(pathname);
          setOpen(true);
        }}
        aria-label="Search"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="tap-target flex h-8 w-8 items-center justify-center rounded-full border border-btn bg-panel-2 text-ink-soft hover:border-accent hover:text-ink sm:h-9 sm:w-9"
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4-4" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex flex-col bg-bg sm:items-center sm:bg-black/40 sm:px-6 sm:pt-[12vh] sm:backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Search"
              className="flex min-h-0 flex-1 flex-col sm:w-full sm:max-w-2xl sm:flex-none sm:rounded-2xl sm:border sm:border-line sm:bg-bg sm:shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-5">
                <span className="font-display text-base font-bold text-ink">
                  Search
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="tap-target rounded-full border border-btn px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent/10"
                >
                  Close
                </button>
              </div>
              <div
                ref={box}
                // Any pick closes the overlay, including one that stays on this path (an IPO on /ipos).
                onClick={(e) => {
                  if ((e.target as Element).closest?.("a[href]"))
                    setOpen(false);
                }}
                // From tablet up the results list may hang below the panel, so no scroll box there.
                className="flex-1 overflow-y-auto px-4 pb-8 pt-4 sm:flex-none sm:overflow-visible sm:px-5 sm:pb-5 [&>div]:max-w-none"
              >
                <HeroSearch />
                <p className="mt-4 text-xs text-ink-soft">
                  Search covered companies, industries, policies and IPOs, or ask a question.
                </p>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
