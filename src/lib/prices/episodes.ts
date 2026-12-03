// Past windows read from the price store: each stock's close-to-close move between two days, and
// the page's index over the same days, for the explorer's "last time this happened" episodes. Only the
// Nifty 50's stocks and the index keep history that old (refresh.ts `deep`); others answer for the
// last five years. Past prices don't change, so an answer is kept for a day. A broad index with no
// stored closes through a window (not imported yet, or a window before its stored history) is read
// from Yahoo's daily history instead, as the charts fall back to it.
import { prisma } from "@/lib/prisma";
import { cached } from "@/lib/live/cache";
import { HISTORY_FROM, yahooDailyFor } from "@/lib/live/yahoo";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";

const DAY = 86_400_000;
// A stock whose first stored close is more than this after the window opens wasn't trading yet.
const LISTED_SLACK_DAYS = 7;

export type EpisodeWindow = { from: string; to: string };
export type EpisodeResult = EpisodeWindow & {
  /** The page's index move over the window, %, or null where the index has no history then (Nifty 50: before Sep 2007). */
  index: number | null;
  /** Each stock's move, %; absent for a stock not trading through the whole window. */
  stocks: Record<string, number>;
};

type Close = { key: string; day: Date; close: number };

/** The window's move for every key that traded through it (first close on/after `from`, last on/before `to`). */
export function windowMoves(firsts: Close[], lasts: Close[], w: EpisodeWindow): Map<string, number> {
  const from = Date.parse(`${w.from}T00:00:00Z`);
  const end = new Map(lasts.map((r) => [r.key, r]));
  const out = new Map<string, number>();
  for (const a of firsts) {
    const b = end.get(a.key);
    if (!b || b.day <= a.day || a.close <= 0) continue;
    // Listed after the window opened, or a history cut (a demerged business's old prices) falls inside it.
    if (a.day.getTime() - from > LISTED_SLACK_DAYS * DAY) continue;
    const cut = HISTORY_FROM[a.key];
    if (cut && w.from < cut) continue;
    out.set(a.key, (b.close / a.close - 1) * 100);
  }
  return out;
}

/** An index's move over a window from its daily closes (oldest first), read as windowMoves reads stored ones; null when they don't run through it. */
export function indexMoveFrom(points: readonly { t: string; c: number }[], key: string, w: EpisodeWindow): number | null {
  const inside = points.filter((p) => p.t >= w.from && p.t <= w.to);
  if (inside.length < 2) return null;
  const close = (p: { t: string; c: number }): Close => ({ key, day: new Date(`${p.t}T00:00:00Z`), close: p.c });
  return windowMoves([close(inside[0])], [close(inside[inside.length - 1])], w).get(key) ?? null;
}

// Yahoo's whole daily history of an index (back to 2000), once a day an instance; a failed read is held a minute (cached()).
const yahooIndexHistory = (symbol: string) =>
  cached(`episode-index:${symbol}`, DAY, () => yahooDailyFor(symbol, Math.ceil((Date.now() - Date.parse("2000-01-01T00:00:00Z")) / DAY)).catch(() => null));

/**
 * The fallback is for the broad indices only. The Nifty 50's stored history is Yahoo's own, from where
 * Yahoo's starts (Sep 2007), so Yahoo has nothing more for it and its page stays as it was.
 */
export const yahooFallbackFor = (indexSymbol: string) => indexSymbol !== BENCHMARKS.nifty50.symbol;

async function readWindow(keys: string[], w: EpisodeWindow): Promise<Map<string, number>> {
  const from = new Date(`${w.from}T00:00:00Z`);
  const to = new Date(`${w.to}T00:00:00Z`);
  const [firsts, lasts] = await Promise.all([
    prisma.$queryRaw<Close[]>`SELECT DISTINCT ON ("key") "key", "day", "close" FROM "PriceBar" WHERE "key" = ANY(${keys}) AND "day" >= ${from} AND "day" <= ${to} ORDER BY "key", "day" ASC`,
    prisma.$queryRaw<Close[]>`SELECT DISTINCT ON ("key") "key", "day", "close" FROM "PriceBar" WHERE "key" = ANY(${keys}) AND "day" >= ${from} AND "day" <= ${to} ORDER BY "key", "day" DESC`,
  ]);
  return windowMoves(firsts, lasts, w);
}

/** Every given stock's move, and the index's (default the Nifty 50), over each window. */
export async function episodeMoves(tickers: string[], windows: EpisodeWindow[], indexSymbol: string = BENCHMARKS.nifty50.symbol): Promise<EpisodeResult[]> {
  const index = indexSymbol;
  const keys = [...new Set([...tickers, index])].sort();
  // Answers whose index move is missing only because Yahoo couldn't be read: held 10 s, not a day.
  const partial = new WeakSet<EpisodeResult>();
  return Promise.all(
    windows.map((w) =>
      cached(
        `episode2:${index}:${w.from}:${w.to}:${keys.join(",")}`,
        DAY,
        async () => {
          const moves = await readWindow(keys, w);
          const stocks: Record<string, number> = {};
          for (const t of tickers) {
            const m = moves.get(t);
            if (m != null) stocks[t] = m;
          }
          let move = moves.get(index) ?? null;
          let failed = false;
          if (move == null && yahooFallbackFor(index)) {
            const h = await yahooIndexHistory(index);
            if (h) move = indexMoveFrom(h.points, index, w);
            else failed = true;
          }
          const out: EpisodeResult = { ...w, index: move, stocks };
          if (failed) partial.add(out);
          return out;
        },
        (r) => partial.has(r),
      ),
    ),
  );
}
