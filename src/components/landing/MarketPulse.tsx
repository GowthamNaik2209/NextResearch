"use client";

import { Suspense, use, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { heatFmt, shortName } from "@/components/charts/Heatmap";
import { InfoTip } from "@/components/InfoTip";
import { IndustrySheetLinks } from "@/components/IndustrySheet";
import { StockLink } from "@/components/stock/StockLink";
import { subscribeWatchlist, watchlistSignedIn, watchlistSnapshot } from "@/components/sector-explorer/WatchlistButton";
import { PERIODS, PERIOD_WORDS, type Period } from "@/lib/baskets/periods";
import { MOVERS_SHOWN, type Mover, type PeriodMovers } from "@/lib/baskets/movers";
import { signedPct } from "@/lib/format";
import { heatCap, heatStep } from "@/lib/landing/heat";
import { pulseHeading, pulseItems } from "@/lib/landing/pulse";
import type { IndexTile, MarketFigures, MarketStocks, MarketTile } from "@/lib/landing/market-data";

// The landing page's market block: the pulse line, your watchlist (signed in only), the covered
// indices, the industry and policy tiles and the top movers, all on one period control. The tiles
// render at once; the figures stream in (the server passes promises) and whatever isn't ready reads
// "updating", never a stale or made-up number.

type Filter = "all" | "sector" | "policy";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sector", label: "Industries" },
  { id: "policy", label: "Policies" },
];
type MoverTab = Filter;
// Under this share of tiles with a figure, a period reads as updating rather than a half-empty map.
const MIN_TILE_COVERAGE = 0.5;

const toneText = (v: number | null | undefined) => {
  const s = signedPct(v);
  return s.startsWith("+") ? "text-pos" : s.startsWith("−") ? "text-danger" : "text-ink-soft";
};

// Waits between asks while the movers couldn't be read (about five minutes in all).
const STOCKS_RETRY_MS = [10_000, 15_000, 20_000, 30_000, 45_000, 60_000, 90_000];

/**
 * The movers and watchlist figures (each covered company's price figures, read with the company
 * table): the server's, or, when the page (rebuilt from a cache every 15 minutes) came without them
 * because the table couldn't be read, the latest from /api/landing/stocks, asked again until it answers.
 */
function useStocks(fromPage: Promise<MarketStocks | null>): Promise<MarketStocks | null> {
  const [late, setLate] = useState<Promise<MarketStocks | null> | null>(null);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let n = 0;
    const ask = () =>
      fetch("/api/landing/stocks")
        .then((r) => (r.ok ? (r.json() as Promise<MarketStocks>) : null))
        .catch(() => null)
        .then((got) => {
          if (!live) return;
          if (got) setLate(Promise.resolve(got));
          else if (n < STOCKS_RETRY_MS.length) timer = setTimeout(ask, STOCKS_RETRY_MS[n++]);
        });
    fromPage.then((s) => {
      if (!s && live) ask();
    });
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [fromPage]);
  return late ?? fromPage;
}

export function MarketPulse({ tiles, figures, stocks: fromPage }: { tiles: MarketTile[]; figures: Promise<MarketFigures>; stocks: Promise<MarketStocks | null> }) {
  const stocks = useStocks(fromPage);
  const [period, setPeriod] = useState<Period>("1D");
  const [filter, setFilter] = useState<Filter>("all");
  const moverFilter: MoverTab = filter;
  const strip = <WatchlistStrip stocks={stocks} period={period} />;
  return (
    <section id="market" aria-labelledby="market-h" className="scroll-mt-20">
      <div className="mx-auto flex max-w-page flex-col gap-5 px-5 pt-12 pb-12 sm:pt-14 sm:pb-14">
        <div className="sr flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between xl:gap-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 id="market-h" className="font-display text-[1.75rem] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[2.375rem]">
                The market by industry
              </h2>
              <InfoTip label="About these figures" wide>
                Each industry and policy tile is an equal-weight basket of its listed stocks, price change only; each index tile is the index&rsquo;s own return. The colour is the
                return: green up, red down, deeper the bigger the move. Top movers are the covered companies that rose and fell most over the period; every covered company is
                counted, and a one-off tag marks a company whose results have a one-off year (rule-based baskets leave those out). Closing prices, updated each trading evening. Past
                returns, not a recommendation.
              </InfoTip>
            </div>
            <p className="mt-1.5 text-ink-soft">Pick a period, then tap an industry to explore it.</p>
          </div>
          {/* Phones: the period is a dropdown, so it and the filter fit on one row. */}
          <div className="flex flex-nowrap items-center gap-x-9 gap-y-1 text-[15px] sm:flex-wrap">
            <PeriodSelect value={period} onChange={setPeriod} className="sm:hidden" />
            <Tabs label="Period" options={PERIODS.map((p) => ({ id: p, label: p, long: `Return over ${PERIOD_WORDS[p]}` }))} value={period} onChange={setPeriod} className="max-sm:hidden" />
            <Tabs label="Show" options={FILTERS} value={filter} onChange={setFilter} />
          </div>
        </div>

        {/* The pulse line, the covered indices (the market's own read before its industries) and the tiles share one set of figures. */}
        <Suspense fallback={<Figures tiles={tiles} filter={filter} figures={null} period={period} strip={strip} />}>
          <FiguresFrom tiles={tiles} filter={filter} figures={figures} period={period} strip={strip} />
        </Suspense>

        <Suspense fallback={<Movers data={undefined} period={period} filter={moverFilter} />}>
          <MoversFrom stocks={stocks} period={period} filter={moverFilter} />
        </Suspense>
      </div>
    </section>
  );
}

/** A row of text tabs for one choice (the period, what to show); the chosen one carries the gold underline. */
function Tabs<T extends string>({ label, options, value, onChange, className = "" }: { label: string; options: { id: T; label: string; long?: string }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={"flex flex-none gap-[18px] " + className}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} aria-label={o.long} title={o.long} onClick={() => onChange(o.id)} className="tab num min-h-11 min-w-[26px] cursor-pointer justify-center">
          {o.label}
        </button>
      ))}
    </div>
  );
}

function PeriodSelect({ value, onChange, className = "" }: { value: Period; onChange: (v: Period) => void; className?: string }) {
  return (
    <label className={"flex-none " + className}>
      <span className="sr-only">Period</span>
      <select value={value} onChange={(e) => onChange(e.target.value as Period)} aria-label="Period" className="num min-h-11 rounded-sm border border-btn bg-bg pl-3 text-[15px] font-semibold text-ink">
        {PERIODS.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
    </label>
  );
}

const Shimmer = ({ w = "w-12" }: { w?: string }) => <span aria-label="Loading" className={"inline-block h-3 animate-pulse rounded bg-line/80 align-middle " + w} />;

// ---------------------------------------------------------------- figures: pulse line, indices, tiles

type FiguresProps = { tiles: MarketTile[]; filter: Filter; period: Period; strip: ReactNode };

function FiguresFrom({ figures, ...rest }: FiguresProps & { figures: Promise<MarketFigures> }) {
  return <Figures figures={use(figures)} {...rest} />;
}

function Figures({ tiles, filter, figures, period, strip }: FiguresProps & { figures: MarketFigures | null }) {
  const byslug = figures?.byPeriod[period];
  const have = byslug ? tiles.filter((t) => byslug[t.slug] != null).length : 0;
  const updating = !!figures && have < tiles.length * MIN_TILE_COVERAGE;
  // One colour scale for the indices and the tiles, set by every industry and policy whatever the filter, so a colour means the same move across the block.
  const cap = useMemo(() => heatCap(updating ? [] : tiles.map((t) => byslug?.[t.slug]), period), [tiles, byslug, updating, period]);
  const shown = filter === "all" ? tiles : tiles.filter((t) => t.category === filter);
  return (
    <>
      <PulseLine figures={figures} period={period} />
      {strip}
      <IndexHeat tiles={figures?.indexTiles ?? null} period={period} cap={cap} />
      <MarketHeat tiles={shown} filter={filter} figures={figures} updating={updating} period={period} cap={cap} />
    </>
  );
}

function PulseLine({ figures, period }: { figures: MarketFigures | null; period: Period }) {
  const items = figures ? pulseItems(figures.indices, figures.flows, period, figures.asOf) : null;
  return (
    // Phones: the heading on its own line over a 2x2 grid, each cell a label above its value. From sm up: one line.
    <div className="num grid grid-cols-2 gap-x-4 gap-y-2 border-t-2 border-b border-t-ink border-b-line py-3 text-[15px] sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-7 sm:gap-y-1">
      <span className="col-span-2 font-semibold text-ink">{figures ? pulseHeading(figures.asOf) : "Market pulse"}</span>
      {items
        ? items.map((i) => (
            <span key={i.key} title={i.title} className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-1.5 sm:whitespace-nowrap">
              <span className="truncate text-[13px] text-ink-soft sm:text-[15px]">{i.label}</span>
              <span className={"font-semibold " + (i.tone === "pos" ? "text-pos" : i.tone === "neg" ? "text-danger" : "text-ink-soft")}>{i.value === "—" ? "updating" : i.value}</span>
            </span>
          ))
        : ["Nifty 50", "Sensex", "FII net", "DII net"].map((l) => (
            <span key={l} className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-1.5 sm:whitespace-nowrap">
              <span className="text-[13px] text-ink-soft sm:text-[15px]">{l}</span>
              <Shimmer />
            </span>
          ))}
    </div>
  );
}

// ---------------------------------------------------------------- watchlist strip

const watchSnap = () => {
  const list = watchlistSnapshot();
  return list == null ? null : `${watchlistSignedIn() ? "1" : "0"}|${list}`;
};

/** Signed-in visitors only: nothing at all (not even a heading) for everyone else. */
function WatchlistStrip({ stocks, period }: { stocks: Promise<MarketStocks | null>; period: Period }) {
  const snap = useSyncExternalStore(subscribeWatchlist, watchSnap, () => null);
  if (!snap || !snap.startsWith("1|")) return null;
  const tickers = snap.slice(2).split(",").filter(Boolean);
  if (!tickers.length)
    return (
      <p className="text-sm text-ink-soft">
        Your watchlist is empty: tap the heart on any stock to follow it here.{" "}
        <Link href="/watchlist" className="tap-y font-semibold text-ink underline underline-offset-4 hover:text-accent">
          How it works
        </Link>
      </p>
    );
  return (
    <div className="flex flex-col gap-2">
      {/* Phones: right padding so a floating button at the screen's edge (the Vercel toolbar on previews) never covers the link. */}
      <div className="flex items-baseline justify-between gap-2 max-sm:pr-12">
        <h3 className="text-[15px] text-ink-soft">
          Your watchlist, return over <b className="font-semibold text-ink">{PERIOD_WORDS[period]}</b>
        </h3>
        <Link href="/watchlist" className="tap-y text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent">
          Open watchlist
        </Link>
      </div>
      <Suspense fallback={<WatchChips tickers={tickers} data={undefined} period={period} />}>
        <WatchFrom tickers={tickers} stocks={stocks} period={period} />
      </Suspense>
    </div>
  );
}

function WatchFrom({ tickers, stocks, period }: { tickers: string[]; stocks: Promise<MarketStocks | null>; period: Period }) {
  return <WatchChips tickers={tickers} data={use(stocks)} period={period} />;
}

const WATCH_MAX = 12;

function WatchChips({ tickers, data, period }: { tickers: string[]; data: MarketStocks | null | undefined; period: Period }) {
  const i = PERIODS.indexOf(period);
  const rows = tickers
    .map((t) => ({ t, name: data?.stocks[t]?.n ?? t, ret: data?.stocks[t]?.r[i] ?? null }))
    .sort((a, b) => (a.ret == null ? 1 : b.ret == null ? -1 : b.ret - a.ret) || a.name.localeCompare(b.name));
  return (
    // Phones: two equal columns, the name truncated and the return always whole; from sm up a flowing row.
    <ul aria-label={`Your watchlist over ${PERIOD_WORDS[period]}`} className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
      {rows.slice(0, WATCH_MAX).map((r) => (
        <li key={r.t} className="min-w-0 sm:max-w-full">
          <StockLink
            ticker={r.t}
            title={`${r.name}${r.ret != null ? `: ${signedPct(r.ret)} over ${PERIOD_WORDS[period]}` : ""} · open its chart`}
            className="flex min-h-10 w-full max-w-full items-center justify-between gap-2 rounded-sm border border-btn px-3 text-sm hover:bg-accent/10 sm:w-auto sm:justify-start"
          >
            <span className="min-w-0 truncate font-semibold text-ink sm:max-w-[11rem]">{r.name}</span>
            <span className={"num flex-none font-semibold " + toneText(r.ret)}>{r.ret != null ? signedPct(r.ret) : data === undefined ? <Shimmer w="w-8" /> : "updating"}</span>
          </StockLink>
        </li>
      ))}
      {rows.length > WATCH_MAX && (
        <li>
          <Link href="/watchlist" className="flex min-h-10 items-center justify-center rounded-sm border border-btn px-3 text-sm font-semibold text-ink hover:bg-accent/10">
            +{rows.length - WATCH_MAX} more
          </Link>
        </li>
      )}
    </ul>
  );
}

// ---------------------------------------------------------------- tiles

type Cell = { key: string; label: string; value: number | null; pending: boolean; sub?: string; href: string; title: string };

// A step of the scale (lib/landing/heat.ts) as the tile's fill and the text that reads on it: the deep
// tiles take the page colour as their text (white on the light page), the paler ones the ink.
const FILL = {
  none: "bg-panel text-ink-soft",
  flat: "bg-panel-2 text-ink",
  pos: ["bg-pos/20 text-ink", "bg-pos/45 text-ink", "bg-pos/70 text-ink [[data-theme=dark]_&]:text-bg", "bg-pos text-bg"],
  neg: ["bg-danger/20 text-ink", "bg-danger/45 text-ink", "bg-danger/70 text-ink", "bg-danger text-bg"],
} as const;

function fill(v: number | null, cap: number): string {
  const s = heatStep(v, cap);
  return s.tone === "pos" || s.tone === "neg" ? FILL[s.tone][s.step - 1] : FILL[s.tone];
}

const bestFirst = (a: Cell, b: Cell) => (a.value == null ? (b.value == null ? 0 : 1) : b.value == null ? -1 : b.value - a.value);

function TileGrid({ cells, cap, label, className }: { cells: Cell[]; cap: number; label: string; className: string }) {
  return (
    <ul aria-label={label} className={"num grid gap-[3px] " + className}>
      {cells.map((c) => (
        <li key={c.key} className="flex min-w-0">
          <Link
            href={c.href}
            title={c.title}
            className={"flex min-h-[4.75rem] w-full min-w-0 flex-col justify-between gap-1.5 px-[11px] py-[9px] hover:outline-2 hover:-outline-offset-2 hover:outline-ink focus-visible:-outline-offset-2 " + fill(c.value, cap)}
          >
            <span className="text-sm leading-tight font-semibold [overflow-wrap:anywhere]">{c.label}</span>
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-base font-semibold">
                {c.value != null ? heatFmt(c.value) : c.pending ? <span aria-label="Loading" className="inline-block h-3 w-10 animate-pulse rounded bg-line align-middle" /> : <span className="text-sm font-normal">updating</span>}
              </span>
              {c.sub && <span className="text-[13px]">{c.sub}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const KIND_WORDS: Record<Filter, string> = { all: "Industries and policies", sector: "Industries", policy: "Policies" };

function MarketHeat({ tiles, filter, figures, updating, period, cap }: { tiles: MarketTile[]; filter: Filter; figures: MarketFigures | null; updating: boolean; period: Period; cap: number }) {
  const byslug = figures?.byPeriod[period];
  const nifty = figures?.indices[0]?.ret[period];
  const cells = useMemo(
    () =>
      tiles
        .map((t): Cell => {
          const v = updating ? null : (byslug?.[t.slug] ?? null);
          return {
            key: t.slug,
            label: shortName(t.name),
            value: v,
            pending: !figures,
            sub: t.category === "policy" ? "Policy" : undefined,
            href: `/sector/${t.slug}`,
            title: `${t.name}${v != null ? `: ${signedPct(v)} over ${PERIOD_WORDS[period]}` : figures ? `: ${period} figure updating` : ""} · open it`,
          };
        })
        // Best first, as on the Baskets page (a tile still without a figure keeps its A-Z place at the end).
        .sort(bestFirst),
    [tiles, byslug, figures, updating, period],
  );
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-[15px] text-ink-soft">
        <h3>
          {KIND_WORDS[filter]}, return over <b className="font-semibold text-ink">{PERIOD_WORDS[period]}</b>, best first
        </h3>
        <p className="num">
          Nifty 50 over the same period <span className={"font-semibold " + toneText(nifty)}>{figures ? (nifty != null ? signedPct(nifty) : "updating") : <Shimmer w="w-8" />}</span>
        </p>
      </div>
      {updating && (
        <p role="status" className="text-sm text-ink-soft">
          The {period} figures are updating; they appear here after the evening refresh.
        </p>
      )}
      {/* Phones: a tile opens the industry sheet (IndustrySheet) with its return, not the overview. */}
      <IndustrySheetLinks figureFor={(slug) => ({ value: updating ? null : (byslug?.[slug] ?? null), period: PERIOD_WORDS[period] })}>
        <TileGrid cells={cells} cap={cap} label={`${KIND_WORDS[filter]} by ${period} return`} className="grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(165px,1fr))]" />
      </IndustrySheetLinks>
      <p className="text-sm text-ink-soft">Each tile is the industry&rsquo;s listed stocks at equal weight, price change only.</p>
    </div>
  );
}

/** The covered indices, above the industries: each coloured by its own return over the period (not an equal-weight basket), best first. */
function IndexHeat({ tiles, period, cap }: { tiles: IndexTile[] | null; period: Period; cap: number }) {
  const cells = useMemo(
    () =>
      (tiles ?? [])
        .map((t): Cell => {
          const v = t.ret[period] ?? null;
          return {
            key: t.slug,
            label: t.name,
            value: v,
            pending: false,
            href: `/sector/${t.slug}`,
            title: `${t.name}${v != null ? `: ${signedPct(v)} over ${PERIOD_WORDS[period]}` : `: ${period} figure updating`} · open its heatmap`,
          };
        })
        .sort(bestFirst),
    [tiles, period],
  );
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-[15px] text-ink-soft">
        Covered indices, return over <b className="font-semibold text-ink">{PERIOD_WORDS[period]}</b>, best first
      </h3>
      {tiles ? (
        <TileGrid cells={cells} cap={cap} label={`Covered indices by ${period} return`} className="grid-cols-2 [&_a]:min-h-16 min-[480px]:grid-cols-4" />
      ) : (
        <div aria-label="Loading" className="grid grid-cols-2 gap-[3px] min-[480px]:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="h-16 animate-pulse bg-panel-2" />
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- movers

function MoversFrom({ stocks, period, filter }: { stocks: Promise<MarketStocks | null>; period: Period; filter: MoverTab }) {
  return <Movers data={use(stocks)} period={period} filter={filter} />;
}

/** `data`: undefined while it streams in, null while it couldn't be read; a period with too few figures (none before the price figures' first run) is null inside it. */
function Movers({ data, period, filter }: { data: MarketStocks | null | undefined; period: Period; filter: MoverTab }) {
  const m = data?.movers[filter]?.[period];
  const state = data === undefined ? "loading" : !m ? "updating" : "ready";
  // One control for both lists: the top 5 each, or every row the server ranked (20).
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const ids = useId();
  const n = more ? Infinity : MOVERS_SHOWN;
  const canMore = state === "ready" && !!m && (m.gainers.length > MOVERS_SHOWN || m.losers.length > MOVERS_SHOWN);
  const what = filter === "all" ? "covered stock" : filter === "sector" ? "industry stock" : "policy stock";
  return (
    <div className="mt-3 flex flex-col gap-3">
      <h3 className="font-display text-[1.375rem] leading-tight font-semibold text-ink">
        Top movers over {PERIOD_WORDS[period]}
      </h3>
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 md:grid-cols-2">
        <MoverList id={`${ids}-g`} title="Gainers" list={m?.gainers.slice(0, n)} state={state} empty={`No ${what} rose over this period.`} />
        <MoverList id={`${ids}-l`} title="Losers" list={m?.losers.slice(0, n)} state={state} empty={`No ${what} fell over this period.`} />
      </div>
      {canMore && (
        <button
          ref={moreRef}
          type="button"
          aria-expanded={more}
          aria-controls={`${ids}-g ${ids}-l`}
          onClick={() => {
            setMore((v) => !v);
            // Collapsing pulls the button up past the shortened lists: keep it (and its focus) in view.
            if (more) requestAnimationFrame(() => moreRef.current?.scrollIntoView({ block: "nearest" }));
          }}
          className="btn btn-sm self-start"
        >
          {more ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}

function MoverList({ id, title, list, state, empty }: { id: string; title: string; list: PeriodMovers["gainers"] | undefined; state: "loading" | "updating" | "ready"; empty: string }) {
  return (
    <div id={id} className="min-w-0 border-t-2 border-ink">
      <h4 className="border-b border-line py-2 text-[13px] font-semibold text-ink-soft">{title}</h4>
      {state === "ready" && list && list.length ? (
        <ol>
          {list.map((r, n) => (
            <li key={r.ticker} className="border-b border-line">
              <MoverRow r={r} n={n + 1} />
            </li>
          ))}
        </ol>
      ) : (
        <Placeholder rows={5}>{state === "loading" ? null : state === "updating" ? "Updating: the day’s figures are being worked out. Check back in a minute." : empty}</Placeholder>
      )}
    </div>
  );
}

function MoverRow({ r, n }: { r: Mover; n: number }) {
  return (
    <StockLink ticker={r.ticker} title={`${r.name} (${r.ticker})${r.oneOff ? ` · one-off: ${r.oneOff}` : ""} · open its chart`} className="flex min-h-12 items-center gap-3 py-2 hover:bg-panel focus-visible:-outline-offset-2">
      <span className="num w-5 flex-none text-right text-[13px] text-ink-soft">{n}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-ink">{r.name}</span>
        <span className="block truncate text-[13px] text-ink-soft">
          {r.ticker} · {r.industry}
        </span>
      </span>
      {r.oneOff && (
        <span role="img" title={`One-off: ${r.oneOff}`} aria-label={`One-off: ${r.oneOff}`} className="flex-none rounded-sm border border-line px-1.5 text-[13px] whitespace-nowrap text-amber-ink">
          one-off
        </span>
      )}
      <span className={"num flex-none text-[15px] font-semibold " + toneText(r.ret)}>{signedPct(r.ret)}</span>
    </StockLink>
  );
}

function Placeholder({ rows, children }: { rows: number; children: ReactNode }) {
  if (children) return <p className="border-b border-line py-4 text-sm leading-relaxed text-ink-soft">{children}</p>;
  return (
    <ul aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex min-h-12 items-center gap-3 border-b border-line py-2">
          <span className="h-3 flex-1 animate-pulse rounded bg-line/70" />
          <span className="h-3 w-10 animate-pulse rounded bg-line/70" />
        </li>
      ))}
    </ul>
  );
}
