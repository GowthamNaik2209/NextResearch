// The hourly re-read of the global strip. An edition is built at 11:15 pm IST, when the US session is still
// open and oil, gold and the rupee are still trading, and it is published at midnight. Without this the strip
// would show the build's readings all day. Each hour the latest published edition's strip is read again and,
// when a figure has moved, stored with the time of that reading (globalAt: when the strip last changed). Nothing else in the edition is touched,
// and an older edition keeps the strip it had when the next one was published. A closed day's edition has
// no strip and gets none.
import { prisma } from "@/lib/prisma";
import { carriesStrip, liveStrip, refreshedStrip } from "./global";
import { latestPublished } from "./read";

export type GlobalRefresh = { status: "updated" | "unchanged" | "no-strip" | "no-edition"; editionDate?: string };

export async function refreshGlobal(now: Date): Promise<GlobalRefresh> {
  const row = await latestPublished(now);
  if (!row) return { status: "no-edition" };
  if (!carriesStrip(row.marketDay, row.data.global)) return { status: "no-strip", editionDate: row.editionDate };
  const next = refreshedStrip(row.data.global ?? [], await liveStrip(now));
  if (!next) return { status: "unchanged", editionDate: row.editionDate };
  // Only the two keys are set, and only on a row whose publish time has passed.
  const changed = await prisma.$executeRaw`
    UPDATE "DailyEdition"
    SET data = jsonb_set(jsonb_set(data, '{global}', ${JSON.stringify(next)}::jsonb), '{globalAt}', ${JSON.stringify(now.toISOString())}::jsonb)
    WHERE "editionDate" = ${row.editionDate}::date AND "publishAt" <= ${now}`;
  return { status: changed ? "updated" : "unchanged", editionDate: row.editionDate };
}
