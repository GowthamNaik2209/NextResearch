// Pro tables: the visitor's chip set, sort and the table they produce. Pure (no server imports) so the
// browser, the API and the tests share it.
import { sortRows } from "@/lib/sort-rows";
import { PRO_METRIC_BY_ID, type ProMetric, type ProValue } from "./catalogue";

export type ProChip = { id: string; on: boolean };
export type ProSort = { id: string; desc: boolean };
export type ProPref = { chips: ProChip[]; sort: ProSort };
/** A company's place in one layer of the industry: the layer's name and the company's exposure there (labels). */
export type ProZone = { label: string; exposure: string | null; strength: string | null };
/**
 * zones: the layers the company is in, by layer id (the 3D map's zone id). flag: figures shown from a
 * latest year the site flags as a one-off, by metric id, with the note (the page marks them ⚠).
 */
export type ProRow = { ticker: string; name: string; layer: string; values: Record<string, ProValue>; why: Record<string, string>; zones?: Record<string, ProZone>; flag?: Record<string, string> };

/** An industry's Pro table as /api/industry/<slug>/pro answers it (built by ./build.ts on the server). */
export type ProTableData = {
  slug: string;
  name: string;
  /** figures: the company-table snapshot; prices: the price figures' day (the last bar day read before their first run); holdings: the latest quarter end used (all YYYY-MM-DD). */
  asOf: { figures: string; prices: string | null; holdings: string | null };
  rows: ProRow[];
  /** Stocks whose price series were still loading: ask again shortly. */
  pending: string[];
  /** Not complete yet (stocks pending, price statistics, the industry comparison or the shareholding still loading): not kept, ask again. */
  partial: boolean;
};

const MCAP_SORT: ProSort = { id: "mcap", desc: true };

const chipSet = (on: string[], off: string[]): ProChip[] => [...on.map((id) => ({ id, on: true })), ...off.map((id) => ({ id, on: false }))];

export const DEFAULT_PREF: ProPref = {
  chips: chipSet(
    ["mcap", "pe", "roce", "revGrowth", "netMargin", "ret1y", "trendPct", "rsi14", "aboveSma200"],
    ["pb", "promoters", "base1"],
  ),
  sort: MCAP_SORT,
};

// A phone starts with four columns (more are added from "+ Add metrics"). Where most of the industry is
// lenders or insurers, which have no ROCE, price to book takes its place.
const PHONE_PREF: ProPref = { chips: chipSet(["mcap", "pe", "roce", "ret1y"], []), sort: MCAP_SORT };
const PHONE_PREF_LENDERS: ProPref = { chips: chipSet(["mcap", "pe", "pb", "ret1y"], []), sort: MCAP_SORT };

/** The starting set on a phone, for a reader who has not changed theirs. */
export function phonePref(rows: ProRow[]): ProPref {
  const noRoce = rows.filter((r) => r.values.roce == null && /^Not meaningful/.test(r.why.roce ?? "")).length;
  return rows.length > 0 && noRoce * 2 > rows.length ? PHONE_PREF_LENDERS : PHONE_PREF;
}

/** Sorting by a column that is no longer shown goes back to market cap. */
function settle(chips: ProChip[], sort: ProSort): ProPref {
  const ok = sort.id === "name" || chips.some((c) => c.on && c.id === sort.id);
  return { chips, sort: ok ? sort : { ...MCAP_SORT } };
}

export function addChip(p: ProPref, id: string): ProPref {
  const has = p.chips.some((c) => c.id === id);
  const chips = has ? p.chips.map((c) => (c.id === id ? { ...c, on: true } : c)) : [...p.chips, { id, on: true }];
  return { chips, sort: p.sort };
}

export function removeChip(p: ProPref, id: string): ProPref {
  return settle(p.chips.filter((c) => c.id !== id), p.sort);
}

export function toggleChip(p: ProPref, id: string): ProPref {
  return settle(p.chips.map((c) => (c.id === id ? { ...c, on: !c.on } : c)), p.sort);
}

export function moveChip(p: ProPref, from: number, to: number): ProPref {
  const n = p.chips.length;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= n || to >= n || from === to) return p;
  const chips = [...p.chips];
  const [c] = chips.splice(from, 1);
  chips.splice(to, 0, c);
  return { chips, sort: p.sort };
}

/**
 * One layer's companies (the 3D map's "Compare companies"): the rows in layer `id`, with the layer under
 * the name, Exposure and Exposure strength read for that layer rather than the company's first, and Share of revenue
 * and Size rank worked out within the layer. `label` is the layer's name,
 * null when no row is in it. With no layer, the rows as they are.
 */
export function layerRows(rows: ProRow[], id: string | null): { rows: ProRow[]; label: string | null } {
  if (!id) return { rows, label: null };
  let label: string | null = null;
  const out: ProRow[] = [];
  for (const r of rows) {
    const z = r.zones?.[id];
    if (!z) continue;
    label ??= z.label;
    const why = { ...r.why };
    delete why.exposure;
    delete why.strength;
    if (!z.exposure) why.exposure = "Not classified here";
    if (!z.strength) why.strength = "Not classified here";
    out.push({ ...r, layer: z.label, values: { ...r.values, exposure: z.exposure, strength: z.strength }, why });
  }
  addPageRanks(out);
  return { rows: out, label };
}

/**
 * The two figures that compare a company with the rest of the rows given (the industry, or one layer of it):
 * its share of their latest-year revenue, and its rank by market cap (1 = largest). In place.
 */
export function addPageRanks(rows: ProRow[]) {
  const fin = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
  const revOf = (r: ProRow) => (fin(r.values.revenue) && (r.values.revenue as number) > 0 ? (r.values.revenue as number) : null);
  const total = rows.reduce((sum, r) => sum + (revOf(r) ?? 0), 0);
  const bySize = rows.filter((r) => fin(r.values.mcap)).sort((a, b) => (b.values.mcap as number) - (a.values.mcap as number));
  const rank = new Map(bySize.map((r, i) => [r.ticker, i + 1]));
  for (const r of rows) {
    const v = revOf(r);
    r.values.revShare = v != null && total > 0 ? (v / total) * 100 : null;
    if (r.values.revShare == null) r.why.revShare = "No revenue reported";
    else delete r.why.revShare;
    r.values.sizeRank = rank.get(r.ticker) ?? null;
    if (r.values.sizeRank == null) r.why.sizeRank = "No market cap";
    else delete r.why.sizeRank;
  }
}

export type ChipRect = { i: number; left: number; right: number; top: number; bottom: number };

/** How far from the nearest chip a dragged chip can be let go and still land (px). Further away cancels the drag. */
export const DROP_REACH = 48;

/**
 * Where a dragged chip is let go: the chip nearest the pointer (within DROP_REACH; being off by a line
 * weighs more than being off sideways) and whether the pointer is past its middle. A gap between two
 * chips or just past the end of a line still counts. Null when every chip is further away.
 */
export function dropSpot(rects: ChipRect[], x: number, y: number): { i: number; after: boolean } | null {
  let best: { r: ChipRect; score: number } | null = null;
  for (const r of rects) {
    const dx = Math.max(r.left - x, 0, x - r.right);
    const dy = Math.max(r.top - y, 0, y - r.bottom);
    if (Math.hypot(dx, dy) > DROP_REACH) continue;
    const score = dx + 4 * dy;
    if (!best || score < best.score) best = { r, score };
  }
  return best && { i: best.r.i, after: x > (best.r.left + best.r.right) / 2 };
}

/** moveChip's `to` for the chip at `from` let go at `spot`: in front of the spot's chip, or behind it. */
export function dropIndex(from: number, spot: { i: number; after: boolean }): number {
  const pos = spot.after ? spot.i + 1 : spot.i;
  return from < pos ? pos - 1 : pos;
}

/** The next sort after tapping a header: text A to Z, lower-is-better low to high, the rest high to low; a second tap flips. */
export function nextProSort(sort: ProSort, id: string): ProSort {
  if (sort.id === id) return { id, desc: !sort.desc };
  const m = PRO_METRIC_BY_ID.get(id);
  const desc = id === "name" || !m ? false : m.format === "text" ? false : !m.lowFirst;
  return { id, desc };
}

const sortValue = (r: ProRow, id: string): number | string | null => {
  if (id === "name") return r.name;
  const v = r.values[id];
  if (v == null) return null;
  return typeof v === "boolean" ? (v ? 1 : 0) : v;
};

export function applyTable(rows: ProRow[], p: ProPref): { rows: ProRow[]; columns: ProMetric[]; leftOut: number; noReading: number; filters: ProMetric[] } {
  const columns: ProMetric[] = [];
  for (const c of p.chips) {
    const m = c.on ? PRO_METRIC_BY_ID.get(c.id) : undefined;
    if (m) columns.push(m);
  }
  const filters = columns.filter((m) => m.pass);
  const kept = rows.filter((r) => filters.every((m) => m.pass!(r.values[m.id] ?? null)));
  const noReading = filters.length ? rows.filter((r) => filters.some((m) => (r.values[m.id] ?? null) === null)).length : 0;
  return {
    rows: sortRows(kept, p.sort, (r) => sortValue(r, p.sort.id)),
    columns,
    leftOut: rows.length - kept.length,
    noReading,
    filters,
  };
}

/** Reads a saved set (from the account or the browser): drops unknown and duplicate ids, repairs a bad sort, and falls back to the default set for junk. */
export function parsePref(raw: unknown): ProPref {
  if (!raw || typeof raw !== "object") return DEFAULT_PREF;
  const o = raw as { chips?: unknown; sort?: unknown };
  if (!Array.isArray(o.chips)) return DEFAULT_PREF;
  const seen = new Set<string>();
  const chips: ProChip[] = [];
  for (const c of o.chips) {
    if (!c || typeof c !== "object") continue;
    const { id, on } = c as { id?: unknown; on?: unknown };
    if (typeof id !== "string" || !PRO_METRIC_BY_ID.has(id) || seen.has(id)) continue;
    seen.add(id);
    chips.push({ id, on: on !== false });
  }
  if (!chips.length) return DEFAULT_PREF;
  const s = o.sort as { id?: unknown; desc?: unknown } | undefined;
  const sort: ProSort = s && typeof s.id === "string" && typeof s.desc === "boolean" ? { id: s.id, desc: s.desc } : { ...MCAP_SORT };
  return settle(chips, sort);
}

/** Signing in: the account's set wins; with none saved, the browser's set is kept and should be uploaded. */
export function mergePrefs(local: ProPref | null, account: ProPref | null): { pref: ProPref; upload: boolean } {
  if (account) return { pref: account, upload: false };
  if (local) return { pref: local, upload: true };
  return { pref: DEFAULT_PREF, upload: false };
}

/** Most chips a saved set may carry (the catalogue is far smaller; this only bounds a hostile body). */
export const MAX_PREF_CHIPS = 120;

/** The PUT body check: `{ pref }` with at most 120 `{ id: string; on: boolean }` chips, then cleaned by parsePref. Anything else is null. */
export function readPrefBody(raw: unknown): ProPref | null {
  if (!raw || typeof raw !== "object") return null;
  const pref = (raw as { pref?: unknown }).pref;
  if (!pref || typeof pref !== "object") return null;
  const chips = (pref as { chips?: unknown }).chips;
  if (!Array.isArray(chips) || chips.length > MAX_PREF_CHIPS) return null;
  for (const c of chips) {
    if (!c || typeof c !== "object") return null;
    const { id, on } = c as { id?: unknown; on?: unknown };
    if (typeof id !== "string" || typeof on !== "boolean") return null;
  }
  return parsePref(pref);
}
