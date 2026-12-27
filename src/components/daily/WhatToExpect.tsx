import type { PreviewPart } from "@/lib/daily/types";
import { LINK, Label, Out, Section, Txt, dayLong, dayOfIso, timeOf } from "./ui";

const weekdayLong = (day: string) => new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

/**
 * Preview editions only (out on a trading morning after a closed day): other publishers' pieces on the session
 * ahead, linked as they ran them, newest first. Our own dates for the week are in Week ahead (`hasAhead`).
 */
export function WhatToExpect({ p, hasAhead }: { p: PreviewPart; hasAhead: boolean }) {
  return (
    <Section id="expect" title={`What to expect on ${weekdayLong(p.session)}`} sub={`Outlook pieces published since the last close, before ${dayLong(p.session)}'s open`}>
      <ul className="m-0 grid list-none grid-cols-1 gap-x-12 border-t border-line p-0 sm:grid-cols-2 xl:grid-cols-3">
        {p.articles.map((a) => {
          const time = timeOf(a.publishedAt);
          return (
            <li key={a.url} className="border-b border-line py-3">
              <h3 className="my-0.5 font-display text-story font-medium leading-snug text-pretty [overflow-wrap:anywhere]">
                <Out href={a.url}>
                  <Txt>{a.headline}</Txt>
                </Out>
              </h3>
              <Label>
                {a.source}
                {", "}
                <span className="whitespace-nowrap">
                  {dayOfIso(a.publishedAt)}
                  {time && `, ${time}`}
                </span>
              </Label>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 max-w-[44rem] text-label text-ink-soft">
        Views are the publishers&apos; own, linked as they ran them; not investment advice.
        {hasAhead && (
          <>
            {" "}
            Results, IPO and dividend dates for the week are in{" "}
            <a href="#ahead" className={`font-semibold ${LINK}`}>
              Week ahead
            </a>
            .
          </>
        )}
      </p>
    </Section>
  );
}
