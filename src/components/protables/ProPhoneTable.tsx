"use client";

import { Fragment, useRef, useState, type ReactNode } from "react";
import type { ProMetric } from "@/lib/protables/catalogue";
import type { ProRow, ProSort } from "@/lib/protables/state";
import { formatCell } from "@/lib/protables/format";
import { StockLink } from "@/components/stock/StockLink";

// Pro tables on a phone. The page (or the full-screen view) scrolls up and down as usual; only the
// columns scroll sideways, inside the table's own box. The heading row is a strip of its own that stays
// under the site header (`stickyTop`) and follows the box's sideways scroll, and the company column stays
// on the left in both. Columns have set widths so the strip and the rows line up. A phone has no pointer
// to hover with, so a ⚠ figure or a blank with a reason is a button: tapping it opens the note under
// its row.

const NAME_W = 116;
/** Room for the tick box (a 44px tap target) when Create basket is on. */
const PICK_W = 40;
const colW = (m: ProMetric) => (m.format === "text" ? 136 : 98);
const TONE = { up: "text-pos", down: "text-danger", soft: "text-ink-soft" } as const;
const NAME_CELL = "sticky left-0 z-[1] border-r border-line bg-bg text-left";

export function ProPhoneTable({
  rows,
  columns,
  sort,
  onSort,
  empty,
  stickyTop,
  pick,
}: {
  rows: ProRow[];
  columns: ProMetric[];
  sort: ProSort;
  onSort: (id: string) => void;
  /** Shown in place of the rows when the filters leave nobody. */
  empty: ReactNode;
  /** Where the heading row stops as the reader scrolls down: the site header's height on a page, 0 in the full-screen view. */
  stickyTop: number;
  /** Create basket is on: a tick box sits left of each name (the column widens to hold it). */
  pick?: { picked: ReadonlySet<string>; toggle: (ticker: string) => void; full: boolean };
}) {
  const head = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState<string | null>(null);
  // The strip and the box scroll sideways as one.
  const follow = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (from && to && to.scrollLeft !== from.scrollLeft) to.scrollLeft = from.scrollLeft;
  };
  const nameW = NAME_W + (pick ? PICK_W : 0);
  const width = nameW + columns.reduce((n, m) => n + colW(m), 0);
  const cols = (
    <colgroup>
      <col style={{ width: nameW }} />
      {columns.map((m) => (
        <col key={m.id} style={{ width: colW(m) }} />
      ))}
    </colgroup>
  );
  const th = (id: string, label: string, left: boolean, sticky = false) => {
    const on = sort.id === id;
    return (
      <th
        key={id}
        scope="col"
        aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"}
        className={"p-0 align-bottom text-[13px] " + (on ? "font-bold text-ink " : "font-medium text-ink-soft ") + (sticky ? NAME_CELL : "")}
      >
        <button type="button" onClick={() => onSort(id)} className={"block min-h-11 w-full px-2.5 py-1.5 leading-tight " + (left ? "text-left" : "text-right")}>
          {label}
          {on && <span aria-hidden>{sort.desc ? "\u00a0▼" : "\u00a0▲"}</span>}
          <span className="sr-only">{on ? ". Tap to flip the order." : ". Tap to sort."}</span>
        </button>
      </th>
    );
  };

  return (
    <div>
      <div ref={head} onScroll={() => follow(head.current, body.current)} style={{ top: stickyTop }} className="scrollbar-none sticky z-[5] overflow-x-auto border-b border-ink bg-bg">
        <table className="table-fixed border-separate border-spacing-0" style={{ width }}>
          {cols}
          <thead>
            <tr>
              {th("name", "Company", true, true)}
              {columns.map((m) => th(m.id, `${m.pass ? "⏷ " : ""}${m.label}`, m.format === "text"))}
            </tr>
          </thead>
        </table>
      </div>
      <div ref={body} onScroll={() => follow(body.current, head.current)} className="overflow-x-auto overscroll-x-contain border-b border-line">
        <table className="table-fixed border-separate border-spacing-0 text-sm" style={{ width }}>
          {cols}
          <tbody>
            {rows.map((r) => (
              <Fragment key={r.ticker}>
                <tr>
                  <th scope="row" className={NAME_CELL + " border-b p-0 font-normal"}>
                    <div className="flex items-stretch">
                      {pick && (
                        <label className="flex min-h-12 w-10 flex-none cursor-pointer items-center justify-center">
                          <input
                            type="checkbox"
                            checked={pick.picked.has(r.ticker)}
                            disabled={pick.full && !pick.picked.has(r.ticker)}
                            onChange={() => pick.toggle(r.ticker)}
                            aria-label={`Pick ${r.name} for the basket`}
                            className="size-[18px] accent-[var(--accent)]"
                          />
                        </label>
                      )}
                      <StockLink ticker={r.ticker} title={r.name} className={"flex min-h-12 min-w-0 flex-1 flex-col justify-center py-1.5 pr-2.5 " + (pick ? "pl-0" : "pl-2.5")}>
                        <span className="block truncate font-semibold text-ink">{r.ticker}</span>
                        <span className="line-clamp-2 text-[13px] leading-[1.25] text-ink-soft">{r.name}</span>
                      </StockLink>
                    </div>
                  </th>
                  {columns.map((m) => {
                    const v = r.values[m.id] ?? null;
                    const c = formatCell(m, v);
                    const flag = v != null ? r.flag?.[m.id] : undefined;
                    const why = v == null ? r.why[m.id] : undefined;
                    const key = `${r.ticker}|${m.id}`;
                    const cls = "border-b border-line " + (m.format === "text" ? "text-left " : "num text-right ") + (c.tone ? TONE[c.tone] : "");
                    const text = (
                      <>
                        {flag && (
                          <span aria-hidden className="mr-1 text-amber-ink">
                            ⚠
                          </span>
                        )}
                        {c.text}
                      </>
                    );
                    return flag || why ? (
                      <td key={m.id} className={cls + " p-0"}>
                        <button
                          type="button"
                          aria-expanded={note === key}
                          aria-label={`${m.label}: ${c.text}. ${flag ? "Read the note" : "Why there is no figure"}`}
                          onClick={() => setNote(note === key ? null : key)}
                          className={"block min-h-12 w-full px-2.5 py-1.5 " + (m.format === "text" ? "text-left" : "text-right") + (why ? " underline decoration-dotted decoration-1 underline-offset-4" : "")}
                        >
                          {text}
                        </button>
                      </td>
                    ) : (
                      <td key={m.id} className={cls + " break-words px-2.5 py-1.5"}>
                        {text}
                      </td>
                    );
                  })}
                </tr>
                {note?.startsWith(`${r.ticker}|`) &&
                  (() => {
                    const m = columns.find((x) => x.id === note.slice(r.ticker.length + 1));
                    const text = m && (r.values[m.id] != null ? r.flag?.[m.id] : r.why[m.id]);
                    if (!m || !text) return null;
                    return (
                      <tr>
                        <td colSpan={columns.length + 1} className="border-b border-line bg-panel p-0">
                          <p role="status" className="sticky left-0 w-[min(330px,calc(100vw-40px))] px-2.5 py-2 text-[13px] leading-snug text-ink">
                            <b className="font-semibold">
                              {r.ticker} · {m.label}:
                            </b>{" "}
                            {text}
                          </p>
                        </td>
                      </tr>
                    );
                  })()}
              </Fragment>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="sticky left-0 w-[min(330px,calc(100vw-40px))] px-2.5 py-3 text-sm text-ink-soft">{empty}</p>}
      </div>
    </div>
  );
}
