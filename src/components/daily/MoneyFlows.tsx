import type { FlowsPart } from "@/lib/daily/types";
import { signedCr } from "@/lib/daily/format";
import { CompanyName, Kicker, Num, Section, Signed, company, dayMid, grouped, signedNum } from "./ui";

function CashBar({ who, v, max, colour }: { who: string; v: number; max: number; colour: string }) {
  return (
    <div className="my-1.5 grid grid-cols-[40px_minmax(0,1fr)_80px] items-center gap-2">
      <span>{who}</span>
      <span className="relative h-3.5 rounded-[3px] bg-panel-2">
        <i className={`daily-grow absolute inset-y-0 left-0 rounded-[3px] ${colour}`} style={{ width: `${max > 0 ? (Math.abs(v) / max) * 100 : 0}%`, transformOrigin: "left" }} />
      </span>
      <Signed text={signedNum(v)} v={v} className="text-right" />
    </div>
  );
}

const verdict = (fii: number, dii: number) =>
  fii > 0 && dii > 0 ? "Both bought." : fii < 0 && dii < 0 ? "Both sold." : fii > 0 ? "FIIs bought, DIIs sold." : dii > 0 ? "DIIs bought, FIIs sold." : "";

/** FII and DII cash (day and month so far), FII index-futures long share, and bulk and block deals with round trips netted out. */
export function MoneyFlows({ flows, covers }: { flows: FlowsPart; covers: string }) {
  const { fii, dii, fiiFuturesLongPct: longPct, deals } = flows;
  const max = Math.max(Math.abs(fii?.day ?? 0), Math.abs(dii?.day ?? 0));
  return (
    <Section id="flows" title="Money flows" sub={`NSE provisional figures for ${dayMid(covers)}`}>
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-3">
        <div>
          <Kicker>Cash market, ₹ crore</Kicker>
          {fii && dii ? (
            <>
              <CashBar who="FII" v={fii.day} max={max} colour="bg-fii" />
              <CashBar who="DII" v={dii.day} max={max} colour="bg-dii" />
              <p className="text-label text-ink-soft">
                {verdict(fii.day, dii.day)} Month so far: FII <span className="whitespace-nowrap">{signedCr(fii.month)}</span>, DII{" "}
                <span className="whitespace-nowrap">{signedCr(dii.month)}</span>.
              </p>
            </>
          ) : (
            <p className="text-ink-soft">FII and DII cash figures were not published by NSE at press time.</p>
          )}
        </div>
        <div>
          <Kicker>FII index futures</Kicker>
          {longPct != null && Number.isFinite(longPct) ? (
            <>
              <p>
                <Num className="text-lead">{grouped(longPct)}%</Num> <span className="text-ink-soft">long</span>
              </p>
              <span className="relative mt-1.5 block h-3.5 rounded-[3px] bg-panel-2">
                <i className="daily-grow absolute inset-y-0 left-0 rounded-[3px] bg-fii" style={{ width: `${Math.min(100, Math.max(0, longPct))}%`, transformOrigin: "left" }} />
              </span>
              <p className="mt-1.5 text-label text-ink-soft">
                Share of FIIs&apos; index-futures contracts that are long; {longPct < 50 ? `${grouped(100 - longPct)}% are short` : "the rest are short"}.
              </p>
            </>
          ) : (
            <p className="text-ink-soft">Not published by NSE at press time.</p>
          )}
        </div>
        <div>
          <Kicker>Bulk and block deals</Kicker>
          {deals.length ? (
            <ul className="m-0 list-none p-0">
              {deals.map((d) => {
                const c = company(d.ticker);
                return (
                  <li key={`${d.ticker}-${d.client}-${d.side}`} className="border-b border-line py-1.5 [overflow-wrap:anywhere]">
                    {d.client} {d.side === "buy" ? "bought" : "sold"} <CompanyName name={c.name} slug={c.slug} className="font-medium" />,{" "}
                    <Num>₹{grouped(d.valueCr)} cr</Num>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p>No net stake change in a covered company: same-day round trips by trading firms are left out.</p>
          )}
        </div>
      </div>
    </Section>
  );
}
