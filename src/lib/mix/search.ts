// The "+ Add" list's search, client-safe: groups of picks (./mix.ts) with the companies each holds, so
// the list can say what fits before it is added.
import { overLimit, type MixTool } from "./mix";

export type PickItem = { id: string; name: string; /** Other words people use for it (a stock's ticker). */ also?: string; tickers: string[] };
export type PickGroup = { label: string; items: PickItem[] };
/** /api/picks/covered: the industries, policies and indices, and every covered stock as [ticker, name]. */
export type CoveredPicks = { groups: PickGroup[]; stocks: [string, string][] };
/** /api/picks/mine: the signed-in reader's baskets and watchlist. */
export type MyPicks = { signedIn: boolean; groups: PickGroup[] };

/** Most stocks listed for one search. */
const MAX_STOCKS = 20;

export const wordsOf = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Whether every word typed starts a word of the entry ("ai" finds "AI", not "Railways"), or sits in its name written as one word ("nifty50"). */
export function matches(item: { name: string; also?: string }, typed: string[]): boolean {
  const words = wordsOf(`${item.name} ${item.also ?? ""}`);
  const joined = wordsOf(item.name).join("");
  return typed.every((t) => words.some((w) => w.startsWith(t) || (t.length > 3 && t === `${w}s`)) || (t.length > 3 && joined.includes(t)));
}

export const stockItem = ([ticker, name]: [string, string]): PickItem => ({ id: `stock:${ticker}`, name, also: ticker, tickers: [ticker] });

const plain = (s: string) => wordsOf(s).join(" ");

/** Whether the search is this entry's whole name, or its ticker (`also` holds an industry's other words, which don't count). */
export function isExact(item: { id?: string; name: string; also?: string }, q: string): boolean {
  const typed = q.trim();
  return !!typed && ((!!item.id?.startsWith("stock:") && item.also === typed.toUpperCase()) || (!!plain(typed) && plain(item.name) === plain(typed)));
}

/**
 * Whether an entry fits a search: its words (matches), and any "x&y" typed as one word found as written
 * or as the initials it stands for ("m&m": Mahindra & Mahindra, not every name with a word in m).
 */
export function fits(q: string): (item: { name: string; also?: string }) => boolean {
  const typed = wordsOf(q);
  const joined = q.toLowerCase().match(/[a-z0-9]+(?:&[a-z0-9]+)+/g) ?? [];
  return (item) => {
    if (!typed.length || !matches(item, typed)) return false;
    const text = `${item.name} ${item.also ?? ""}`.toLowerCase();
    const initials = wordsOf(item.name).map((w) => w[0]).join("");
    return joined.every((j) => text.includes(j) || initials.startsWith(j.replaceAll("&", "")));
  };
}

/** Groups with the one holding an exact match first, the rest in their own order. */
export function exactFirst<T extends { items: { id?: string; name: string; also?: string }[] }>(groups: T[], q: string): T[] {
  const at = groups.findIndex((g) => g.items.some((i) => isExact(i, q)));
  return at > 0 ? [groups[at], ...groups.filter((_, i) => i !== at)] : groups;
}

/**
 * The groups to list for a search: everything but the stocks when nothing is typed, the matches
 * otherwise, stocks last. A name or ticker typed in full comes first, its group with it.
 */
export function searchPicks(groups: PickGroup[], stocks: CoveredPicks["stocks"], q: string): PickGroup[] {
  if (!q.trim()) return groups.filter((g) => g.items.length > 0);
  const fit = fits(q);
  const start = q.trim().toLowerCase();
  const rank = (i: PickItem) => (isExact(i, q) ? 0 : i.also?.toLowerCase().startsWith(start) || i.name.toLowerCase().startsWith(start) ? 1 : 2);
  const found = groups.map((g) => ({ ...g, items: g.items.filter(fit).sort((a, b) => Number(isExact(b, q)) - Number(isExact(a, q))) }));
  const hits = stocks.map(stockItem).filter((i) => isExact(i, q) || fit(i));
  hits.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  return exactFirst([...found, { label: "Stocks", items: hits.slice(0, MAX_STOCKS) }].filter((g) => g.items.length > 0), q);
}

export type PickState = "ok" | "added" | "inside" | "over";

/**
 * What adding an item to a mix would do. added: already a pick. inside: every company in it is
 * there already. over: too many companies together.
 */
export function pickState(item: PickItem, current: string[], have: ReadonlySet<string>, tool: MixTool): PickState {
  if (current.includes(item.id)) return "added";
  const fresh = item.tickers.filter((t) => !have.has(t)).length;
  if (current.length && !fresh) return "inside";
  return overLimit([...current, item.id], have.size + fresh, tool) ? "over" : "ok";
}

/** What Enter in the search box adds: the entry typed in full, else the first listed that can be added. Nothing when the one typed in full can't be. */
export function enterPick(shown: PickGroup[], q: string, stateOf: (item: PickItem) => PickState): PickItem | null {
  const items = shown.flatMap((g) => g.items);
  const exact = items.filter((i) => isExact(i, q));
  return (exact.length ? exact : items).find((i) => stateOf(i) === "ok") ?? null;
}
