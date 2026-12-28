// What the /daily pages read. The publish gate is read on every request (the pages are dynamic): it is
// the row's stored publishAt (one light query, never cached), the same gate latestPublished uses, so an
// edition shows on its own page and on /daily from the same instant. An edition's own data is frozen once
// it is published, so it is read through unstable_cache keyed by its edition date. The personal section
// is never cached here: the pages build it per request with personalFor (personalOn below).
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isPublished, publishAtFor, withinKeptDays } from "./dates";
import { personalFor } from "./personal";
import { EDITION_TAG, editionByDate, latestPublished } from "./read";
import type { EditionData, EditionRow, PersonalPart } from "./types";

export type EditionView = {
  editionDate: string;
  covers: string;
  marketDay: boolean;
  data: EditionData;
  /** The previous edition's date (for the masthead's back link), or null for the first one. */
  prev: string | null;
  /** Closed days only: each industry's 1-day move on the last close, read from the edition that covered it
   *  (`day` is that close, "YYYY-MM-DD"). Absent when that edition is missing or carried no moves. */
  lastMoves?: { day: string; bySlug: Record<string, number> };
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** A real calendar date written as "YYYY-MM-DD" ("2026-02-31" and "2026-2-3" are not). */
export function isCanonicalDate(s: string): boolean {
  if (!DAY.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && iso(new Date(t)) === s;
}

/** Each industry's stored 1-day move from an edition's JSON, by slug (only finite figures). */
export function lastMovesOf(data: unknown): Record<string, number> {
  const rows = (data as { industries?: unknown } | null)?.industries;
  if (!Array.isArray(rows)) return {};
  const out: Record<string, number> = {};
  for (const r of rows as { sectorSlug?: unknown; dayPct?: unknown }[]) {
    if (typeof r?.sectorSlug === "string" && typeof r.dayPct === "number" && Number.isFinite(r.dayPct)) out[r.sectorSlug] = r.dayPct;
  }
  return out;
}

class NoEdition extends Error {
  name = "NoEdition";
}

// Only called once the row's stored publish time has passed, and a build never writes a published row
// (build.ts writeGate). The one later write is the hourly re-read of the global strip on the latest
// edition (global-refresh.ts), which clears this cache by its tag. A missing edition throws instead of returning
// null, so "not there" is never cached (errors are not). A hand rebuild of a published edition
// (scripts/rebuild-daily.ts) ships with a new key here, so every edition is read again after the deploy.
const frozen = unstable_cache(
  async (editionDate: string): Promise<EditionView> => {
    const row = await editionByDate(editionDate, new Date());
    if (!row) throw new NoEdition(editionDate);
    const prev = await prisma.dailyEdition.findFirst({
      where: { editionDate: { lt: new Date(`${editionDate}T00:00:00Z`) } },
      orderBy: { editionDate: "desc" },
      select: { editionDate: true },
    });
    const view: EditionView = { editionDate: row.editionDate, covers: row.covers, marketDay: row.marketDay, data: row.data, prev: prev ? iso(prev.editionDate) : null };
    const lastClose = row.marketDay ? null : (row.data.closed?.lastClose ?? null);
    if (lastClose) {
      const last = await prisma.dailyEdition.findUnique({ where: { covers: new Date(`${lastClose}T00:00:00Z`) }, select: { data: true, marketDay: true } });
      const moves = last?.marketDay ? lastMovesOf(last.data) : {};
      if (Object.keys(moves).length) view.lastMoves = { day: lastClose, bySlug: moves };
    }
    return view;
  },
  ["daily-edition-v3"],
  { revalidate: 86_400, tags: [EDITION_TAG] },
);

export type EditionReads = {
  /** The stored publishAt of the edition dated `editionDate`, or null when there is no row. */
  storedPublishAt: (editionDate: string) => Promise<Date | null>;
  /** The edition's frozen view (cached); throws NoEdition when it is missing. */
  frozen: (editionDate: string) => Promise<EditionView>;
};

const DB_READS: EditionReads = {
  storedPublishAt: async (editionDate) =>
    (await prisma.dailyEdition.findUnique({ where: { editionDate: new Date(`${editionDate}T00:00:00Z`) }, select: { publishAt: true } }))?.publishAt ?? null,
  frozen,
};

/** A build writes only on its covered day (the day before the edition date), so no row is published more than a day before its 12:00 am IST. */
const EARLIEST_MS = 86_400_000;

/**
 * The published edition for `editionDate`, or null: a non-canonical date, one whose stored publishAt has not
 * passed, or one never built. A failed read throws (the /daily page shows its could-not-load state).
 */
export async function editionView(editionDate: string, now: Date, reads: EditionReads = DB_READS): Promise<EditionView | null> {
  if (!isCanonicalDate(editionDate)) return null;
  if (now.getTime() < publishAtFor(editionDate).getTime() - EARLIEST_MS) return null;
  const publishAt = await reads.storedPublishAt(editionDate);
  if (!publishAt || !isPublished(publishAt, now)) return null;
  try {
    return await reads.frozen(editionDate);
  } catch (e) {
    if (e instanceof Error && e.name === "NoEdition") return null;
    throw e;
  }
}

/**
 * For /daily/[date]: editionView, but a failed read (the Daily tables not migrated yet, the database down) is
 * logged and comes back as "error", never a crash or an error's details. The page shows its could-not-load
 * state (not indexed) for that, and the site's 404 only for null: an edition that is not there.
 */
export async function editionOrError(editionDate: string, now: Date, reads: EditionReads = DB_READS): Promise<EditionView | null | "error"> {
  try {
    return await editionView(editionDate, now, reads);
  } catch (e) {
    console.error(`[daily] reading the edition of ${editionDate} failed`, e);
    return "error";
  }
}

/**
 * The reader's section as the edition page takes it (components/daily/YourWatchlist PersonalProp). "archive" is
 * today's-edition pointer; "expired" the same pointer for a signed-in reader on an edition older than the days kept (dates.ts KEEP_DAYS).
 */
export type PersonalOn = PersonalPart | null | "signed-out" | "archive" | "expired";

export type PersonalReads = {
  latestEditionDate: (now: Date) => Promise<string | null>;
  latestPublished: (now: Date) => Promise<EditionRow | null>;
  /** The published edition dated `editionDate` (read per request, not from the shared cache). */
  editionByDate: (editionDate: string, now: Date) => Promise<EditionRow | null>;
  personalFor: (userId: string, e: EditionRow, opts?: { past?: boolean }) => Promise<PersonalPart | null>;
};

/**
 * The reader's section on the edition dated `date`. Signed in: their own on the latest edition, and on an
 * older one whose covered day is still inside the days stored headlines are kept (built as of that edition's
 * day, from the watchlist as it is today); "expired" on one older than that. Signed out: the sign-up card on the
 * latest edition, today's-edition pointer on older ones. A failed read is logged and fails soft: the
 * could-not-load state for a signed-in reader, today's pointer for a signed-out one.
 */
export async function personalOn(
  date: string,
  userId: string | null,
  now: Date,
  reads: PersonalReads = { latestEditionDate, latestPublished, editionByDate, personalFor },
): Promise<PersonalOn> {
  try {
    if ((await reads.latestEditionDate(now)) === date) {
      if (!userId) return "signed-out";
      const latest = await reads.latestPublished(now);
      return latest && latest.editionDate === date ? await reads.personalFor(userId, latest) : "archive";
    }
    if (!userId) return "archive";
    const row = await reads.editionByDate(date, now);
    if (!row || row.editionDate !== date) return "archive";
    return withinKeptDays(row.covers, now) ? await reads.personalFor(userId, row, { past: true }) : "expired";
  } catch (e) {
    console.error(`[daily] the reader's section on ${date} could not be read`, e);
    return userId ? null : "archive";
  }
}

/** The newest edition date whose publish time has passed (the gate: one light query, every request). */
export async function latestEditionDate(now: Date): Promise<string | null> {
  const row = await prisma.dailyEdition.findFirst({ where: { publishAt: { lte: now } }, orderBy: { editionDate: "desc" }, select: { editionDate: true } });
  return row ? iso(row.editionDate) : null;
}
