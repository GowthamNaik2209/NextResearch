import type { FlowsPart } from "@/lib/daily/types";
import { signedCrore } from "@/lib/daily/format";
import { titleCase } from "@/components/flows/parts";
import { CompanyName, Head, Label, Num, ROW, Section, Signed, company, dayMid, grouped, signedNum } from "./ui";

/**
 * One side's cash figure for the day, in ₹ crore: green when it bought, red when it sold. The square and
 * the bar are the side's own colour (FII blue, DII purple), the bar as long as the figure is large beside
 * the other side's.
 */
function Cash({ who, v, max, colour }: { who: string; v: number; max: number; colour: string }) {
  return (
    <span className="block min-w-0 flex-1 basis-36">
      <Label className="flex items-center gap-1.5">
        <span aria-hidden="true" className={`h-2.5 w-2.5 flex-none ${colour}`} />
        {who}, cash, ₹ crore
      </Label>
      <Signed text={signedNum(v)} v={v} className="text-lead font-semibold lg:text-sec" />
      <span aria-hidden="true" className="mt-1.5 block h-2 bg-panel-2">
        <i className={`daily-grow block h-full ${colour}`} style={{ width: `${max > 0 ? (Math.abs(v) / max) * 100 : 0}%`, transformOrigin: "left" }} />
      </span>
    </span>
  );
}

const verdict = (fii: number, dii: number) =>
  fii > 0 && dii > 0 ? "Both bought." : fii < 0 && dii < 0 ? "Both sold." : fii > 0 ? "FIIs bought, DIIs sold." : dii > 0 ? "DIIs bought, FIIs sold." : "";

/**
 * FII and DII cash (day and month so far), FII index-futures long share, and bulk and block deals with
 * round trips netted out. One column where the section is a column of the page; two or three (the deals
 * under or beside the figures) where it runs the page's width.
 */
export function MoneyFlows({ flows, covers }: { flows: FlowsPart; covers: string }) {
  const { fii, dii, fiiFuturesLongPct: longPct, deals } = flows;
  const max = Math.max(Math.abs(fii?.day ?? 0), Math.abs(dii?.day ?? 0));
  return (
    <Section id="flows" title="Money flows" sub={`NSE provisional figures for ${dayMid(covers)}`}>
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 @2xl:grid-cols-2 @5xl:grid-cols-3">
        <div className="min-w-0">
          {fii && dii ? (
            <>
              <div className="flex flex-wrap gap-x-10 gap-y-2">
                <Cash who="FII" v={fii.day} max={max} colour="bg-fii" />
                <Cash who="DII" v={dii.day} max={max} colour="bg-dii" />
              </div>
              <p className="mt-2.5">
                {verdict(fii.day, dii.day)} Month so far: FII <span className="num whitespace-nowrap">{signedCrore(fii.month)}</span>, DII{" "}
                <span className="num whitespace-nowrap">{signedCrore(dii.month)}</span>.
              </p>
            </>
          ) : (
            <p className="text-ink-soft">FII and DII cash figures were not published by NSE at press time.</p>
          )}
        </div>
        <div className="min-w-0">
          <Head>FII index futures</Head>
          {longPct != null && Number.isFinite(longPct) ? (
            <>
              <p className="flex items-baseline justify-between gap-x-4 pt-2.5">
                <span>
                  <Num className="font-semibold">{grouped(longPct)}%</Num> long
                </span>
                <span className="text-ink-soft">
                  <Num>{grouped(100 - longPct)}%</Num> short
                </span>
              </p>
              <span className="mt-1.5 block h-3 bg-panel-2">
                <i className="daily-grow block h-full bg-fii" style={{ width: `${Math.min(100, Math.max(0, longPct))}%`, transformOrigin: "left" }} />
              </span>
              <p className="mt-2 text-label text-ink-soft">
                Share of FIIs&apos; index-futures contracts that are long; {longPct < 50 ? `${grouped(100 - longPct)}% are short` : "the rest are short"}.
              </p>
            </>
          ) : (
            <p className="pt-2.5 text-ink-soft">Not published by NSE at press time.</p>
          )}
        </div>
        <div className="min-w-0 @2xl:col-span-2 @5xl:col-span-1">
          <Head>Bulk and block deals</Head>
          {deals.length ? (
            <ul className="m-0 list-none p-0">
              {deals.map((d) => {
                const c = company(d.ticker);
                return (
                  <li key={`${d.ticker}-${d.client}-${d.side}`} className={ROW}>
                    {titleCase(d.client)} {d.side === "buy" ? "bought" : "sold"} <CompanyName name={c.name} slug={c.slug} className="font-semibold" />,{" "}
                    <Num>₹{grouped(d.valueCr)} Cr</Num>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="pt-2.5">No net stake change in a covered company: same-day round trips by trading firms are left out.</p>
          )}
        </div>
      </div>
    </Section>
  );
}
