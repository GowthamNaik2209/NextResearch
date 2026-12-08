// Past windows read from the price store: each stock's close-to-close move between two days, and
// the page's index over the same days, for the explorer's "last time this happened" episodes. Only the
// Nifty 50's stocks and the index keep history that old (refresh.ts `deep`); others answer for the
// last five years. Past prices don't change, so an answer is kept for a day. A broad index with no
// stored closes through a window (not imported yet, or a window before its stored history) is read
// from Yahoo's daily history instead, as the charts fall back to it.
//
// Only the windows the content defines are read (scenarioWindows: each scenario's "last time this
// happened"), one after another through the price store's read gate, and each is two index seeks
// per stock on PriceBar's (key, day) primary key rather than a scan of every bar in the window.
import { prisma } from "@/lib/prisma";
import { cached } from "@/lib/live/cache";
import { HISTORY_FROM, yahooDailyFor } from "@/lib/live/yahoo";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { listScenarios } from "@/lib/sector-content/scenarios";
import { gatedStoreRead } from "./store";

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

/** `from:to` of every episode the page's scenarios define: the only windows /api/episodes reads. */
export function scenarioWindows(slug: string): Set<string> {
  const out = new Set<string>();
  for (const sc of listScenarios(slug)) if (sc.episode) out.add(`${sc.episode.from}:${sc.episode.to}`);
  return out;
}

/**
 * The `w` parameter's windows (`from:to,from:to`), each one the page's scenarios define, without
 * repeats; or why it is refused. An answer is only ever for windows the content has, so neither the
 * database nor the cache can be handed made-up ones.
 */
export function parseWindows(param: string, allowed: ReadonlySet<string>): { windows: EpisodeWindow[] } | { error: string } {
  const parts = [...new Set(param.split(",").filter(Boolean))];
  if (!parts.length) return { error: "no windows" };
  if (parts.length > allowed.size) return { error: "too many windows" };
  const windows: EpisodeWindow[] = [];
  for (const part of parts) {
    if (!allowed.has(part)) return { error: "unknown window" };
    const [from, to] = part.split(":");
    windows.push({ from, to });
  }
  return { windows };
}

type Ends = { key: string; fday: Date; fclose: number; lday: Date; lclose: number };

// Each key's first and last close inside the window: two seeks on the (key, day) primary key per key,
// not a scan of every bar in it (a deep-history window over the Nifty 500 is millions of rows).
async function readWindow(keys: string[], w: EpisodeWindow): Promise<Map<string, number>> {
  const rows = await gatedStoreRead(
    () => prisma.$queryRaw<Ends[]>`
      SELECT k."key", f."day" AS "fday", f."close" AS "fclose", l."day" AS "lday", l."close" AS "lclose"
      FROM unnest(${keys}::text[]) AS k("key")
      CROSS JOIN LATERAL (
        SELECT b."day", b."close" FROM "PriceBar" b
        WHERE b."key" = k."key" AND b."day" >= ${w.from}::date AND b."day" <= ${w.to}::date
        ORDER BY b."day" ASC LIMIT 1
      ) f
      CROSS JOIN LATERAL (
        SELECT b."day", b."close" FROM "PriceBar" b
        WHERE b."key" = k."key" AND b."day" >= ${w.from}::date AND b."day" <= ${w.to}::date
        ORDER BY b."day" DESC LIMIT 1
      ) l`,
  );
  return windowMoves(
    rows.map((r) => ({ key: r.key, day: r.fday, close: r.fclose })),
    rows.map((r) => ({ key: r.key, day: r.lday, close: r.lclose })),
    w,
  );
}

/** Every given stock's move, and the index's (default the Nifty 50), over each window. */
export async function episodeMoves(tickers: string[], windows: EpisodeWindow[], indexSymbol: string = BENCHMARKS.nifty50.symbol): Promise<EpisodeResult[]> {
  const index = indexSymbol;
  const keys = [...new Set([...tickers, index])].sort();
  // Answers whose index move is missing only because Yahoo couldn't be read: held 10 s, not a day.
  const partial = new WeakSet<EpisodeResult>();
  // One window at a time: each read waits its turn at the gate rather than queueing them all at once.
  const out: EpisodeResult[] = [];
  for (const w of windows) {
    out.push(
      await cached(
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
    );
  }
  return out;
}
