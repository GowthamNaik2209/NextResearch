// Reading the price figures (./figures-refresh.ts writes them): the latest finished day's row for
// every series. The company table (financials/query.ts) reads this once per load and lays it over
// Screener's figures; nothing else reads the table directly.
import type { PrismaClient } from "@/generated/prisma/client";
import type { FigurePeriod } from "./figures";

export type StoredFigures = {
  close: number;
  /** The series' own last close (YYYY-MM-DD), on or before the run's day. */
  closeDay: string;
  ret: Record<FigurePeriod, number | null>;
  low52: number | null;
  high52: number | null;
};

/** The latest finished day (YYYY-MM-DD) and its figures by series key; null when no day is finished or the tables don't exist yet. */
export async function readPriceFigures(prisma: PrismaClient): Promise<{ day: string; byKey: Map<string, StoredFigures> } | null> {
  try {
    const run = await prisma.priceFigureRun.findFirst({ where: { finishedAt: { not: null } }, orderBy: { day: "desc" }, select: { day: true } });
    if (!run) return null;
    const rows = await prisma.priceFigure.findMany({ where: { day: run.day } });
    const byKey = new Map<string, StoredFigures>(
      rows.map((r) => [
        r.key,
        {
          close: r.close,
          closeDay: r.closeDay.toISOString().slice(0, 10),
          ret: { "1D": r.ret1d, "1W": r.ret1w, "1M": r.ret1m, "3M": r.ret3m, "6M": r.ret6m, YTD: r.retYtd, "1Y": r.ret1y, "3Y": r.cagr3y, "5Y": r.cagr5y },
          low52: r.low52,
          high52: r.high52,
        },
      ]),
    );
    return { day: run.day.toISOString().slice(0, 10), byKey };
  } catch (e) {
    // Code deployed before its migration: the company table keeps Screener's figures meanwhile.
    if ((e as { code?: string }).code === "P2021") return null;
    throw e;
  }
}
