"use client";

import { useMemo, useState } from "react";
import type { WatchRow } from "@/lib/flows/query";
import { fmtDay } from "@/lib/format";
import { ToneLight } from "@/components/ToneLight";
import { Company, ShowAll, dealCrore, titleCase, toneText } from "./parts";
import { holding, shortMonth, signedPp } from "./format";

const FIRST = 8;

// A row's bigger move, FII or DII; a stock with no change to show goes last.
const move = (r: WatchRow) => (r.stake ? Math.max(Math.abs(r.stake.dFii ?? 0), Math.abs(r.stake.dDii ?? 0)) : -1);

/**
 * The reader's saved stocks: foreign and domestic institutions' holding in each and its change, biggest
 * moves first, with each stock's latest FII or DII deal under its name. A phone shows the change under
 * the holding, so the table fits without scrolling sideways.
 */
export function WatchTable({ rows }: { rows: WatchRow[] }) {
  const [all, setAll] = useState(false);
  const sorted = useMemo(() => [...rows].sort((a, b) => move(b) - move(a)), [rows]);
  const shown = all ? sorted : sorted.slice(0, FIRST);
  return (
    <div>
      <table aria-label="FII and DII holdings of your saved stocks" className="ruled border-t-2 border-ink">
        <thead>
          <tr>
            <th>Company</th>
            <th className="r">FII holding</th>
            <th className="r max-sm:hidden">Change</th>
            <th className="r">DII holding</th>
            <th className="r max-sm:hidden">Change</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => {
            const [deal, ...more] = r.deals;
            const now = r.stake ?? r.latest;
            return (
              <tr key={r.ticker}>
                <td>
                  <Company ticker={r.ticker} name={r.name} sub={r.sectorName || undefined} />
                  {deal && (
                    <div className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-snug text-ink-soft">
                      <ToneLight tone={deal.side === "BUY" ? "pos" : "neg"} small className="mt-1" />
                      <span title={deal.client} className="line-clamp-2 min-w-0 break-words">
                        {titleCase(deal.client)} {deal.side === "BUY" ? "bought" : "sold"} ₹{dealCrore(deal.valueCr)} crore · {fmtDay(deal.day)}
                        {more.length > 0 && ` · ${more.length} more deal${more.length > 1 ? "s" : ""}`}
                      </span>
                    </div>
                  )}
                  {!r.stake && <div className="mt-1 text-[13px] text-ink-soft">{r.latest ? `Latest filing: ${shortMonth(r.latest.quarter)}. No change to show over this period.` : "No shareholding filing on record"}</div>}
                </td>
                <td className="r num whitespace-nowrap">
                  {holding(now?.fii)}
                  <div className="sm:hidden">
                    <Change value={r.stake?.dFii} base={r.stake?.base} />
                  </div>
                </td>
                <td className="r num whitespace-nowrap max-sm:hidden">
                  <Change value={r.stake?.dFii} base={r.stake?.base} />
                </td>
                <td className="r num whitespace-nowrap">
                  {holding(now?.dii)}
                  <div className="sm:hidden">
                    <Change value={r.stake?.dDii} base={r.stake?.base} />
                  </div>
                </td>
                <td className="r num whitespace-nowrap max-sm:hidden">
                  <Change value={r.stake?.dDii} base={r.stake?.base} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ShowAll shown={shown.length} total={sorted.length} all={all} onToggle={() => setAll((a) => !a)} noun="saved stocks" />
    </div>
  );
}

function Change({ value, base }: { value?: number | null; base?: Date }) {
  if (value == null) return null;
  return (
    <>
      <div className={"font-semibold " + toneText(value)}>{signedPp(value)}</div>
      {base && <div className="text-[13px] text-ink-soft">since {shortMonth(base)}</div>}
    </>
  );
}
