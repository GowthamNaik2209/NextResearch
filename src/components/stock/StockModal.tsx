"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SectorSupplier } from "@/lib/sector-content";
import type { StockApi, StockTab } from "./types";
import { freshQuote, mergeStats } from "./merge";
import { PriceTag } from "./PriceTag";
import { SummaryView } from "./SummaryView";
import { NewsView } from "./NewsView";
import { FundamentalsView } from "./FundamentalsView";
import { IntelligenceView } from "./IntelligenceView";
import { SaveToWatchlist } from "./SaveToWatchlist";
import { BackToChartButton, BacktestButton } from "./BacktestButtons";
import { onFullEntry, useFullView } from "./useFullView";
import { chainRows, homeChain, sectorOfPath } from "./chains";
import { SectionHead, ShareMarks } from "./parts";
import { track } from "@/lib/analytics";
import { popUpGone } from "@/components/assistant/ask-bus";

// lightweight-charts is only needed once someone opens the Chart tab.
const ChartView = dynamic(() => import("./ChartView").then((m) => m.ChartView), {
  ssr: false,
  loading: () => <p className="py-6 text-sm text-ink-soft">Loading chart…</p>,
});
// The full-screen Backtest view (basket panels and charts) loads only when it is opened.
const StockBacktest = dynamic(() => import("./StockBacktest").then((m) => m.StockBacktest), {
  ssr: false,
  loading: () => <p className="py-6 text-sm text-ink-soft">Loading past performance…</p>,
});

// `name`: what a screen reader hears for the tab (the Intel tab's full name).
const TABS: { id: StockTab; label: string; name?: string }[] = [
  { id: "summary", label: "Summary" },
  { id: "chart", label: "Chart" },
  { id: "news", label: "News" },
  { id: "fundamentals", label: "Fundamentals" },
  { id: "intelligence", label: "Intel Beta", name: "NextResearch Intel Beta" },
];

/**
 * Where the pop-up was opened from, when that is a list of companies (OpenStockCard): its place in
 * the list and the way to the company before and after it, without closing the pop-up.
 */
export type StockNav = {
  /** The sector page it was opened on, when the opener names one. */
  sector?: string;
  /** Place in the list, from 1. */
  index: number;
  total: number;
  onPrev?: () => void;
  onNext?: () => void;
  /** The next company's record is on its way. */
  busy?: boolean;
};

type Props = {
  ticker: string;
  supplier: SectorSupplier;
  api: StockApi | null;
  apiLoading: boolean;
  initialTab: StockTab;
  onClose: () => void;
  nav?: StockNav;
};

const PAD = "px-4 sm:px-8";
const CHAINS_ID = "stock-chains";

// The stock pop-up: a white sheet over the dimmed page (the whole screen on a phone). The top row
// (where it was opened from, previous / next, Close) stays put; under it the name and price, the
// role strip, the text tabs (which stick while their view scrolls) and the open tab's view scroll
// together. Closes via Close, Esc, or a click on the backdrop.
export function StockModal({ ticker, supplier, api, apiLoading, initialTab, onClose, nav }: Props) {
  // Reopened on a full view's history entry (Forward, or a reload there): its Back lands on the chart.
  const [tab, setTab] = useState<StockTab>(() => (onFullEntry() ? "chart" : initialTab));
  const f = supplier.f;
  const stats = mergeStats(f, api);
  const quote = freshQuote(api?.quote);
  // Backtest & project (Chart tab) opens the full-screen view; its Back returns to the chart.
  const fv = useFullView(onClose, { restore: true });
  // Funnel: the pop-up opened, then each other tab looked at.
  useEffect(() => track("view_stock", { ticker }), [ticker]);
  useEffect(() => popUpGone, []);
  const full = fv.full && supplier.listed;
  const pathname = usePathname();
  const rows = chainRows(api?.footprint);
  const home = homeChain(rows, nav?.sector ?? sectorOfPath(pathname));
  const others = home && !home.isIndex ? rows.chains.length - 1 : 0;
  const scroller = useRef<HTMLDivElement>(null);
  const tabRow = useRef<HTMLDivElement>(null);

  const openTab = (id: StockTab) => {
    if (id !== tab) track("view_stock_tab", { ticker, tab: id });
    setTab(id);
  };
  // The open tab is kept in view in its own row (on a phone the row scrolls sideways).
  useEffect(() => {
    tabRow.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab]);
  // "N other supply chains" in the role strip: the Summary's table of them.
  const showChains = () => {
    setTab("summary");
    window.setTimeout(() => document.getElementById(CHAINS_ID)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  const homeHref = home ? `/sector/${home.row.slug}` : "";

  return (
    <ModalShell label={full ? `${supplier.name} past performance` : `${supplier.name} details`} onClose={fv.close} full={full}>
      {(closeRef) => (
      <>
        <div className={"flex flex-none items-center gap-2 border-b border-line bg-bg py-2 pl-4 pr-2 sm:gap-3 sm:pl-8 sm:pr-3"}>
          {full ? (
            <>
              <BackToChartButton onClick={fv.exit} />
              {/* A phone has little room beside Back and Close: the scrip is the title there, the name under it, cut to fit. */}
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-lg font-semibold leading-tight tracking-tight sm:text-xl">
                  <span className="num sm:hidden">{ticker}</span>
                  <span className="max-sm:hidden">{supplier.name}</span>
                </h2>
                <p className="truncate text-[13px] text-ink-soft sm:hidden">{supplier.name}</p>
              </div>
              <div className="max-sm:hidden">
                <PriceTag price={stats.price} quote={quote} size="sm" closeDay={stats.closeDay} close1d={stats.close1d} />
              </div>
              <SaveToWatchlist ticker={ticker} name={supplier.name} short className="btn-sm" />
            </>
          ) : (
            <>
              <p className="line-clamp-2 min-w-0 flex-1 text-sm leading-snug text-ink-soft sm:text-[15px]">
                {home ? (
                  <>
                    <Link
                      href={homeHref}
                      // Already on that page: the link closes the pop-up, as Close does.
                      onClick={(e) => {
                        if (pathname !== homeHref || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        e.preventDefault();
                        fv.close();
                      }}
                      className="font-medium text-ink underline underline-offset-2 hover:text-accent"
                    >
                      {home.row.name}
                    </Link>{" "}
                    &rsaquo; {home.row.steps.join(", ")}
                  </>
                ) : supplier.listed ? (
                  <span className="num">{ticker}</span>
                ) : (
                  "Unlisted company"
                )}
                {nav && nav.total > 1 && (
                  <span className="num whitespace-nowrap">
                    {" "}
                    &middot; {nav.index} of {nav.total} in this list
                  </span>
                )}
              </p>
              {nav && nav.total > 1 && (
                <>
                  <StepButton dir="prev" onClick={nav.onPrev} busy={nav.busy} />
                  <StepButton dir="next" onClick={nav.onNext} busy={nav.busy} />
                </>
              )}
            </>
          )}
          <CloseButton closeRef={closeRef} onClose={fv.close} label />
        </div>

        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {!full && (
            <header className={"flex flex-wrap justify-between gap-x-12 gap-y-5 pb-6 pt-6 sm:pt-7 " + PAD}>
              <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-2.5">
                {/* Long names wrap ("Samvardhana Motherson International"): never cut. */}
                <h2 className="break-words font-display text-[30px] font-semibold leading-[1.08] tracking-tight text-balance text-ink sm:text-[40px]">{supplier.name}</h2>
                <p className="text-sm text-ink-soft sm:text-[15px]">
                  {supplier.listed ? (
                    <>
                      <span className="num">{ticker}</span> &middot; {quote?.exchange ?? "NSE"} &middot; Listed
                    </>
                  ) : (
                    "Unlisted"
                  )}
                </p>
                <p className="max-w-[600px] text-base leading-normal text-pretty text-ink sm:text-lg">{supplier.role}</p>
              </div>
              <div className="flex min-w-0 flex-[0_1_300px] flex-col gap-4">
                {supplier.listed && <PriceTag price={stats.price} quote={quote} size="lg" closeDay={stats.closeDay} close1d={stats.close1d} />}
                <div className="flex flex-wrap gap-2.5">
                  <SaveToWatchlist ticker={ticker} name={supplier.name} />
                </div>
              </div>
            </header>
          )}

          {!full && supplier.listed && home && (
            <dl className={"flex flex-wrap gap-x-11 gap-y-3 bg-panel py-4 text-[15px] " + PAD}>
              <div className="min-w-0">
                <dt className="text-ink-soft">{home.fromHere ? (home.isIndex ? "Its group here" : "Where it earns here") : home.isIndex ? `In the ${home.row.name}` : `In ${home.row.name}`}</dt>
                <dd className="font-semibold text-ink">{home.row.steps.join(", ")}</dd>
              </div>
              {home.row.roles.length > 0 && (
                <div>
                  <dt className="text-ink-soft">Role</dt>
                  <dd className="font-semibold text-ink">{home.row.roles.join(", ")}</dd>
                </div>
              )}
              {home.row.strength && (
                <div>
                  <dt className="text-ink-soft">Share of its business</dt>
                  <dd className="font-semibold text-ink">
                    <ShareMarks strength={home.row.strength} />
                  </dd>
                </div>
              )}
              {others > 0 && (
                <div>
                  <dt className="text-ink-soft">Also earns in</dt>
                  <dd>
                    <button type="button" onClick={showChains} className="tap-y font-semibold text-ink underline underline-offset-2 hover:text-accent">
                      {others} other supply chain{others > 1 ? "s" : ""}
                    </button>
                  </dd>
                </div>
              )}
            </dl>
          )}

          {supplier.listed && !full && (
            // The tabs stay in view while their view scrolls under them. On a phone they scroll sideways in
            // their own row, and the Chart tab's Performance button takes a row of its own below them.
            <div className={"sticky top-0 z-10 flex flex-wrap items-end gap-x-4 border-b border-line bg-bg pt-1 " + PAD}>
              <div ref={tabRow} role="tablist" aria-label="Company views" className="-mb-px flex min-w-0 flex-1 gap-x-6 overflow-x-auto [scrollbar-width:none] max-sm:basis-full sm:gap-x-7">
                {TABS.map((t) => (
                  <button key={t.id} type="button" role="tab" aria-label={t.name} aria-selected={tab === t.id} onClick={() => openTab(t.id)} className="tab flex-none min-h-11">
                    {t.label}
                  </button>
                ))}
              </div>
              {tab === "chart" && <BacktestButton variant="tab" onClick={fv.enter} />}
            </div>
          )}

          <div className={"pb-8 pt-6 sm:pt-7 " + PAD}>
            {!supplier.listed && <UnlistedView supplier={supplier} />}
            {full && <StockBacktest key={ticker} ticker={ticker} name={supplier.name} />}
            {supplier.listed && !full && tab === "summary" && <SummaryView ticker={ticker} supplier={supplier} api={api} loading={apiLoading} showNarrative onOpenTab={openTab} chainsId={CHAINS_ID} bleed />}
            {supplier.listed && !full && tab === "chart" && <ChartView key={ticker} ticker={ticker} quote={quote} />}
            {supplier.listed && !full && tab === "news" && <NewsView ticker={ticker} name={supplier.name} supplier={supplier} api={api} />}
            {supplier.listed && !full && tab === "fundamentals" && <FundamentalsView supplier={supplier} api={api} loading={apiLoading} />}
            {supplier.listed && !full && tab === "intelligence" && <IntelligenceView key={ticker} ticker={ticker} name={supplier.name} />}
          </div>
        </div>
      </>
      )}
    </ModalShell>
  );
}

/** The company before or after this one in the list the pop-up was opened from. */
function StepButton({ dir, onClick, busy }: { dir: "prev" | "next"; onClick?: () => void; busy?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-busy={busy || undefined}
      aria-label={dir === "prev" ? "Previous company in this list" : "Next company in this list"}
      className="btn h-10 w-10 flex-none px-0 sm:h-11 sm:w-11"
    >
      <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={dir === "prev" ? "M15 18l-6-6 6-6" : "M9 6l6 6-6 6"} />
      </svg>
    </button>
  );
}

const noopSubscribe = () => () => {};

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// Dimmed backdrop + raised sheet, scroll lock, Esc / backdrop-click to close, focus on Close, Tab kept
// inside the sheet, and focus handed back to whatever opened it on close.
// `full`: the whole screen on every size (the full-screen Backtest view), not the centred card.
export function ModalShell({
  label,
  onClose,
  full = false,
  children,
}: {
  label: string;
  onClose: () => void;
  full?: boolean;
  children: (closeRef: React.RefObject<HTMLButtonElement | null>) => React.ReactNode;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // Parents pass a fresh onClose on every render; reading it through a ref keeps the effect below
  // mount-only, so a parent re-render no longer re-focuses ✕ or re-toggles the scroll lock.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    if (!mounted) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onCloseRef.current();
      if (e.key !== "Tab" || !cardRef.current) return;
      const items = [...cardRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = cardRef.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      // Back to the card or link that opened the pop-up, if it is still on the page.
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [mounted]);
  // Portals need `document`. ReturnToStock (root layout) can render the skeleton during SSR of a
  // `?stock=` URL, so render nothing on the server / during hydration and portal afterwards.
  if (!mounted) return null;

  return createPortal(
    <div
      className={"nr-pop-backdrop fixed inset-0 z-[200] flex items-stretch justify-center " + (full ? "" : "sm:items-center sm:p-6")}
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        // Without preventDefault the press goes on to focus <body>, undoing the focus handed back on close.
        e.preventDefault();
        onCloseRef.current();
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={"nr-pop-card flex h-full w-full flex-col overflow-hidden bg-bg text-ink " + (full ? "" : "sm:h-[min(94vh,1040px)] sm:max-w-[1080px]")}
      >
        {children(closeRef)}
      </div>
    </div>,
    document.body
  );
}

/** Close, top right of every pop-up. `label`: with the word beside the cross, where the row has room (not on a phone). */
export function CloseButton({ closeRef, onClose, label = false }: { closeRef: React.RefObject<HTMLButtonElement | null>; onClose: () => void; label?: boolean }) {
  return (
    <button
      ref={closeRef}
      type="button"
      onClick={onClose}
      aria-label="Close"
      className={"flex h-10 flex-none items-center justify-center gap-1.5 rounded-sm text-[15px] font-semibold text-ink hover:bg-accent/10 sm:h-11 " + (label ? "w-10 sm:w-auto sm:px-3" : "w-10 border border-btn sm:w-11")}
    >
      {label && <span className="max-sm:hidden">Close</span>}
      <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

/**
 * Shown the moment a pop-up is requested by ticker alone (`?stock=NHPC`, e.g. a company name in
 * a news list) while its supplier record loads - so the click gets instant feedback instead of
 * nothing for a few seconds on a cold server.
 */
export function StockModalSkeleton({ ticker, onClose }: { ticker: string; onClose: () => void }) {
  const bar = "animate-pulse bg-panel-2";
  return (
    <ModalShell label={`Loading ${ticker}`} onClose={onClose}>
      {(closeRef) => (
        <>
          <div className="flex flex-none items-center gap-2 border-b border-line bg-bg py-2 pl-4 pr-2 sm:pl-8 sm:pr-3">
            <p className="num min-w-0 flex-1 text-sm text-ink-soft sm:text-[15px]">{ticker}</p>
            <CloseButton closeRef={closeRef} onClose={onClose} label />
          </div>
          <div aria-busy="true" className={"flex flex-col gap-5 pb-8 pt-7 " + PAD}>
            <div className={bar + " h-10 w-64 max-w-full"} />
            <p className="text-[15px] text-ink-soft">Loading {ticker}…</p>
            <div className={bar + " h-16"} />
            <div className="grid gap-x-14 gap-y-5 md:grid-cols-2">
              <div className={bar + " h-56"} />
              <div className={bar + " h-56"} />
            </div>
          </div>
        </>
      )}
    </ModalShell>
  );
}

// Unlisted companies have no market data, so the pop-up is just the written profile.
function FactList({ title, items }: { title: string; items?: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <section className="flex flex-col gap-2.5">
      <SectionHead>{title}</SectionHead>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-ink sm:text-base">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </section>
  );
}

function UnlistedView({ supplier }: { supplier: SectorSupplier }) {
  return (
    <div className="flex max-w-3xl flex-col gap-7">
      <FactList title="What works for it" items={supplier.strengths} />
      <FactList title="What to watch" items={supplier.risks} />
      <FactList title="Notes" items={supplier.notes} />
      <p className="text-sm text-ink-soft">Compiled from public reporting. Not listed on an exchange, so there is no price or market data.</p>
    </div>
  );
}
