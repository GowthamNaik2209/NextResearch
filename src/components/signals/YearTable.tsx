"use client";

import type { MouseEvent } from "react";
import type { YearKind, Years } from "@/lib/signals/years";
import { Panel } from "@/components/baskets/Panel";
import { fmtDay, NA, signedPct } from "@/lib/format";
import { Badge, tone } from "./ui";

// Hindsight rules' return year by year (docs/SIGNALS.md section 4d), between the charts and the
// trades; a link under the headline result scrolls to it. The PDF prints the same rows with a shorter note.

export const YEARS_ID = "year-by-year";
export const YEARS_TITLE = "Year by year · rules vs held vs Nifty 50";
export const KIND: Record<YearKind, string> = { searched: "Searched year", part: "Part of the searched year", since: "Since found", earlier: "Not searched" };
export const YEARS_NOTE =
  "The same backtest cut into years, newest first. The rules were picked on the searched year, so a high return there is expected; the other rows show how they did on prices they weren’t picked on. Years multiply to the whole range, they don’t add up. A year’s figure can differ from a backtest of that year alone, as a trade may already be open when it starts. A trade counts in the year it was entered.";

/** The same in two lines, printed under the PDF's table. */
export const YEARS_PRINT =
  "The rules were picked on the searched year, so a high return there is expected. Years multiply to the whole range, they don’t add up. A trade may already be open when a year starts, and counts in the year it was entered.";

export const yearDates = (x: { from: string; to: string }) => `${fmtDay(x.from, { short: true })} to ${fmtDay(x.to, { short: true })}`;

/** The link's words: what the table adds to the headline result. */
export function yearsLink(years: Years): string {
  const earlier = years.rows.filter((x) => x.kind === "earlier");
  if (!earlier.length) return "Check performance since found";
  // A newly listed stock can have only weeks before the searched year.
  if (earlier.length === 1 && Date.parse(earlier[0].to) - Date.parse(earlier[0].from) < 180 * 86_400_000) return "Check earlier performance";
  return earlier.length === 1 ? "Check previous year’s performance" : "Check previous years’ performance";
}

/** Scrolls to the table. The address stays as it is: it holds the rules on screen. */
export function YearsLink({ years }: { years: Years }) {
  const go = (e: MouseEvent) => {
    const el = document.getElementById(YEARS_ID);
    if (!el) return;
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Focus follows, so the next Tab carries on from the table.
    el.focus({ preventScroll: true });
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  return (
    <a href={`#${YEARS_ID}`} onClick={go} className="text-[13px]/[18px] font-semibold text-accent underline underline-offset-2">
      {yearsLink(years)} <span aria-hidden="true">↓</span>
    </a>
  );
}

export function YearTable({ years }: { years: Years }) {
  const { rows, total } = years;
  return (
    <div id={YEARS_ID} tabIndex={-1} className="min-w-0 scroll-mt-20 outline-none">
      <Panel title={YEARS_TITLE} info={YEARS_NOTE} infoLabel="About the year by year table" bodyClassName="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-[13px]/[18px]">
          <thead>
            <tr className="border-b border-line text-left text-ink-soft">
              <th scope="col" className="px-2 py-1.5 font-semibold">Period</th>
              <th scope="col" className="px-2 py-1.5 text-right font-semibold">Rules</th>
              <th scope="col" className="px-2 py-1.5 text-right font-semibold">Held</th>
              <th scope="col" className="px-2 py-1.5 text-right font-semibold">Nifty 50</th>
              <th scope="col" className="px-2 py-1.5 text-right font-semibold">Trades</th>
            </tr>
          </thead>
          <tbody className="num">
            {rows.map((x) => (
              <tr key={x.from} className={"border-b border-line " + (x.kind === "searched" || x.kind === "part" ? "bg-panel" : "")}>
                <th scope="row" className="px-2 py-1.5 text-left font-normal text-ink">
                  <span className="mr-2 whitespace-nowrap">{yearDates(x)}</span>
                  {x.kind === "earlier" ? <span className="whitespace-nowrap text-ink-soft">{KIND.earlier}</span> : <Badge kind={x.kind === "since" ? "plain" : "warn"}>{KIND[x.kind]}</Badge>}
                </th>
                <td className={"px-2 py-1.5 text-right font-semibold " + tone(x.rules)}>{signedPct(x.rules, 1)}</td>
                <td className={"px-2 py-1.5 text-right " + tone(x.hold)}>{signedPct(x.hold, 1)}</td>
                <td className={"px-2 py-1.5 text-right " + tone(x.nifty)}>{x.nifty == null ? NA : signedPct(x.nifty, 1)}</td>
                <td className="px-2 py-1.5 text-right">{x.trades}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="num">
            <tr className="border-t border-ink font-semibold">
              <th scope="row" className="px-2 py-1.5 text-left font-semibold text-ink">Whole range</th>
              <td className={"px-2 py-1.5 text-right " + tone(total.rules)}>{signedPct(total.rules, 1)}</td>
              <td className={"px-2 py-1.5 text-right " + tone(total.hold)}>{signedPct(total.hold, 1)}</td>
              <td className={"px-2 py-1.5 text-right " + tone(total.nifty)}>{total.nifty == null ? NA : signedPct(total.nifty, 1)}</td>
              <td className="px-2 py-1.5 text-right">{total.trades}</td>
            </tr>
          </tfoot>
        </table>
      </Panel>
    </div>
  );
}
