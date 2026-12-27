"use client";

import { useMemo, useState } from "react";
import type { DealRow } from "@/lib/flows/query";
import { fmtDay } from "@/lib/format";
import { ToneLight } from "@/components/ToneLight";
import { Company, ShowAll, SortHead, dealCrore, titleCase, type Sort } from "./parts";

type Key = "day" | "company" | "client" | "value";
const FIRST = 12;

/** FII and DII bulk and block deals over the period; tap a heading to sort by it (again to reverse). */
export function DealsTable({ deals }: { deals: DealRow[] }) {
  const [sort, setSort] = useState<Sort<Key>>({ key: "day", desc: true });
  const [all, setAll] = useState(false);

  const sorted = useMemo(() => {
    const cmp: Record<Key, (a: DealRow, b: DealRow) => number> = {
      day: (a, b) => a.day.getTime() - b.day.getTime() || a.valueCr - b.valueCr,
      company: (a, b) => b.name.localeCompare(a.name),
      client: (a, b) => b.client.localeCompare(a.client),
      value: (a, b) => a.valueCr - b.valueCr,
    };
    // "Largest first" for text columns means A to Z, so names read in order on the first tap.
    return [...deals].sort((a, b) => (sort.desc ? -1 : 1) * cmp[sort.key](a, b));
  }, [deals, sort]);
  const shown = all ? sorted : sorted.slice(0, FIRST);
  const toggle = (key: Key) => setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: true }));

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="ruled border-t-2 border-ink">
          <thead>
            <tr>
              <SortHead<Key> label="Company" k="company" sort={sort} onSort={toggle} left />
              <SortHead<Key> label="Client" k="client" sort={sort} onSort={toggle} left />
              <SortHead<Key> label="Date" k="day" sort={sort} onSort={toggle} className="max-sm:hidden" />
              <SortHead<Key> label="₹ crore" k="value" sort={sort} onSort={toggle} />
            </tr>
          </thead>
          <tbody>
            {shown.map((d, i) => (
              <tr key={`${d.ticker}-${d.client}-${d.day.toISOString()}-${d.side}-${i}`}>
                <td>
                  <Company ticker={d.ticker} name={d.name} />
                  {/* Phones: the date sits here, so the table fits without scrolling sideways. */}
                  <div className="mt-0.5 whitespace-nowrap text-[13px] text-ink-soft sm:hidden">{fmtDay(d.day)}</div>
                </td>
                <td className="min-w-[7.5rem]">
                  <div className="break-words text-ink">{titleCase(d.client)}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
                    <ToneLight tone={d.side === "BUY" ? "pos" : "neg"} reason={d.side === "BUY" ? "Bought" : "Sold"} small />
                    {d.party} · {d.side === "BUY" ? "Buy" : "Sell"} · {d.kind === "BLOCK" ? "Block" : "Bulk"}
                  </div>
                </td>
                <td className="r whitespace-nowrap text-sm text-ink-soft max-sm:hidden">{fmtDay(d.day)}</td>
                <td className="r num whitespace-nowrap">{dealCrore(d.valueCr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ShowAll shown={shown.length} total={sorted.length} all={all} onToggle={() => setAll((a) => !a)} noun="deals" />
    </div>
  );
}
