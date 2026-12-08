// The morning brief's market part for the latest trading day's close: the Nifty 50 and Sensex from
// the price store, FII / DII from the stored cash days (the /updates view's), the best themes from
// the stored 1D basket returns that run to that close, breadth from NSE's bhavcopy, the morning's market headlines, the IPO
// decks still to list and the market-wide dates ahead. Every source is read on its own and a failed
// one leaves its section out; the brief goes out with what there is.
import { prisma } from "@/lib/prisma";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { listIndustryBaskets } from "@/lib/baskets/industry";
import { lastTradingDay } from "@/lib/baskets/ideas-data";
import { storedCashDays, type CashDay } from "@/lib/flows/query";
import { listIpos } from "@/lib/ipo-content";
import { istToday } from "@/lib/ipo-content/status";
import { ensureFinancials } from "@/lib/financials/load";
import { croreShort } from "@/lib/format";
import { breadth, fetchBhavcopy } from "./bhavcopy";
import { fetchMarketHeadlines } from "./headlines";
import { summaryLine } from "./highlights";
import { keyDates } from "./key-dates";
import type { BriefFlows, BriefIpo, IndexClose, MarketBrief, Theme } from "./types";

const dayDate = (day: string) => new Date(`${day}T00:00:00Z`);
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** An index's close on `day` and its move from the bar before, from the price store. */
export async function indexClose(name: string, key: string, day: string): Promise<IndexClose | null> {
  const bars = await prisma.priceBar.findMany({ where: { key, day: { lte: dayDate(day) } }, orderBy: { day: "desc" }, take: 2, select: { day: true, close: true } });
  if (bars.length < 2 || isoDay(bars[0].day) !== day) return null;
  const [now, before] = bars;
  return { name, close: now.close, change: now.close - before.close, pct: ((now.close - before.close) / before.close) * 100 };
}

/** The latest day's FII and DII net, and each one's month so far (to and including that day). */
export function briefFlows(days: CashDay[]): BriefFlows | null {
  const last = days[days.length - 1];
  if (!last) return null;
  const month = isoDay(last.day).slice(0, 7);
  const inMonth = days.filter((d) => isoDay(d.day).slice(0, 7) === month);
  const fiiMonthCr = inMonth.reduce((s, d) => s + d.fiiNetCr, 0);
  const diiMonthCr = inMonth.reduce((s, d) => s + d.diiNetCr, 0);
  return { day: isoDay(last.day), fiiNetCr: last.fiiNetCr, diiNetCr: last.diiNetCr, fiiMonthCr, diiMonthCr };
}

type BasketLike = { slug: string; name: string; category: string };

/**
 * The industry and policy baskets that did best over 1D on `day`, best first (only ones that rose).
 * Only figures that run to `day` count: a basket whose stored 1D figure is from an earlier close (the
 * evening's rebuild missed it) is left out, as the flows are, rather than shown under the wrong date.
 */
export function pickThemes(rows: readonly { slug: string; ret: number; asOf: Date }[], baskets: readonly BasketLike[], day: string, n = 3): Theme[] {
  const oneDay = new Map(rows.filter((r) => isoDay(r.asOf) === day).map((r) => [r.slug, r.ret]));
  return baskets
    .filter((b) => (b.category === "sector" || b.category === "policy") && oneDay.has(b.slug))
    .map((b): Theme => ({ slug: b.slug, name: b.name, kind: b.category === "policy" ? "Policy" : "Industry", ret: oneDay.get(b.slug)! }))
    .filter((t) => t.ret > 0)
    .sort((a, b) => b.ret - a.ret)
    .slice(0, n);
}

/** The best themes of `day`'s close, from the stored 1D basket figures (src/lib/baskets/basket-returns.ts). */
async function bestThemes(day: string, n = 3): Promise<Theme[]> {
  const rows = await prisma.basketReturn.findMany({ where: { period: "1D", asOf: dayDate(day) }, select: { slug: true, ret: true, asOf: true } });
  return pickThemes(rows, listIndustryBaskets(), day, n);
}

/** IPO decks open now or dated to open; with none, the SEBI-approved ones (`dated` says which). At most three. */
function upcomingIpos(): { dated: boolean; ipos: BriefIpo[] } {
  const all = listIpos();
  const dated = all.filter((r) => r.status.stage === "open" || r.status.stage === "upcoming");
  const list = dated.length ? dated : all.filter((r) => r.status.stage === "approved");
  return {
    dated: dated.length > 0,
    // The issue's total, not the authored size line (which can run to a sentence).
    ipos: list.slice(0, 3).map((r) => ({ slug: r.slug, name: r.name, label: r.status.label, size: r.issue.totalCr ? croreShort(r.issue.totalCr) : "" })),
  };
}

export const settle = <T>(p: Promise<T>, fallback: T, what: string): Promise<T> =>
  p.catch((e: unknown) => {
    console.warn(`[brief] ${what}:`, e instanceof Error ? e.message : e);
    return fallback;
  });

/** The market part for the latest close, or null when the price store has no close to go by. */
export async function buildMarketBrief(): Promise<MarketBrief | null> {
  const day = (await lastTradingDay().catch(() => null))?.slice(0, 10);
  if (!day) return null;
  await ensureFinancials();
  const [nifty, sensex, cash, themes, bhav, headlines] = await Promise.all([
    settle(indexClose(BENCHMARKS.nifty50.name, BENCHMARKS.nifty50.symbol, day), null, "nifty"),
    settle(indexClose(BENCHMARKS.sensex.name, BENCHMARKS.sensex.symbol, day), null, "sensex"),
    settle(storedCashDays(), null, "flows"),
    settle(bestThemes(day), [], "themes"),
    fetchBhavcopy(day),
    fetchMarketHeadlines(),
  ]);
  const indices = [nifty, sensex].filter((x): x is IndexClose => x != null);
  // The flows only when they're for the brief's day: yesterday's figures under today's heading would mislead.
  const flowDays = cash?.filter((d) => isoDay(d.day) <= day) ?? [];
  const flows = flowDays.length && isoDay(flowDays[flowDays.length - 1].day) === day ? briefFlows(flowDays) : null;
  const br = bhav ? breadth(bhav) : null;
  const ipo = upcomingIpos();
  return {
    day,
    indices,
    flows,
    breadth: br,
    themes,
    headlines,
    ipos: ipo.ipos,
    iposDated: ipo.dated,
    keyDates: keyDates(isoDay(new Date(istToday()))),
    summary: summaryLine({ indices, breadth: br, themes }),
  };
}
