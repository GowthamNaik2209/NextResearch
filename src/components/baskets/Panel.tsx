import type { ReactNode } from "react";
import { InfoTip } from "@/components/InfoTip";

// The dense layout's building block on the basket pages: a ruled panel (an ink rule on top, hairlines
// between its rows, no box around it) with a header line holding a title and, on the right, its
// controls. Everything on the baskets and backtest pages sits in one of these so the pages read as
// one set of ruled tables.
export const RULED = "min-w-0 border-t border-ink bg-bg";
/** A card (a rule-based basket on /baskets): the same ink rule on top, boxed by hairlines. */
export const PANEL = "min-w-0 border border-line border-t-ink bg-bg";
// Titles wrap on a narrow phone rather than cut off ("Backtest analysis · 1Y · Equal, monthly · daily bars").
export const PANEL_TITLE = "min-w-0 text-balance break-words text-[13px] font-semibold leading-snug text-ink";
/** A row of key figures between two rules (an ink rule above, a hairline below), with no fill: add the
 * grid's column classes. */
export const FIGURE_STRIP = "grid gap-x-5 gap-y-3 border-t border-b border-line border-t-ink py-2.5 sm:gap-x-8";
/** A small set of options inside a panel header (Table / Breakdown, All / Your picks): the shared `seg`
 * boxes side by side. The chosen one is filled from its aria-pressed or aria-selected, so every option
 * must carry one of them. */
export const MINI_SEG = "inline-flex flex-none gap-1";
/** One option. Its look comes from the aria attribute, not the argument (kept for callers that pass it). */
export const miniSegBtn = (on?: boolean) => (on ? "seg" : "seg");

export function Panel({
  title,
  tools,
  label,
  className = "",
  bodyClassName = "",
  children,
  as: Tag = "section",
  heading: H = "h3",
  info,
  infoLabel,
  toolsInline = false,
}: {
  title?: ReactNode;
  /** Controls on the right of the header line. */
  tools?: ReactNode;
  /** Accessible name when the title isn't plain text. */
  label?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
  as?: "section" | "div";
  /** The title's heading level: h3 inside a page section, h2 when the panel is a section itself. */
  heading?: "h2" | "h3";
  /** A short explanation behind a small "i" beside the title. */
  info?: ReactNode;
  /** The "i" button's accessible name; defaults to "About <label or title>". */
  infoLabel?: string;
  /** Keep the tools beside the title on every width (the title wraps instead), so a narrow phone
   * doesn't give a small tool a header line of its own. */
  toolsInline?: boolean;
}) {
  return (
    <Tag aria-label={label ?? (typeof title === "string" ? title : undefined)} className={RULED + " " + className}>
      {(title || tools) && (
        <div className={"flex min-h-8 items-center justify-between gap-x-2 gap-y-1 border-b border-line px-3 py-1 " + (toolsInline ? "flex-nowrap" : "flex-wrap")}>
          {title ? (
            <div className={"flex min-w-0 items-center gap-1.5 " + (toolsInline ? "flex-1" : "")}>
              <H className={PANEL_TITLE}>{title}</H>
              {info && <InfoTip label={infoLabel ?? `About ${label ?? (typeof title === "string" ? title : "this panel")}`}>{info}</InfoTip>}
            </div>
          ) : (
            <span />
          )}
          {tools && <div className={"flex items-center gap-1.5 " + (toolsInline ? "flex-none" : "flex-wrap")}>{tools}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </Tag>
  );
}
