import { isStoryHeadline } from "@/lib/live/news";
import type { SpotlightPart } from "@/lib/daily/types";
import { shortName } from "@/lib/daily/short-names";
import { getSector } from "@/lib/sector-content";
import { sectorCompanies } from "@/lib/sector-content/companies";
import { CompanyName, Go, Head, Label, Num, Out, Pct, ROW, Scroll, Section, Txt, company, dayOfIso, dayShort, grouped } from "./ui";

const PERIOD: Record<SpotlightPart["returns"][number]["period"], string> = { "1W": "1 week", "1M": "1 month", "3M": "3 months", "1Y": "1 year", "3Y": "3 years" };

/** Closed days only: one industry or policy module, with figures as of the last close on or before the covered day. */
export function Spotlight({ s }: { s: SpotlightPart }) {
  const name = shortName(s.slug, s.name).bar;
  // Pro tables exist for a module with any listed company (the test industryViewOptions uses).
  const sector = getSector(s.slug);
  const hasPro = !!sector && sectorCompanies(sector).some((c) => c.supplier.listed && c.supplier.f?.ticker);
  return (
    <Section id="spotlight" title={`Spotlight: ${name}`} sub={`Figures as of ${dayShort(s.asOf)}, the last close`}>
      <div className="grid grid-cols-1 gap-x-12 gap-y-7 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0">
          <table className="ruled">
            <caption className="sr-only">Basket return against the Nifty 50</caption>
            <thead>
              <tr>
                <th className="whitespace-normal!">Basket return, by period</th>
                <th className="r whitespace-normal!">{name}</th>
                <th className="r">Nifty 50</th>
              </tr>
            </thead>
            <tbody>
              {s.returns.map((r) => (
                <tr key={r.period}>
                  <td>{PERIOD[r.period]}</td>
                  <td className="r">
                    <Pct v={r.basketPct} d={1} className="font-semibold" />
                  </td>
                  <td className="r">
                    <Pct v={r.niftyPct} d={1} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {s.highsThisWeek.length > 0 && (
            <p className="mt-3 [overflow-wrap:anywhere]">
              <b className="font-semibold">52-week highs this week: </b>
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
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
            <Go href={`/sector/${s.slug}`}>{name} map</Go>
            {hasPro && <Go href={`/sector/${s.slug}?view=pro`}>Pro table</Go>}
            <Go href={`/baskets/industry/${s.slug}`}>Basket and past performance</Go>
          </p>
        </div>
        <div className="min-w-0">
          <Scroll min="min-w-[32rem]">
            <table className="ruled">
              <caption className="sr-only">Largest covered companies</caption>
              <thead>
                <tr>
                  <th>Largest covered companies</th>
                  <th className="r">Market value</th>
                  <th className="r">1 month</th>
                  <th className="r">FY26 revenue growth</th>
                </tr>
              </thead>
              <tbody>
                {s.largest.map((c) => (
                  <tr key={c.ticker}>
                    <td>
                      <CompanyName name={c.name} slug={c.slug} className="font-medium" />
                    </td>
                    <td className="r">{c.marketCapCr != null ? <Num>₹{grouped(c.marketCapCr)} Cr</Num> : <Label>not available</Label>}</td>
                    <td className="r">
                      <Pct v={c.monthPct} d={1} className="font-semibold" />
                    </td>
                    <td className="r">
                      <Pct v={c.revenueGrowthPct} d={1} className="font-semibold" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Scroll>
        </div>
      </div>
      {(s.headlines.length > 0 || s.filings.length > 0) && (
        <div className="mt-7">
          <Head>The past week</Head>
          <ul className="m-0 grid list-none grid-cols-1 gap-x-12 p-0 @4xl:grid-cols-2">
            {s.headlines.filter((h) => isStoryHeadline(h.headline, h.source)).map((h) => (
              <li key={h.url} className={ROW}>
                <Out href={h.url}>
                  <Txt>{h.headline}</Txt>
                </Out>{" "}
                <Label>
                  · {h.source}, {dayOfIso(h.publishedAt)}
                </Label>
              </li>
            ))}
            {s.filings.map((f) => (
              <li key={f.key} className={ROW}>
                <CompanyName name={f.companyName} slug={f.slug} className="font-medium" />: <Txt>{f.subject}</Txt>{" "}
                <Label>
                  · NSE filing{dayOfIso(f.filedAt) ? `, ${dayOfIso(f.filedAt)}` : ""}
                  {f.sizeLine && (
                    <>
                      {" · "}
                      <Txt>{f.sizeLine}</Txt>
                    </>
                  )}
                </Label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
