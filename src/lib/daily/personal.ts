// The signed-in reader's "Your watchlist" section. personalPart is pure (plain data in, section out) and
// is what the tests cover; personalFor reads the stored data for one reader and calls it. Nothing here is
// stored: the section is built per request and only for the latest edition.
import { prisma } from "@/lib/prisma";
import { crossedLevel } from "@/lib/brief/watchlist";
import { backtestBasket } from "@/lib/baskets/run";
import { cutTo } from "@/lib/baskets/periods";
import { heldStrategy } from "@/lib/baskets/strategy";
import { readBasketReturns } from "@/lib/baskets/basket-returns";
import { getSector } from "@/lib/sector-content";
import { companySlug } from "@/lib/sector-content/companies";
import { editionDateFor } from "./dates";
import { readBars } from "./build";
import { weekAhead } from "./calendar";
import { signedPct, timeIst } from "./format";
import { isNewHigh, isNewLow, type Bar } from "./tape";
import { monthMovePct } from "./stories";
import type { AheadItem, EditionRow, PersonalPart, PersonalStock, SizedFiling, Story } from "./types";

export const EMPTY_LINE = "Add stocks to your watchlist and they show up here each morning.";

/** A move this big, either way, with no headline and no filing, is called out. */
const QUIET_MOVE_PCT = 3;
const AHEAD_DAYS = 14;
const DAY_MS = 86_400_000;
const IST_MS = 19_800_000;
const AFTER_BELL_MIN = 15 * 60 + 30;

export type PersonalInput = {
  /** The covered day D, "YYYY-MM-DD". */
  day: string;
  saved: { ticker: string; slug: string; name: string; priceAtAdd: number }[];
  /** Daily bars per saved ticker, oldest first, running to D (or the last session before it). */
  bars: Map<string, Bar[]>;
  /** The reader's own signal rules met on D. */
  signals: { rule: string; ticker: string; kind: string; reason: string }[];
  /** The edition's filings of day D (Filings desk plus After the bell); any company, filtered here. */
  filings: SizedFiling[];
  /** The edition's late block: filed after the previous edition was built. */
  late: { filings: SizedFiling[]; headlines: Story[] };
  /** Stored headlines published on D; any company, filtered here. */
  headlines: Story[];
  /** The reader's followed industries with their 1-day move (retired or missing ones already left out). */
  follows: { slug: string; ret: number }[];
  baskets: { name: string; ret: number }[];
  /** Dated items for the next 14 days (market-wide and company); filtered to saved stocks here. */
  ahead: AheadItem[];
};

const pctMove = (from: number, to: number) => ((to - from) / from) * 100;
const round2 = (v: number) => Math.round(v * 100) / 100;
const dayLabel = (day: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${day}T00:00:00Z`)).replace(",", "");
const istMinutes = (ts: number) => Math.floor((((ts + IST_MS) % DAY_MS) + DAY_MS) % DAY_MS / 60_000);
const istDayOf = (ts: number) => new Date(ts + IST_MS).toISOString().slice(0, 10);

function stockRow(s: PersonalInput["saved"][number], bars: Bar[], day: string): { row: PersonalStock; last: Bar; prior: Bar[]; prev: Bar | undefined } | null {
  const upto = bars.filter((b) => b.day <= day);
  const last = upto[upto.length - 1];
  if (!last) return null;
  const prior = upto.slice(0, -1);
  const prev = prior[prior.length - 1];
  const known = s.priceAtAdd > 0;
  const month = monthMovePct(upto, day);
  return {
    row: {
      ticker: s.ticker,
      slug: s.slug,
      name: s.name,
      close: last.close,
      dayPct: prev ? round2(pctMove(prev.close, last.close)) : null,
      monthPct: month == null ? null : round2(month),
      sincePct: known ? round2(pctMove(s.priceAtAdd, last.close)) : null,
    },
    last,
    prior,
    prev,
  };
}

/** The section for one reader on the edition covering `day`; `editionDate` (default: the day after) starts the 14-day look ahead. */
export function personalPart(input: PersonalInput, editionDate: string = editionDateFor(input.day)): PersonalPart {
  if (!input.saved.length) return { empty: true, line: EMPTY_LINE };
  const { day } = input;
  const byTicker = new Map(input.saved.map((s) => [s.ticker, s]));
  const nameOf = (t: string) => byTicker.get(t)?.name ?? t;

  const stocks: PersonalStock[] = [];
  const alerts: string[] = [];
  const quiet: string[] = [];
  const hasNews = new Set<string>();
  for (const f of input.filings) if (byTicker.has(f.ticker)) hasNews.add(f.ticker);
  for (const h of input.headlines) if (h.ticker && byTicker.has(h.ticker)) hasNews.add(h.ticker);

  for (const s of input.saved) {
    const r = stockRow(s, input.bars.get(s.ticker) ?? [], day);
    if (!r) continue;
    stocks.push(r.row);
    // Alerts about the covered day need a bar on that day (a closed day only shows last closes).
    if (r.last.day !== day) continue;
    if (isNewHigh(r.last.close, r.prior)) alerts.push(`${s.name} closed at a 52-week high`);
    else if (isNewLow(r.last.close, r.prior)) alerts.push(`${s.name} closed at a 52-week low`);
    if (r.prev && s.priceAtAdd > 0) {
      const level = crossedLevel(pctMove(s.priceAtAdd, r.prev.close), pctMove(s.priceAtAdd, r.last.close));
      if (level != null) alerts.push(`${s.name} crossed ${level > 0 ? "+" : "−"}${Math.abs(level)}% since you added it`);
    }
    const move = r.row.dayPct;
    if (move != null && Math.abs(r.prev ? pctMove(r.prev.close, r.last.close) : 0) >= QUIET_MOVE_PCT && !hasNews.has(s.ticker)) {
      quiet.push(`${s.name} ${move < 0 ? "fell" : "rose"} ${signedPct(Math.abs(move), 1).slice(1)} with no news or filing on ${dayLabel(day)}`);
    }
  }

  for (const e of input.signals) alerts.push(`Your rule "${e.rule}" met on ${nameOf(e.ticker)}: ${e.kind}, ${e.reason}`);

  const seen = new Set<string>();
  for (const f of input.filings) {
    if (!byTicker.has(f.ticker) || seen.has(f.key)) continue;
    seen.add(f.key);
    const ts = Date.parse(f.filedAt);
    const size = f.sizeLine ? ` (${f.sizeLine})` : "";
    const bell = Number.isFinite(ts) && istMinutes(ts) >= AFTER_BELL_MIN && istDayOf(ts) === day ? `, after the bell at ${timeIst(ts)}` : "";
    alerts.push(`${f.companyName || nameOf(f.ticker)} filed: ${f.subject}${size}${bell}`);
  }
  for (const f of input.late.filings) {
    if (!byTicker.has(f.ticker) || seen.has(f.key)) continue;
    seen.add(f.key);
    const when = f.lateOn ? ` on ${dayLabel(f.lateOn)}` : "";
    const size = f.sizeLine ? ` (${f.sizeLine})` : "";
    alerts.push(`${f.companyName || nameOf(f.ticker)} filed late${when}, after the last edition was built: ${f.subject}${size}`);
  }
  const lateHeads = input.late.headlines.filter((h) => h.ticker && byTicker.has(h.ticker));
  for (const h of lateHeads) {
    const ts = Date.parse(h.publishedAt);
    alerts.push(`${nameOf(h.ticker!)} in the news late${Number.isFinite(ts) ? ` on ${dayLabel(istDayOf(ts))}` : ""}: ${h.headline}`);
  }
  alerts.push(...quiet);

  const newsUrls = new Set<string>();
  const news = [...input.headlines, ...lateHeads].filter((h) => {
    if (!h.ticker || !byTicker.has(h.ticker) || newsUrls.has(h.url)) return false;
    newsUrls.add(h.url);
    return true;
  });

  const end = new Date(Date.parse(`${editionDate}T00:00:00Z`) + AHEAD_DAYS * DAY_MS).toISOString().slice(0, 10);
  const ahead = input.ahead
    .filter((a) => a.ticker != null && byTicker.has(a.ticker) && a.day >= editionDate && a.day < end)
    .sort((a, b) => a.day.localeCompare(b.day) || a.label.localeCompare(b.label));

  return { empty: false, alerts, stocks, news, industries: input.follows, baskets: input.baskets, ahead };
}

// ---- Reading (stored data only; verified by the type checker, not by unit tests) ----

const dayDate = (d: string) => new Date(`${d}T00:00:00Z`);
const istWindow = (d: string) => ({ gte: new Date(`${d}T00:00:00+05:30`), lt: new Date(Date.parse(`${d}T00:00:00+05:30`) + DAY_MS) });

// The 14-day calendar is NSE feeds; one fetch per edition is shared by every reader for an hour.
let aheadCache: { editionDate: string; at: number; items: AheadItem[] } | null = null;
const AHEAD_TTL_MS = 60 * 60_000;

async function aheadFor(e: EditionRow): Promise<AheadItem[]> {
  if (aheadCache && aheadCache.editionDate === e.editionDate && Date.now() - aheadCache.at < AHEAD_TTL_MS) return aheadCache.items;
  try {
    const items = await weekAhead(e.editionDate, AHEAD_DAYS);
    aheadCache = { editionDate: e.editionDate, at: Date.now(), items };
    return items;
  } catch (err) {
    console.warn("[daily] 14-day look ahead failed, using the edition's 7 days", err instanceof Error ? err.message : err);
    return e.data.ahead ?? [];
  }
}

async function basketMoves(userId: string): Promise<{ name: string; ret: number }[]> {
  const rows = await prisma.basket.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: { name: true, weighting: true, customWeighting: true, items: { select: { ticker: true, weight: true } } },
  });
  const out = await Promise.all(
    rows.map(async (b) => {
      if (!b.items.length) return null;
      // As the basket's own page reads it: custom weights win, then market cap, else equal.
      const strategy = b.customWeighting
        ? heldStrategy("custom", Object.fromEntries(b.items.filter((i) => i.weight != null).map((i) => [i.ticker, i.weight!])))
        : heldStrategy(b.weighting === "MCAP" ? "mcap" : "equal");
      try {
        // The app's basket return code: the 1M backtest cut to its latest two closes (periods.ts 1D).
        const bt = await backtestBasket(b.items.map((i) => i.ticker), "1M", strategy);
        const pts = cutTo(bt.points, "1D");
        if (bt.pending?.length || pts.length < 2 || !(pts[0].c > 0)) return null;
        return { name: b.name, ret: round2(pctMove(pts[0].c, pts[pts.length - 1].c)) };
      } catch (err) {
        console.warn(`[daily] basket "${b.name}" day move failed`, err instanceof Error ? err.message : err);
        return null;
      }
    }),
  );
  return out.filter((x): x is { name: string; ret: number } => x != null);
}

/** One reader's section for the (latest) edition `e`: read per request from stored data, never cached across readers. */
export async function personalFor(userId: string, e: EditionRow): Promise<PersonalPart> {
  const rows = await prisma.watchlist.findMany({ where: { userId }, orderBy: { addedAt: "asc" }, select: { priceAtAdd: true, company: { select: { ticker: true, name: true } } } });
  if (!rows.length) return { empty: true, line: EMPTY_LINE };
  const saved = rows.map((r) => ({ ticker: r.company.ticker, slug: companySlug(r.company.ticker), name: r.company.name, priceAtAdd: Number(r.priceAtAdd) }));
  const tickers = saved.map((s) => s.ticker);
  const from = new Date(Date.parse(`${e.covers}T00:00:00Z`) - 400 * DAY_MS).toISOString().slice(0, 10);

  const [bars, events, stored, follows, daily, baskets, ahead] = await Promise.all([
    readBars(tickers, from, e.covers),
    prisma.signalEvent.findMany({ where: { day: dayDate(e.covers), strategy: { userId } }, select: { ticker: true, kind: true, reason: true, strategy: { select: { name: true } } } }),
    prisma.storedHeadline.findMany({ where: { ticker: { in: tickers }, publishedAt: istWindow(e.covers) }, orderBy: { publishedAt: "desc" } }),
    prisma.industryFollow.findMany({ where: { userId }, orderBy: { followedAt: "asc" }, select: { sectorSlug: true } }),
    readBasketReturns(prisma),
    basketMoves(userId),
    aheadFor(e),
  ]);

  const names = new Map(saved.map((s) => [s.ticker, s]));
  const headlines: Story[] = stored.map((h) => ({
    headline: h.headline,
    source: h.source,
    url: h.url,
    publishedAt: h.publishedAt.toISOString(),
    ticker: h.ticker,
    companyName: names.get(h.ticker)?.name ?? null,
    companySlug: names.get(h.ticker)?.slug ?? null,
    sectorSlug: h.sectorSlug,
    score: 0,
  }));
  const ret1D = daily["1D"] ?? {};
  const followed = follows
    .filter((f) => {
      const s = getSector(f.sectorSlug);
      return s && !s.muted && ret1D[f.sectorSlug] != null;
    })
    .map((f) => ({ slug: f.sectorSlug, ret: round2(ret1D[f.sectorSlug].ret) }));

  return personalPart(
    {
      day: e.covers,
      saved,
      bars,
      signals: events.map((s) => ({ rule: s.strategy.name, ticker: s.ticker, kind: s.kind, reason: s.reason })),
      filings: [...(e.data.filings ?? []), ...(e.data.afterBell ?? [])],
      late: e.data.late ?? { filings: [], headlines: [] },
      headlines,
      follows: followed,
      baskets,
      ahead: ahead.length ? ahead : (e.data.ahead ?? []),
    },
    e.editionDate,
  );
}
