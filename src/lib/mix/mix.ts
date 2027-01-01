// A mix: several picks looked at together in Pro tables or the Strategy tester. A pick is an industry
// (or policy or index), one stock, one of the reader's baskets, or their watchlist, written as
// "industry:<slug>", "stock:<TICKER>", "basket:<id>" or "watchlist". The mix is its picks in the order
// they were added, comma-joined, and lives in the page's link, so Back, a refresh and a bookmark keep
// it. Pure: the browser, the server and the tests share it.

export type MixTool = "pro" | "test";

/** Most companies a mix may hold, once a company in two picks is counted once. One industry by itself has no cap. */
export const MIX_LIMIT: Record<MixTool, number> = { pro: 150, test: 75 };
/** Most picks a link may carry: enough for a full mix of single stocks. */
const MAX_PICKS = 150;

export const WATCHLIST = "watchlist";

/** A pick as written in a link, tidied, or null when it isn't one. */
function cleanPick(raw: string): string | null {
  const s = raw.trim();
  if (s === WATCHLIST) return s;
  const cut = s.indexOf(":");
  const kind = s.slice(0, cut);
  const ref = s.slice(cut + 1);
  if (kind === "industry") return /^[a-z0-9-]{1,40}$/.test(ref) ? s : null;
  if (kind === "stock") return /^[A-Za-z0-9&.-]{1,20}$/.test(ref) ? `stock:${ref.toUpperCase()}` : null;
  if (kind === "basket") return /^[A-Za-z0-9_-]{1,64}$/.test(ref) ? s : null;
  return null;
}

/** The picks a link carries: unknown forms and repeats dropped, in order. */
export function parseMix(raw: string | null | undefined): string[] {
  const out: string[] = [];
  for (const part of (raw ?? "").split(",")) {
    const p = cleanPick(part);
    if (p && !out.includes(p)) out.push(p);
    if (out.length === MAX_PICKS) break;
  }
  return out;
}

export const formatMix = (picks: string[]) => picks.join(",");

/** Whether a mix holds something only the signed-in reader can open (their baskets, their watchlist). */
export const isPersonal = (picks: string[]) => picks.some((p) => p === WATCHLIST || p.startsWith("basket:"));

const readable = (v: string) => encodeURIComponent(v).replace(/%3A/g, ":").replace(/%2C/g, ",");

/** Where a mix opens as a Pro table. */
export const mixHref = (picks: string[]) => `/pro-tables/compare${picks.length ? `?mix=${readable(formatMix(picks))}` : ""}`;

/** Whether the picks are too many companies to show together. */
export const overLimit = (picks: string[], companies: number, tool: MixTool) => companies > MIX_LIMIT[tool] && !(picks.length === 1 && picks[0].startsWith("industry:"));

/** "Railways + Tata Power", or "Railways, Naval and 3 more" past three. */
export function mixName(names: string[]): string {
  return names.length <= 3 ? names.join(" + ") : `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}

// ---- the Strategy tester's side: it opens on a stock or a basket, and a mix is one kind of basket.

export type Where = { scope: "stock" | "basket"; target: string };
const MIX = "mix:";
export const isMixTarget = (target: string) => target.startsWith(MIX);
/** The picks as a mix whatever their number: one that isn't in the tester's own menus still shows as a chip. */
export const mixOf = (picks: string[]): Where => ({ scope: "basket", target: MIX + formatMix(picks) });

/** What the tester opens for these picks: one alone is the stock, industry or basket itself. Null for none. */
export function whereOf(picks: string[]): Where | null {
  if (!picks.length) return null;
  const [p] = picks;
  if (picks.length > 1 || p === WATCHLIST) return mixOf(picks);
  if (p.startsWith("stock:")) return { scope: "stock", target: p.slice("stock:".length) };
  return { scope: "basket", target: p.startsWith("basket:") ? p.slice("basket:".length) : p };
}

/** The picks behind what the tester is open on (whereOf's inverse). */
export function picksOf(w: Where): string[] {
  if (w.scope === "stock") return [`stock:${w.target}`];
  if (isMixTarget(w.target)) return parseMix(w.target.slice(MIX.length));
  return [w.target.startsWith("industry:") ? w.target : `basket:${w.target}`];
}
