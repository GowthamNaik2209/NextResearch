import type { ReactNode } from "react";
import Link from "next/link";
import type { EditionData, MarketPart, Story } from "@/lib/daily/types";
import { signedCrore } from "@/lib/daily/format";
import { storiesAfterLead } from "@/lib/daily/stories";
import { NiftyChart } from "./NiftyChart";
import { CompanyName, Kicker, LINK, Label, Num, Out, PHONE_TAP, Pct, Signed, Txt, dayDate, dayMid, dayShort, grouped, industryName, timeOf } from "./ui";

/** One row of the market table: what it is, the figure, and its move or a note. On phones the note sits under the figure. */
function Row({ label, value, children }: { label: string; value: ReactNode; children?: ReactNode }) {
  return (
    <tr className="border-b border-line max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-4 max-sm:py-2.5">
      <td className="py-2.5 pr-4 align-baseline max-sm:row-span-2 max-sm:py-0 max-sm:pr-0">{label}</td>
      <td className="py-2.5 pl-4 text-right align-baseline font-semibold max-sm:py-0 max-sm:pl-0">{value}</td>
      <td className="py-2.5 pl-4 text-right align-baseline text-label max-sm:col-start-2 max-sm:py-0 max-sm:pl-0">{children}</td>
    </tr>
  );
}

/** The six figures under the chart, one ruled row each: Nifty, Sensex, India VIX, breadth, FII and DII. */
function Stats({ m }: { m: MarketPart }) {
  const flow = (label: string, f: { day: number; month: number } | null) =>
    f ? (
      <Row label={label} value={<Signed text={signedCrore(f.day)} v={f.day} />}>
        <Label className="whitespace-nowrap">Month so far {signedCrore(f.month)}</Label>
      </Row>
    ) : (
      <Row label={label} value={<span className="font-normal text-ink-soft">not available</span>}>
        <Label>not published by NSE at press time</Label>
      </Row>
    );
  const soft = (text: string) => <span className="font-normal text-ink-soft">{text}</span>;
  return (
    <table className="w-full border-collapse border-t-2 border-ink">
      <caption className="sr-only">The Indian market at the close</caption>
      <tbody>
        <Row label="Nifty 50" value={m.nifty != null ? <Num>{grouped(m.nifty)}</Num> : soft("not available")}>
          <Pct v={m.niftyPct} />
        </Row>
        <Row label="Sensex" value={m.sensex != null ? <Num>{grouped(m.sensex)}</Num> : soft("not available")}>
          <Pct v={m.sensexPct} />
        </Row>
        <Row label="India VIX" value={m.vix != null ? <Num>{grouped(m.vix, 2)}</Num> : soft("not available")}>
          {m.vix != null ? <Pct v={m.vixPct} /> : <Label>not published by NSE at press time</Label>}
        </Row>
        <Row label="NSE breadth, up : down" value={m.breadth ? <Num>{`${grouped(m.breadth.up)} : ${grouped(m.breadth.down)}`}</Num> : soft("not available")} />
        {flow("FII net, cash", m.fii)}
        {flow("DII net, cash", m.dii)}
      </tbody>
    </table>
  );
}

/** Closed days: "Markets were closed on <day>; last close <date>: Nifty <x>, Sensex <y>", the date linked to that close's edition when it was published. */
function ClosedLine({ covers, closed }: { covers: string; closed: NonNullable<EditionData["closed"]> }) {
  const parts = [
    closed.nifty != null ? (
      <span key="n">
        Nifty <Num>{grouped(closed.nifty)}</Num>
        {closed.niftyPct != null && (
          <>
            {" "}
            (<Pct v={closed.niftyPct} />)
          </>
        )}
      </span>
    ) : null,
    closed.sensex != null ? (
      <span key="s">
        Sensex <Num>{grouped(closed.sensex)}</Num>
        {closed.sensexPct != null && (
          <>
            {" "}
            (<Pct v={closed.sensexPct} />)
          </>
        )}
      </span>
    ) : null,
  ].filter(Boolean);
  return (
    <p className="border-y border-line py-3">
      Markets were closed on {dayMid(covers)}; last close{" "}
      {closed.lastEdition && /^\d{4}-\d{2}-\d{2}$/.test(closed.lastEdition) ? (
        <Link href={`/daily/${closed.lastEdition}`} className={`font-semibold ${LINK}`}>
          {dayShort(closed.lastClose)}
        </Link>
      ) : (
        dayShort(closed.lastClose)
      )}
      {parts.length ? ": " : "."}
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 && ", "}
          {p}
        </span>
      ))}
      {parts.length ? "." : ""}
    </p>
  );
}

/** One top story: its industry (linked to the map), the headline (linked out to the publisher), source, time and company. */
function StoryItem({ s }: { s: Story }) {
  const time = timeOf(s.publishedAt);
  return (
    <li className="border-b border-line py-3">
      {s.sectorSlug && (
        <Link href={`/sector/${s.sectorSlug}`} className={`text-label font-semibold text-accent hover:underline hover:underline-offset-4 ${PHONE_TAP}`}>
          {industryName(s.sectorSlug)}
        </Link>
      )}
      <h3 className="my-0.5 font-display text-story font-medium leading-snug text-pretty [overflow-wrap:anywhere]">
        <Out href={s.url}>
          <Txt>{s.headline}</Txt>
        </Out>
      </h3>
      {/* Phones: every byline row is at least 40 px tall, with or without a company link, so story spacing is even. */}
      <p className="max-sm:flex max-sm:min-h-10 max-sm:items-center">
        <Label>
          {s.source}
          {time && (
            <>
              , <span className="whitespace-nowrap">{time}</span>
            </>
          )}
          {s.companyName && s.companySlug ? (
            <>
              {" · "}
              <CompanyName name={s.companyName} slug={s.companySlug} tall underline />
            </>
          ) : null}
        </Label>
      </p>
    </li>
  );
}

/**
 * Page one: the lead (headline, dek, Nifty chart and market table, or the closed-day line) in the wide
 * column; beside it the "In 30 seconds" box (`brief`) over the first top stories. The rest of the stories
 * run in two columns under the lead. One column on phones and tablets: the lead, the box, then every story.
 */
export function PageOne({ data, covers, marketDay, brief }: { data: EditionData; covers: string; marketDay: boolean; brief: ReactNode }) {
  const m = data.market;
  // A story that leads the page is not listed again under Top stories.
  const stories = storiesAfterLead(data);
  const month = m?.niftyMonth ?? [];
  const first = month[0];
  const last = month[month.length - 1];
  if (!data.lead && !m && !stories.length && !data.closed) return null;
  // Beside the lead go as many stories as its height holds (the chart and figures take about five); the
  // rest run in two columns under the lead, so the left column has no empty space below the figures.
  const beside = month.length >= 2 ? 5 : m ? 3 : 2;
  const side = stories.slice(0, beside);
  const more = stories.slice(beside);
  // The market table and the closed-day line end on a rule of their own; without either, the stories under the lead open on one.
  const ruled = !!m || (!marketDay && !!data.closed);
  return (
    <div id="p1" className="grid scroll-mt-36 grid-cols-1 gap-x-14 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <div className="flex min-w-0 flex-col gap-3.5 lg:col-start-1 lg:row-start-1">
        <Kicker>{marketDay ? `Markets · ${dayMid(covers)}'s close` : `The day's news · ${dayMid(covers)}`}</Kicker>
        {data.lead && (
          <>
            <h2 className="font-display text-lead font-semibold tracking-tight text-balance [overflow-wrap:anywhere]">
              {/* A story lead opens the story at its publisher, as the top stories do. */}
              {data.lead.storyUrl ? (
                <Out href={data.lead.storyUrl}>
                  <Txt>{data.lead.headline}</Txt>
                </Out>
              ) : (
                <Txt>{data.lead.headline}</Txt>
              )}
            </h2>
            {data.lead.dek && (
              <p className="max-w-[44rem] text-story text-ink-soft">
                <Txt>{data.lead.dek}</Txt>
              </p>
            )}
          </>
        )}
        {month.length >= 2 && first && last && (
          <figure className="m-0 mt-1.5">
            <NiftyChart
              points={month}
              label={`Nifty 50 closes, ${dayDate(first.day)} to ${dayDate(last.day)}, from ${grouped(first.close)} to ${grouped(last.close)}`}
            />
            <figcaption className="mt-1.5 text-label text-ink-soft">Nifty 50, daily closes over the past month. Source: NextResearch price store.</figcaption>
          </figure>
        )}
        {m && <Stats m={m} />}
        {!marketDay && data.closed && <ClosedLine covers={covers} closed={data.closed} />}
      </div>
      {(brief || side.length > 0) && (
        <aside aria-label="In brief" className="flex min-w-0 flex-col gap-6 max-lg:mt-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:[--daily-sec:22px]">
          {brief}
          {side.length > 0 && (
            <div>
              <h2 className="border-b-2 border-ink pb-2 font-display text-sec font-semibold tracking-tight">Top stories</h2>
              <ul className="m-0 list-none p-0">
                {side.map((s) => (
                  <StoryItem key={s.url} s={s} />
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}
      {/* On phones these carry on from the stories above; on wide screens they sit under the lead. */}
      {more.length > 0 && (
        <ul aria-label="More top stories" className={`m-0 grid list-none grid-cols-1 gap-x-10 p-0 sm:grid-cols-2 lg:col-start-1 lg:row-start-2 lg:self-start ${ruled ? "" : "lg:mt-3.5 lg:border-t lg:border-line"}`}>
          {more.map((s) => (
            <StoryItem key={s.url} s={s} />
          ))}
        </ul>
      )}
    </div>
  );
}
