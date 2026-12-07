import { FILING_TYPES, type FilingType } from "@/lib/filings/classify";
import type { SizedFiling } from "@/lib/daily/types";
import { CompanyName, Label, Num, Out, Quiet, Section, SizeTag, Txt, dayMid, stack, timeOf } from "./ui";

const label = (t: string) => FILING_TYPES.find((x) => x.type === (t as FilingType))?.label ?? "Other";
const chip =
  "inline-flex min-h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-accent px-3.5 text-label font-medium text-ink hover:bg-panel-2 has-[:checked]:bg-accent has-[:checked]:text-bg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";

/** Every material filing of the covered day, newest first, with type chips that filter the table (no script: see globals.css). */
export function FilingsDesk({ rows, covers }: { rows: SizedFiling[]; covers: string }) {
  const counts = new Map<string, number>();
  for (const f of rows) counts.set(f.type, (counts.get(f.type) ?? 0) + 1);
  const types = FILING_TYPES.filter((t) => counts.has(t.type));
  return (
    <Section
      id="fil"
      title="Filings desk"
      sub={`${rows.length} material NSE ${rows.length === 1 ? "filing" : "filings"} from covered companies on ${dayMid(covers)}, repeats removed`}
    >
      {rows.length ? (
        <div className="daily-fdesk">
          <fieldset className="mb-3 flex flex-wrap gap-2 border-0 p-0">
            <legend className="sr-only">Show filings of one type</legend>
            <label className={chip}>
              <input type="radio" name="daily-ftype" value="all" defaultChecked className="sr-only" />
              All <Num>{rows.length}</Num>
            </label>
            {types.map((t) => (
              <label key={t.type} className={chip}>
                <input type="radio" name="daily-ftype" value={t.type} className="sr-only" />
                {t.label} <Num>{counts.get(t.type)}</Num>
              </label>
            ))}
          </fieldset>
          <table className={stack.table}>
            <thead className={stack.thead}>
              <tr>
                <th className={stack.th}>Time</th>
                <th className={stack.th}>Type</th>
                <th className={stack.th}>Company</th>
                <th className={stack.th}>What was filed</th>
                <th className={stack.thR}>Size</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.key} data-type={f.type} className={stack.tr}>
                  <td className={`${stack.td} whitespace-nowrap font-mono text-ink-soft tabular-nums`}>{timeOf(f.filedAt) ?? ""}</td>
                  <td className={`${stack.td} text-ink-soft`}>{label(f.type)}</td>
                  <td className={`${stack.td} [overflow-wrap:anywhere]`}>
                    <CompanyName name={f.companyName} slug={f.slug} className="font-bold" />
                  </td>
                  <td className={`${stack.td} [overflow-wrap:anywhere]`}>
                    <Out href={f.url}>
                      <Txt>{f.subject}</Txt>
                    </Out>
                  </td>
                  <td className={stack.tdR}>
                    {f.sizeLine ? (
                      <SizeTag>
                        <Txt>{f.sizeLine}</Txt>
                      </SizeTag>
                    ) : (
                      <Label>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">no size to show</span>
                      </Label>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Quiet>No material filings from covered companies on {dayMid(covers)}.</Quiet>
      )}
    </Section>
  );
}
