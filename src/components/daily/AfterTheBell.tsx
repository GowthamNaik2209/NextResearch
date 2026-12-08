import type { SizedFiling, Story } from "@/lib/daily/types";
import { istDay } from "@/lib/daily/dates";
import { brief } from "@/lib/daily/format";
import { CompanyName, Go, Kicker, Label, Out, Quiet, Section, SizeTag, Txt, dayMid, dayShort, timeOf } from "./ui";

/** One filing: time, company, the one line filed, and its size. */
function FilingRow({ f }: { f: SizedFiling }) {
  return (
    <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-line py-3">
      <span className="whitespace-nowrap pt-0.5 font-mono text-label font-medium text-ink-soft">{timeOf(f.filedAt) ?? ""}</span>
      <div className="[overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-baseline gap-x-2 max-sm:items-center">
          <CompanyName name={f.companyName} slug={f.slug} className="font-display font-bold" tall />
          <Go href={f.url} external>
            NSE filing
          </Go>
        </div>
        {/* The first sentence, three lines at most: "NSE filing ›" opens the whole filing. */}
        <p className="line-clamp-3">
          <Txt>{brief(f.summary || f.subject)}</Txt>
        </p>
        {f.sizeLine && (
          <SizeTag>
            <Txt>{f.sizeLine}</Txt>
          </SizeTag>
        )}
      </div>
    </div>
  );
}

function HeadlineRow({ s }: { s: Story }) {
  return (
    <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-line py-3">
      <span className="whitespace-nowrap pt-0.5 font-mono text-label font-medium text-ink-soft">{timeOf(s.publishedAt) ?? ""}</span>
      <div className="[overflow-wrap:anywhere]">
        <Out href={s.url}>
          <Txt>{s.headline}</Txt>
        </Out>{" "}
        <Label>· {s.source}</Label>
      </div>
    </div>
  );
}

/** Two columns from 640px, newest first down the first column. */
function Columns({ rows }: { rows: SizedFiling[] }) {
  const half = Math.ceil(rows.length / 2);
  return (
    <div className="grid grid-cols-1 gap-x-7 sm:grid-cols-2">
      <div>
        {rows.slice(0, half).map((f) => (
          <FilingRow key={f.key} f={f} />
        ))}
      </div>
      <div>
        {rows.slice(half).map((f) => (
          <FilingRow key={f.key} f={f} />
        ))}
      </div>
    </div>
  );
}

/** Filings made after 3:30 pm on the covered day, opened by the previous day's late arrivals when there are any. */
export function AfterTheBell({ rows, late, covers, marketDay }: { rows: SizedFiling[] | undefined; late: { filings: SizedFiling[]; headlines: Story[] } | undefined; covers: string; marketDay: boolean }) {
  if (!rows && !late) return null;
  const firstLate = late?.headlines[0] ? Date.parse(late.headlines[0].publishedAt) : NaN;
  const lateOn = late?.filings[0]?.lateOn ?? (Number.isFinite(firstLate) ? istDay(firstLate) : null);
  const hasLate = !!late && (late.filings.length > 0 || late.headlines.length > 0);
  return (
    <Section id="bell" title="After the bell" sub={marketDay ? `Filed after 3:30 pm on ${dayMid(covers)}, so not yet in the share price` : `Filed after 3:30 pm on ${dayMid(covers)}, a day with no trading`}>
      {hasLate && (
        <div className="mb-6 rounded-xl border border-line px-4 pb-1 pt-3">
          <Kicker>{lateOn ? `Filed late on ${dayShort(lateOn)}, after the last edition was built` : "Filed late, after the last edition was built"}</Kicker>
          {late!.filings.map((f) => (
            <FilingRow key={f.key} f={f} />
          ))}
          {late!.headlines.map((s) => (
            <HeadlineRow key={s.url} s={s} />
          ))}
        </div>
      )}
      {rows && rows.length > 0 ? <Columns rows={rows} /> : rows ? <Quiet>No covered company filed anything material after the close on {dayMid(covers)}.</Quiet> : null}
    </Section>
  );
}
