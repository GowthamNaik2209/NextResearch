// Server side of the projections' price statistics: each basket stock's beta and 1-year volatility
// (./projection-risk.ts) from its 2-year daily closes and the Nifty 50's, read from the price store
// only (the stored closes every return on the site runs to; never a live Yahoo history, so the
// statistics never mix in today's unfinished session). Kept one by one in Next's shared data cache
// per Nifty 50 last close (every server instance reads it), and installed in memory for the
// synchronous basket tables. Basket pages await ensureRiskStats() after ensureFinancials(): a cache
// hit answers at once; on a miss (the first visits after the evening price top-up) the page goes out
// with what is there and the server keeps reading, and a stock still missing its statistics (or with
// no stored history) is projected with a beta of 1 and a volatility from its 52-week range (shown as such).
import { after } from "next/server";
import { unstable_cache } from "next/cache";
import { PRICES_TAG, startStoredChartsBatch, storedChart, storedDailyChart } from "@/lib/prices/store";
import { batchReader } from "@/lib/prices/batch";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { listCompanyPages } from "@/lib/sector-content/companies";
import { invalidateDerived } from "@/lib/financials/store";
import type { PricePoint } from "./backtest";
import type { RiskInput } from "./projection";
import { riskOf } from "./projection-risk";

// Price histories read at once.
const CONCURRENCY = 8;
// How long a page waits for the statistics before going out with what it has.
const WAIT_MS = 1_500;
// How often an instance asks the shared cache again (a new entry each evening's top-up).
const RECHECK_MS = 60 * 60 * 1000;
// How soon an instance tries again after a load that found nothing.
const EMPTY_RETRY_MS = 60 * 1000;
// How long the stock reads are gathered into one batch (prices/store.ts batchedBasketCharts' wait).
const GATHER_MS = 25;

export type RiskStats = RiskInput & { asOf: string };

/** The Nifty 50's stored 2-year daily closes, the index every beta is measured against. */
const indexSeries = () => storedDailyChart(BENCHMARKS.nifty50.symbol, "2Y");

// Each stock's 2-year daily closes from the store. When the kept statistics miss together (after the
// evening top-up), the misses asked at about the same time are read in one batch (prices/batch.ts
// batchReader), a chunk query per few series; a stock the batch has no chart for is read on its own,
// from the store again (not basketChart, which would fall back to Yahoo).
const riskChart = batchReader((keys) => startStoredChartsBatch(keys, "2Y", { shared: false }), (t) => storedChart(t, "2Y"), { waitMs: GATHER_MS });

// The statistics, kept in the shared data cache. They are never WORKED OUT inside unstable_cache: an
// unstable_cache called inside another one skips the shared cache (Next's isNestedUnstableCache), and
// the price store's own reads are cached that way, as the index used to be (each stock's entry then
// read the index from the database again). So the work runs outside, and this cache only stores what
// it is handed (the pattern in protables/build.ts): its callback answers the statistics being stored
// (`handing`) and throws NotKept otherwise, so a lookup is a plain read that stores nothing. The key
// holds the Nifty 50's last stored close, so the evening's top-up is a new entry; with no clock and
// no tag an entry never goes stale, so Next never re-runs the callback in the background.
class NotKept extends Error {}
const handing = new Map<string, RiskStats>();
const handKey = (ticker: string, day: string) => `${ticker}|${day}`;
const keptRisk = unstable_cache(
  async (ticker: string, day: string): Promise<RiskStats> => {
    const r = handing.get(handKey(ticker, day));
    if (!r) throw new NotKept();
    return r;
  },
  ["projection-risk-2y-v3"],
  // Tagged with the price store's tag: the evening top-up expires it after every chunk it writes, so a
  // figure worked out while the day's closes were still arriving (keyed on the Nifty's day, which is
  // written first) is dropped and worked out again on the finished day.
  { revalidate: false, tags: [PRICES_TAG] },
);

/** A stock's statistics to the index's last close `day`: the kept copy, else worked out and kept. Null without a stored history. */
async function riskFor(ticker: string, index: PricePoint[], day: string): Promise<RiskStats | null> {
  let cache = true;
  try {
    return await keptRisk(ticker, day);
  } catch (e) {
    // Not kept yet: work it out and keep it. No data cache (a script) or a cache that failed: work it out only.
    if (!(e instanceof NotKept)) cache = false;
  }
  const pts = (await riskChart(ticker))?.points;
  if (!pts || pts.length < 2) return null;
  const r: RiskStats = { ...riskOf(pts, index), asOf: pts[pts.length - 1].t };
  if (!cache) return r;
  const key = handKey(ticker, day);
  handing.set(key, r);
  try {
    await keptRisk(ticker, day);
  } catch {
    // Not stored (the data cache refused it): this instance still installs it; the next load works it out again.
  } finally {
    handing.delete(key);
  }
  return r;
}

const stats = new Map<string, RiskStats>();
let loading: Promise<void> | null = null;
let checkedAt = 0;
// The load a request has already waited the full WAIT_MS for.
let waitedOn: Promise<void> | null = null;

/** A stock's installed price statistics, or null when they aren't loaded (yet). */
export function riskStatsFor(ticker: string): RiskStats | null {
  return stats.get(ticker) ?? null;
}

/**
 * Whether this instance is still loading its first statistics. Until they are in, every stock is
 * projected on the stand-ins (beta 1, volatility from the 52-week range), so a page says so and
 * refreshes itself (ProjectionStatsPending) rather than showing figures that change on the next
 * visit. A load that came back empty (the price store down) isn't pending: the stand-ins stay.
 */
export function riskStatsLoading(): boolean {
  return stats.size === 0 && loading !== null;
}

/** Loads every basket stock's price statistics (from the shared cache where it has them) and installs them. */
/**
 * `waitMs`: how long an instance with no statistics yet waits for its first load. Pages kept in the
 * cache for 15 minutes pass a longer wait, so the copy they cache isn't one on stand-ins (a refresh
 * there would only fetch the same copy again).
 */
export async function ensureRiskStats(opts: { waitMs?: number } = {}): Promise<void> {
  if (!loading && Date.now() - checkedAt < RECHECK_MS) return;
  if (!loading) {
    checkedAt = Date.now();
    const queue = listCompanyPages().map((p) => p.ticker);
    const got = new Map<string, RiskStats>();
    loading = indexSeries()
      .catch(() => null)
      .then((index) => {
        // No stored Nifty 50 series (the store down): nothing is worked out; the stand-ins stay.
        const day = index?.[index.length - 1]?.t;
        if (!index || !day) return;
        return Promise.all(
          Array.from({ length: CONCURRENCY }, async () => {
            for (let t = queue.shift(); t; t = queue.shift()) {
              const r = await riskFor(t, index, day).catch(() => null);
              if (r) got.set(t, r);
            }
          }),
        ).then(() => undefined);
      })
      .then(() => {
        // Nothing came back (the price store down): the statistics already installed stay, and the
        // instance tries again in a minute, not an hour.
        if (got.size) install(got);
        else checkedAt = Date.now() - RECHECK_MS + EMPTY_RETRY_MS;
        loading = null;
      });
  }
  const work = loading;
  // The hourly re-check with statistics already installed runs in the background: only an
  // instance with none yet waits, and only once per load (a basket page calls this up to three
  // times per view, and every view during a slow load would otherwise wait again).
  const long = opts.waitMs != null && opts.waitMs > WAIT_MS;
  const wait = stats.size === 0 && (long || waitedOn !== work);
  const waitMs = long ? opts.waitMs! : WAIT_MS;
  const done = wait && (await Promise.race([work.then(() => true), new Promise<false>((r) => setTimeout(() => r(false), waitMs))]));
  if (wait && !done) waitedOn = work;
  if (!done)
    try {
      after(() => work);
    } catch {
      // Outside a request (a build): nothing to keep alive.
    }
}

function install(got: Map<string, RiskStats>) {
  let changed = got.size !== stats.size;
  for (const [t, r] of got) {
    const had = stats.get(t);
    if (!had || had.asOf !== r.asOf || had.beta !== r.beta || had.vol !== r.vol) changed = true;
  }
  if (!changed) return;
  stats.clear();
  for (const [t, r] of got) stats.set(t, r);
  // Basket stocks carry their projection: rebuild them with the new statistics.
  invalidateDerived();
}
