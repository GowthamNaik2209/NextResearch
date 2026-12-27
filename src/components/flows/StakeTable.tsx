"use client";

import { useMemo, useState } from "react";
import type { StakeRow } from "@/lib/flows/query";
import { fmtMonth } from "@/lib/format";
import { Company, NotYet, SortHead, ShowAll, toneText, type Sort } from "./parts";
import { holding, shortMonth, signedPp, streakText } from "./format";
import { ScrollX } from "@/components/ScrollX";

type Key = "move" | "holding" | "change";
const FIRST = 10;
// On a phone the company column keeps a readable width and stays put while the figures scroll
// sideways in the table's own box; from sm the table fits and the column takes the spare room.
// (The edge line is an ::after: a collapsed table doesn't paint a cell's box-shadow.)
// 9rem leaves a 375px phone room for both figure columns, so the change (the key one) isn't cut off.
const HELD = "sticky left-0 z-[1] w-[9rem] min-w-[9rem] max-w-[9rem] bg-bg after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-line sm:static sm:w-auto sm:min-w-0 sm:max-w-none sm:bg-transparent sm:after:hidden";

/**
 * Stake changes over the period: FII or DII, every company in view, biggest moves first. Tapping the
 * Holding or Change heading sorts by it (again to reverse).
 */
export function StakeTable({ rows, where, compact }: { rows: StakeRow[]; where?: string; /** Leave out the industry line (one industry is picked). */ compact: boolean }) {
  const [who, setWho] = useState<"fii" | "dii">("fii");
  const [sort, setSort] = useState<Sort<Key>>({ key: "move", desc: true });
  const [all, setAll] = useState(false);

  const sorted = useMemo(() => {
    const v = (r: StakeRow) => (who === "fii" ? r.fii : r.dii);
    const d = (r: StakeRow) => (who === "fii" ? r.dFii : r.dDii);
    const val = (r: StakeRow) => (sort.key === "holding" ? v(r) : sort.key === "change" ? d(r) : d(r) == null ? null : Math.abs(d(r)!));
    // Rows without the figure go last whichever way the column is sorted.
    return rows
      .filter((r) => v(r) != null)
      .sort((a, b) => {
        const x = val(a);
        const y = val(b);
        if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
        return sort.desc ? y - x : x - y;
      });
  }, [rows, who, sort]);

  const base = commonBase(rows);
  const shown = all ? sorted : sorted.slice(0, FIRST);
  const toggle = (key: Key) => setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: true }));

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {(["fii", "dii"] as const).map((w) => (
          <button key={w} type="button" aria-pressed={who === w} onClick={() => setWho(w)} className="seg">
            {w.toUpperCase()} holdings
          </button>
        ))}
      </div>
      <p className="mt-2.5 text-[13px] text-ink-soft sm:text-sm">
        {sorted.length.toLocaleString("en-IN")} compan{sorted.length === 1 ? "y" : "ies"}
        {base ? `, compared with their ${fmtMonth(base)} quarter filing` : ""}
        {sort.key === "move" ? " · biggest moves first; tap Holding or the change to sort" : ""}
      </p>
      {sorted.length === 0 ? (
        <div className="mt-3">
          <NotYet>No {who.toUpperCase()} holdings are on record{where ? ` for ${where}` : ""}.</NotYet>
        </div>
      ) : (
        <div className="mt-2">
          <ScrollX fade="from-bg">
            <table className="ruled border-t-2 border-ink">
              <thead>
                <tr>
                  <th className={HELD}>Company</th>
                  <SortHead<Key> label="Holding" k="holding" sort={sort} onSort={toggle} />
                  {/* A phone shows the short heading (the line above names the filing it compares with). */}
                  <SortHead<Key>
                    label={
                      base ? (
                        <>
                          <span className="sm:hidden">Change</span>
                          <span className="max-sm:hidden">Change since {fmtMonth(base)}</span>
                        </>
                      ) : (
                        "Change"
                      )
                    }
                    k="change"
                    sort={sort}
                    onSort={toggle}
                  />
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const v = who === "fii" ? r.fii : r.dii;
                  const d = who === "fii" ? r.dFii : r.dDii;
                  const n = who === "fii" ? r.fiiStreak : r.diiStreak;
                  return (
                    <tr key={r.ticker}>
                      <td className={"sm:max-w-0 " + HELD}>
                        <Company ticker={r.ticker} name={r.name} sub={compact ? undefined : r.sectorName} />
                      </td>
                      <td className="r num w-px whitespace-nowrap">{holding(v)}</td>
                      <td className="r num w-px whitespace-nowrap">
                        <div className={"font-semibold " + toneText(d)}>{signedPp(d)}</div>
                        {/* How many quarters in a row the latest move has run: a one-off vs a trend. */}
                        <div className="text-[13px] text-ink-soft">{base && r.base.getTime() !== base.getTime() ? `since ${shortMonth(r.base)}` : streakText(n, who === "fii" ? r.dFii : r.dDii)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ScrollX>
          <ShowAll shown={shown.length} total={sorted.length} all={all} onToggle={() => setAll((a) => !a)} noun="companies" />
        </div>
      )}
    </div>
  );
}

/** The filing most rows compare with (a few companies may only have an older one). */
function commonBase(rows: StakeRow[]): Date | null {
  const n = new Map<number, number>();
  for (const r of rows) n.set(r.base.getTime(), (n.get(r.base.getTime()) ?? 0) + 1);
  const top = [...n.entries()].sort((a, b) => b[1] - a[1])[0];
  return top ? new Date(top[0]) : null;
}
