"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ACCOUNT_MENU_EVENT } from "./KeyboardShortcuts";

type Item = { href: string; label: string; match: string[] };

/**
 * The header's "More": the sections that don't fit beside the others from tablet width up to where
 * the whole row fits (SectionTabs hides it from there). It carries the gold underline while one of its sections is
 * open. Closes on a pick, an outside tap, Escape or Tab out of it.
 */
export function NavMore({ items, className = "" }: { items: Item[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const on = (s: Item) => s.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));

  // ⌥P opens the account menu; the two dropdowns never show together.
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener(ACCOUNT_MENU_EVENT, close);
    return () => window.removeEventListener(ACCOUNT_MENU_EVENT, close);
  }, []);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className={`relative ${className}`}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        // The `tab` style reads aria-current for the gold underline.
        aria-current={items.some(on) ? "true" : undefined}
        onClick={() => setOpen((o) => !o)}
        className="tab cursor-pointer gap-1 text-[13px] font-semibold text-ink hover:text-accent lg:text-sm"
      >
        More
        <span aria-hidden className="text-[11px]">
          &#9662;
        </span>
      </button>
      {open && (
        <ul className="absolute right-0 top-full z-50 mt-2 flex w-48 flex-col border border-btn bg-bg">
          {items.map((s) => (
            <li key={s.href} className="border-b border-line last:border-b-0">
              <Link
                href={s.href}
                aria-current={on(s) ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={"flex min-h-11 items-center px-4 text-[15px] text-ink hover:bg-panel " + (on(s) ? "font-semibold shadow-[inset_3px_0_0_var(--gold)]" : "font-medium")}
              >
                {s.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
