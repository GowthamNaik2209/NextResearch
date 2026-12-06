// The industry pools' layer table: which way each column sorts and how (pure, so it is testable).
// A column sorts by the number its cell shows; a company with no figure (n.a., n.m., a loss for P/E)
// always goes last, whichever way the column is sorted.
import { LOWER_IS_BETTER, type PoolMetricId } from "@/lib/baskets/pools";

export type PoolSortKey = PoolMetricId | "name";
export type PoolSort = { key: PoolSortKey; desc: boolean };

/** A column's first tap: best first, as the ranking above it (lowest first for bad loans and the combined ratio), names A to Z. */
export function firstDesc(key: PoolSortKey): boolean {
  return key !== "name" && !LOWER_IS_BETTER.has(key);
}

/** The next sort after tapping `key`: the column's first direction, or the reverse when it is already sorted by it. */
export function nextSort(current: PoolSort, key: PoolSortKey): PoolSort {
  return current.key === key ? { key, desc: !current.desc } : { key, desc: firstDesc(key) };
}

/** Rows sorted by a column; ties and missing figures keep a stable order, missing figures last. */
export function sortRows<T, S extends { desc: boolean }>(rows: readonly T[], sort: S, value: (row: T) => number | string | null): T[] {
  const dir = sort.desc ? -1 : 1;
  return rows
    .map((row, i) => ({ row, i, v: value(row) }))
    .sort((a, b) => {
      const am = a.v == null || (typeof a.v === "number" && !Number.isFinite(a.v));
      const bm = b.v == null || (typeof b.v === "number" && !Number.isFinite(b.v));
      if (am || bm) return am === bm ? a.i - b.i : am ? 1 : -1;
      const c = typeof a.v === "string" ? a.v.localeCompare(b.v as string, "en-IN", { sensitivity: "base" }) : (a.v as number) - (b.v as number);
      return c ? c * dir : a.i - b.i;
    })
    .map((x) => x.row);
}
