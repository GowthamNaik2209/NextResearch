// Server side of the hindsight rules (docs/SIGNALS.md section 4d): one stock's search over the price
// store, kept in Next's shared cache until new prices are written, so each stock is searched about
// once a trading day however many people ask. A search is a second or two of work, so an instance
// runs one at a time.
//
// The prices are read before the cached function is entered, not inside it: a cached function's own
// cached reads (the price store's) skip the shared cache, so a new instance would read every covered
// stock from the database again. So the cache is asked first with nothing loaded; on a miss the
// function throws NotLoaded (a throw is never kept), the stock is loaded, and it is asked again.
import { unstable_cache } from "next/cache";
import { MARKET } from "@/lib/baskets/projection";
import { shareInflight } from "@/lib/live/cache";
import { PRICES_TAG, StoreUnreadable } from "@/lib/prices/store";
import { PanelPending, loadStock, type StockData } from "./data";
import { hindsightRules, type HindsightAnswer } from "./hindsight";

// The covered-stock comparison (Trend percentile, RS vs industry) is part of the search, and a new
// instance builds it first: longer than a plain backtest waits, within the route's maxDuration.
const PANEL_WAIT_MS = 100_000;
// One price read that fails ends a build. What was read is kept, so building again is quick: it is
// asked again this often until the wait is over (the store's own pause after a slow read is 60s).
const RETRY_MS = 4_000;

let queue: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => {});
  return run;
}

class NotLoaded extends Error {}
const loaded = new Map<string, StockData>();

// `day` only keeps one day's answer from being read on another, should an expiry be missed.
const cachedSearch = unstable_cache(
  async (ticker: string, day: string): Promise<HindsightAnswer> => {
    void day;
    const data = loaded.get(ticker);
    if (!data) throw new NotLoaded();
    return oneAtATime(() => hindsightRules(data.mx, MARKET.rf));
  },
  ["signals-hindsight-v1"],
  { revalidate: 7 * 24 * 60 * 60, tags: [PRICES_TAG] },
);

/** The stock with the covered-stock comparison, trying again for up to PANEL_WAIT_MS; null when it has no prices. */
async function loadWithPanel(ticker: string): Promise<StockData | null> {
  const until = Date.now() + PANEL_WAIT_MS;
  for (;;) {
    try {
      const data = await loadStock(ticker, true, Math.max(1, until - Date.now()));
      if (!data) return null;
      // A search without the comparison would miss conditions, and be kept.
      if (data.mx.unavailable("trendPct")) throw new PanelPending();
      return data;
    } catch (e) {
      if (!(e instanceof PanelPending || e instanceof StoreUnreadable) || Date.now() + RETRY_MS >= until) throw e;
    }
    await new Promise((r) => setTimeout(r, RETRY_MS));
  }
}

async function find(ticker: string): Promise<HindsightAnswer | null> {
  const day = new Date().toISOString().slice(0, 10);
  try {
    return await cachedSearch(ticker, day);
  } catch (e) {
    if (!(e instanceof NotLoaded)) throw e;
  }
  const data = await loadWithPanel(ticker);
  if (!data) return null;
  loaded.set(ticker, data);
  try {
    return await cachedSearch(ticker, day);
  } finally {
    loaded.delete(ticker);
  }
}

/**
 * A covered stock's hindsight rules, or null when it has no stored prices. Throws PanelPending (the
 * covered-stock comparison isn't ready) or StoreUnreadable for the route to word; neither is kept.
 */
export const hindsightFor = (ticker: string): Promise<HindsightAnswer | null> => shareInflight(`signals-hindsight:${ticker}`, () => find(ticker));
