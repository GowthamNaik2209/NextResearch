// The Baskets page's industry table, worked out on the server: each industry basket's 1Y return,
// deepest fall and lead over the Nifty 50, from the same cached backtests and Nifty series the
// basket pages fetch through the API. So the table renders with its figures (instead of running a
// dozen backtests in the browser after the page shows) and reads the same as the basket page.
// Kept in Next's shared data cache per last close, so a visit doesn't wait for the backtests.
import { after } from "next/server";
import { unstable_cache } from "next/cache";
import { basketSymbolChart, PRICES_TAG } from "@/lib/prices/store";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { listIndustryBaskets } from "./industry";
import { backtestBasket, pricesPending } from "./run";
import { heldStrategy } from "./strategy";
import { benchPeriodRet, periodFigures } from "./periods";
import type { BasketFigures } from "./stats";
import type { PricePoint } from "./backtest";

const RANGE = "1Y" as const;
// Industries backtested at once; each reads up to 8 price histories at a time.
const CONCURRENCY = 3;
// How long the page waits for the shared cache. A hit answers in milliseconds; on a miss (the
// first visit after a deploy) the page goes out without figures, the browser fetches them as
// it always could, and the server keeps working so the cache is filled for every later visit.
const WAIT_MS = 1_500;

export type IndustryFigures = {
  /** By industry slug. */
  figs: Record<string, BasketFigures>;
  /** The Nifty 50's 1Y return over the period's window (periods.ts benchPeriodRet): every row's lead is measured against it. */
  benchRet: number | null;
};

// The Nifty 50's year of closes, as the price store answers it: from memory, else Next's shared data
// cache, which the evening top-up expires. Not kept again here: it would be an unstable_cache around
// the store's own, and the inner one would be skipped (below).
async function niftyYear(): Promise<PricePoint[]> {
  const pts = (await basketSymbolChart(BENCHMARKS.nifty50.symbol, RANGE))?.points;
  if (!pts?.length) throw new Error("no Nifty 50 series");
  return pts;
}

/** An industry's figures, worked out from its backtest and the Nifty's closes (`bench`, null without them). */
async function figureOf(slug: string, bench: PricePoint[] | null): Promise<BasketFigures> {
  const b = listIndustryBaskets().find((x) => x.slug === slug);
  if (!b?.stocks.length) throw new Error(`no stocks in ${slug}`);
  const bt = await backtestBasket(b.stocks.map((s) => s.ticker), RANGE, heldStrategy());
  // Not kept with a stock's prices still loading (a slow store read, or the store unreadable just
  // now): that would be a different basket's figure all day.
  if (pricesPending(bt)) throw new Error(`prices still loading for ${slug}`);
  // Over the period's fixed window, against the Nifty's change over it (periods.ts), as every table and card measures it.
  const fig = bt.points.length ? periodFigures(bt.points, bench, RANGE) : null;
  if (!fig) throw new Error(`no backtest for ${slug}`);
  return fig;
}

// Outside a Next server (a script) unstable_cache has no cache and throws: work it out without it.
const noNextCache = (e: unknown) => e instanceof Error && e.message.includes("incrementalCache missing");

// Each industry's figures, kept one by one in Next's shared data cache (every server instance reads
// it; the backtests' own cache is per instance, and Vercel starts fresh ones often), so a run cut
// short still keeps the industries it finished and the next visit carries on from there.
//
// A figure is never WORKED OUT inside unstable_cache: an unstable_cache called inside another one
// skips the shared cache (Next's isNestedUnstableCache), so every stock's price series the backtest
// reads would come from the database again instead of the store's shared copy. So the backtest runs
// outside, and this cache only stores what it is handed (the protables/build.ts pattern): its
// callback answers the figure being stored (`handing`) and throws NotKept otherwise, which makes a
// lookup a plain read that stores nothing. Keyed by the Nifty 50's last close (the backtests end on
// it), so a new trading day is a new entry. No clock and no tag: an entry never goes stale, so Next
// never re-runs the callback in the background (it would only throw NotKept); the next close is a
// new key. An error (a stock still loading, no backtest) is never kept: the next visit tries again.
class NotKept extends Error {}
const handing = new Map<string, BasketFigures>();
const handKey = (asOf: string, slug: string) => `${asOf}|${slug}`;
const keptFigure = unstable_cache(
  async (asOf: string, slug: string): Promise<BasketFigures> => {
    const fig = handing.get(handKey(asOf, slug));
    if (!fig) throw new NotKept();
    return fig;
  },
  // v6: handed over (v5 worked the backtest out inside the cache).
  ["industry-figures-1y-v6"],
  // Tagged with the price store's tag: the evening top-up expires it after every chunk it writes, so a
  // figure worked out while the day's closes were still arriving (keyed on the Nifty's day, which is
  // written first) is dropped and worked out again on the finished day.
  { revalidate: false, tags: [PRICES_TAG] },
);

/** An industry's figures for the Nifty's last close `asOf`: the kept copy, else worked out and handed to the cache. */
async function figureFor(asOf: string, slug: string, bench: PricePoint[]): Promise<BasketFigures> {
  try {
    return await keptFigure(asOf, slug);
  } catch (e) {
    if (noNextCache(e)) return figureOf(slug, bench);
    if (!(e instanceof NotKept)) throw e;
  }
  const fig = await figureOf(slug, bench);
  const key = handKey(asOf, slug);
  handing.set(key, fig);
  try {
    await keptFigure(asOf, slug);
  } catch (e) {
    // Not stored (the data cache refused it): the figure still goes out; the next visit works it out again.
    console.warn(`industry figures: ${slug} worked out but not kept`, e instanceof Error ? e.message : e);
  } finally {
    handing.delete(key);
  }
  return fig;
}

export async function industryFigures(): Promise<IndustryFigures> {
  const out: IndustryFigures = { figs: {}, benchRet: null };
  const queue = listIndustryBaskets().filter((b) => b.stocks.length).map((b) => b.slug);
  const work = niftyYear()
    .catch(() => null)
    .then(async (pts) => {
      if (pts) out.benchRet = benchPeriodRet(pts, RANGE);
      // No Nifty series (the store couldn't be read): worked out without the shared cache, so no day
      // keeps it (and the backtests, which need the Nifty's days too, mostly fail and are left to the browser).
      const asOf = pts?.[pts.length - 1]?.t;
      const figure = (slug: string) => (asOf && pts ? figureFor(asOf, slug, pts) : figureOf(slug, null));
      // A few at a time: a cached industry answers at once, one that isn't fetches up to 8 price histories.
      await Promise.all(
        Array.from({ length: CONCURRENCY }, async () => {
          for (let slug = queue.shift(); slug; slug = queue.shift()) {
            const fig = await figure(slug).catch(() => null);
            if (fig) out.figs[slug] = fig;
          }
        }),
      );
    });
  const done = await Promise.race([work.then(() => true), new Promise<false>((r) => setTimeout(() => r(false), WAIT_MS))]);
  // Not all there yet: the page goes with what it has (the browser fetches the rest) and the
  // server keeps filling the cache for the next visit.
  if (!done)
    try {
      after(() => work);
    } catch {
      // Outside a request (a build): nothing to keep alive.
    }
  // A copy: the work may still be filling `out`.
  return { figs: { ...out.figs }, benchRet: out.benchRet };
}
