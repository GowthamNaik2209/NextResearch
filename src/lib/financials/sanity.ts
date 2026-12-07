// The check a daily company-table run passes before it publishes (./refresh.ts runChunk): its key
// ratios against the latest PUBLISHED run's. A Screener markup change can leave a ratio blank for
// everyone, or read the wrong cell (a price where P/E should be), and publishing would put that on
// every page in one step. A run that fails the check is not published: it is marked FAILED, the cron
// route answers 503 ("held") and the health check (src/lib/ops/health.ts) says why. A person checks
// with scripts/refresh-financials.ts (dry run) and publishes by hand when the figures are right.
//
// The thresholds are loose on purpose (they should only catch a broken read, never a real market
// move). In Nov-Dec 2026 a ratio's blank share moved by under one point between runs and no ratio
// changed threefold for more than one company in ~900:
//   blank    a ratio blank for 25 points more of the run's companies than in the last run
//   jumps    more than half of the companies with the ratio in both runs moving by over 3x either way
// Nothing is judged with fewer than MIN_COMPARED companies on either side (a first run, a new table).
import type { PrismaClient } from "@/generated/prisma/client";

/** Ratios whose blank share is compared. */
export const BLANK_CHECKED = ["price", "marketCap", "pe", "bookValue", "roce", "roe"] as const;
/** Ratios whose moves are compared (market cap is text, dividend yield is often zero). */
export const JUMP_CHECKED = ["price", "pe", "bookValue", "roce", "roe"] as const;
export type SanityRatio = (typeof BLANK_CHECKED)[number];
export type RatioRow = { companyId: string } & Record<SanityRatio, number | null>;

export const BLANK_RISE = 0.25;
export const JUMP_FACTOR = 3;
export const JUMP_SHARE = 0.5;
export const MIN_COMPARED = 30;

export type SanityVerdict = { ok: boolean; compared: number; reasons: string[] };

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** The new run's rows against the last published run's: ok, or what looks broken. Pure. */
export function compareRuns(next: readonly RatioRow[], prev: readonly RatioRow[]): SanityVerdict {
  const reasons: string[] = [];
  if (next.length < MIN_COMPARED || prev.length < MIN_COMPARED) return { ok: true, compared: 0, reasons };
  for (const k of BLANK_CHECKED) {
    const now = next.filter((r) => r[k] == null).length / next.length;
    const was = prev.filter((r) => r[k] == null).length / prev.length;
    if (now - was >= BLANK_RISE) reasons.push(`${k} blank for ${pct(now)} of companies (was ${pct(was)})`);
  }
  const before = new Map(prev.map((r) => [r.companyId, r]));
  let compared = 0;
  for (const k of JUMP_CHECKED) {
    let pairs = 0;
    let jumps = 0;
    for (const r of next) {
      const a = r[k];
      const b = before.get(r.companyId)?.[k];
      if (a == null || b == null || a === 0 || b === 0) continue;
      pairs++;
      const [hi, lo] = [Math.max(Math.abs(a), Math.abs(b)), Math.min(Math.abs(a), Math.abs(b))];
      if (hi / lo > JUMP_FACTOR) jumps++;
    }
    compared = Math.max(compared, pairs);
    if (pairs >= MIN_COMPARED && jumps / pairs > JUMP_SHARE) reasons.push(`${k} moved over ${JUMP_FACTOR}x for ${pct(jumps / pairs)} of companies`);
  }
  return { ok: reasons.length === 0, compared, reasons };
}

/** The verdict for the run dated `day` against the latest published run before it (ok with none to compare). */
export async function checkRunSanity(prisma: PrismaClient, day: Date): Promise<SanityVerdict & { against: Date | null }> {
  const prev = await prisma.financialsRun.findFirst({
    where: { status: "PUBLISHED", snapshotDate: { lt: day } },
    orderBy: { snapshotDate: "desc" },
    select: { snapshotDate: true },
  });
  if (!prev) return { ok: true, compared: 0, reasons: [], against: null };
  const rows = await prisma.kpiSnapshot.findMany({
    where: { asOf: { in: [day, prev.snapshotDate] }, company: { tracked: true } },
    select: { companyId: true, asOf: true, price: true, marketCap: true, pe: true, bookValue: true, roce: true, roe: true },
  });
  const num = (v: { toNumber(): number } | null) => (v == null ? null : v.toNumber());
  const toRow = (r: (typeof rows)[number]): RatioRow => ({
    companyId: r.companyId,
    price: num(r.price),
    marketCap: r.marketCap ? 1 : null,
    pe: num(r.pe),
    bookValue: num(r.bookValue),
    roce: num(r.roce),
    roe: num(r.roe),
  });
  const at = (d: Date) => rows.filter((r) => r.asOf.getTime() === d.getTime()).map(toRow);
  return { ...compareRuns(at(day), at(prev.snapshotDate)), against: prev.snapshotDate };
}
