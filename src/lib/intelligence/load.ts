// The read side of the Intelligence tab: one covered company's stored shareholding, FII / DII deals,
// exchange filings, its sector's FPI flow, technical readings and where it shows up on the site.
// Every part is best-effort with its own time limit: one slow or failing read leaves its section out
// (and is named in `failed`) without holding the others.
import { prisma } from "@/lib/prisma";
import { IST_OFFSET_MS } from "@/lib/ist";
import { dealsFor } from "@/lib/flows/query";
import { findSupplierByTicker } from "@/lib/sector-content";
import { getFundamentals } from "@/lib/live/screener-company";
import { loadStock } from "@/lib/signals/data";
import { readingsNow } from "@/lib/signals/readings";
import { METRIC_BY_ID } from "@/lib/signals/metrics";
import { getIdeas } from "@/lib/baskets/ideas-data";
import { listIpos } from "@/lib/ipo-content";
import { dailyEnabled } from "@/lib/daily/enabled";
import { nsdlSectorFor } from "./nsdl-sector";
import { groupDeals, sectorSeries, stakeTrend, timeline } from "./shape";
import type { IntelligencePayload, PulseRow } from "./types";

const DAY_MS = 86_400_000;
const PART_TIMEOUT_MS = 10_000;
const IDEAS_TIMEOUT_MS = 25_000;
const PULSE_IDS = ["sma50", "sma200", "rsi14"];
const istYmd = (d: Date) => new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);

class TimedOut extends Error {}

async function part<T>(label: string, failed: string[], load: () => Promise<T>, ms = PART_TIMEOUT_MS): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([load(), new Promise<never>((_, reject) => (timer = setTimeout(() => reject(new TimedOut(label)), ms)))]);
  } catch (e) {
    console.warn(`intelligence: ${label} unavailable:`, e instanceof Error ? e.message.trim().split("\n").at(-1) : e);
    failed.push(label);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The tab's payload for one covered company, or null for a ticker the site doesn't cover. Needs ensureFinancials. */
export async function getIntelligence(ticker: string, now = new Date()): Promise<IntelligencePayload | null> {
  const T = ticker.toUpperCase();
  if (!findSupplierByTicker(T)) return null;
  const failed: string[] = [];
  const yearAgo = new Date(now.getTime() - 366 * DAY_MS);
  const window = new Date(now.getTime() - 90 * DAY_MS);

  const [holdings, dealList, filings, sectorRows, pulse, platform, ideas, filingsFrom] = await Promise.all([
    part("stakes", failed, () =>
      prisma.shareholding.findMany({
        where: { company: { ticker: T } },
        orderBy: { quarter: "desc" },
        take: 12,
        select: { quarter: true, promoters: true, fii: true, dii: true, public: true },
      }),
    ),
    part("deals", failed, () => dealsFor(T, yearAgo)),
    part("filings", failed, () =>
      prisma.storedFiling.findMany({
        where: { ticker: T, filedAt: { gte: window } },
        orderBy: { filedAt: "desc" },
        take: 40,
        select: { type: true, subject: true, summary: true, url: true, filedAt: true, valueCr: true },
      }),
    ),
    // The company's own NSE sector (Screener's classification, kept six hours), then that sector's flows.
    part("sector", failed, async () => {
      const name = nsdlSectorFor((await getFundamentals(T))?.classification);
      if (!name) return null;
      const rows = await prisma.sectorFpiFlow.findMany({ where: { sector: name }, orderBy: { periodEnd: "desc" }, take: 6, select: { periodEnd: true, netEquityCr: true } });
      return rows.length ? { name, series: sectorSeries(rows) } : null;
    }),
    part("pulse", failed, async () => {
      const data = await loadStock(T, false);
      if (!data) return null;
      const rows: PulseRow[] = readingsNow(data.mx, undefined, PULSE_IDS)
        .filter((r) => !r.unavailable)
        .map((r) => ({ id: r.id, label: METRIC_BY_ID.get(r.id)?.label ?? r.id, value: r.value, state: r.state, tone: r.tone }));
      return rows.length ? { day: data.lastDay.slice(0, 10), rows } : null;
    }),
    part("platform", failed, () => platformLinks(T, now)),
    // The idea lists are built once a day and shared; a cold instance may still be building them, so
    // they get longer than the rest and, if still not ready, only the idea links are left out.
    part("ideas", failed, () => ideasWith(T), IDEAS_TIMEOUT_MS),
    // The first filing kept at all: the nightly sweep started storing them on 6 Dec 2026, so until the
    // 90 days are covered the tab says from when it has them.
    part("filingsFrom", failed, async () => (await prisma.storedFiling.aggregate({ _min: { filedAt: true } }))._min.filedAt ?? null),
  ]);

  const stakes = holdings ? stakeTrend(holdings) : null;
  const groups = dealList ? groupDeals(dealList) : null;
  return {
    ticker: T,
    timeline: holdings || dealList || filings ? timeline({ filings: filings ?? [], deals: groups ?? [], stake: stakes, now }) : null,
    stakes,
    deals: groups,
    sector: sectorRows,
    filingsFrom: filingsFrom && filingsFrom > window ? istYmd(filingsFrom) : null,
    pulse,
    platform: platform ? { ...platform, ideas: ideas ?? [] } : null,
    failed,
  };
}

async function ideasWith(T: string): Promise<{ id: string; title: string; stat: string }[]> {
  const { ideas } = await getIdeas();
  return ideas.flatMap((i) => {
    const s = i.stocks.find((x) => x.ticker === T);
    return s ? [{ id: i.id, title: i.title, stat: s.stat }] : [];
  });
}

async function platformLinks(T: string, now: Date): Promise<IntelligencePayload["platform"]> {
  const daily = dailyEnabled() ? await dailyEditions(T, new Date(now.getTime() - 31 * DAY_MS)) : [];
  const deck = listIpos().find((r) => r.ticker === T);
  return { ideas: [], daily, ipo: deck ? { slug: deck.slug, name: deck.name } : null };
}

/** Editions of the Daily (their publish dates, newest first) that used this company's headlines or filings,
 * with the section that carries it: the filings desk for a filing, else its industry's news card. */
async function dailyEditions(T: string, since: Date): Promise<{ date: string; at: "fil" | "ind" }[]> {
  const where = { ticker: T, editionCovers: { gte: since } };
  const [h, f] = await Promise.all([
    prisma.storedHeadline.findMany({ where, select: { editionCovers: true }, distinct: ["editionCovers"] }),
    prisma.storedFiling.findMany({ where, select: { editionCovers: true }, distinct: ["editionCovers"] }),
  ]);
  const covers = [...new Set([...h, ...f].flatMap((r) => (r.editionCovers ? [r.editionCovers.getTime()] : [])))].map((t) => new Date(t));
  if (covers.length === 0) return [];
  const filed = new Set(f.flatMap((r) => (r.editionCovers ? [r.editionCovers.getTime()] : [])));
  const eds = await prisma.dailyEdition.findMany({ where: { covers: { in: covers } }, select: { editionDate: true, covers: true }, orderBy: { editionDate: "desc" } });
  return eds.map((e) => ({ date: e.editionDate.toISOString().slice(0, 10), at: filed.has(e.covers.getTime()) ? "fil" : "ind" }));
}
