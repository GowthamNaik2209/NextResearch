// The IPO decks' moving facts from the database (table IpoLive), held in memory and laid over the
// authored decks. A deck's written analysis lives in code (./<slug>.ts) and changes only when the
// deck is rerun; the facts that move day to day - price band, size, valuation, dates, anchor book,
// subscription, listing prices - are written by the daily IPO check (scripts/ipo-live-set.ts,
// docs/IPO-DAILY-UPDATE.md) and win over the code's values. With no row (or before a load), the
// deck shows what the code says. Pure and server/client safe; ./live-load.ts installs the rows.
import type { IpoLive, IpoReport, IpoSource } from "./types";

/** The `issue` terms the daily check may set. */
export const LIVE_ISSUE_KEYS = ["size", "totalCr", "freshCr", "ofsCr", "priceBand", "issuePrice", "lotSize", "valuation", "valuationCr", "reservation"] as const;
export type IpoLiveIssue = Partial<Pick<IpoReport["issue"], (typeof LIVE_ISSUE_KEYS)[number]>>;

/** One IpoLive row: the facts laid over one deck. */
export type IpoLivePatch = {
  /** Day the facts were last checked against the news, "7 Dec 2026". */
  checked: string;
  issue?: IpoLiveIssue;
  /** Merged into the deck's `live` block; `dates` key by key. A deck without one gets it from here. */
  live?: Partial<Omit<IpoLive, "checked" | "dates">> & { dates?: Partial<IpoLive["dates"]> };
  /** Pages the figures came from, listed after the deck's own (the first, the offer document, always stays). */
  sources?: IpoSource[];
};

const MAX_ROWS = 8;
const MAX_SOURCES = 8;

let patches: Record<string, IpoLivePatch> = {};
let version = 0;

export function installIpoLive(rows: Record<string, IpoLivePatch>) {
  patches = { ...rows };
  version++;
}

/** Bumps on every install, so decks built from the facts know when to rebuild. */
export function ipoLiveVersion(): number {
  return version;
}

export function ipoLivePatch(slug: string): IpoLivePatch | null {
  return patches[slug] ?? null;
}

/** Rows `live` builds (live.ts): anchor, open, close, allotment, listing. */
const generatedRows = (l: IpoLive) => 2 + (l.dates.anchor ? 1 : 0) + (l.dates.allotment ? 1 : 0) + (l.dates.listing ? 1 : 0);

/** Combine a stored row with an update (the daily check's): issue terms and live keys replace, dates merge key by key, sources add up. */
export function combinePatches(a: IpoLivePatch | null, b: IpoLivePatch): IpoLivePatch {
  if (!a) return b;
  const live = a.live || b.live ? { ...a.live, ...b.live, dates: { ...a.live?.dates, ...b.live?.dates } } : undefined;
  const seen = new Set((a.sources ?? []).map((s) => s.url));
  return {
    checked: b.checked,
    issue: { ...a.issue, ...b.issue },
    ...(live ? { live } : {}),
    sources: [...(a.sources ?? []), ...(b.sources ?? []).filter((s) => !seen.has(s.url))],
  };
}

/** The deck with a row's facts laid over it (not yet expanded: ./live.ts builds the rows and sentence). */
export function mergeIpoLive<T extends IpoReport>(r: T, p: IpoLivePatch | null): T {
  if (!p) return r;
  const issue = { ...r.issue };
  for (const k of LIVE_ISSUE_KEYS) if (p.issue && Object.hasOwn(p.issue, k)) (issue as Record<string, unknown>)[k] = p.issue[k];

  let live = r.live;
  if (p.live) live = { ...r.live, ...p.live, checked: p.checked, dates: { ...r.live?.dates, ...p.live.dates } } as IpoLive;
  else if (live) live = { ...live, checked: p.checked };
  // A row that would date a deck without an opening and closing day is ignored rather than break the
  // page (scripts/ipo-live-set.ts refuses to write one; this guards a hand-edited row).
  if (live && (typeof live.dates?.open !== "string" || typeof live.dates?.close !== "string")) live = r.live;

  let { timeline, status } = r;
  if (live && !r.live) {
    // Dated from the table: authored milestones still to come (a reported launch window) are superseded,
    // and the stage moves on from "approved" so the dates can roll it.
    timeline = timeline.filter((t) => t.done);
    status = { ...status, stage: status.stage === "approved" || status.stage === "filed" ? "upcoming" : status.stage, detail: "" };
  }
  if (live) timeline = timeline.slice(Math.max(0, timeline.length - Math.max(0, MAX_ROWS - generatedRows(live))));

  const seen = new Set(r.sources.map((s) => s.url));
  const added = (p.sources ?? []).filter((s) => !seen.has(s.url));
  const sources = added.length ? [r.sources[0], ...[...r.sources.slice(1), ...added].slice(-(MAX_SOURCES - 1))] : r.sources;

  return { ...r, issue, live, timeline, status, sources };
}
