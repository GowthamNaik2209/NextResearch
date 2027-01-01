"use client";

// The saved stocks as one table (owner, 28 Dec 2026; it replaced a card per stock): a line per
// company, every figure in its own column, any column sortable. The company column stays put while
// the rest scrolls sideways on a phone. The name opens the stock pop-up; the heart at the end of a
// line removes it, and the line then offers Undo in place, so nothing below moves.
// Figures are worked out on the server (page.tsx) from the company table and the price store.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { WatchlistButton, isWatched, restoreToWatchlist, subscribeWatchlist } from "@/components/sector-explorer/WatchlistButton";
import { StockLink } from "@/components/stock/StockLink";
import { croreShort, fmtDay, NA, signedPct } from "@/lib/format";
import { fmtPrice, pctTone } from "@/components/stock/merge";

export type WatchRow = {
  ticker: string;
  name: string;
  /** Its layer and home industry, e.g. "Rolling stock (Railways)"; null when it is on no map. */
  where: string | null;
  /** A covered company: the name opens its pop-up. */
  opens: boolean;
  close: number | null;
  /** The day of that close, "YYYY-MM-DD". */
  closeDay: string | null;
  day1: number | null;
  since: number | null;
  capCr: number | null;
  pe: number | null;
  /** Where the close sits in the 52-week range, 0 (low) to 1 (high), with the range itself. */
  pos: number | null;
  low: number | null;
  high: number | null;
  /** When it was saved, "YYYY-MM-DD", and the price then. */
  addedDay: string;
  addedAt: number;
  priceAtAdd: number | null;
};

type SortId = "name" | "close" | "day1" | "since" | "capCr" | "pe" | "pos" | "addedAt";
const COLS: { id: SortId; label: string; left?: boolean; note?: string }[] = [
  { id: "close", label: "Close", note: "The last stored close." },
  { id: "day1", label: "1D", note: "The move on that close." },
  { id: "since", label: "Since added", note: "The move from the price when you saved it to the last close." },
  { id: "capCr", label: "M.cap" },
  { id: "pe", label: "P/E", note: "Trailing twelve months." },
  { id: "pos", label: "52W range", note: "Where the close sits between the 52-week low and high." },
  { id: "addedAt", label: "Added", left: true },
];

const TD = "whitespace-nowrap border-b border-line px-3 py-2.5 ";
const NAME = "sticky left-0 z-[1] border-r border-r-line bg-bg text-left w-[9.5rem] min-w-[9.5rem] max-w-[9.5rem] sm:w-auto sm:min-w-[15rem] sm:max-w-[19rem] ";

function Line({ r }: { r: WatchRow }) {
  // null until the shared list has loaded; only a saved -> not saved change means "removed".
  const liked = useSyncExternalStore(subscribeWatchlist, () => isWatched(r.ticker), () => null);
  const [prevLiked, setPrevLiked] = useState(liked);
  const [removed, setRemoved] = useState(false);
  const [undo, setUndo] = useState<"idle" | "saving" | "failed">("idle");
  if (liked !== prevLiked) {
    setPrevLiked(liked);
    if (liked) {
      setRemoved(false);
      setUndo("idle");
    } else if (prevLiked === true && liked === false) setRemoved(true);
  }
  const undoRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (removed && (document.activeElement === document.body || document.activeElement == null)) undoRef.current?.focus();
  }, [removed]);
  const restore = async () => {
    setUndo("saving");
    setUndo((await restoreToWatchlist(r.ticker)) ? "idle" : "failed");
  };

  if (removed)
    return (
      <tr>
        <td className={TD + NAME + "text-ink-soft"}>
          <span className="block truncate">
            Removed <span className="font-semibold text-ink">{r.name}</span>
          </span>
        </td>
        <td colSpan={COLS.length + 1} className={TD + "text-left"}>
          <button ref={undoRef} type="button" onClick={restore} disabled={undo === "saving"} aria-label={`Undo: put ${r.name} back on your watchlist`} className="btn btn-sm min-h-9">
            Undo
          </button>
          {undo === "failed" && <span className="ml-3 text-sm text-danger">Couldn&rsquo;t put it back, try again</span>}
        </td>
      </tr>
    );

  const sub = (
    <span className="block truncate text-[13px] text-ink-soft" title={r.where ? `${r.ticker} · ${r.where}` : r.ticker}>
      <span className="num">{r.ticker}</span>
      {r.where && <span className="max-sm:hidden"> · {r.where}</span>}
    </span>
  );
  return (
    <tr className="group">
      <td className={TD + NAME + "group-hover:bg-panel"}>
        {r.opens ? (
          <StockLink ticker={r.ticker} title={r.name} className="block truncate font-semibold text-ink hover:text-accent hover:underline">
            {r.name}
          </StockLink>
        ) : (
          <span className="block truncate font-semibold text-ink">{r.name}</span>
        )}
        {sub}
      </td>
      <td className={TD + "num text-right group-hover:bg-panel"} title={r.closeDay ? `Close on ${fmtDay(r.closeDay)}` : "The last close is being updated."}>
        {r.close != null ? fmtPrice(r.close) : NA}
      </td>
      <td className={TD + "num text-right group-hover:bg-panel " + (r.day1 != null ? pctTone(r.day1, 1) : "text-ink-soft")}>{r.day1 != null ? signedPct(r.day1) : NA}</td>
      <td
        className={TD + "num text-right group-hover:bg-panel " + (r.since != null ? pctTone(r.since, 1) : "text-ink-soft")}
        title={r.since == null ? (r.close == null ? "The last close is being updated." : "The price when you saved this isn't known yet, so there is no move to show.") : undefined}
      >
        {r.since != null ? signedPct(r.since, 1) : NA}
      </td>
      <td className={TD + "num text-right group-hover:bg-panel"}>{r.capCr != null ? croreShort(r.capCr) : NA}</td>
      <td className={TD + "num text-right group-hover:bg-panel"}>{r.pe != null && r.pe > 0 ? `${r.pe.toFixed(1)}x` : NA}</td>
      <td className={TD + "group-hover:bg-panel"}>
        {r.pos != null ? (
          <span className="flex items-center justify-end gap-2" title={`52-week range ₹${r.low!.toLocaleString("en-IN")} to ₹${r.high!.toLocaleString("en-IN")}`}>
            <span aria-hidden className="relative h-1 w-20 bg-line">
              <span className="absolute top-1/2 h-2.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-chart" style={{ left: `${r.pos * 100}%` }} />
            </span>
            <span className="num w-9 text-right text-[13px] text-ink-soft">{Math.round(r.pos * 100)}%</span>
            <span className="sr-only">of the way from the 52-week low to the high</span>
          </span>
        ) : (
          <span className="block text-right text-ink-soft">{NA}</span>
        )}
      </td>
      <td className={TD + "num text-left text-[13px] text-ink-soft group-hover:bg-panel"}>
        {fmtDay(r.addedDay, { short: true })}
        {r.priceAtAdd != null && ` at ${fmtPrice(r.priceAtAdd)}`}
      </td>
      <td className={TD + "w-px px-1.5! text-right group-hover:bg-panel"}>
        <WatchlistButton ticker={r.ticker} name={r.name} />
      </td>
    </tr>
  );
}

export function WatchlistTable({ rows, asOf }: { rows: WatchRow[]; asOf: string }) {
  // Newest saved first until a heading is tapped; a second tap flips the order.
  const [sort, setSort] = useState<{ id: SortId; desc: boolean }>({ id: "addedAt", desc: true });
  const sorted = useMemo(() => {
    const dir = sort.desc ? -1 : 1;
    return [...rows].sort((a, b) => {
      if (sort.id === "name") return dir * a.name.localeCompare(b.name);
      const x = a[sort.id];
      const y = b[sort.id];
      // A blank always sits at the bottom, whichever way the column runs.
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
      return dir * (x - y) || a.name.localeCompare(b.name);
    });
  }, [rows, sort]);
  const sortBy = (id: SortId) => setSort((s) => (s.id === id ? { id, desc: !s.desc } : { id, desc: id !== "name" }));
  const th = (id: SortId, label: string, left: boolean, extra = "", note?: string) => {
    const on = sort.id === id;
    return (
      <th key={id} scope="col" aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"} className={"border-b border-ink bg-bg p-0 text-[13px] whitespace-nowrap " + (on ? "font-bold text-ink " : "font-medium text-ink-soft ") + extra}>
        <button type="button" onClick={() => sortBy(id)} title={`${note ? `${note} ` : ""}${on ? "Tap again to flip the order." : "Tap to sort."}`} className={"block min-h-11 w-full px-3 py-1.5 hover:text-ink " + (left ? "text-left" : "text-right")}>
          {label}
          {on && <span aria-hidden>{sort.desc ? " ▼" : " ▲"}</span>}
        </button>
      </th>
    );
  };
  return (
    <div>
      {/* relative: holds the hidden labels (sr-only) inside the scrolling box, or the whole page scrolls sideways into blank. */}
      <div className="relative overflow-x-auto overscroll-x-contain border-t-2 border-ink">
        <table className="min-w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              {th("name", "Company", true, NAME)}
              {COLS.map((c) => th(c.id, c.label, !!c.left, "", c.note))}
              <th scope="col" className="border-b border-ink bg-bg">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => (
              <Line key={r.ticker} r={r} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[13px] leading-snug text-ink-soft">
        Prices are the last stored close; M.cap and P/E as of {asOf}. Tap a heading to sort, a name for its pop-up.
        <span className="sm:hidden"> Swipe sideways for more columns.</span>
      </p>
    </div>
  );
}
