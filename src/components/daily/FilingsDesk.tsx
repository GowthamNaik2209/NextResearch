import { FILING_TYPES, type FilingType } from "@/lib/filings/classify";
import type { SizedFiling } from "@/lib/daily/types";
import { CompanyName, Num, Out, Quiet, Scroll, Section, Txt, dayMid, dayShort, timeOf } from "./ui";

const label = (t: string) => FILING_TYPES.find((x) => x.type === (t as FilingType))?.label ?? "Other";

/** Rows the desk shows before "Show all": a longer day folds the rest away until the reader asks, or picks a type. */
export const FILINGS_SHOWN = 10;

// A radio or checkbox drawn as a small button: its label is the button, filled while it is checked.
const pick =
  "seg cursor-pointer gap-1.5 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:font-semibold has-[:checked]:text-bg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold";

function FilingsHead() {
  return (
    <thead>
      <tr>
        <th className="max-sm:hidden">Time</th>
        <th>Company</th>
        <th>What was filed</th>
        <th>Type</th>
        <th className="r max-sm:hidden">Size</th>
      </tr>
    </thead>
  );
}

/**
 * One filing's row; `typed` rows carry data-type so the type buttons can filter them. `rest`: a row past
 * the first FILINGS_SHOWN, hidden until "Show all" is ticked or a type is picked.
 */
function Row({ f, typed, rest = false }: { f: SizedFiling; typed: boolean; rest?: boolean }) {
  return (
    <tr data-type={typed ? f.type : undefined} className={rest ? "hidden group-has-[.fd-all:checked]/fd:table-row group-has-[.fd-type:checked]/fd:table-row" : undefined}>
      <td className="num whitespace-nowrap text-ink-soft max-sm:hidden">{timeOf(f.filedAt) ?? ""}</td>
      {/* Names and subjects wrap between words; only a word longer than its column is ever broken. */}
      <td className="break-words">
        <CompanyName name={f.companyName} slug={f.slug} className="font-semibold" />
      </td>
      <td className="break-words">
        <Out href={f.url}>
          <Txt>{f.subject}</Txt>
        </Out>
      </td>
      <td>{label(f.type)}</td>
      <td className="r text-ink-soft max-sm:hidden">
        {f.sizeLine ? (
          <Txt>{f.sizeLine}</Txt>
        ) : (
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">no size to show</span>
          </>
        )}
      </td>
    </tr>
  );
}

/**
 * Every material filing of the covered day, newest first, with type buttons that filter the table (no
 * script: see globals.css). A long day shows its first FILINGS_SHOWN rows until "Show all" is ticked or a
 * type is picked. The previous day's late arrivals follow in their own block: not in the day's count or
 * buttons, and outside the filtered table so a type never hides them.
 */
export function FilingsDesk({ rows, late, covers }: { rows: SizedFiling[]; late: SizedFiling[]; covers: string }) {
  const counts = new Map<string, number>();
  for (const f of rows) counts.set(f.type, (counts.get(f.type) ?? 0) + 1);
  const types = FILING_TYPES.filter((t) => counts.has(t.type));
  const lateOn = late.find((f) => f.lateOn)?.lateOn ?? null;
  // Folding is worth it only when it hides a few rows.
  const folds = rows.length > FILINGS_SHOWN + 3;
  return (
    <Section
      id="fil"
      title="Filings desk"
      sub={`${rows.length} material NSE ${rows.length === 1 ? "filing" : "filings"} from covered companies on ${dayMid(covers)}, repeats removed`}
    >
      {rows.length ? (
        <div className="group/fd">
          <div className="daily-fdesk">
            <fieldset className="mb-2 flex flex-wrap gap-2 border-0 p-0">
              <legend className="sr-only">Show filings of one type</legend>
              <label className={pick}>
                <input type="radio" name="daily-ftype" value="all" defaultChecked className="sr-only" />
                All <Num>{rows.length}</Num>
              </label>
              {types.map((t) => (
                <label key={t.type} className={pick}>
                  <input type="radio" name="daily-ftype" value={t.type} className="fd-type sr-only" />
                  {t.label} <Num>{counts.get(t.type)}</Num>
                </label>
              ))}
            </fieldset>
            <Scroll min="sm:min-w-[40rem]">
              <table className="ruled">
                <FilingsHead />
                <tbody>
                  {rows.map((f, i) => (
                    <Row key={f.key} f={f} typed rest={folds && i >= FILINGS_SHOWN} />
                  ))}
                </tbody>
              </table>
            </Scroll>
          </div>
          {folds && (
            <p className="mt-3 group-has-[.fd-type:checked]/fd:hidden">
              <label className="btn btn-sm cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold">
                <input type="checkbox" className="fd-all sr-only" />
                <span className="group-has-[.fd-all:checked]/fd:hidden">Show all {rows.length} filings</span>
                <span className="hidden group-has-[.fd-all:checked]/fd:inline">Show the first {FILINGS_SHOWN}</span>
              </label>
            </p>
          )}
        </div>
      ) : (
        <Quiet>No material filings from covered companies on {dayMid(covers)}.</Quiet>
      )}
      {late.length > 0 && (
        <div className="mt-7">
          <h3 className="mb-1 font-semibold">{lateOn ? `Filed late on ${dayShort(lateOn)}, after the last edition was built` : "Filed late, after the last edition was built"}</h3>
          <Scroll min="sm:min-w-[40rem]">
            <table className="ruled">
              <FilingsHead />
              <tbody>
                {late.map((f) => (
                  <Row key={f.key} f={f} typed={false} />
                ))}
              </tbody>
            </table>
          </Scroll>
        </div>
      )}
    </Section>
  );
}
