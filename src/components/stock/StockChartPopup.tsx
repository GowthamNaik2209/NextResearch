"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { CloseButton, ModalShell } from "./StockModal";
import { PriceTag } from "./PriceTag";
import { freshQuote, mergeStats } from "./merge";
import { useStockData } from "./useStockData";
import { SaveToWatchlist } from "./SaveToWatchlist";
import { BackToChartButton, BacktestButton } from "./BacktestButtons";
import { useFullView } from "./useFullView";
import type { SectorCategory } from "@/lib/sector-content/core";

// lightweight-charts loads with the pop-up, not with the Analysis page.
const ChartView = dynamic(() => import("./ChartView").then((m) => m.ChartView), {
  ssr: false,
  loading: () => <ChartLoading />,
});
// The full-screen Backtest view loads only when it is opened.
const StockBacktest = dynamic(() => import("./StockBacktest").then((m) => m.StockBacktest), {
  ssr: false,
  loading: () => <p className="py-6 text-sm text-ink-soft">Loading past performance…</p>,
});

/** One industry or policy in the picker: its layers (in the map's order) and listed stocks, biggest first. */
export type ChartPickerIndustry = {
  slug: string;
  name: string;
  category: SectorCategory;
  layers: string[];
  /** `core`: the industry is the company's main one (a picker opens on a core stock, not on a
   * conglomerate that is only a supplier here). */
  stocks: { ticker: string; name: string; layer: string; core: boolean }[];
  /** The stock the industry opens on (all layers): its biggest integrator / end-maker company
   * (lib/analysis-props.ts). Absent when none qualifies; the list's own first pick is used then. */
  lead?: string;
};

// The stock a list opens on: its biggest core company, else its biggest.
const firstPick = (list: ChartPickerIndustry["stocks"]) => (list.find((s) => s.core) ?? list[0])?.ticker ?? "";
// The stock an industry opens on, all layers shown: its lead company when it has one.
const industryPick = (ind: ChartPickerIndustry | undefined) =>
  ind?.lead && ind.stocks.some((s) => s.ticker === ind.lead) ? ind.lead : firstPick(ind?.stocks ?? []);

// Plot height in this pop-up: shorter than the stock pop-up's, as the dropdowns sit above it.
const PLOT_HEIGHT = "h-[34vh] min-h-[200px] sm:h-[min(340px,34vh)]";

// The stock lists come with the page on a ?view=charts link, else from /docs/baskets the first time
// a Charts button is pressed; one request per visit, retried after a failure.
let industriesReq: Promise<ChartPickerIndustry[]> | null = null;
function fetchIndustries(): Promise<ChartPickerIndustry[]> {
  industriesReq ??= fetch("/docs/baskets")
    .then((r) => (r.ok ? (r.json() as Promise<ChartPickerIndustry[]>) : Promise.reject(new Error(String(r.status)))))
    .catch((e) => {
      industriesReq = null;
      throw e;
    });
  return industriesReq;
}

const ALL = "";

// The Analysis cards' Charts pop-up: a single stock's price chart (the stock pop-up's Chart tab),
// picked by industry, then layer, then stock. Basket-level analysis (backtest, projections) lives
// in Baskets; the footer links there.
export function StockChartPopup({
  initialSlug,
  initialIndustries,
  order,
  onSlug,
  onClose,
}: {
  initialSlug?: string;
  initialIndustries?: ChartPickerIndustry[];
  /** Industry slugs in the cards' order, so the Industry dropdown lists them the same way. */
  order?: string[];
  /** Told the industry on show, so the page can keep `?sector=` in step. */
  onSlug?: (slug: string) => void;
  onClose: () => void;
}) {
  const [industries, setIndustries] = useState<ChartPickerIndustry[] | null>(initialIndustries ?? null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (industries) return;
    let live = true;
    fetchIndustries().then(
      (d) => live && setIndustries(d),
      () => live && setFailed(true)
    );
    return () => {
      live = false;
    };
  }, [industries]);
  // Backtest & project under the chart opens the picked stock's full-screen view; Back returns here.
  const fv = useFullView(onClose);

  return (
    <ModalShell label={fv.full ? "Stock past performance" : "Stock charts"} onClose={fv.close} full={fv.full}>
      {(closeRef) =>
        industries?.length ? (
          <Picker industries={sorted(industries, order)} initialSlug={initialSlug} onSlug={onSlug} closeRef={closeRef} onClose={fv.close} fv={fv} />
        ) : (
          <>
            <div className="flex flex-none items-center gap-3 border-b border-line bg-bg py-2 pl-4 pr-2 sm:pl-8 sm:pr-3">
              <h2 className="min-w-0 flex-1 font-display text-lg font-semibold tracking-tight sm:text-xl">Stock charts</h2>
              <CloseButton closeRef={closeRef} onClose={fv.close} label />
            </div>
            <div className="px-4 py-6 sm:px-8">
              {failed ? (
                <p className="text-[15px] text-ink-soft">The stock lists couldn&rsquo;t load. Check your connection and try again.</p>
              ) : (
                <ChartLoading />
              )}
            </div>
          </>
        )
      }
    </ModalShell>
  );
}

function Picker({
  industries,
  initialSlug,
  onSlug,
  closeRef,
  onClose,
  fv,
}: {
  industries: ChartPickerIndustry[];
  initialSlug?: string;
  onSlug?: (slug: string) => void;
  closeRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  fv: ReturnType<typeof useFullView>;
}) {
  const [slug, setSlug] = useState(() => (industries.some((x) => x.slug === initialSlug) ? initialSlug! : industries[0].slug));
  const [layer, setLayer] = useState(ALL);
  const ind = industries.find((x) => x.slug === slug) ?? industries[0];
  const inLayer = layer === ALL ? ind.stocks : ind.stocks.filter((s) => s.layer === layer);
  const [ticker, setTicker] = useState(() => industryPick(ind));
  const stock = inLayer.find((s) => s.ticker === ticker) ?? inLayer[0];
  const { data } = useStockData(stock?.ticker ?? "", !!stock);
  const quote = freshQuote(data?.quote);
  const full = fv.full && !!stock;

  useEffect(() => onSlug?.(ind.slug), [ind.slug, onSlug]);

  // A new industry starts on all its layers and its biggest stock; a new layer on that layer's biggest.
  const pickIndustry = (s: string) => {
    const next = industries.find((x) => x.slug === s);
    setSlug(s);
    setLayer(ALL);
    setTicker(industryPick(next));
  };
  const pickLayer = (l: string) => {
    setLayer(l);
    setTicker(l === ALL ? industryPick(ind) : firstPick(ind.stocks.filter((s) => s.layer === l)));
  };

  // The full stock pop-up (Summary, News, Fundamentals) opens through ?stock= like any company link,
  // on its own history entry so closing it steps back. This entry first drops ?view=charts, so the
  // step back lands on a URL that matches the page (this pop-up is closed by then).
  const openDetails = () => {
    if (!stock) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("view");
    url.searchParams.delete("sector");
    window.history.replaceState(window.history.state, "", url);
    url.searchParams.set("stock", stock.ticker);
    onClose();
    window.history.pushState({ nrStock: true }, "", url);
  };

  const indices = industries.filter((x) => x.category === "index");
  const sectors = industries.filter((x) => x.category === "sector");
  const policies = industries.filter((x) => x.category === "policy");
  const count = (l: string) => ind.stocks.filter((s) => s.layer === l).length;
  const select = "w-full min-w-0 truncate rounded-sm border border-line bg-bg px-3 py-2 text-base font-medium text-ink sm:text-[15px]";
  const label = "flex min-w-0 flex-col gap-1 text-[13px] font-medium text-ink-soft";

  return (
    <>
      <div className="flex-none border-b border-line bg-bg">
        <div className="flex items-center gap-2 py-2 pl-4 pr-2 sm:gap-3 sm:pl-8 sm:pr-3">
          {full && <BackToChartButton onClick={fv.exit} />}
          <div className="min-w-0 flex-1">
            {/* Long names wrap. Full view on a phone: the scrip is the title (Back shares the row), the name under it, cut to fit. */}
            <h2 className="break-words font-display text-lg font-semibold leading-tight tracking-tight sm:text-2xl">
              {full && stock ? (
                <>
                  <span className="num sm:hidden">{stock.ticker}</span>
                  <span className="max-sm:hidden">{stock.name}</span>
                </>
              ) : (
                (stock?.name ?? ind.name)
              )}
            </h2>
            {stock && (
              <p className="mt-0.5 flex min-w-0 text-[13px] text-ink-soft sm:text-sm">
                {full && <span className="min-w-0 truncate sm:hidden">{stock.name}</span>}
                <span className={"num flex-none" + (full ? " max-sm:hidden" : "")}>
                  {stock.ticker} &middot; {quote?.exchange ?? "NSE"}
                </span>
                <span className={"min-w-0 truncate" + (full ? " max-sm:hidden" : "")}>&nbsp;&middot; {stock.layer}</span>
              </p>
            )}
          </div>
          {stock && (
            <div className="flex items-center gap-3 max-sm:hidden">
              <PriceTag price={mergeStats(undefined, data).price} quote={quote} />
              <SaveToWatchlist key={stock.ticker} ticker={stock.ticker} name={stock.name} className="btn-sm" />
            </div>
          )}
          <CloseButton closeRef={closeRef} onClose={onClose} label />
        </div>
        {/* A phone's top row has room for the name and Close only: the price and the watchlist control take a row of their own. */}
        {stock && (
          <div className="flex items-center justify-between gap-3 px-4 pb-2.5 sm:hidden">
            {full ? <span /> : <PriceTag price={mergeStats(undefined, data).price} quote={quote} align="left" />}
            <SaveToWatchlist key={stock.ticker} ticker={stock.ticker} name={stock.name} className="btn-sm" />
          </div>
        )}
      </div>

      {full && stock ? (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-8 sm:py-6">
          <StockBacktest key={stock.ticker} ticker={stock.ticker} name={stock.name} />
        </div>
      ) : (
      <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-8 sm:py-6">
        {/* Phones: Industry with Backtest beside it, Layer and Stock side by side, so the chart starts
            in view. Wider: one row, Backtest last (the wrapper drops out of the grid there). */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:gap-3">
          <div className="col-span-2 flex min-w-0 gap-2.5 sm:contents">
          <label className={label + " min-w-0 flex-1"}>
            Industry
            <select value={ind.slug} onChange={(e) => pickIndustry(e.target.value)} className={select}>
              {indices.length > 0 && (
                <optgroup label="Indices">
                  {indices.map((x) => (
                    <option key={x.slug} value={x.slug}>
                      {x.name}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Industries">
                {sectors.map((x) => (
                  <option key={x.slug} value={x.slug}>
                    {x.name}
                  </option>
                ))}
              </optgroup>
              {policies.length > 0 && (
                <optgroup label="Policies">
                  {policies.map((x) => (
                    <option key={x.slug} value={x.slug}>
                      {x.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>
          {stock && (
            <span className="flex sm:order-last">
              <BacktestButton variant="bar" onClick={fv.enter} />
            </span>
          )}
          </div>
          <label className={label}>
            {ind.category === "index" ? "Group" : "Layer"}
            <select value={layer} onChange={(e) => pickLayer(e.target.value)} className={select}>
              <option value={ALL}>{ind.category === "index" ? "All groups" : "All layers"} ({ind.stocks.length})</option>
              {ind.layers.map((l) => (
                <option key={l} value={l}>
                  {l} ({count(l)})
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Stock
            <select value={stock?.ticker ?? ""} onChange={(e) => setTicker(e.target.value)} className={select} disabled={!stock}>
              {inLayer.map((s) => (
                <option key={s.ticker} value={s.ticker}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4">
          {stock ? (
            <ChartView key={stock.ticker} ticker={stock.ticker} quote={quote} height={PLOT_HEIGHT} />
          ) : (
            <p className="text-[15px] text-ink-soft">No listed stocks here yet.</p>
          )}
        </div>
      </div>

      <div className="flex flex-none items-center justify-between gap-3 border-t border-line bg-panel px-4 py-2.5 text-sm font-semibold sm:px-8 sm:py-3">
        {stock ? (
          <button type="button" onClick={openDetails} className="text-left text-ink underline underline-offset-2 hover:text-accent pointer-coarse:min-h-9">
            <span className="sm:hidden">Stock details</span>
            <span className="hidden sm:inline">Full stock details</span>
          </button>
        ) : (
          <span />
        )}
        <Link
          href={`/baskets/industry/${ind.slug}`}
          title={`${ind.name} basket: past performance and projections`}
          className="text-right text-ink underline underline-offset-2 hover:text-accent pointer-coarse:inline-flex pointer-coarse:min-h-9 pointer-coarse:items-center"
        >
          Industry basket analysis
        </Link>
      </div>
      </>
      )}
    </>
  );
}

function sorted(list: ChartPickerIndustry[], order?: string[]) {
  if (!order) return list;
  const at = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length);
  return [...list].sort((a, b) => at(a.slug) - at(b.slug));
}

function ChartLoading() {
  return (
    <div role="status" className="flex h-[34vh] min-h-[200px] items-center justify-center gap-3 border border-line text-[15px] text-ink-soft sm:h-[min(340px,34vh)]">
      <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent" />
      Loading chart&hellip;
    </div>
  );
}
