// Server side of the IPO decks' moving facts: reads the IpoLive table and installs it into
// ./live-store.ts. Called from ensureFinancials() (src/lib/financials/load.ts), which every page,
// route and image awaits before rendering, so every IPO surface (cards, decks, the landing page,
// the morning brief) sees the same facts. Kept in Next's data cache (tag "ipo-live") until they
// change: the data check (src/lib/data-check.ts) compares them with the table every 15 minutes, so a
// daily-check write shows up within about half an hour.
// It never throws: if the table cannot be read (before its migration, say), the decks show their
// authored values (or the last installed facts), the error is logged and the read is retried a minute later.
import { unstable_cache } from "next/cache";
import { BACKSTOP_SECONDS } from "@/lib/backstop";
import { prisma } from "@/lib/prisma";
import { installIpoLive, type IpoLivePatch } from "./live-store";

export const IPO_LIVE_TAG = "ipo-live";
// Staging and previews have no data check (crons run on production only): they re-read on the clock.
const REVALIDATE_SECONDS = process.env.VERCEL_ENV === "production" ? BACKSTOP_SECONDS : 900;
const RECHECK_MS = 60_000;

const readRows = () => prisma.ipoLive.findMany({ select: { slug: true, data: true }, orderBy: { slug: "asc" } });

const loadRows = unstable_cache(
  async () => {
    const rows = await readRows();
    return { loadedAt: Date.now(), rows: Object.fromEntries(rows.map((r) => [r.slug, r.data as IpoLivePatch])) };
  },
  ["ipo-live-v1"],
  { revalidate: REVALIDATE_SECONDS, tags: [IPO_LIVE_TAG] },
);

// For the data check: the facts the site is showing, and the table's, each as one text.
export const shownIpoRows = async () => JSON.stringify((await loadRows()).rows);
export const storedIpoRows = async () => JSON.stringify(Object.fromEntries((await readRows()).map((r) => [r.slug, r.data])));

let installedAt: number | null = null;
let checkedAt = 0;
let inFlight: Promise<void> | null = null;

/** Loads and installs the rows at most once a minute, a failed read included (one shared read per instance). */
export function ensureIpoLive(): Promise<void> {
  if (Date.now() - checkedAt < RECHECK_MS) return Promise.resolve();
  inFlight ??= (async () => {
    try {
      const t = await loadRows();
      if (t.loadedAt !== installedAt) {
        installIpoLive(t.rows);
        installedAt = t.loadedAt;
      }
    } catch (e) {
      if ((e as { code?: string }).code === "P2021") console.warn("IPO live facts: table IpoLive not found (migration 20261209120000_ipo_live not applied); serving the authored values");
      else console.error("IPO live facts: read failed, serving the installed or authored values", e);
    } finally {
      checkedAt = Date.now();
      inFlight = null;
    }
  })();
  return inFlight;
}
