"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { actionClass } from "./action-class";
import { viewUrl, type ViewId } from "./industry-view-url";
import type { IndustryPools as Pools } from "@/lib/baskets/pools";

// An industry page's Stock heatmap and Industry pools: two buttons in the page's first row, each
// opening its view full screen (?view=heatmap|pools&sector=<slug>, so a link opens it and Back
// closes it). The header's picker switches to another industry in place; its data comes from
// /api/industry/<slug> (built on the server, like the page's own).
//
// The heatmap: every listed stock on the industry's map, grouped by the layer it plays in, coloured
// by its own price change over the period picked. It reads the industry basket's own backtest (the
// same request and cache the basket page uses), so a tile here and the stock's line there agree.

// The full-screen views (heatmap, pools, Pro tables and the industry picker) are their own chunk,
// fetched when one is opened: a page whose views are never opened doesn't download them.

export type HeatStock = { ticker: string; name: string; layer: string; mcapCr: number | null };
/** What the two views show for one industry (src/lib/baskets/industry-views.ts builds it). */
export type IndustryViewData = { slug: string; name: string; stocks: HeatStock[]; pools: Pools | null; basketHref: string | null };
/** One row of the picker: which of the two views the industry has. */
export type IndustryViewOption = { slug: string; name: string; group: "industry" | "policy" | "index"; heat: boolean; pools: boolean; pro: boolean };

// Until its chunk arrives, the view is a blank screen of its own colour, so the tap shows at once.
const FullView = dynamic(() => import("./IndustryFullView").then((m) => m.FullView), {
  ssr: false,
  loading: () => (
    <div role="status" className="fixed inset-0 z-[150] flex items-center justify-center bg-bg text-sm text-ink-soft">
      Loading&hellip;
    </div>
  ),
});

/**
 * The page's first row of buttons: `lead` (the map), then the Stock heatmap and Industry pools
 * buttons, then `children`. Phones get one row of short labels that scrolls sideways, without the
 * panel around it; from desktop width the row sits on one line.
 */
export function IndustryActions({ lead, children, data, options }: { lead: ReactNode; children: ReactNode; data: IndustryViewData; options: IndustryViewOption[] }) {
  // The entry marks itself, so closing steps back rather than stacking history.
  const open = (v: ViewId) => window.history.pushState({ nrView: true }, "", viewUrl(v, data.slug));
  return (
    <section className="flex flex-col gap-3 sm:rounded-2xl sm:border sm:border-line sm:bg-panel-2 sm:p-4 lg:p-5">
      <div className="scrollbar-none -mx-5 flex gap-1.5 overflow-x-auto px-5 max-sm:*:flex-none sm:mx-0 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:px-0 xl:flex-nowrap">
        {lead}
        {data.stocks.length > 0 && (
          <button type="button" aria-haspopup="dialog" onClick={() => open("heatmap")} className={actionClass(false)}>
            <span className="sm:hidden">Heatmap</span>
            <span className="hidden sm:inline">Stock heatmap</span>
          </button>
        )}
        {/* The page's own button is tablet and desktop only (the phone row stays at its few
            buttons); the full-screen view itself works on phones too (the landing page links to it). */}
        {data.pools && (
          <button type="button" aria-haspopup="dialog" onClick={() => open("pools")} className={actionClass(false) + " max-sm:hidden"}>
            Industry pools
          </button>
        )}
        {options.find((o) => o.slug === data.slug)?.pro && (
          <button type="button" aria-haspopup="dialog" onClick={() => open("pro")} className={actionClass(false) + " max-sm:hidden"}>
            Pro tables
          </button>
        )}
        {children}
      </div>
      {/* Reads ?view= (useSearchParams), so it needs its own boundary on this static page. */}
      <Suspense fallback={null}>
        <IndustryFullView data={data} options={options} />
      </Suspense>
    </section>
  );
}

const noopSubscribe = () => () => {};

function IndustryFullView({ data: own, options }: { data: IndustryViewData; options: IndustryViewOption[] }) {
  const params = useSearchParams();
  const asked = params.get("view");
  const view: ViewId | null = asked === "heatmap" || asked === "pools" || asked === "pro" ? asked : null;
  const has = (slug: string, v: ViewId) => slug === own.slug ? (v === "heatmap" ? own.stocks.length > 0 : v === "pools" ? !!own.pools : !!options.find((o) => o.slug === slug && o.pro)) : !!options.find((o) => o.slug === slug && (v === "heatmap" ? o.heat : v === "pools" ? o.pools : o.pro));
  // An unknown or view-less sector in the link falls back to the page's own industry.
  const wanted = params.get("sector") ?? own.slug;
  const slug = view && has(wanted, view) ? wanted : own.slug;
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const shown = view && has(slug, view) ? view : null;
  // ?pick=1 (the landing page's links) opens the picker on arrival; the view reads it once, on opening.
  const pickOnArrival = params.get("pick") === "1";
  // ?layer=<zone id> (the 3D map's Compare companies): Pro tables of that one layer.
  const layer = shown === "pro" ? params.get("layer") : null;
  if (!shown || !mounted) return null;
  return createPortal(<FullView view={shown} slug={slug} own={own} layer={layer} pickOnArrival={pickOnArrival} canPro={has(slug, "pro")} options={options.filter((o) => (shown === "heatmap" ? o.heat : shown === "pools" ? o.pools : o.pro))} />, document.body);
}
