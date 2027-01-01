// Server side of the company figures: reads the company table from the database and installs it
// into ./store.ts, which every supplier's `f` reads from. Every page, route and image that shows
// figures awaits ensureFinancials() before rendering; the store throws if something reads first.
//
// The table is the PUBLISHED one (./query.ts): every company's snapshot on or before the latest
// published refresh run, so all companies share one date even while a run is writing. It is kept in
// Next's data cache (tag "financials"), shared by every server instance, until the figures change: the
// price and company jobs expire the tag as they write, and the data check (src/lib/data-check.ts)
// does within 15 minutes for anything else, a hand-run scripts/refresh-financials.ts included.
//
// A cached page is rebuilt when the tag expires only if its own render read something carrying it. A
// server that already holds the table reads nothing more, so every call reads the table's marker
// (./marker.ts), a few bytes under the same tag: it links the page to the figures, and tells a server
// holding the last ones to load again at once rather than build a page that would then stand.
//
// Each call also checks, in memory, whether the published date is behind the latest NSE trading
// day and if so schedules a refresh chunk after the response (./auto.ts); it never blocks or throws.
// `{ scheduleRefresh: false }` (or a cron route's withoutVisitRefresh) loads the table without that.
//
// A request mid-render when a new table is installed can show a mix of old and new figures; that
// only happens at the switch, and the next view is consistent.
import { prisma } from "@/lib/prisma";
import type { SupplierFinancials } from "@/lib/sector-content";
import { FINANCIALS_TAG, maybeScheduleRefresh } from "./auto";
import { readPublishedTable } from "./query";
import { forDisplay } from "./kinds";
import { installFinancials, missingTickers } from "./store";
import { ensureIpoLive } from "@/lib/ipo-content/live-load";
import { BACKSTOP_SECONDS, cachedByName, rebuildSoon } from "@/lib/backstop";
import { loadDue, readTableMarker, shownMark } from "./marker";

// The jobs and the data check run on production only: staging and previews, on the same database, are
// never told of a change, so they re-read every 15 minutes.
export const FINANCIALS_REVALIDATE_SECONDS = process.env.VERCEL_ENV === "production" ? BACKSTOP_SECONDS : 900;

// `published` is an ISO date (the data cache stores JSON): the run the table is held to, or null.
// `marker`: these figures' own (./marker.ts), read just before them.
type Table = { loadedAt: number; marker: string; published: string | null; byTicker: Record<string, SupplierFinancials> };

const loadTable = cachedByName(
  async (): Promise<Table> => {
    const marker = await readTableMarker(prisma);
    const { byTicker, published } = await readPublishedTable(prisma);
    if (!Object.keys(byTicker).length) throw new Error("The company table is empty - run scripts/refresh-financials.ts against this database");
    return { loadedAt: Date.now(), marker, published: published?.toISOString() ?? null, byTicker };
  },
  "company-financials-v9",
  { revalidate: FINANCIALS_REVALIDATE_SECONDS, tags: [FINANCIALS_TAG] },
);

// The marker every page reads: taken from the database once per change, then kept.
const tableMarker = cachedByName(() => readTableMarker(prisma), "company-financials-marker-v1", { revalidate: FINANCIALS_REVALIDATE_SECONDS, tags: [FINANCIALS_TAG] });

/** For the data check: the mark of the figures the site is showing. */
export const shownTableMarker = async () => shownMark((await loadTable()).marker, await tableMarker());

let installedAt: number | null = null;
let installedMarker: string | null = null;
let installedPublished: Date | null = null;
let checkedAt = 0;
// A page calls this from generateMetadata and the page body: within this window the installed
// table is used as is, without asking the data cache for it again, unless its marker has changed.
const RECHECK_MS = 60_000;

/**
 * Loads the company table (from the cache when fresh) and installs it, once per load. If the read
 * fails but a table is already installed, keeps serving that one; only a cold server with no table
 * at all fails the request.
 */
export async function ensureFinancials(opts: { scheduleRefresh?: boolean } = {}): Promise<void> {
  // The IPO decks' moving facts load alongside (they never throw), so every surface sees both.
  await Promise.all([ensureCompanyTable(opts), ensureIpoLive()]);
}

async function ensureCompanyTable(opts: { scheduleRefresh?: boolean }): Promise<void> {
  const schedule = opts.scheduleRefresh !== false;
  if (installedAt !== null && schedule) maybeScheduleRefresh(installedPublished);
  // Read before the table, so a marker is never newer than the figures installed with it.
  const marker = await tableMarker().catch((e: unknown) => {
    console.error("company table: marker not read", e);
    return null;
  });
  if (marker === null) await rebuildSoon();
  if (!loadDue({ installed: installedAt !== null, marker, installedMarker, checkedAt, now: Date.now(), recheckMs: RECHECK_MS })) return;
  let table: Table;
  try {
    table = await loadTable();
  } catch (e) {
    await rebuildSoon();
    if (installedAt === null) throw e;
    console.error("company table: read failed, serving the installed copy", e);
    checkedAt = Date.now();
    return;
  }
  checkedAt = Date.now();
  installedMarker = marker;
  if (table.loadedAt === installedAt) return;
  const missing = missingTickers(table.byTicker);
  if (missing.length) console.error(`company table: no figures for ${missing.join(", ")} - add with scripts/refresh-financials.ts --add=${missing.join(",")}`);
  installFinancials(table.byTicker);
  const first = installedAt === null;
  installedAt = table.loadedAt;
  installedPublished = table.published ? new Date(table.published) : null;
  if (first && schedule) maybeScheduleRefresh(installedPublished);
}

/** The figures for some tickers, for a client component that reads them from the store (the 3D explorer). */
export async function financialsFor(tickers: Iterable<string>): Promise<Record<string, SupplierFinancials>> {
  const { byTicker } = await loadTable();
  const out: Record<string, SupplierFinancials> = {};
  for (const t of tickers) if (Object.hasOwn(byTicker, t)) out[t] = forDisplay(byTicker[t]);
  return out;
}
