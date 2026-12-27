// Edition dates and the publish gate. India has no daylight saving, so IST is a fixed UTC+5:30.
// The edition dated D+1 covers day D and goes out at 00:00 IST on D+1.

const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;
const DAY_MS = 86_400_000;

function shiftDay(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** The IST calendar day ("YYYY-MM-DD") of an instant. */
export function istDay(ts: number): string {
  return new Date(ts + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** The IST day a build running at `now` covers. */
export function buildCovers(now: Date): string {
  return istDay(now.getTime());
}

/** The edition date for the day it covers (the next day). */
export function editionDateFor(covers: string): string {
  return shiftDay(covers, 1);
}

/** The day an edition covers, from its edition date (the day before). */
export function coversFor(editionDate: string): string {
  return shiftDay(editionDate, -1);
}

/** 00:00 IST on the edition date, as a UTC instant. */
export function publishAtFor(editionDate: string): Date {
  return new Date(Date.parse(`${editionDate}T00:00:00Z`) - IST_OFFSET_MS);
}

/** An edition is visible once its publish instant has been reached. */
export function isPublished(publishAt: Date, now: Date): boolean {
  return now.getTime() >= publishAt.getTime();
}

/** Stored headlines and filings are kept this many days (sweep.ts prunes older ones); a reader's own section is built only for editions inside it. */
export const KEEP_DAYS = 14;

/** True while the whole covered day (IST) is still inside the days stored headlines are kept, so a reader's section can be built for it. */
export function withinKeptDays(covers: string, now: Date): boolean {
  const start = Date.parse(`${covers}T00:00:00+05:30`);
  return Number.isFinite(start) && start >= now.getTime() - KEEP_DAYS * 86_400_000;
}
