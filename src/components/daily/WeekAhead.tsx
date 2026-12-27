import Link from "next/link";
import type { AheadItem } from "@/lib/daily/types";
import { LINK, Label, Section, Txt, dayShort, industryName, company } from "./ui";

const KIND: Record<AheadItem["kind"], string> = { ipo: "IPO", market: "Market-wide", results: "Results", dividend: "Ex-dividend", record: "Record date" };

/**
 * The next seven days: IPO listings, market-wide dates and covered companies' results, ex-dividend and
 * record dates, one ruled row each (the date, then what it is). More columns where the section is wide.
 */
export function WeekAhead({ items }: { items: AheadItem[] }) {
  const results = items.some((a) => a.kind === "results");
  const sub = results ? undefined : "No covered company has a confirmed results date this week";
  return (
    <Section id="ahead" title="Week ahead" sub={sub}>
      {items.length ? (
        <ul className="m-0 grid list-none grid-cols-1 gap-x-12 border-t border-line p-0 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {items.map((a) => {
            const home = a.ticker ? company(a.ticker).home : null;
            const href = a.kind === "ipo" ? "/ipos" : a.slug ? `/company/${a.slug}` : null;
            const what = <Txt>{a.label}</Txt>;
            return (
              <li key={`${a.day}-${a.label}`} className="flex gap-4 border-b border-line py-2.5">
                <span className="num w-[5.5rem] flex-none whitespace-nowrap font-semibold">{dayShort(a.day)}</span>
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {href ? (
                    <Link href={href} className={LINK}>
                      {what}
                    </Link>
                  ) : (
                    what
                  )}
                  <Label className="block">{home ? `${KIND[a.kind]} · ${industryName(home)}` : KIND[a.kind]}</Label>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-ink-soft">Nothing dated in the next seven days.</p>
      )}
    </Section>
  );
}
