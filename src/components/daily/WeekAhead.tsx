import Link from "next/link";
import type { AheadItem } from "@/lib/daily/types";
import { CELL, Label, RULED, Section, Txt, dayShort, industryName, company } from "./ui";

const KIND: Record<AheadItem["kind"], string> = { ipo: "IPO", market: "Market-wide", results: "Results", dividend: "Ex-dividend", record: "Record date" };

/** The next seven days: IPO listings, market-wide dates and covered companies' results, ex-dividend and record dates. */
export function WeekAhead({ items }: { items: AheadItem[] }) {
  const results = items.some((a) => a.kind === "results");
  const sub = results ? undefined : "No covered company has a confirmed results date this week";
  return (
    <Section id="ahead" title="Week ahead" sub={sub}>
      {items.length ? (
        <div className="overflow-hidden">
          <div className={`${RULED} grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`}>
            {items.map((a) => {
              const home = a.ticker ? company(a.ticker).home : null;
              const href = a.kind === "ipo" ? "/ipos" : a.slug ? `/company/${a.slug}` : null;
              const what = <Txt>{a.label}</Txt>;
              return (
                <div key={`${a.day}-${a.label}`} className={`${CELL} pr-3.5`}>
                  <Label className="block whitespace-nowrap">{dayShort(a.day)}</Label>
                  <strong className="my-0.5 block font-display text-story font-bold leading-tight [overflow-wrap:anywhere]">
                    {href ? (
                      <Link href={href} className="hover:underline hover:decoration-accent">
                        {what}
                      </Link>
                    ) : (
                      what
                    )}
                  </strong>
                  <Label>{home ? `${KIND[a.kind]} · ${industryName(home)}` : KIND[a.kind]}</Label>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="text-ink-soft">Nothing dated in the next seven days.</p>
      )}
    </Section>
  );
}
