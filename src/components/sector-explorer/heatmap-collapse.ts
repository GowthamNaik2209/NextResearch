// Phone layout for the big indices (Nifty 500, Midcap 150, Smallcap 250): each industry group shows
// only its few most relevant tiles until "Show all N" is tapped. The Nifty 50 never collapses.

/** An index with more stocks than this collapses its groups on phones. */
export const COLLAPSE_ABOVE = 50;
/** Tiles a collapsed group keeps showing on phones (a few more where that fills its last row). */
export const PHONE_GROUP_SIZE = 6;
/**
 * Grid columns on a phone held upright (360-430 px: tiles at least 80 px wide, explorer.css). A
 * collapsed group's tiles are made to fill whole rows of this many cells, so it ends without a hole.
 */
export const PHONE_COLUMNS = 4;

/** Whether an index collapses on phones: counted by distinct stocks, so one listed in two industries is not counted twice. */
export const collapsesOnPhones = (keys: string[]) => new Set(keys).size > COLLAPSE_ABOVE;

type View = "returns" | "impact" | "history";

/**
 * The keys a collapsed group shows on phones. Returns: largest market cap first. Impact: stocks with
 * a note first, then by the size of the reading, then market cap. History: by the size of the move,
 * then market cap. A stock with no value ranks after every stock that has one. With `cells` (a tile's
 * grid cells: 1, 2 or 4), the next-ranked tiles that fit are added until the cells fill whole rows.
 */
export function phoneVisible(
  stocks: { key: string; mcapCr: number | null }[],
  view: View,
  valueOf: (key: string) => number | null,
  hasNote: (key: string) => boolean,
  /** A stock that must stay visible (the one selected in the panel), shown in addition to the usual few. */
  pinned: string | null = null,
  cells?: (key: string) => number,
): Set<string> {
  const cap = (s: { mcapCr: number | null }) => s.mcapCr ?? -1;
  const mag = (key: string) => {
    const v = valueOf(key);
    return v == null ? -1 : Math.abs(v);
  };
  const sorted = [...stocks].sort((a, b) => {
    if (view === "impact") {
      const n = Number(hasNote(b.key)) - Number(hasNote(a.key));
      if (n) return n;
    }
    if (view !== "returns") {
      const d = mag(b.key) - mag(a.key);
      if (d) return d;
    }
    return cap(b) - cap(a);
  });
  const out = new Set(sorted.slice(0, PHONE_GROUP_SIZE).map((s) => s.key));
  if (pinned && stocks.some((s) => s.key === pinned)) out.add(pinned);
  if (cells) {
    let need = (PHONE_COLUMNS - ([...out].reduce((n, k) => n + cells(k), 0) % PHONE_COLUMNS)) % PHONE_COLUMNS;
    for (const s of sorted) {
      if (!need) break;
      if (out.has(s.key) || cells(s.key) > need) continue;
      out.add(s.key);
      need -= cells(s.key);
    }
  }
  return out;
}
