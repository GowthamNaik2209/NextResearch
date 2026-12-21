// The nightly edition build (11:15 pm IST, retried at 11:40 pm) and the missed-build alert (11:55 pm).
// assembleEdition is pure: it takes every source already read (null for one that failed) and lays out
// the edition's sections. buildEdition does the reading, the publish gate and the one write; the
// retry rebuilds and keeps any section the first build had that the retry could not fill.
//
// Notes name the section a missing source hides ("global: ..."), so the retry can tell which ones it
// filled. An item appears in one edition only: the build marks every headline and filing it read for
// the covered day (and the previous day's late arrivals) with this edition's covered day.
import type { StoredFiling, StoredHeadline } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { classifyFiling, type FilingType } from "@/lib/filings/classify";
import { ensureFinancials } from "@/lib/financials/load";
import { breadth as breadthOf, fetchBhavcopy } from "@/lib/brief/bhavcopy";
import { mailerReady, sendBatch, type OutMail } from "@/lib/brief/mailer";
import { briefFlows, indexClose, settle } from "@/lib/brief/market";
import type { Breadth, BriefFlows, IndexClose } from "@/lib/brief/types";
import { storedCashDays, storedDeals, type DealView } from "@/lib/flows/query";
import { getFilingsForDay } from "@/lib/live/filings";
import { isCompanyHeadline, mapPool, NOISE_TITLE } from "@/lib/live/news";
import { getQuarters } from "@/lib/live/screener-company";
import { companyFinancials, listSectors } from "@/lib/sector-content";
import { dailyHome } from "./home";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { companySlug, getCompanyPage } from "@/lib/sector-content/companies";
import { listCompanyMetrics, type CompanyMetrics } from "@/lib/sector-content/insights";
import { CONTACT_EMAIL } from "@/lib/site";
import { weekAhead, windowAhead } from "./calendar";
import { dedupeFilings, filingHeadline, isRoundTrip } from "./clean";
import { buildCovers, editionDateFor, isPublished, istDay, publishAtFor } from "./dates";
import { pickLate, storeFilings } from "./filings-store";
import { signedPct } from "./format";
import { fetchIndiaVix, globalStrip, moveBetween } from "./global";
import { isReported, resultRow } from "./results";
import { shortName } from "./short-names";
import { sizeLine, sizeOf } from "./sizing";
import { buildSpotlight, slugsWith1M } from "./spotlight";
import { fetchOutlook } from "./outlook";
import { NSE_HOLIDAY_YEARS, isTradingDay } from "@/lib/financials/trading-day";
import {
  brief30, fitHeadline, indexHeadline, leadHeadline, nextSpotlight, pickLeadIndustry, pickLeadNames, rankStories,
  spotlightOrder, storyLead, type StoryCandidate,
} from "./stories";
import { tape, volumeMultiple, type Bar } from "./tape";
import type { AheadItem, EditionData, FlowsPart, GlobalRow, IndustryBlock, MarketPart, PreviewPart, ResultRow, SizedFiling, SpotlightPart, Story } from "./types";

/** The company table's latest full year (its figures run FY22..FY26), as spotlight.ts uses. */
const FY = 2026;
const DAY_MS = 86_400_000;
const STORIES = 7;
const BLOCK_ITEMS = 3;
const MOVERS = 3;
/** Deals that net to less than this after a round trip are dropped (as flows/query.ts drops sub-crore trades). */
const MIN_DEAL_CR = 1;
/** Screener reads for the Results section stop this long after the build starts; the rest show "figures not yet available". */
const RESULTS_BUDGET_MS = 200_000;

export type CompanyFacts = {
  name: string;
  /** The company page slug, only when /company/<slug> exists; never built from the ticker. */
  slug: string | null;
  /** The home industry or policy module (the site's primary industry). */
  home: string | null;
  revenueCr: number | null;
  netProfitCr: number | null;
  mcapCr: number | null;
  fy: number;
};

export type EditionInputs = {
  covers: string;
  /** The Nifty 50's bars from the price store (about six weeks to the covered day). */
  nifty: Bar[] | null;
  indices: IndexClose[] | null;
  flows: BriefFlows | null;
  breadth: Breadth | null;
  vix: { close: number; prev: number } | null;
  global: GlobalRow[] | null;
  /** Each industry and policy basket's 1-day return for the covered day. */
  basket1D: Record<string, number> | null;
  /** Covered companies' daily bars, oldest first, up to the covered day. */
  bars: Map<string, Bar[]> | null;
  headlines: StoredHeadline[];
  /** The covered day's stored filings; null when NSE did not answer and nothing was stored. */
  filings: StoredFiling[] | null;
  /** The previous covered day's late filings (filed after its last build). */
  late: StoredFiling[];
  /** The previous covered day's late headlines (published after its last sweep). */
  lateHeadlines: StoredHeadline[];
  deals: DealView[] | null;
  results: ResultRow[] | null;
  ahead: AheadItem[] | null;
  /** Covered companies' own dates (results meetings, ex-dividend, record) over the next 14 days, for the readers' personal sections; null when they did not load. */
  companyDates: AheadItem[] | null;
  companies: Map<string, CompanyFacts>;
  /** The live industry and policy modules (not muted, no index). */
  modules: { slug: string; name: string }[];
  /** Modules with a stored 1M basket return (the spotlight rotation skips the rest); null when unknown. */
  with1M: string[] | null;
  /** FII index-futures contracts on the covered day. */
  fiiFutures: { long: number; short: number } | null;
  previousSpotlight: string | null;
};

/** `preview`: a closed covered day whose edition comes out on a trading morning (see isPreviewDay). `spotlight` is the
 *  rotation's next module on any closed day; a preview edition runs it only when no outlook pieces were found. */
export type Assembled = { data: EditionData; notes: string[]; marketDay: boolean; preview: boolean; spotlight: string | null };

const shiftDay = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const dayDate = (day: string) => new Date(`${day}T00:00:00Z`);
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const istWindow = (day: string) => ({ gte: new Date(`${day}T00:00:00+05:30`), lt: new Date(`${shiftDay(day, 1)}T00:00:00+05:30`) });
const grouped = (n: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
const joinNames = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** A figure kept only when it is a finite number (a zero previous close makes an infinite move), else null. */
const finite = (v: number | null | undefined) => (v != null && Number.isFinite(v) ? v : null);

/** A build may write only before its edition is published (12:00:00 am IST on the edition date). */
export function canWrite(publishAt: Date, now: Date): boolean {
  return !isPublished(publishAt, now);
}

/** The build window: the six hours before an edition's publish instant (6:00 pm to 11:59:59 pm IST on the covered day). */
const WINDOW_MS = 6 * 3_600_000;

/**
 * Whether a build may run (or write) at `now` for the edition published at `publishAt`: "published-already" from the
 * publish instant on, "outside-window" before the window opens (a run delayed past midnight covers the new day, whose
 * window opens at 6 pm), else "ok".
 */
export function buildGate(publishAt: Date, now: Date): "ok" | "outside-window" | "published-already" {
  if (!canWrite(publishAt, now)) return "published-already";
  return now.getTime() < publishAt.getTime() - WINDOW_MS ? "outside-window" : "ok";
}

/**
 * The gate for one build step. Cron path (`hook` false): buildGate on the stored row's publishAt when there is one, else
 * the computed one. Staging hook (`hook` true): the window is lifted, but neither the new publishAt nor an existing row's
 * may be reached yet, so a hook call can never un-publish or rewrite a live edition.
 */
export function writeGate(now: Date, publishAt: Date, existingPublishAt: Date | null, hook: boolean): "ok" | "outside-window" | "published-already" {
  if (!hook) return buildGate(existingPublishAt ?? publishAt, now);
  return canWrite(publishAt, now) && (!existingPublishAt || canWrite(existingPublishAt, now)) ? "ok" : "published-already";
}

/** The day the missed-build check looks at: the one whose build window opened last (6 pm IST on it, until 6 pm the next day). */
export function checkCovers(now: Date): string {
  return istDay(now.getTime() - 18 * 3_600_000);
}

/** A market day: the price store has a Nifty session for it, or NSE published its bhavcopy or India VIX close for it. */
export function isMarketDay(nifty: Bar[] | null, breadthPosted: boolean, vixPosted: boolean, day: string): boolean {
  return !!nifty?.some((b) => b.day === day) || breadthPosted || vixPosted;
}

/**
 * A closed covered day whose edition is published on a trading morning (Monday after a weekend, the morning after a
 * midweek holiday): that edition previews the session ahead. A closed day followed by another closed day (Saturday,
 * or the first day of a long weekend) keeps the industry spotlight. Weekdays and NSE_HOLIDAYS decide the morning.
 */
export function isPreviewDay(covers: string, marketDay: boolean): boolean {
  // A weekday whose market files all failed reads as closed; it is not a closed day, so it gets no preview.
  return !marketDay && !isTradingDay(dayDate(covers)) && isTradingDay(dayDate(editionDateFor(covers)));
}

/** The preview's caveat when the edition date's year has no full NSE holiday list: an unlisted holiday would be previewed as a session. */
export function holidayListNote(editionDate: string): string | null {
  const y = Number(editionDate.slice(0, 4));
  return NSE_HOLIDAY_YEARS.has(y) ? null : `preview: NSE's ${y} holiday list is not in NSE_HOLIDAYS yet, so ${editionDate} was taken as a trading day`;
}

/** The global strip, or null when Yahoo gave no row a value (the repo rate is ours, not Yahoo's). */
export function usableStrip(rows: GlobalRow[] | null): GlobalRow[] | null {
  return rows?.some((r) => r.key !== "repo" && r.value != null) ? rows : null;
}

/** The closed-day line's figures: the last close on or before the covered day, and its edition when there is a published one. */
export function closedPart(lastClose: string, indices: IndexClose[], lastEdition: string | null): NonNullable<EditionData["closed"]> {
  const nifty = indices.find((x) => x.name === BENCHMARKS.nifty50.name);
  const sensex = indices.find((x) => x.name === BENCHMARKS.sensex.name);
  return { lastClose, lastEdition, nifty: finite(nifty?.close), niftyPct: finite(nifty?.pct), sensex: finite(sensex?.close), sensexPct: finite(sensex?.pct) };
}

/** The edition date of the row that covered the last close, only when it exists and is published by `now` (else the line is not linked). */
export function lastEditionOf(row: { editionDate: Date; publishAt: Date } | null, now: Date): string | null {
  return row && isPublished(row.publishAt, now) ? isoDay(row.editionDate) : null;
}

const QUARTER_ENDS: [number, string, string][] = [
  [3, "31", "Mar"],
  [6, "30", "Jun"],
  [9, "30", "Sep"],
  [12, "31", "Dec"],
];

/** The quarter a results filing is for: the latest calendar quarter end strictly before its IST day, as Screener labels it ("Sep 2026"). */
export function expectedQuarter(filedDay: string): string {
  const y = Number(filedDay.slice(0, 4));
  const ends = [y - 1, y].flatMap((yr) => QUARTER_ENDS.map(([m, d, label]) => ({ day: `${yr}-${String(m).padStart(2, "0")}-${d}`, label: `${label} ${yr}` })));
  return ends.filter((e) => e.day < filedDay).pop()!.label;
}

/** Modules with neither a headline nor a material filing on the day (the Industries section's closing line). */
export function quietIndustries(blocks: IndustryBlock[]): number {
  return blocks.filter((b) => !b.headlines.length && !b.filings.length).length;
}

/** The last close on or before `day`. */
function closeOn(bars: Bar[] | undefined, day: string): number | null {
  const upto = bars?.filter((b) => b.day <= day) ?? [];
  return upto.length ? upto[upto.length - 1].close : null;
}

/** The move on `day` from the session before, and the volume against the previous 20 sessions. */
function sessionOn(bars: Bar[] | undefined, day: string): { pct: number | null; volMultiple: number | null } {
  const k = bars?.findIndex((b) => b.day === day) ?? -1;
  if (!bars || k < 1) return { pct: null, volMultiple: null };
  const today = bars[k];
  const prev = bars[k - 1];
  const pct = prev.close > 0 ? (today.close / prev.close - 1) * 100 : null;
  const volMultiple = today.volume != null ? volumeMultiple(today.volume, bars.slice(0, k).map((b) => b.volume)) : null;
  return { pct, volMultiple };
}

/** One entry per client and stock; a same-day round trip (both sides) is netted, and dropped when it nets to under a crore. */
function netDeals(deals: DealView[]): FlowsPart["deals"] {
  const shape = deals.map((d) => ({ symbol: d.ticker, clientName: d.client, side: d.side, day: isoDay(d.day) }));
  const groups = new Map<string, { ticker: string; client: string; net: number; roundTrip: boolean }>();
  deals.forEach((d, n) => {
    const k = `${d.ticker}|${d.client}`;
    const g = groups.get(k) ?? { ticker: d.ticker, client: d.client, net: 0, roundTrip: false };
    g.net += d.side === "BUY" ? d.valueCr : -d.valueCr;
    g.roundTrip ||= isRoundTrip(shape, shape[n]);
    groups.set(k, g);
  });
  return [...groups.values()]
    .filter((g) => Math.abs(g.net) >= (g.roundTrip ? MIN_DEAL_CR : 0) && g.net !== 0)
    .map((g) => ({ ticker: g.ticker, side: g.net > 0 ? ("buy" as const) : ("sell" as const), client: g.client, valueCr: Math.round(Math.abs(g.net) * 100) / 100 }))
    .sort((a, b) => b.valueCr - a.valueCr);
}

// Filings stored before a filing rule was added are checked again here, so they never reach an edition.
const material = (f: StoredFiling) => f.type !== "other" && classifyFiling(f.subject, f.summary) !== null;
const oldestFirst = (a: StoredFiling, b: StoredFiling) => a.filedAt.getTime() - b.filedAt.getTime();
const newestFirst = <T extends { filedAt: string }>(a: T, b: T) => Date.parse(b.filedAt) - Date.parse(a.filedAt);


export function assembleEdition(i: EditionInputs): Assembled {
  const D = i.covers;
  const prevDay = shiftDay(D, -1);
  const notes: string[] = [];
  const note = (section: keyof EditionData, text: string) => notes.push(`${section}: ${text}`);
  const data: EditionData = {};

  // A stale price store (a failed afternoon top-up and its evening backup) must not turn a trading day into a closed one: NSE's day files count too.
  const marketDay = isMarketDay(i.nifty, i.breadth != null, i.vix != null, D);
  if (!i.nifty) note("market", "the price store did not answer for the Nifty 50");

  const co = (t: string) => i.companies.get(t);
  const homeOf = (t: string) => co(t)?.home ?? null;
  // A covered company's own home (null: covered only in passing); a stored headline's slug only for others.
  const industryOf = (t: string, stored: string | null) => (co(t) ? homeOf(t) : stored);
  const barsOf = (t: string) => i.bars?.get(t);
  const dayMove = (t: string) => (marketDay ? sessionOn(barsOf(t), D).pct : null);
  const members = (slug: string) => [...i.companies.entries()].filter(([, c]) => c.home === slug).map(([t, c]) => ({ ticker: t, ...c }));

  // ---- filings: the day's and the late block, cleaned up and sized
  const sized = (f: StoredFiling, lateOn: string | null): SizedFiling => {
    const c = co(f.ticker);
    const fin = { type: f.type as FilingType, subject: f.subject, summary: f.summary, valueCr: f.valueCr };
    const figs = { revenueCr: c?.revenueCr ?? null, netProfitCr: c?.netProfitCr ?? null, mcapCr: c?.mcapCr ?? null, close: closeOn(barsOf(f.ticker), istDay(f.filedAt.getTime())), fy: c?.fy ?? FY };
    return {
      key: f.key, ticker: f.ticker, companyName: c?.name ?? f.ticker, slug: c?.slug ?? "", sectorSlug: c?.home ?? null,
      type: f.type, subject: f.subject, summary: f.summary, url: f.url, filedAt: f.filedAt.toISOString(), valueCr: f.valueCr,
      ...sizeOf(fin, figs), sizeLine: sizeLine(fin, figs), lateOn,
    };
  };
  const clean = (fs: StoredFiling[], day: string, lateOn: string | null) =>
    dedupeFilings(fs.filter((f) => material(f) && istDay(f.filedAt.getTime()) === day).sort(oldestFirst)).map((f) => sized(f, lateOn)).sort(newestFirst);
  const dayFilings = i.filings ? clean(i.filings, D, null) : [];
  const lateFilings = clean(i.late, prevDay, prevDay);
  if (i.filings) {
    data.filings = dayFilings;
    const bell = Date.parse(`${D}T15:30:00+05:30`);
    data.afterBell = dayFilings.filter((f) => Date.parse(f.filedAt) > bell);
  } else {
    note("filings", "NSE's announcements did not answer");
  }

  // ---- headlines and top stories
  // Headlines stored before a news rule was added are checked again here, so they never reach an edition.
  const onTopic = (h: StoredHeadline) => {
    const c = co(h.ticker);
    return !c || isCompanyHeadline(h.headline, { name: c.name, ticker: h.ticker }, h.source, h.publishedAt.getTime());
  };
  const dayHeads = i.headlines.filter((h) => istDay(h.publishedAt.getTime()) === D && onTopic(h));
  const sources = new Map<string, Set<string>>();
  for (const h of dayHeads) (sources.get(h.ticker) ?? sources.set(h.ticker, new Set()).get(h.ticker)!).add(h.source);
  const headCand = (h: StoredHeadline): StoryCandidate => ({
    kind: "headline", ticker: h.ticker, industry: industryOf(h.ticker, h.sectorSlug) ?? `?${h.ticker}`, text: h.headline, source: h.source, url: h.url,
    ts: h.publishedAt.getTime(), mcapCr: co(h.ticker)?.mcapCr ?? null, sizePctOfRevenue: null, outlets: sources.get(h.ticker)?.size ?? 1,
    movePct: dayMove(h.ticker), companyName: co(h.ticker)?.name ?? null, companySlug: co(h.ticker)?.slug ?? null,
  });
  const filingCand = (f: SizedFiling): StoryCandidate => ({
    kind: "filing", ticker: f.ticker, industry: f.sectorSlug ?? `?${f.ticker}`, text: filingHeadline(f), source: "NSE filing", url: f.url,
    ts: Date.parse(f.filedAt), mcapCr: co(f.ticker)?.mcapCr ?? null, sizePctOfRevenue: f.sizeBasis === "revenue" ? f.sizePct : null,
    outlets: 1, movePct: dayMove(f.ticker), companyName: co(f.ticker)?.name ?? null, companySlug: co(f.ticker)?.slug ?? null,
  });
  const stories = rankStories([...dayHeads.map(headCand), ...dayFilings.map(filingCand)], STORIES);
  data.stories = stories;

  // ---- late arrivals from the previous day
  const lateHeads: Story[] = i.lateHeadlines
    .filter((h) => istDay(h.publishedAt.getTime()) === prevDay && !NOISE_TITLE.test(h.headline) && onTopic(h))
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())
    .map((h) => ({
      headline: fitHeadline(h.headline), source: h.source, url: h.url, publishedAt: h.publishedAt.toISOString(), ticker: h.ticker,
      companyName: co(h.ticker)?.name ?? null, companySlug: co(h.ticker)?.slug ?? null, sectorSlug: industryOf(h.ticker, h.sectorSlug), score: 0,
    }));
  if (lateFilings.length || lateHeads.length) data.late = { filings: lateFilings, headlines: lateHeads };

  // ---- the market part (market days only)
  const nifty = i.indices?.find((x) => x.name === BENCHMARKS.nifty50.name);
  const sensex = i.indices?.find((x) => x.name === BENCHMARKS.sensex.name);
  const flows = i.flows && i.flows.day === D ? i.flows : null;
  const fii = flows && flows.fiiMonthCr != null ? { day: flows.fiiNetCr, month: flows.fiiMonthCr } : null;
  const dii = flows ? { day: flows.diiNetCr, month: flows.diiMonthCr } : null;
  if (marketDay) {
    if (!i.indices) note("market", "index closes did not load from the price store");
    else if (!nifty) note("market", "no Nifty 50 close for the day in the price store");
    if (!i.breadth) note("market", "breadth: NSE's bhavcopy was not published at press time");
    if (!i.vix) note("market", "India VIX: NSE's index close file was not published at press time");
    if (nifty) {
      const monthAgo = dayDate(D);
      monthAgo.setUTCMonth(monthAgo.getUTCMonth() - 1);
      const from = isoDay(monthAgo);
      const market: MarketPart = {
        nifty: finite(nifty.close),
        niftyPct: finite(nifty.pct),
        sensex: finite(sensex?.close),
        sensexPct: finite(sensex?.pct),
        vix: finite(i.vix?.close),
        vixPct: i.vix ? finite(moveBetween(i.vix.close, i.vix.prev)) : null,
        breadth: i.breadth,
        fii,
        dii,
        niftyMonth: [...(i.nifty ?? [])].filter((b) => b.day >= from && b.day <= D).sort((a, b) => (a.day < b.day ? -1 : 1)).map((b) => ({ day: b.day, close: b.close })),
      };
      data.market = market;
    }

    const strip = usableStrip(i.global);
    if (strip) data.global = strip;
    else note("global", "Yahoo did not answer for the global strip");

    if (i.bars) {
      const dayDeals = (i.deals ?? []).filter((d) => isoDay(d.day) === D).map((d) => ({ symbol: d.ticker, clientName: d.client, side: d.side, day: D }));
      data.tape = tape(i.bars, D, dayDeals, homeOf);
    } else {
      note("tape", "the price store did not answer for covered companies");
    }

    if (!flows) note("flows", "FII/DII cash figures were not published by NSE at press time");
    if (!i.deals) note("flows", "bulk and block deals did not load");
    const fut = i.fiiFutures && i.fiiFutures.long + i.fiiFutures.short > 0 ? (i.fiiFutures.long / (i.fiiFutures.long + i.fiiFutures.short)) * 100 : null;
    if (flows || i.deals || fut != null) {
      data.flows = { fii, dii, fiiFuturesLongPct: fut, deals: netDeals((i.deals ?? []).filter((d) => isoDay(d.day) === D)) };
    }
    if (!i.basket1D) note("industries", "the day's industry basket returns are not stored yet");
  }

  // ---- industries: a bar for every live module, a block for those with news or a material filing
  const highsBy = new Map((data.tape?.highs ?? []).map((h) => [h.sectorSlug, h.tickers]));
  const industryLine = (slug: string, heads: number, fils: number): string => {
    const movers = members(slug)
      .map((c) => ({ ...c, pct: dayMove(c.ticker) }))
      .filter((c) => c.pct != null)
      .sort((a, b) => (b.mcapCr ?? 0) - (a.mcapCr ?? 0))
      .slice(0, MOVERS)
      .map((c) => `${c.name} ${signedPct(c.pct!, 2)}`);
    const highs = (highsBy.get(slug) ?? []).map((t) => co(t)?.name ?? t);
    if (movers.length) return `${movers.join(", ")}${highs.length ? `; ${joinNames(highs)} at ${highs.length === 1 ? "a 52-week high" : "52-week highs"}` : ""}.`;
    const parts = [heads ? plural(heads, "headline", "headlines") : "", fils ? plural(fils, "material filing", "material filings") : ""].filter(Boolean);
    return `${parts.join(" and ")}.`;
  };
  data.industries = i.modules
    .map((m): IndustryBlock => {
      const headlines = rankStories(dayHeads.filter((h) => industryOf(h.ticker, h.sectorSlug) === m.slug).map(headCand), BLOCK_ITEMS, BLOCK_ITEMS);
      const filings = dayFilings
        .filter((f) => f.sectorSlug === m.slug)
        .sort((a, b) => (b.sizePct ?? -1) - (a.sizePct ?? -1) || newestFirst(a, b))
        .slice(0, BLOCK_ITEMS);
      const dayPct = marketDay ? (i.basket1D?.[m.slug] ?? null) : null;
      return { sectorSlug: m.slug, name: shortName(m.slug, m.name).bar, dayPct, line: headlines.length || filings.length ? industryLine(m.slug, headlines.length, filings.length) : "", headlines, filings };
    })
    .sort((a, b) => (b.dayPct ?? -Infinity) - (a.dayPct ?? -Infinity) || a.name.localeCompare(b.name));

  // ---- results, the week ahead (every day)
  if (i.results) {
    const reported = i.results.map((r) => ({ ...r, slug: r.slug || co(r.ticker)?.slug || "" }));
    const clarifications = dayFilings.filter((f) => f.type === "results" && /clarification/i.test(f.subject));
    data.results = { reported, clarifications, reportedCount: reported.filter((r) => !r.lateOn).length };
  } else {
    note("results", "Screener's quarterly figures did not load");
  }
  if (i.ahead) data.ahead = i.ahead.map((a) => (a.ticker && !a.slug ? { ...a, slug: co(a.ticker)?.slug ?? null } : a));
  else note("ahead", "the week ahead did not load");
  if (i.companyDates) data.companyDates = i.companyDates.map((a) => (a.ticker && !a.slug ? { ...a, slug: co(a.ticker)?.slug ?? null } : a));
  else note("companyDates", "the 14-day company dates did not load");

  // ---- the lead
  const top = stories[0];
  const m = data.market;
  if (marketDay && m?.niftyPct != null && m.nifty != null) {
    const days = i.modules.filter((x) => i.basket1D?.[x.slug] != null).map((x) => ({ slug: x.slug, ret: i.basket1D![x.slug] }));
    const ind = pickLeadIndustry(days, m.niftyPct);
    const names = ind
      ? pickLeadNames(members(ind.slug).flatMap((c) => { const pct = dayMove(c.ticker); return pct == null ? [] : [{ name: c.name, mcapCr: c.mcapCr, pct }]; }), m.niftyPct)
      : [];
    const headline = ind ? leadHeadline({ niftyPct: m.niftyPct, niftyClose: m.nifty, industry: ind, names }) : indexHeadline(m.niftyPct, m.nifty);
    const dek = [
      ind ? `${shortName(ind.slug, i.modules.find((x) => x.slug === ind.slug)?.name).bar} ${ind.ret >= 0 ? "led at" : "fell most, at"} ${signedPct(ind.ret, 2)}.` : "",
      m.breadth ? `${grouped(m.breadth.up)} stocks rose and ${grouped(m.breadth.down)} fell.` : "",
      !ind && !m.breadth && m.sensexPct != null ? `The Sensex moved ${signedPct(m.sensexPct, 2)}.` : "",
    ].filter(Boolean).join(" ");
    data.lead = { headline, dek };
  } else if (top) {
    data.lead = storyLead(top);
  }

  // ---- the closed-day spotlight (its section is read by the build) and the 30-second box
  const spotlight = marketDay ? null : nextSpotlight(spotlightOrder(i.modules.map((x) => x.slug)), i.previousSpotlight, (s) => !i.with1M || i.with1M.includes(s)) || null;
  data.brief30 = brief30(data, marketDay);
  return { data, notes, marketDay, preview: isPreviewDay(D, marketDay), spotlight };
}

/** Adds the closed-day spotlight section and redoes the 30-second box, which carries its line. */
export function withSpotlight(data: EditionData, part: SpotlightPart): EditionData {
  const out: EditionData = { ...data, spotlight: part };
  out.brief30 = brief30(out, false);
  return out;
}

/** Adds the preview edition's What to expect section and redoes the 30-second box, which leads with it. */
export function withPreview(data: EditionData, part: PreviewPart): EditionData {
  const out: EditionData = { ...data, preview: part };
  out.brief30 = brief30(out, false);
  return out;
}

/**
 * One closed-day feature per edition: when a build and its retry between them produced both a preview and a
 * spotlight (one found outlook pieces, the other did not), the preview stays and the spotlight goes.
 */
export function oneFeature(data: EditionData, marketDay: boolean): EditionData {
  if (!data.preview?.articles.length || !data.spotlight) return data;
  const { spotlight: _dropped, ...rest } = data;
  void _dropped;
  return { ...rest, brief30: brief30(rest, marketDay) };
}

type Built = { data: EditionData; notes: string[]; marketDay: boolean };

/**
 * The 11:40 pm retry over the 11:15 pm build: the retry's sections win, and a section only the first
 * build has is kept with its notes. The lead follows the market part; the 30-second box is redone.
 * When the two disagree on the market day, the retry stands alone.
 */
export function mergeRetry(prev: Built, next: Built): { data: EditionData; notes: string[] } {
  if (prev.marketDay !== next.marketDay) return { data: next.data, notes: next.notes };
  const data: EditionData = { ...next.data };
  let notes = [...next.notes];
  const carried = new Set<string>();
  for (const k of Object.keys(prev.data) as (keyof EditionData)[]) {
    if (k === "brief30" || k === "lead" || next.data[k] !== undefined || prev.data[k] === undefined) continue;
    Object.assign(data, { [k]: prev.data[k] });
    carried.add(k);
    const tagged = (n: string) => n.startsWith(`${k}: `);
    notes = [...notes.filter((n) => !tagged(n)), ...prev.notes.filter(tagged)];
  }
  const lead = carried.has("market") ? (prev.data.lead ?? next.data.lead) : (next.data.lead ?? prev.data.lead);
  if (lead) data.lead = lead;
  else delete data.lead;
  data.brief30 = brief30(data, next.marketDay);
  return { data, notes };
}

// ---------------------------------------------------------------- reading (database and network)

/** The live industry and policy modules, as spotlight.ts rotates them. */
function liveModules(): { slug: string; name: string }[] {
  return listSectors()
    .filter((s) => !s.muted && s.category !== "index")
    .map((s) => ({ slug: s.slug, name: s.name }));
}

/** Every covered company once: figures from the company table, home from the site's primary industry. */
function companyFacts(modules: Set<string>): Map<string, CompanyFacts> {
  const best = new Map<string, CompanyMetrics>();
  for (const c of listCompanyMetrics()) {
    const cur = best.get(c.ticker);
    if (!cur || c.centrality > cur.centrality) best.set(c.ticker, c);
  }
  const out = new Map<string, CompanyFacts>();
  for (const [t, c] of best) {
    const home = dailyHome(t, modules.has(c.sectorSlug) ? c.sectorSlug : null);
    const slug = getCompanyPage(companySlug(t)) ? companySlug(t) : null;
    const np = companyFinancials(t)?.np?.slice(-1)[0] ?? null;
    out.set(t, { name: c.name, slug, home, revenueCr: c.revenueCr, netProfitCr: np, mcapCr: c.mcapCr, fy: FY });
  }
  return out;
}

/** Daily bars from the price store for `keys` over [from, to], oldest first, in chunks of 200 keys. */
const BARS_PER_QUERY = 50;

export async function readBars(keys: string[], from: string, to: string): Promise<Map<string, Bar[]>> {
  const out = new Map<string, Bar[]>();
  // 50 companies a query (about 13k rows for a 400-day window): one 200-company query returned ~53k rows and
  // the pooler dropped the connection mid-transfer, which emptied every price-based section of the edition.
  for (let k = 0; k < keys.length; k += BARS_PER_QUERY) {
    const rows = await prisma.priceBar.findMany({
      where: { key: { in: keys.slice(k, k + BARS_PER_QUERY) }, day: { gte: dayDate(from), lte: dayDate(to) } },
      orderBy: [{ key: "asc" }, { day: "asc" }],
      select: { key: true, day: true, close: true, high: true, low: true, volume: true },
    });
    for (const r of rows) (out.get(r.key) ?? out.set(r.key, []).get(r.key)!).push({ day: isoDay(r.day), close: r.close, high: r.high, low: r.low, volume: r.volume });
  }
  return out;
}

/** One Results row per company that reported on the day (and per late reporter), with Screener's latest quarter. */
async function readResults(
  day: StoredFiling[],
  late: StoredFiling[],
  bars: Map<string, Bar[]> | null,
  companies: Map<string, CompanyFacts>,
  covers: string,
  prevCovers: string,
  budgetMs: number,
): Promise<{ rows: ResultRow[] | null; note: string | null }> {
  const reported = (f: StoredFiling) => isReported({ type: f.type as FilingType, subject: f.subject, summary: f.summary });
  const seen = new Set<string>();
  const todo = [
    ...[...day].sort(oldestFirst).filter(reported).map((f) => ({ f, lateOn: null as string | null })),
    ...[...late].sort(oldestFirst).filter(reported).map((f) => ({ f, lateOn: prevCovers })),
  ].filter(({ f }) => !seen.has(f.ticker) && !!seen.add(f.ticker));
  if (!todo.length) return { rows: [], note: null };
  const got = await mapPool(todo, 4, async ({ f }) => ({ key: f.key, q: await getQuarters(f.ticker) }), Math.max(10_000, budgetMs));
  if (got.length === todo.length && got.every((g) => g.q === null)) return { rows: null, note: null };
  const quarters = new Map(got.map((g) => [g.key, g.q]));
  const rows = todo.map(({ f, lateOn }) => {
    const c = companies.get(f.ticker);
    const move = sessionOn(bars?.get(f.ticker), covers);
    const row = resultRow(quarters.get(f.key) ?? null, f.ticker, {
      companyName: c?.name ?? f.ticker,
      slug: c?.slug ?? "",
      stockPct: move.pct,
      volumeMultiple: move.volMultiple,
      expectedQuarter: expectedQuarter(istDay(f.filedAt.getTime())),
    });
    return { ...row, lateOn };
  });
  return { rows, note: got.length < todo.length ? "results: Screener's figures for some companies were not read in time" : null };
}

export type BuildResult = { status: "built" | "partial" | "published-already" | "outside-window"; covers: string; notes: string[]; data?: EditionData };

/**
 * A past edition rebuilt by hand keeps what only the original night could see: the week ahead and company dates
 * (NSE's calendar no longer lists events that have passed) and the late arrivals, which are late only against
 * that night's build (rows stored since then would otherwise all read as late).
 */
/** The latest a night's build reads: its 11:40 pm IST retry on the covered day. A rebuild sees nothing stored later. */
export function seenByFor(covers: string): Date {
  return new Date(`${covers}T23:40:00+05:30`);
}

/** Every link an edition shows (stories, blocks, filings...): the night's own picks, which a rebuild always keeps in reach. */
export function nightUrls(data: unknown): string[] {
  const out = new Set<string>();
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object")
      for (const [k, x] of Object.entries(v)) {
        if (k === "url" && typeof x === "string") out.add(x);
        else walk(x);
      }
  };
  walk(data);
  return [...out];
}

export function keepFromNight(prev: EditionData | null, next: EditionData): EditionData {
  if (!prev) return next;
  const out = { ...next };
  if (prev.ahead) out.ahead = prev.ahead;
  if (prev.companyDates) out.companyDates = prev.companyDates;
  if (prev.late) out.late = prev.late;
  else delete out.late;
  return out;
}

/**
 * `options.publishAt` is the staging test hook (route: ?publishInMinutes): it replaces the edition's publish instant and
 * lifts the 6 pm to midnight window, so the midnight flip can be tested at any hour. The cron never passes it.
 */
export async function buildEdition(now: Date, options: { publishAt?: Date; rebuild?: { dryRun: boolean } } = {}): Promise<BuildResult> {
  const started = Date.now();
  const covers = buildCovers(now);
  const coversDate = dayDate(covers);
  const editionDate = editionDateFor(covers);
  const existing = await prisma.dailyEdition.findUnique({ where: { covers: coversDate } });
  // A rebuild (scripts/rebuild-daily.ts, by hand, of an edition already out) keeps its publish instant and skips the gate;
  // what it reads is cut off at that instant, as the night's build would have seen it.
  const rebuild = options.rebuild;
  const publishAt = rebuild ? (existing?.publishAt ?? publishAtFor(editionDate)) : (options.publishAt ?? publishAtFor(editionDate));
  const asOf = () => (rebuild ? publishAt : new Date());
  // What a rebuild may read from the stores: news fetched by the night's last build attempt (a sweep since then
  // also stores items Google News dates to that day, some of them months old) or shown by the night's edition,
  // and filings filed by then (a later one is the next edition's late arrival).
  const seenBy = seenByFor(covers);
  const night = rebuild && existing ? nightUrls(existing.data) : [];
  // Outside 6 pm to midnight IST nothing is read, written or marked (a run delayed past midnight would build the new day).
  const gate = rebuild ? "ok" : writeGate(now, publishAt, existing?.publishAt ?? null, !!options.publishAt);
  if (gate !== "ok") return { status: gate, covers, notes: [] };

  await ensureFinancials();
  const prevCovers = shiftDay(covers, -1);
  const modules = liveModules();
  const companies = companyFacts(new Set(modules.map((m) => m.slug)));

  // Filings first: the day's, and the previous day's again so one filed after its last build is stored.
  const [dayLive, prevLive] = await Promise.all([
    settle(getFilingsForDay(covers), null, "daily filings"),
    settle(getFilingsForDay(prevCovers), null, "daily filings, previous day"),
  ]);
  if (!rebuild?.dryRun) for (const items of [dayLive, prevLive]) if (items?.length) await settle(storeFilings(items), 0, "daily store filings");

  // Rows no edition has used yet, or this edition's own (a retry).
  const free = { OR: [{ editionCovers: null }, { editionCovers: coversDate }] };
  // Late arrivals only after a built edition: without one, the whole previous day would come out as "late".
  const prevBuilt = await prisma.dailyEdition.findUnique({ where: { covers: dayDate(prevCovers) }, select: { covers: true } });
  const nifty = BENCHMARKS.nifty50;

  const [niftyBars, indices, flows, bhav, vix, global, basket1D, bars, headlines, stored, lateRows, lateHeadlines, deals, ahead, with1M, previousSpotlight, fiiFutures] =
    await Promise.all([
      settle(readBars([nifty.symbol], shiftDay(covers, -45), covers).then((m) => m.get(nifty.symbol) ?? []), null, "daily nifty"),
      settle(
        Promise.all([indexClose(nifty.name, nifty.symbol, covers), indexClose(BENCHMARKS.sensex.name, BENCHMARKS.sensex.symbol, covers)]).then((xs) => xs.filter((x): x is IndexClose => x != null)),
        null,
        "daily index closes",
      ),
      settle(
        storedCashDays().then((days) => {
          const upto = days?.filter((d) => isoDay(d.day) <= covers) ?? [];
          return upto.length && isoDay(upto[upto.length - 1].day) === covers ? briefFlows(upto) : null;
        }),
        null,
        "daily flows",
      ),
      settle(fetchBhavcopy(covers), null, "daily bhavcopy"),
      settle(fetchIndiaVix(covers), null, "daily vix"),
      settle(globalStrip(covers), null, "daily global"),
      settle(
        prisma.basketReturn.findMany({ where: { period: "1D", asOf: coversDate }, select: { slug: true, ret: true } }).then((rows) => (rows.length ? Object.fromEntries(rows.map((r) => [r.slug, r.ret])) : null)),
        null,
        "daily basket returns",
      ),
      settle(readBars([...companies.keys()], shiftDay(covers, -400), covers), null, "daily bars"),
      prisma.storedHeadline.findMany({
        where: rebuild
          ? { publishedAt: istWindow(covers), AND: [free, { OR: [{ fetchedAt: { lte: seenBy } }, { url: { in: night } }] }] }
          : { publishedAt: istWindow(covers), ...free },
      }),
      prisma.storedFiling.findMany({ where: { filedAt: rebuild ? { ...istWindow(covers), lte: seenBy } : istWindow(covers), ...free } }),
      prevBuilt ? prisma.storedFiling.findMany({ where: { filedAt: istWindow(prevCovers), ...free } }) : Promise.resolve([]),
      prevBuilt ? prisma.storedHeadline.findMany({ where: { publishedAt: istWindow(prevCovers), ...free } }) : Promise.resolve([]),
      storedDeals(),
      settle(weekAhead(editionDate, 14), null, "daily week ahead"),
      settle(slugsWith1M().then((s) => [...s]), null, "daily 1M returns"),
      settle(
        prisma.dailyEdition.findFirst({ where: { covers: { lt: coversDate }, spotlight: { not: null } }, orderBy: { covers: "desc" }, select: { spotlight: true } }).then((r) => r?.spotlight ?? null),
        null,
        "daily previous spotlight",
      ),
      settle(
        prisma.marketFlowDay.findUnique({ where: { day: coversDate }, select: { fiiIdxFutLong: true, fiiIdxFutShort: true } }).then((r) =>
          r?.fiiIdxFutLong != null && r.fiiIdxFutShort != null ? { long: r.fiiIdxFutLong, short: r.fiiIdxFutShort } : null,
        ),
        null,
        "daily futures",
      ),
    ]);

  // A late row this edition already marked (a retry) counts as unused for pickLate.
  const lateKeys = new Set(
    pickLate(lateRows.map((r) => ({ key: r.key, filedAt: r.filedAt, editionCovers: r.editionCovers && isoDay(r.editionCovers) === covers ? null : r.editionCovers })), prevCovers),
  );
  const late = lateRows.filter((r) => lateKeys.has(r.key));
  const dayFilings = dayLive === null && !stored.length ? null : stored;
  const results = await readResults(dayFilings ?? [], late, bars, companies, covers, prevCovers, RESULTS_BUDGET_MS - (Date.now() - started));

  const built = assembleEdition({
    covers,
    nifty: niftyBars,
    indices,
    flows,
    breadth: bhav ? breadthOf(bhav) : null,
    vix,
    global,
    basket1D,
    bars,
    headlines,
    filings: dayFilings,
    late,
    lateHeadlines,
    deals,
    results: results.rows,
    // One NSE read of 14 days: the first 7 are the market-wide week ahead, the company dates feed the personal sections.
    ahead: ahead && windowAhead(ahead, editionDate, 7),
    companyDates: ahead && ahead.filter((a) => a.ticker != null),
    companies,
    modules,
    with1M,
    fiiFutures,
    previousSpotlight,
  });
  let data = built.data;
  const notes = [...built.notes, ...(results.note ? [results.note] : [])];
  // The last close on or before the covered day; unknown when the price store failed.
  const lastClose = niftyBars?.filter((b) => b.day <= covers).at(-1)?.day ?? null;
  if (!built.marketDay && lastClose) {
    const [closes, lastRow] = await Promise.all([
      settle(
        Promise.all([indexClose(nifty.name, nifty.symbol, lastClose), indexClose(BENCHMARKS.sensex.name, BENCHMARKS.sensex.symbol, lastClose)]).then((xs) => xs.filter((x): x is IndexClose => x != null)),
        null,
        "daily last close",
      ),
      // The edition that covered the last close, if one was built and published (the line links to it only then).
      settle(prisma.dailyEdition.findUnique({ where: { covers: dayDate(lastClose) }, select: { editionDate: true, publishAt: true } }), null, "daily last close edition"),
    ]);
    if (closes) data = { ...data, closed: closedPart(lastClose, closes, lastEditionOf(lastRow, asOf())) };
    else notes.push("closed: the last close did not load from the price store");
  }
  // A preview edition (out on a trading morning after a closed day) links other publishers' outlook pieces since the
  // last close; with none found (or Google News down) it runs the spotlight like any closed day.
  let spotlight = built.spotlight;
  if (built.preview) {
    const since = lastClose ? new Date(`${lastClose}T15:30:00+05:30`) : new Date(publishAt.getTime() - 4 * DAY_MS);
    const articles = await settle(fetchOutlook(since, asOf(), !!rebuild), null, "daily outlook");
    if (articles?.length) {
      data = withPreview(data, { session: editionDate, articles });
      spotlight = null;
    } else {
      notes.push(`preview: ${articles ? "no outlook pieces since the last close" : "Google News did not answer for the outlook pieces"}; the spotlight runs instead`);
    }
  }
  if (spotlight) {
    const asOf = lastClose ?? covers;
    const part = await settle(buildSpotlight(spotlight, asOf, covers), null, "daily spotlight");
    if (part) data = withSpotlight(data, part);
    else notes.push("spotlight: the spotlight could not be built");
  }

  // The gate again at the moment of writing: a build that runs past 12:00:00 am writes nothing.
  if (!rebuild && writeGate(new Date(), publishAt, options.publishAt ? (existing?.publishAt ?? null) : null, !!options.publishAt) !== "ok") return { status: "published-already", covers, notes };
  // A rebuild replaces the stored edition (keeping its calendar); the nightly retry merges with the first build.
  const merged = rebuild
    ? { data: keepFromNight(existing ? (existing.data as unknown as EditionData) : null, data), notes }
    : existing
    ? mergeRetry({ data: existing.data as unknown as EditionData, notes: existing.notes, marketDay: existing.marketDay }, { data, notes, marketDay: built.marketDay })
    : { data, notes };
  // With a preview, the notes of the fallback it replaced (no pieces found, the spotlight not built) no longer apply.
  const previewed = !!merged.data.preview?.articles.length;
  const caveat = previewed ? holidayListNote(editionDate) : null;
  const final = {
    data: oneFeature(merged.data, built.marketDay),
    notes: previewed ? [...merged.notes.filter((n) => !n.startsWith("preview: ") && !n.startsWith("spotlight: ")), ...(caveat ? [caveat] : [])] : merged.notes,
  };
  const status = final.notes.length ? "partial" : "built";
  if (rebuild?.dryRun) return { status, covers, notes: final.notes, data: final.data };
  const row = {
    editionDate: dayDate(editionDate),
    publishAt,
    builtAt: new Date(),
    status,
    marketDay: built.marketDay,
    // The rotation reads this column: a preview edition that ran no spotlight leaves it empty, so the module is not skipped.
    spotlight: final.data.preview?.articles.length ? null : spotlight,
    data: final.data,
    notes: final.notes,
  };
  await prisma.$transaction([
    prisma.dailyEdition.upsert({ where: { covers: coversDate }, create: { covers: coversDate, ...row }, update: row }),
    // A rebuild keeps the night's late arrivals, so it marks only the covered day's own rows.
    prisma.storedHeadline.updateMany({ where: { url: { in: [...headlines, ...(rebuild ? [] : lateHeadlines)].map((h) => h.url) } }, data: { editionCovers: coversDate } }),
    prisma.storedFiling.updateMany({ where: { key: { in: [...(dayFilings ?? []), ...(rebuild ? [] : late)].map((f) => f.key) } }, data: { editionCovers: coversDate } }),
    // Prisma's 5 s default is too tight for the edition's JSON plus two marks over a slow link: a timeout rolls the whole edition back.
  ], { maxWait: 10_000, timeout: 30_000 });
  return { status, covers, notes: final.notes };
}

// ---------------------------------------------------------------- the missed-build alert

const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(dayDate(day));

/** The plain alert to the owner: which covered day has no edition, and that the previous one stays up. */
export function missedMail(to: string, covers: string): OutMail {
  const when = dayLabel(covers);
  const text = `No NextResearch Daily edition was built for ${when} by 11:55 pm IST. The previous edition stays up.`;
  return { to, subject: `Daily: no edition built for ${when}`, html: `<p>${text}</p>`, text, unsubscribe: `mailto:${CONTACT_EMAIL}` };
}

/** At 11:55 pm IST (a delayed run still checks the same day, see checkCovers): true when the covered day has no edition row (the owner is emailed when the mailer is set up). */
export async function checkMissed(now: Date): Promise<boolean> {
  const covers = checkCovers(now);
  const row = await prisma.dailyEdition.findUnique({ where: { covers: dayDate(covers) }, select: { covers: true } });
  if (row) return false;
  const to = process.env.DAILY_ALERT_TO;
  if (!to || !mailerReady()) {
    console.warn(`[daily] no edition for ${covers}; alert not emailed (DAILY_ALERT_TO or the mailer is not set up)`);
    return true;
  }
  if (!(await sendBatch([missedMail(to, covers)]))) console.error(`[daily] no edition for ${covers}; the alert email failed`);
  return true;
}
