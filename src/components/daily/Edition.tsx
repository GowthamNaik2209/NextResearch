// One edition of NextResearch Daily, front page to back page. Every section renders only when the
// edition has it (a source that failed at build time hides its section); the watchlist section always
// shows. Sections that are short run side by side on wide screens (after the bell, highs and volume, money
// flows; the filings desk beside the week ahead) and in one column on phones. Only the section links and
// the Nifty chart run in the browser.
import type { EditionData } from "@/lib/daily/types";
import { brief30 } from "@/lib/daily/stories";
import { AfterTheBell } from "./AfterTheBell";
import { FilingsDesk } from "./FilingsDesk";
import { GlobalStrip } from "./GlobalStrip";
import { InThirtySeconds } from "./InThirtySeconds";
import { Industries } from "./Industries";
import { Masthead } from "./Masthead";
import { MoneyFlows } from "./MoneyFlows";
import { PageOne } from "./PageOne";
import { Results } from "./Results";
import { SectionChips } from "./SectionChips";
import { Spotlight } from "./Spotlight";
import { Tape } from "./Tape";
import { WeekAhead } from "./WeekAhead";
import { WhatToExpect } from "./WhatToExpect";
import { YourWatchlist, type PersonalProp } from "./YourWatchlist";
import { dayLong } from "./ui";

export type { PersonalProp } from "./YourWatchlist";

export type EditionMeta = {
  /** The day it is published under, "YYYY-MM-DD". */
  editionDate: string;
  /** The day it covers, "YYYY-MM-DD". */
  covers: string;
  marketDay: boolean;
  /** The previous published edition's date, for the masthead's back link. */
  prev: string | null;
  /** Closed days only: each industry's move on the last close (page-data.ts). */
  lastMoves?: { day: string; bySlug: Record<string, number> };
};

/** The "In 30 seconds" lines: a signed-in reader's top alert takes the last line (brief30's `personal`). */
function briefLines(data: EditionData, marketDay: boolean, personal: PersonalProp): string[] {
  if (!data.brief30) return [];
  const top = personal && typeof personal === "object" && !personal.empty ? personal.alerts[0] : undefined;
  return top ? brief30(data, marketDay, `Your watchlist: ${top.text}`) : data.brief30;
}

/** `latest`: this is the newest published edition (the masthead's Today button shows as current). */
export function Edition({ meta, data, personal, latest = false }: { meta: EditionMeta; data: EditionData; personal: PersonalProp; latest?: boolean }) {
  const { covers, marketDay } = meta;
  const follows = new Set(personal && typeof personal === "object" && !personal.empty ? personal.industries.map((f) => f.slug) : []);
  const mine = new Set(personal && typeof personal === "object" && !personal.empty ? personal.stocks.map((s) => s.ticker) : []);
  const hasPageOne = !!(data.lead || data.market || data.stories?.length || data.closed);
  const hasBell = !!(data.afterBell || data.late);
  const hasIndustries = !!data.industries?.length;
  // The section links, in the order the sections come down the page.
  const chips = [
    !!data.preview?.articles.length && { id: "expect", label: "What to expect" },
    hasPageOne && { id: "p1", label: "Page one" },
    data.spotlight && { id: "spotlight", label: "Spotlight" },
    hasBell && { id: "bell", label: "After the bell" },
    data.tape && { id: "tape", label: "Highs, lows and volume" },
    data.flows && { id: "flows", label: "Money flows" },
    { id: "yours", label: "Your watchlist" },
    data.results && { id: "res", label: "Results" },
    hasIndustries && { id: "ind", label: "Industries" },
    data.filings && { id: "fil", label: "Filings" },
    data.ahead && { id: "ahead", label: "Week ahead" },
  ].filter((c): c is { id: string; label: string } => !!c);
  const lines = briefLines(data, marketDay, personal);
  const brief = lines.length ? <InThirtySeconds lines={lines} /> : null;
  // Up to three sections in a row: two columns from 768px (a third then runs the full width below), three from 1280px.
  const trio = [hasBell, !!data.tape, !!data.flows].filter(Boolean).length;
  const trioCols = trio === 3 ? "md:grid-cols-2 xl:grid-cols-3" : trio === 2 ? "md:grid-cols-2" : "";
  const pair = !!data.filings && !!data.ahead;

  return (
    <article
      className="mx-auto flex w-full min-w-0 max-w-page flex-col gap-8 px-4 pb-12 text-body [--daily-label:0.875rem] [--daily-mast:clamp(2.125rem,9vw,5.75rem)] sm:px-5 lg:gap-10"
      aria-label={`NextResearch Daily, ${dayLong(meta.editionDate)}`}
    >
      <Masthead editionDate={meta.editionDate} covers={covers} prev={meta.prev} latest={latest} />
      {data.global && <GlobalStrip rows={data.global} covers={covers} at={data.globalAt} latest={latest} />}
      <SectionChips items={chips} />
      {/* A preview edition opens on the session ahead; the closed day's own news follows on page one. */}
      {data.preview && data.preview.articles.length > 0 && <WhatToExpect p={data.preview} hasAhead={!!data.ahead?.length} />}
      {hasPageOne ? <PageOne data={data} covers={covers} marketDay={marketDay} brief={brief} /> : brief}
      {data.spotlight && <Spotlight s={data.spotlight} />}
      {trio > 0 && (
        <div className={`grid grid-cols-1 gap-x-12 gap-y-8 lg:gap-y-10 ${trioCols}`}>
          <AfterTheBell rows={data.afterBell} late={data.late} covers={covers} marketDay={marketDay} follows={follows} />
          {data.tape && <Tape tape={data.tape} covers={covers} mine={mine} />}
          {data.flows && (
            <div className={trio === 3 ? "min-w-0 md:max-xl:col-span-2" : "min-w-0"}>
              <MoneyFlows flows={data.flows} covers={covers} />
            </div>
          )}
        </div>
      )}
      <YourWatchlist personal={personal} closed={marketDay ? null : { covers, lastClose: data.closed?.lastClose ?? null }} />
      {data.results && <Results results={data.results} covers={covers} />}
      {data.industries && data.industries.length > 0 && <Industries rows={data.industries} follows={follows} covers={covers} lastMoves={meta.lastMoves} />}
      {(data.filings || data.ahead) && (
        <div className={`grid grid-cols-1 gap-x-12 gap-y-8 lg:gap-y-10 ${pair ? "lg:grid-cols-3" : ""}`}>
          {data.filings && (
            <div className={pair ? "min-w-0 lg:col-span-2" : "min-w-0"}>
              <FilingsDesk rows={data.filings} late={data.late?.filings ?? []} covers={covers} />
            </div>
          )}
          {data.ahead && <WeekAhead items={data.ahead} />}
        </div>
      )}
      <footer className="max-w-[60rem] border-t border-line pt-4 text-label text-ink-soft">
        Built from the NextResearch price store, NSE announcements, NSE flow data, Yahoo Finance for global markets and news timestamped{" "}
        {dayLong(covers)} (IST){data.preview?.articles.length ? "; What to expect links other publishers' pieces since the last close" : ""}. Each edition is built in the evening and published at midnight IST{data.global ? "; the global figures at the top of the latest edition are checked again every hour" : ""}. Sizes
        compare a filing with the company&apos;s latest full-year revenue, profit or market value from the company table. For information only, not
        investment advice.
      </footer>
    </article>
  );
}
