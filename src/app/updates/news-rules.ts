// Two rules of the News view, both read from the tag the site already gives every headline (the
// reason classifyTone returns, shown beside the source): which headlines only report a share-price
// move, and which headline leads the view. Pure, so the rules are tested in news-rules.test.ts.
import { classifyTone, type Tone } from "@/lib/news-tone";
import type { FilingType } from "@/lib/filings/classify";

/** The tags of a headline whose only news is the share price: a move, a high or low, a circuit. */
export const PRICE_MOVE_TAGS: ReadonlySet<string> = new Set(["Shares rise", "Shares fall", "52-week high", "52-week low", "Record high", "Upper circuit", "Lower circuit"]);

/** The tags of a reported quarter (not a results date, preview or call). */
export const RESULTS_TAGS: ReadonlySet<string> = new Set([
  "Profit up",
  "Profit down",
  "Revenue up",
  "Revenue down",
  "Returns to profit",
  "Loss narrows",
  "Loss widens",
  "Net loss",
  "Results beat",
  "Results miss",
  "Strong results",
  "Weak results",
  "Mixed results",
]);
const ORDER_TAG = "Order win";

export type Tagged<T> = T & { tone: Tone; /** "Order win", "Shares fall"...; empty when nothing specific matched. */ tag: string; priceMove: boolean };

export function tagNews<T extends { headline: string }>(items: T[]): Tagged<T>[] {
  return items.map((n) => {
    const { tone, reason } = classifyTone(n.headline);
    return { ...n, tone, tag: reason, priceMove: PRICE_MOVE_TAGS.has(reason) };
  });
}

/**
 * What the list under the filter row shows, from the tagged headlines in view (the picked industry's, or
 * the reader's watchlist companies'): the headlines after both filters, each tone's count as the tone tabs
 * show it (after the price-move filter, before the tone filter) and how many price-move headlines there
 * are to hide. `skip` is a headline shown elsewhere (the lead story), counted nowhere.
 */
export function listNews<T extends { tone: Tone; priceMove: boolean }>(all: T[], { tone, hideMoves, skip }: { tone?: Tone; hideMoves: boolean; skip?: T }): { items: T[]; counts: Record<Tone, number>; moves: number } {
  const pool = all.filter((n) => n !== skip);
  const rest = hideMoves ? pool.filter((n) => !n.priceMove) : pool;
  const counts: Record<Tone, number> = { pos: 0, neg: 0, neu: 0 };
  for (const n of rest) counts[n.tone]++;
  return { items: tone ? rest.filter((n) => n.tone === tone) : rest, counts, moves: pool.filter((n) => n.priceMove).length };
}

/** At most this many watchlist companies have their headlines read for one page, the newest saved first. */
export const WATCH_MAX = 40;

/** The watchlist companies whose headlines are read: each once, in the order given (newest saved first), up to `max`. */
export function watchTickers(saved: string[], max = WATCH_MAX): string[] {
  return [...new Set(saved)].slice(0, max);
}

export type LeadKind = "orders" | "results" | "latest";
type FilingRef = { ticker: string; type: FilingType; ts: number };

// A filing backs a headline when the same company made it within this long of the headline, either way.
const FILING_WINDOW_MS = 3 * 86_400_000;

/**
 * The exchange filing behind a headline: the same company's newest filing of the given kind (an order
 * filing for an order win, a results filing for results) made within three days of it. `filings` is newest first.
 */
export function filingBehind<F extends FilingRef>(headline: { ticker: string; ts: number }, kind: "orders" | "results", filings: F[]): F | null {
  return filings.find((f) => f.ticker === headline.ticker && f.type === kind && Math.abs(f.ts - headline.ts) <= FILING_WINDOW_MS) ?? null;
}

export type Lead<T, F> = { item: Tagged<T>; kind: "orders" | "results"; filing: F } | { item: Tagged<T>; kind: "latest"; filing: null };

/**
 * The headline that leads the view, from a list that is newest first: the newest order win or reported
 * result that the company has also filed with the exchange (the filing is shown with it). A headline's
 * words alone can be misread ("can it turn cyber threats into revenue growth?"), so without the filing
 * it does not lead. With none, the newest headline that is more than a price move; failing that, the
 * newest headline.
 */
export function pickLead<T extends { ticker: string; ts: number }, F extends FilingRef>(items: Tagged<T>[], filings: F[]): Lead<T, F> | null {
  for (const item of items) {
    const kind = item.tag === ORDER_TAG ? "orders" : RESULTS_TAGS.has(item.tag) ? "results" : null;
    const filing = kind && filingBehind(item, kind, filings);
    if (kind && filing) return { item, kind, filing };
  }
  const item = items.find((n) => !n.priceMove) ?? items[0];
  return item ? { item, kind: "latest", filing: null } : null;
}

/** What the lead's label says before its tag and industry. */
export const LEAD_LABEL: Record<LeadKind, string> = { orders: "Latest order win", results: "Latest results", latest: "Latest" };
