// India Standard Time helpers, shared by the server, the scripts and the browser (no imports, so
// client code can use them). IST is UTC+5:30 all year, with no daylight saving, so a fixed offset
// gives the Indian calendar date and time of day whatever the server's or browser's time zone.

export const IST_OFFSET_MS = 330 * 60_000;

/** The IST calendar date of the moment `ms` (epoch ms), as "YYYY-MM-DD". */
export const istIsoDate = (ms: number): string => new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);

/** The IST calendar date of the moment `ms` (epoch ms), as the epoch ms of that date's UTC midnight. */
export function istDayUtc(ms: number): number {
  const ist = new Date(ms + IST_OFFSET_MS);
  return Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
}

/** Minutes since IST midnight at the moment `ms` (epoch ms). */
export function istMinutes(ms: number): number {
  const ist = new Date(ms + IST_OFFSET_MS);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}
