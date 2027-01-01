// A backtest of hindsight rules cut into years (docs/SIGNALS.md section 4d): the year the rules were
// searched on, the years before it, and any closes since. Pure, from the result's own daily values, so
// it needs no new run and the years always multiply to the result's total.
import type { SignalResult } from "./engine";
import { RANGE_DAYS, type SignalRange } from "./strategy";

const DAY = 86_400_000;
/** Days left over at either end (a 3Y range is a few days longer than three years) join the year beside
 * them when there are fewer than this many; never the searched year, which stays what was searched. */
const MIN_ROW_DAYS = 15;

/** `searched`: the prices the rules were picked on. `part`: the range starts inside them. */
export type YearKind = "since" | "searched" | "part" | "earlier";
/** Returns in %, from the close on `from` to the close on `to`; `trades` counts those entered in it. */
export type YearRow = { from: string; to: string; kind: YearKind; rules: number; hold: number; nifty: number | null; trades: number };
export type Years = { rows: YearRow[]; total: Omit<YearRow, "kind"> };

const shift = (t: string, days: number) => new Date(Date.parse(`${t}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The years of a result, newest first, or null when there is nothing beside the searched year but a few
 * days (a 1Y range searched this week). `found`: the last close the rules were found on (Strategy.found). */
export function yearRows(r: Pick<SignalResult, "curve" | "trades">, found: string, range: SignalRange): Years | null {
  const { curve, trades } = r;
  const last = curve.length - 1;
  if (last < 1) return null;
  const onOrAfter = (t: string) => {
    const i = curve.findIndex((p) => p.t >= t);
    return i < 0 ? last : i;
  };
  // The last close on or before `found`; -1 when the whole range is later.
  let end = last;
  while (end >= 0 && curve[end].t > found) end--;

  // Where each row starts, oldest first, with what it is.
  const starts: { i: number; kind: YearKind }[] = [];
  if (end > 0) {
    // The search covers a 1Y range ending at `found` (hindsight.ts), the years before it 365 days each.
    const from = shift(found, -RANGE_DAYS["1Y"]);
    let i = onOrAfter(from);
    // A range that opens a few days into the year (a holiday, a weekend) still holds all of it.
    // Later than that, the range cut it short, unless the stock has no earlier prices (a new listing).
    const cutByRange = curve[0].t <= shift(curve[last].t, MIN_ROW_DAYS - RANGE_DAYS[range]);
    starts.push({ i, kind: i === 0 && cutByRange && curve[0].t > shift(from, MIN_ROW_DAYS) ? "part" : "searched" });
    while (i > 0) {
      const back = shift(curve[i].t, -365);
      // After a gap of over a year in the prices, `back` has no close before this one: step over the gap.
      const at = Math.min(onOrAfter(back), i - 1);
      i = at > 0 && curve[at].t < shift(curve[0].t, MIN_ROW_DAYS) ? 0 : at;
      starts.unshift({ i, kind: "earlier" });
    }
  }
  // Closes after the search, a year at a time.
  for (let i = Math.max(0, end); i < last; ) {
    starts.push({ i, kind: "since" });
    i = onOrAfter(shift(curve[i].t, 365));
    if (curve[i].t > shift(curve[last].t, -MIN_ROW_DAYS)) break;
  }
  if (starts.length < 2) return null;

  const cut = (a: number, b: number): Omit<YearRow, "kind"> => {
    const x = curve[a], z = curve[b];
    const ret = (from: number, to: number) => (to / from - 1) * 100;
    return {
      from: x.t,
      to: z.t,
      rules: ret(x.rules, z.rules),
      hold: ret(x.hold, z.hold),
      nifty: x.nifty != null && z.nifty != null ? ret(x.nifty, z.nifty) : null,
      // Entered at a boundary's close: the trade runs in the year that starts there.
      trades: trades.filter((t) => t.entryT >= x.t && (t.entryT < z.t || b === last)).length,
    };
  };
  const rows = starts.map((s, k) => ({ kind: s.kind, ...cut(s.i, starts[k + 1]?.i ?? last) }));
  const worth = (x: YearRow) => x.kind !== "searched" && x.kind !== "part" && x.to >= shift(x.from, MIN_ROW_DAYS);
  if (!rows.some(worth)) return null;
  return { rows: rows.reverse(), total: cut(0, last) };
}
