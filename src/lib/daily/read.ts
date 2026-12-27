// Reading stored editions for the pages. An edition is visible only once its publishAt has passed;
// a row whose JSON does not have the expected shape is logged and treated as missing, so a bad row
// can never crash a page.
import { prisma } from "@/lib/prisma";
import { isPublished } from "./dates";
import type { EditionData, EditionRow } from "./types";

/** The cache tag of the published editions the pages read (page-data.ts); cleared when the global strip is re-read. */
export const EDITION_TAG = "daily-edition";

const ARRAY_KEYS = ["global", "brief30", "stories", "afterBell", "industries", "filings", "ahead", "companyDates"] as const;
const OBJECT_KEYS = ["market", "lead", "late", "results", "tape", "flows", "spotlight", "preview", "closed"] as const;

/** True for an object whose present sections have the right container type (array or object). */
export function isEditionData(v: unknown): v is EditionData {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const o = v as Record<string, unknown>;
  for (const k of ARRAY_KEYS) if (o[k] != null && !Array.isArray(o[k])) return false;
  for (const k of OBJECT_KEYS) if (o[k] != null && (typeof o[k] !== "object" || Array.isArray(o[k]))) return false;
  // The preview's pieces are read straight off it (articles.length), so its list must be one.
  if (o.preview != null && !Array.isArray((o.preview as Record<string, unknown>).articles)) return false;
  return true;
}

const day = (d: Date) => d.toISOString().slice(0, 10);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

type Row = { covers: Date; editionDate: Date; publishAt: Date; marketDay: boolean; spotlight: string | null; data: unknown; notes: string[] };

/** The row as an EditionRow, or null (logged) when its data is malformed. */
export function toEditionRow(r: Row): EditionRow | null {
  if (!isEditionData(r.data)) {
    console.error(`[daily] edition ${day(r.editionDate)} has malformed data; skipped`);
    return null;
  }
  return { covers: day(r.covers), editionDate: day(r.editionDate), publishAt: r.publishAt, marketDay: r.marketDay, spotlight: r.spotlight, data: r.data, notes: r.notes };
}

/** The newest edition whose publish time has passed. */
export async function latestPublished(now: Date): Promise<EditionRow | null> {
  const row = await prisma.dailyEdition.findFirst({ where: { publishAt: { lte: now } }, orderBy: { editionDate: "desc" } });
  return row ? toEditionRow(row) : null;
}

/** The edition published under `editionDate`; null for a bad date, a missing one, or one not yet published. */
export async function editionByDate(editionDate: string, now: Date): Promise<EditionRow | null> {
  if (!DATE.test(editionDate) || Number.isNaN(Date.parse(`${editionDate}T00:00:00Z`))) return null;
  const row = await prisma.dailyEdition.findUnique({ where: { editionDate: new Date(`${editionDate}T00:00:00Z`) } });
  if (!row || !isPublished(row.publishAt, now)) return null;
  return toEditionRow(row);
}

/** Every published edition, newest first, with its lead headline. */
export async function listEditions(now: Date): Promise<{ editionDate: string; headline: string }[]> {
  const rows = await prisma.dailyEdition.findMany({ where: { publishAt: { lte: now } }, orderBy: { editionDate: "desc" }, select: { editionDate: true } });
  const dates = rows.map((r) => day(r.editionDate));
  if (!dates.length) return [];
  // Only the lead headline is read out of the JSON, not every edition's whole page.
  const heads = new Map<string, string>();
  try {
    const found = await prisma.$queryRaw<{ d: string; h: string | null }[]>`
      SELECT to_char("editionDate", 'YYYY-MM-DD') AS d, data->'lead'->>'headline' AS h
      FROM "DailyEdition" WHERE "editionDate" = ANY(${dates}::date[])`;
    for (const f of found) if (f.h) heads.set(f.d, f.h);
  } catch (e) {
    console.error("[daily] reading edition headlines failed", e);
  }
  return dates.map((editionDate) => ({ editionDate, headline: heads.get(editionDate) ?? `NextResearch Daily, ${editionDate}` }));
}
