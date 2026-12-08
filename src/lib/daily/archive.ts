// The all-editions page: editions grouped by month, and the date picker's lookup.
// Edition dates are "YYYY-MM-DD" strings; the list comes newest first (listEditions).

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A real calendar day in "YYYY-MM-DD" form, or null. */
export function validDay(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  if (!s || !DAY.test(s)) return null;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s ? s : null;
}

/** Editions grouped by their month ("2026-12"), newest month first, order inside kept. */
export function byMonth<T extends { editionDate: string }>(editions: T[]): { month: string; items: T[] }[] {
  const out: { month: string; items: T[] }[] = [];
  for (const e of editions) {
    const month = e.editionDate.slice(0, 7);
    const last = out[out.length - 1];
    if (last?.month === month) last.items.push(e);
    else out.push({ month, items: [e] });
  }
  return out;
}

export type Pick = { exact: string | null; before: string | null; after: string | null };

/** The edition for a picked date, or the nearest ones on either side when none carries that date. */
export function pickEdition(dates: string[], want: string): Pick {
  if (dates.includes(want)) return { exact: want, before: null, after: null };
  let before: string | null = null;
  let after: string | null = null;
  for (const d of dates) {
    if (d < want && (before == null || d > before)) before = d;
    if (d > want && (after == null || d < after)) after = d;
  }
  return { exact: null, before, after };
}
