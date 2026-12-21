// Writing the price figures (./figures.ts) for every series in the price store to one day, the Nifty
// 50's last stored close: the afternoon top-up (src/app/api/prices/refresh) calls this once the day's
// bars are all in (and once more after the evening re-read), and scripts/refresh-price-figures.ts by
// hand. The Nifty 50 has the day's close from 15:45 (the index job), before the stocks: a day whose
// price run isn't finished is not written (unless forced), or every stock would get the day's date
// on the day before's close and the run would then skip the day as finished. One run replaces the day's rows in a
// single transaction and then marks the day finished, so readers (./figures-read.ts) see the whole
// day or the day before, never half of one. Days older than KEEP_DAYS are pruned.
import type { PrismaClient } from "@/generated/prisma/client";
import { BENCHMARKS } from "@/lib/sector-content/benchmarks";
import { STORE_DAYS, type StoredBar } from "./bars";
import { chartBars, periodStarts, priceFigures } from "./figures";

const DAY = 86_400_000;
const NIFTY = BENCHMARKS.nifty50.symbol;
// Series read per query: five years of daily bars is ~1,240 rows a series, so ~25,000 rows a query.
const CHUNK_KEYS = 20;
const KEEP_DAYS = 10;

type Row = { key: string; source: string; days: string[] | null; closes: number[] | null; highs: (number | null)[] | null; lows: (number | null)[] | null };

export type FiguresResult =
  | { status: "up-to-date"; day: string }
  | { status: "written"; day: string; series: number; withFigures: number; ms: number }
  | { status: "no-index"; day: null }
  | { status: "prices-unfinished"; day: string }
  | { status: "out-of-time"; day: string; read: number; of: number };

/** The day the figures run to: the Nifty 50's last stored close (YYYY-MM-DD), or null when it has none. */
export async function figuresDay(prisma: PrismaClient): Promise<string | null> {
  const s = await prisma.priceSeries.findUnique({ where: { key: NIFTY }, select: { lastDay: true } });
  return s?.lastDay ? s.lastDay.toISOString().slice(0, 10) : null;
}

async function readChunk(prisma: PrismaClient, keys: string[], fromDay: string, toDay: string): Promise<Row[]> {
  return prisma.$queryRaw<Row[]>`
    SELECT s.key, s.source, b.days, b.closes, b.highs, b.lows
    FROM "PriceSeries" s
    LEFT JOIN LATERAL (
      SELECT array_agg(to_char(p.day, 'YYYY-MM-DD') ORDER BY p.day) AS days, array_agg(p.close ORDER BY p.day) AS closes,
        array_agg(p.high ORDER BY p.day) AS highs, array_agg(p.low ORDER BY p.day) AS lows
      FROM "PriceBar" p
      WHERE p.key = s.key AND p.day >= ${fromDay}::date AND p.day <= ${toDay}::date
    ) b ON true
    WHERE s.key = ANY(${keys})`;
}

const toBars = (r: Row): StoredBar[] =>
  (r.days ?? []).map((t, i) => ({ t, o: null, h: r.highs?.[i] ?? null, l: r.lows?.[i] ?? null, c: r.closes![i], v: null }));

/**
 * Works out and stores every series' figures to the Nifty's last stored close. Skips a day already
 * finished unless `force`, or finished before `staleBefore` (epoch ms: the evening re-read rewrote
 * bars after it), and a day whose price run isn't finished unless `force`. Stops without writing when `deadline` (ms) passes mid-read: a later call
 * starts the day again (a run takes seconds; the deadline is for a cron's last minutes).
 */
export async function refreshPriceFigures(
  prisma: PrismaClient,
  opts: { deadline?: number; force?: boolean; staleBefore?: number; log?: (s: string) => void } = {},
): Promise<FiguresResult> {
  const started = Date.now();
  const day = await figuresDay(prisma);
  if (!day) return { status: "no-index", day: null };
  const dayDate = new Date(`${day}T00:00:00Z`);
  if (!opts.force) {
    const run = await prisma.priceFigureRun.findUnique({ where: { day: dayDate }, select: { finishedAt: true } });
    if (run?.finishedAt && !(opts.staleBefore != null && run.finishedAt.getTime() < opts.staleBefore)) return { status: "up-to-date", day };
    const prices = await prisma.priceRun.findUnique({ where: { day: dayDate }, select: { finishedAt: true } });
    if (!prices?.finishedAt) return { status: "prices-unfinished", day };
  }
  const series = await prisma.priceSeries.findMany({ select: { key: true }, orderBy: { key: "asc" } });
  const keys = series.map((s) => s.key);
  const fromDay = new Date(dayDate.getTime() - STORE_DAYS * DAY).toISOString().slice(0, 10);
  // The Nifty first: its days give every series the same 1D start.
  const [nifty] = await readChunk(prisma, [NIFTY], fromDay, day);
  const starts = periodStarts(day, nifty?.days ?? []);
  const rows: { key: string; day: Date; close: number; closeDay: Date; ret1d: number | null; ret1w: number | null; ret1m: number | null; ret3m: number | null; ret6m: number | null; retYtd: number | null; ret1y: number | null; cagr3y: number | null; cagr5y: number | null; low52: number | null; high52: number | null }[] = [];
  let read = 0;
  for (let i = 0; i < keys.length; i += CHUNK_KEYS) {
    if (opts.deadline && Date.now() > opts.deadline) return { status: "out-of-time", day, read, of: keys.length };
    const chunk = await readChunk(prisma, keys.slice(i, i + CHUNK_KEYS), fromDay, day);
    for (const r of chunk) {
      read++;
      if (!r.days?.length || !r.closes) continue;
      const f = priceFigures(chartBars(r.key, r.source, toBars(r)), day, starts);
      if (!f) continue;
      rows.push({
        key: r.key,
        day: dayDate,
        close: f.close,
        closeDay: new Date(`${f.closeDay}T00:00:00Z`),
        ret1d: f.ret["1D"],
        ret1w: f.ret["1W"],
        ret1m: f.ret["1M"],
        ret3m: f.ret["3M"],
        ret6m: f.ret["6M"],
        retYtd: f.ret.YTD,
        ret1y: f.ret["1Y"],
        cagr3y: f.ret["3Y"],
        cagr5y: f.ret["5Y"],
        low52: f.low52,
        high52: f.high52,
      });
    }
    opts.log?.(`read ${read}/${keys.length}`);
  }
  const prune = new Date(dayDate.getTime() - KEEP_DAYS * DAY);
  await prisma.$transaction([
    prisma.priceFigure.deleteMany({ where: { day: dayDate } }),
    prisma.priceFigure.createMany({ data: rows }),
    prisma.priceFigureRun.upsert({
      where: { day: dayDate },
      create: { day: dayDate, total: rows.length, finishedAt: new Date() },
      update: { total: rows.length, finishedAt: new Date() },
    }),
    prisma.priceFigure.deleteMany({ where: { day: { lt: prune } } }),
    prisma.priceFigureRun.deleteMany({ where: { day: { lt: prune } } }),
  ]);
  return { status: "written", day, series: keys.length, withFigures: rows.length, ms: Date.now() - started };
}
