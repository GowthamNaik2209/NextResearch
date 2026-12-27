// The colour of a tile in the landing page's market block: four steps of green or red either side of a
// neutral tile, strong enough to read on a white page. Pure (tested in heat.test.ts); MarketPulse.tsx
// turns a step into its colours.
import { PERIODS, type Period } from "@/lib/baskets/periods";

/** The smallest move the deepest step can stand for, %, per period: a quiet day never paints the page deep green. */
const FLOOR: Record<Period, number> = { "1D": 2, "1W": 4, "1M": 6, "3M": 10, "6M": 15, "1Y": 20, "3Y": 40 };

/**
 * The move, %, at which a tile takes the deepest step: the move one tile in five beat over the period,
 * never under the period's floor. Rounded, so the steps sit on plain numbers.
 */
export function heatCap(values: (number | null | undefined)[], period: Period): number {
  const floor = FLOOR[period] ?? FLOOR[PERIODS[0]];
  const mags = values.flatMap((v) => (v != null && Number.isFinite(v) ? [Math.abs(v)] : [])).sort((a, b) => b - a);
  if (!mags.length) return floor;
  const cap = Math.max(floor, mags[Math.floor(mags.length * 0.2)]);
  return cap >= 100 ? Math.round(cap / 10) * 10 : Math.round(cap);
}

/** No figure, a move too small to colour, or a step from 1 (lightest) to 4 (deepest) up or down. */
export type HeatStep = { tone: "none" | "flat" } | { tone: "pos" | "neg"; step: 1 | 2 | 3 | 4 };

export function heatStep(v: number | null | undefined, cap: number): HeatStep {
  if (v == null || !Number.isFinite(v)) return { tone: "none" };
  const a = Math.abs(v) / cap;
  if (a < 0.04) return { tone: "flat" };
  return { tone: v > 0 ? "pos" : "neg", step: a < 0.3 ? 1 : a < 0.6 ? 2 : a < 1 ? 3 : 4 };
}
