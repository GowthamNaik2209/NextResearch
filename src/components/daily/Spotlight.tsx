import type { SpotlightPart } from "@/lib/daily/types";
import { shortName } from "@/lib/daily/short-names";
import { getSector } from "@/lib/sector-content";
import { sectorCompanies } from "@/lib/sector-content/companies";
import { CompanyName, Go, Kicker, Label, Num, Out, Pct, Section, SizeTag, Txt, company, dayOfIso, dayShort, grouped, stack } from "./ui";

const PERIOD: Record<SpotlightPart["returns"][number]["period"], string> = { "1W": "1 week", "1M": "1 month", "3M": "3 months", "1Y": "1 year", "3Y": "3 years" };

/** Closed days only: one industry or policy module, with figures as of the last close on or before the covered day. */
export function Spotlight({ s }: { s: SpotlightPart }) {
  const name = shortName(s.slug, s.name).bar;
  // Pro tables exist for a module with any listed company (the test industryViewOptions uses).
  const sector = getSector(s.slug);
  const hasPro = !!sector && sectorCompanies(sector).some((c) => c.supplier.listed && c.supplier.f?.ticker);
  return (
    <Section id="spotlight" title={`Spotlight: ${name}`} sub={`Figures as of ${dayShort(s.asOf)}, the last close`}>
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <div>
          <Kicker>Basket return against the Nifty 50</Kicker>
          <table className={stack.table}>
            <thead>
              <tr>
                <th className={stack.th}>Period</th>
                <th className={stack.thR}>{name}</th>
                <th className={stack.thR}>Nifty 50</th>
              </tr>
            </thead>
            <tbody>
              {s.returns.map((r) => (
                <tr key={r.period}>
                  <td className="border-b border-line py-2 pr-2">{PERIOD[r.period]}</td>
                  <td className="border-b border-line px-2 py-2 text-right">
                    <Pct v={r.basketPct} d={1} />
                  </td>
                  <td className="border-b border-line py-2 pl-2 text-right">
                    <Pct v={r.niftyPct} d={1} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {s.highsThisWeek.length > 0 && (
            <p className="mt-3">
              <Label>52-week highs this week: </Label>
              {s.highsThisWeek.map((t, i) => {
                const c = company(t);
                return (
                  <span key={t}>
                    {i > 0 && ", "}
                    <CompanyName name={c.name} slug={c.slug} />
                  </span>
                );
              })}
            </p>
          )}
          <p className="mt-3 flex flex-wrap gap-x-4">
            <Go href={`/sector/${s.slug}`}>{name} map</Go>
            {hasPro && <Go href={`/sector/${s.slug}?view=pro`}>Pro table</Go>}
            <Go href={`/baskets/industry/${s.slug}`}>Basket and past performance</Go>
          </p>
        </div>
        <div>
          <Kicker>Largest covered companies</Kicker>
          <table className={stack.table}>
            <thead className={stack.thead}>
              <tr>
                <th className={stack.th}>Company</th>
                <th className={stack.thR}>Market value</th>
                <th className={stack.thR}>1 month</th>
                <th className={stack.thR}>FY26 revenue growth</th>
              </tr>
            </thead>
            <tbody>
              {s.largest.map((c) => (
                <tr key={c.ticker} className={stack.tr}>
                  <td className={stack.td}>
                    <CompanyName name={c.name} slug={c.slug} className="font-medium" />
                  </td>
                  <td className={stack.tdR}>
                    <Label className="sm:hidden">Market value </Label>
                    {c.marketCapCr != null ? <Num>₹{grouped(c.marketCapCr)} cr</Num> : <Label>not available</Label>}
                  </td>
                  <td className={stack.tdR}>
                    <Label className="sm:hidden">1 month </Label>
                    <Pct v={c.monthPct} d={1} />
                  </td>
                  <td className={stack.tdR}>
                    <Label className="sm:hidden">FY26 revenue growth </Label>
                    <Pct v={c.revenueGrowthPct} d={1} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {(s.headlines.length > 0 || s.filings.length > 0) && (
        <div className="mt-6">
          <Kicker>The past week</Kicker>
          <ul className="m-0 list-none p-0">
            {s.headlines.map((h) => (
              <li key={h.url} className="border-b border-line py-2 [overflow-wrap:anywhere]">
                <Out href={h.url}>
                  <Txt>{h.headline}</Txt>
                </Out>{" "}
                <Label>
                  · {h.source}, {dayOfIso(h.publishedAt)}
                </Label>
              </li>
            ))}
            {s.filings.map((f) => (
              <li key={f.key} className="border-b border-line py-2 [overflow-wrap:anywhere]">
                <CompanyName name={f.companyName} slug={f.slug} className="font-medium" />: <Txt>{f.subject}</Txt>{" "}
                <Label>
                  · NSE filing{dayOfIso(f.filedAt) ? `, ${dayOfIso(f.filedAt)}` : ""}
                </Label>
                {f.sizeLine && (
                  <>
                    <br />
                    <SizeTag>
                      <Txt>{f.sizeLine}</Txt>
                    </SizeTag>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
