import type { EditionData, ResultRow } from "@/lib/daily/types";
import { signedPct } from "@/lib/daily/format";
import { CompanyName, Label, Num, Pct, Section, company, dayMid, dayShort, grouped, industryName, stack } from "./ui";

/** "Sep 2026" (Screener's quarter label) as India's fiscal quarter, "Q2 FY27"; other labels pass through. */
function fiscalQuarter(q: string): string {
  const m = /^(Mar|Jun|Sep|Dec) (\d{4})$/.exec(q);
  if (!m) return q;
  const y = Number(m[2]);
  const [n, fy] = m[1] === "Jun" ? [1, y + 1] : m[1] === "Sep" ? [2, y + 1] : m[1] === "Dec" ? [3, y + 1] : [4, y];
  return `Q${n} FY${String(fy).slice(2)}`;
}

function Figure({ label, cr, yoy }: { label: string; cr: number | null; yoy: number | null }) {
  return (
    <>
      <Label className="sm:hidden">{label} </Label>
      {cr != null ? <Num>₹{grouped(cr)} cr</Num> : <Label>not available</Label>}
      {yoy != null && (
        <span className="block whitespace-nowrap">
          <Pct v={yoy} d={1} /> <Label>YoY</Label>
        </span>
      )}
    </>
  );
}

function Row({ r }: { r: ResultRow }) {
  const home = company(r.ticker).home;
  const margin = r.opMarginYoyPts;
  return (
    <tr className={stack.tr}>
      <td className={stack.td}>
        <CompanyName name={r.companyName} slug={r.slug} className="font-display font-bold" />
        <br />
        <Label>
          {fiscalQuarter(r.quarter)}
          {home ? ` · ${industryName(home)}` : ""}
          {r.lateOn ? <> · filed late on {dayShort(r.lateOn)}</> : null}
        </Label>
      </td>
      {r.figuresReady ? (
        <>
          <td className={stack.tdR}>
            <Figure label="Revenue" cr={r.revenue} yoy={r.revenueYoyPct} />
          </td>
          <td className={stack.tdR}>
            <Label className="sm:hidden">Operating margin </Label>
            {r.opMarginPct != null ? <Num>{r.opMarginPct.toFixed(0)}%</Num> : <Label>not available</Label>}
            {margin != null && (
              <Label className="block whitespace-nowrap">
                {Math.abs(margin) < 0.5 ? "flat YoY" : `${signedPct(margin, 1).replace("%", "")} pts YoY`}
              </Label>
            )}
          </td>
          <td className={stack.tdR}>
            <Figure label="Net profit" cr={r.netProfit} yoy={r.netProfitYoyPct} />
          </td>
        </>
      ) : (
        <td colSpan={3} className={stack.tdR}>
          <Label>Figures not yet available</Label>
        </td>
      )}
      <td className={stack.tdR}>
        <Label className="sm:hidden">Stock on the day </Label>
        {r.stockPct != null ? <Pct v={r.stockPct} /> : <Label>no trade</Label>}
        {r.volumeMultiple != null && <Label className="block whitespace-nowrap">volume {grouped(r.volumeMultiple, r.volumeMultiple < 10 ? 1 : 0)}× normal</Label>}
      </td>
    </tr>
  );
}

/** Covered companies that filed results on the covered day, with the quarter against a year earlier; NSE clarification requests below. */
export function Results({ results, covers }: { results: NonNullable<EditionData["results"]>; covers: string }) {
  const n = results.reportedCount;
  const sub = n ? `${n} covered ${n === 1 ? "company" : "companies"} reported on ${dayMid(covers)}` : `No covered company reported results on ${dayMid(covers)}`;
  const clar = results.clarifications;
  return (
    <Section id="res" title="Results" sub={sub}>
      {results.reported.length > 0 ? (
        <table className={stack.table}>
          <thead className={stack.thead}>
            <tr>
              <th className={stack.th}>Company</th>
              <th className={stack.thR}>Revenue</th>
              <th className={stack.thR}>Operating margin</th>
              <th className={stack.thR}>Net profit</th>
              <th className={stack.thR}>Stock on the day</th>
            </tr>
          </thead>
          <tbody>
            {results.reported.map((r) => (
              <Row key={`${r.ticker}-${r.quarter}`} r={r} />
            ))}
          </tbody>
        </table>
      ) : null}
      {clar.length > 0 && (
        <p className="mt-3 [overflow-wrap:anywhere]">
          NSE asked {clar.length} covered {clar.length === 1 ? "company" : "companies"} to clarify a results filing:{" "}
          {clar.map((f, i) => (
            <span key={f.key}>
              {i > 0 && (i === clar.length - 1 ? " and " : ", ")}
              <CompanyName name={f.companyName} slug={f.slug} />
            </span>
          ))}
          . <Label>Usually a format or disclosure gap, not a restatement.</Label>
        </p>
      )}
    </Section>
  );
}
