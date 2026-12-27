"use client";

import { useCallback, useState } from "react";
import { LazyResearchDeck, intentProps, prefetchReport } from "./LazyDecks";
import { DECK_SLIDE_COUNT } from "./deck-outline";

// A button that opens a sector's research deck in the slide pop-up. The deck loads when the
// button is hovered or pressed (/docs/deck/<slug>), so the page doesn't carry it.
export function OpenReportButton({ slug, className = "", children }: { slug: string; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} {...intentProps(() => prefetchReport(slug))} aria-haspopup="dialog" className={className}>
        {children}
      </button>
      {open && <LazyResearchDeck slug={slug} onClose={close} />}
    </>
  );
}

/**
 * The deck as a report cover: its title, subtitle, month and stance on a deep green sheet with two
 * sheets showing behind it. Pressing it opens the same deck as OpenReportButton.
 */
export function ReportCover({ slug, kind, title, subtitle, asOf, stance }: { slug: string; kind: "industry" | "policy"; title: string; subtitle: string; asOf: string; stance: string }) {
  return (
    // The sheets behind are drawn here, outside the green sheet, so they take the page's own greys.
    <div className="mr-3.5 mb-3.5 shadow-[7px_7px_0_var(--panel-2),14px_14px_0_var(--panel)] transition-transform duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-x-0 motion-reduce:hover:translate-y-0">
      <OpenReportButton slug={slug} className="on-deep flex aspect-[16/10] w-full flex-col gap-2.5 p-6 text-left sm:p-7">
        <span className="flex justify-between gap-3 text-[13px] text-ink-soft">
          <span>
            NextResearch {kind} report · {asOf}
          </span>
          <span className="num flex-none">{DECK_SLIDE_COUNT} slides</span>
        </span>
        <span className="mt-auto pt-4 font-display text-[26px] leading-[1.08] font-semibold tracking-tight sm:text-[32px]">{title}</span>
        <span className="text-[15px] leading-snug text-ink-soft sm:text-base">{subtitle}</span>
        <span className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-3 text-[15px]">
          <span className="font-semibold text-accent">{stance}</span>
          <span className="font-semibold underline decoration-1 underline-offset-4">Open the report</span>
        </span>
      </OpenReportButton>
    </div>
  );
}
