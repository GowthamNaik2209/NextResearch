// Filings kept in the database so a late arrival (filed after a night's build, or on a day NSE's
// feed has since moved past) can still make the next edition. One row per filing, keyed by NSE's
// attachment URL (parseAnnouncements keeps no separate id; the URL is unique per filing).
import { prisma } from "@/lib/prisma";
import type { Filing } from "@/lib/filings/classify";
import type { FilingItem } from "@/lib/live/filings";
import { istDay } from "./dates";
import { parseValueCr } from "./sizing";

export function filingKey(f: Filing): string {
  return f.url;
}

/** The StoredFiling columns for one filing (editionCovers is left alone: it is set only by a build). */
export function toStoredRow(f: Filing) {
  return {
    key: filingKey(f),
    ticker: f.ticker,
    type: f.type,
    subject: f.subject,
    summary: f.summary,
    url: f.url,
    filedAt: new Date(f.ts),
    valueCr: parseValueCr(f.summary),
  };
}

/** Upserts filings by key, never clearing editionCovers. Returns how many were written. */
export async function storeFilings(items: FilingItem[]): Promise<number> {
  const rows = new Map(items.map((f) => [filingKey(f), toStoredRow(f)]));
  for (const row of rows.values()) {
    const { key, ...data } = row;
    await prisma.storedFiling.upsert({ where: { key }, create: row, update: data });
  }
  return rows.size;
}

/** Keys filed on IST day `prevCovers` that no edition has covered yet. */
export function pickLate(stored: { key: string; filedAt: Date; editionCovers: Date | null }[], prevCovers: string): string[] {
  return stored.filter((s) => s.editionCovers === null && istDay(s.filedAt.getTime()) === prevCovers).map((s) => s.key);
}
