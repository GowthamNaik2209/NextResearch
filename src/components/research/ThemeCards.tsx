"use client";

import Link from "next/link";
import { CardRow } from "./CardRow";
import { NA, croreShort } from "@/lib/format";
import type { SectorCategory } from "@/lib/sector-content/core";

// The Analysis "Deep dive" view: one card per industry or policy (it used to be the landing page's
// Themes grid). The card opens the industry's page; its Charts button opens the stock chart pop-up there.
export type SectorCard = {
  slug: string;
  icon: string;
  name: string;
  tagline: string;
  category?: SectorCategory;
  muted?: boolean;
  zones: number;
  companies: number;
  listed: number;
  medianPe: number | null;
  medianRoce: number | null;
  combinedRevenueCr: number | null;
};


/** The label over each card's name. */
const KIND: Record<SectorCategory, string> = { sector: "Industry", policy: "Policy", index: "Index" };

// Shown as the Revenue stat's tooltip: what the sum does and does not include (insights.ts).
const REVENUE_NOTE =
  "Combined latest-year revenue of listed companies with a medium or high exposure to this industry or policy (company-wide figures). Lenders, enablers and low-exposure names are left out.";

export function ThemeCards({
  sectors,
  filter,
  onCharts,
  slider = false,
}: {
  sectors: SectorCard[];
  filter: "all" | "sector" | "policy";
  onCharts: (slug: string) => void;
  /** One sideways row instead of the grid (the home page). */
  slider?: boolean;
}) {
  const live = sectors.filter((s) => !s.muted && (filter === "all" || (s.category ?? "sector") === filter));

  return (
    <CardRow slider={slider} label={filter === "policy" ? "Policies" : filter === "sector" ? "Industries" : "Industries and policies"} grid="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {live.map((s) => (
        // The whole card opens the industry's page (the title link stretches over it); the Charts
        // button sits above that overlay and opens the stock chart pop-up on this industry.
        <article key={s.slug} className="group relative flex flex-col gap-2.5 border border-line border-t-2 border-t-ink px-5 pt-3 pb-4 transition-colors hover:border-ink">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-semibold text-accent">{KIND[s.category ?? "sector"]}</span>
            <button
              type="button"
              onClick={() => onCharts(s.slug)}
              aria-label={`Stock charts: ${s.name}`}
              aria-haspopup="dialog"
              className="relative z-10 inline-flex min-h-10 items-center font-medium text-ink underline decoration-ink underline-offset-4 hover:text-accent hover:decoration-accent"
            >
              Charts
            </button>
          </div>
          {/* In the home slider, a fixed two-line title and three-line tagline: every card the same height. */}
          <h3 className={"font-display text-[1.375rem] font-semibold leading-[1.2] text-ink" + (slider ? " line-clamp-2 min-h-[2lh]" : "")}>
            <Link
              href={`/sector/${s.slug}`}
              // In the grid a one-line name still gives the link a 44px box (the card-wide overlay does the rest).
              className={"after:absolute after:inset-0 after:content-[''] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4" + (slider ? "" : " flex min-h-11 items-center")}
            >
              {s.name}
            </Link>
          </h3>
          <p className={"text-[15px] leading-normal text-ink-soft" + (slider ? " line-clamp-3 min-h-[3lh]" : "")}>{s.tagline}</p>
          <dl className="num mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3">
            {[
              ["Revenue", croreShort(s.combinedRevenueCr), REVENUE_NOTE],
              ["Median P/E", s.medianPe != null ? `${s.medianPe.toFixed(1)}x` : NA],
              ["Median ROCE", s.medianRoce != null ? `${s.medianRoce.toFixed(1)}%` : NA],
            ].map(([k, v, note]) => (
              <div key={k} title={note} className={note ? "relative z-10" : undefined}>
                <dt className="text-[13px] text-ink-soft">{k}</dt>
                <dd className="text-[15px] font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="num text-[13px] text-ink-soft">
            {/* `zones` counts the map's systems (zones), not its 3-5 peel-away layers. */}
            {s.zones} {s.category === "index" ? "industries" : "systems"} · {s.companies} companies · {s.listed} listed
          </p>
        </article>
      ))}
      {live.length === 0 && <p className="text-sm text-ink-soft">Nothing here yet. Check back soon.</p>}
    </CardRow>
  );
}
