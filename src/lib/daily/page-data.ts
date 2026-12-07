// What the /daily pages read. The publish gate is read on every request (the pages are dynamic): it is
// worked out from the clock and one light query, never cached. An edition's own data is frozen once it
// is published, so it is read through unstable_cache keyed by its edition date. The personal section is
// never cached here: the pages build it per request with personalFor(latestPublished()).
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isPublished, publishAtFor } from "./dates";
import { editionByDate } from "./read";
import type { EditionData } from "./types";

export type EditionView = {
  editionDate: string;
  covers: string;
  marketDay: boolean;
  data: EditionData;
  /** The previous edition's date (for the masthead's back link), or null for the first one. */
  prev: string | null;
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** A real calendar date written as "YYYY-MM-DD" ("2026-02-31" and "2026-2-3" are not). */
export function isCanonicalDate(s: string): boolean {
  if (!DAY.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && iso(new Date(t)) === s;
}

class NoEdition extends Error {
  name = "NoEdition";
}

// Only called once the edition's publish time has passed, so what it caches never changes. A missing
// edition throws instead of returning null, so "not there" is never cached (errors are not).
const frozen = unstable_cache(
  async (editionDate: string): Promise<EditionView> => {
    const row = await editionByDate(editionDate, publishAtFor(editionDate));
    if (!row) throw new NoEdition(editionDate);
    const prev = await prisma.dailyEdition.findFirst({
      where: { editionDate: { lt: new Date(`${editionDate}T00:00:00Z`) } },
      orderBy: { editionDate: "desc" },
      select: { editionDate: true },
    });
    return { editionDate: row.editionDate, covers: row.covers, marketDay: row.marketDay, data: row.data, prev: prev ? iso(prev.editionDate) : null };
  },
  ["daily-edition"],
  { revalidate: 86_400, tags: ["daily-edition"] },
);

/** The published edition for `editionDate`, or null: a non-canonical date, one not yet published, or one never built. */
export async function editionView(editionDate: string, now: Date): Promise<EditionView | null> {
  if (!isCanonicalDate(editionDate) || !isPublished(publishAtFor(editionDate), now)) return null;
  try {
    return await frozen(editionDate);
  } catch (e) {
    if (e instanceof Error && e.name === "NoEdition") return null;
    throw e;
  }
}

/** The newest edition date whose publish time has passed (the gate: one light query, every request). */
export async function latestEditionDate(now: Date): Promise<string | null> {
  const row = await prisma.dailyEdition.findFirst({ where: { publishAt: { lte: now } }, orderBy: { editionDate: "desc" }, select: { editionDate: true } });
  return row ? iso(row.editionDate) : null;
}
