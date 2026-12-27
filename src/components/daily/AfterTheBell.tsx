import type { SizedFiling, Story } from "@/lib/daily/types";
import { istDay } from "@/lib/daily/dates";
import { foldSameStory, groupByIndustry } from "@/lib/daily/clean";
import { isCompanyHeadline } from "@/lib/live/news";
import { dailyHome } from "@/lib/daily/home";
import { brief } from "@/lib/daily/format";
import type { ReactNode } from "react";
import { CompanyName, Go, Label, Out, Quiet, Section, SizeTag, Txt, dayMid, dayShort, industryName, timeOf } from "./ui";

/** The row's clock time; under it the weekday when the row is from another day than the list's own ("Sat"). `tall`: beside a name that is a 40 px link on phones, the time drops to its line. */
function When({ iso, onDay, tall = false }: { iso: string; onDay?: string | null; tall?: boolean }) {
  const ts = Date.parse(iso);
  const day = Number.isFinite(ts) ? istDay(ts) : null;
  return (
    <span className={`num whitespace-nowrap pt-0.5 text-label text-ink-soft${tall ? " max-sm:pt-2.5" : ""}`}>
      {timeOf(iso) ?? ""}
      {onDay && day && day !== onDay && <span className="block">{dayShort(day).split(" ")[0]}</span>}
    </span>
  );
}

/** One filing: time, company, the one line filed, and its size. */
function FilingRow({ f, onDay }: { f: SizedFiling; onDay?: string | null }) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-line py-3">
      <When iso={f.filedAt} onDay={onDay} tall={!!f.slug} />
      <div className="[overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-baseline gap-x-3 max-sm:items-center">
          <CompanyName name={f.companyName} slug={f.slug} className="font-semibold" tall />
          <Go href={f.url} external>
            NSE filing
          </Go>
        </div>
        {/* The first sentence, three lines at most: "NSE filing" opens the whole filing. */}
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

/** One news link; the other outlets that carried the same story are counted, not repeated. */
function HeadlineRow({ s, also, onDay }: { s: Story; also: string[]; onDay?: string | null }) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 border-b border-line py-3">
      <When iso={s.publishedAt} onDay={onDay} />
      <div className="[overflow-wrap:anywhere]">
        <Out href={s.url}>
          <Txt>{s.headline}</Txt>
        </Out>{" "}
        <Label>
          · {s.source}
          {also.length > 0 && <span title={also.join(", ")}>{`, +${also.length} more ${also.length === 1 ? "source" : "sources"}`}</span>}
        </Label>
      </div>
    </div>
  );
}

/** Two columns where the section is wide enough (about 720px) once a group has four or more rows, newest first down the first column. */
function Columns({ rows }: { rows: ReactNode[] }) {
  if (rows.length < 4) return <div>{rows}</div>;
  const half = Math.ceil(rows.length / 2);
  return (
    <div className="grid grid-cols-1 gap-x-10 @3xl:grid-cols-2">
      <div>{rows.slice(0, half)}</div>
      <div>{rows.slice(half)}</div>
    </div>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const groupName = (slug: string | null) => (slug ? industryName(slug) : "Other covered companies");

/** The first three company names in a group, then "+N more". */
function preview(names: string[]): string {
  const uniq = [...new Set(names.filter(Boolean))];
  return uniq.length > 3 ? `${uniq.slice(0, 3).join(", ")} +${uniq.length - 3} more` : uniq.join(", ");
}

/**
 * One industry as a closed row (name, count, the first companies); tapping it opens its filings and links.
 * Industries the reader follows come first, marked Following. Closed rows stay in the page's HTML.
 */
function Group({ slug, count, names, following, children }: { slug: string | null; count: string; names: string[]; following: boolean; children: ReactNode }) {
  return (
    <details className="group border-b border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-start gap-3 py-2.5 hover:bg-panel [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="font-semibold">{groupName(slug)}</span>
          {following && <span className="ml-2 whitespace-nowrap text-label font-semibold text-accent">Following</span>}
          <span className="block text-label text-ink-soft [overflow-wrap:anywhere]">{preview(names)}</span>
        </span>
        <span className="num whitespace-nowrap pt-0.5 text-label text-ink-soft max-sm:pt-2.5">{count}</span>
        <span aria-hidden className="w-4 flex-none text-center text-lg font-semibold leading-6 text-accent transition group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="border-t border-line pb-3 sm:pl-4">{children}</div>
    </details>
  );
}

/**
 * Editions built before a news rule was added keep their stored links: the same check leaves the off-topic ones
 * out. A published edition never changes, so each link's answer is remembered (the check takes ~0.5 ms a link).
 */
const topicMemo = new Map<string, boolean>();
function onTopic(s: Story): boolean {
  if (!s.ticker || !s.companyName) return true;
  const key = `${s.ticker}|${s.source}|${s.publishedAt}|${s.headline}`;
  let ok = topicMemo.get(key);
  if (ok === undefined) {
    if (topicMemo.size > 20_000) topicMemo.clear();
    ok = isCompanyHeadline(s.headline, { name: s.companyName, ticker: s.ticker }, s.source, Date.parse(s.publishedAt));
    topicMemo.set(key, ok);
  }
  return ok;
}

type Item = { kind: "filing"; f: SizedFiling } | { kind: "headline"; s: Story; also: string[] };
// The industry by today's homes (lib/daily/home), not the one stored when the edition was built: a home
// fixed later regroups past editions too. A row with no ticker keeps its stored slug.
const slugOf = (i: Item) => {
  const [ticker, stored] = i.kind === "filing" ? [i.f.ticker, i.f.sectorSlug] : [i.s.ticker, i.s.sectorSlug];
  return ticker ? dailyHome(ticker, stored) : stored;
};
const nameOf = (i: Item) => (i.kind === "filing" ? i.f.companyName : (i.s.companyName ?? ""));

/** News links a group shows per company before the rest fold under "N more on <company>". */
const PER_COMPANY = 3;

/**
 * Items grouped by industry, each industry a closed row; filings before news links inside a group. A company's
 * news past its newest PER_COMPANY links folds into one "N more on <company>" row (a run of one outlet's posts
 * about the same company reads as repeats). `onDay`: rows from another day show their weekday.
 */
function Grouped({ items, follows, onDay }: { items: Item[]; follows: Set<string>; onDay?: string | null }) {
  return (
    <div>
      {groupByIndustry(items, slugOf, follows, industryName).map(({ slug, items: its }) => {
        const filings = its.filter((i) => i.kind === "filing");
        const news = its.length - filings.length;
        const count = [filings.length && plural(filings.length, "filing", "filings"), news && plural(news, "news story", "news stories")].filter(Boolean).join(" · ");
        const shown: Item[] = [];
        const extra = new Map<string, { name: string; items: Item[] }>();
        const seen = new Map<string, number>();
        for (const i of its) {
          if (i.kind !== "headline") continue;
          const key = i.s.ticker ?? i.s.url;
          const n = (seen.get(key) ?? 0) + 1;
          seen.set(key, n);
          if (n <= PER_COMPANY) shown.push(i);
          else {
            const e = extra.get(key) ?? { name: i.s.companyName ?? key, items: [] };
            e.items.push(i);
            extra.set(key, e);
          }
        }
        const row = (i: Item) => (i.kind === "filing" ? <FilingRow key={i.f.key} f={i.f} onDay={onDay} /> : <HeadlineRow key={i.s.url} s={i.s} also={i.also} onDay={onDay} />);
        return (
          <Group key={slug ?? "-"} slug={slug} count={count} names={its.map(nameOf)} following={!!slug && follows.has(slug)}>
            <Columns rows={[...filings, ...shown].map(row)} />
            {[...extra.entries()].map(([key, e]) => (
              <details key={key} className="group/more border-b border-line">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-2 text-label font-semibold hover:bg-panel [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">{`${e.items.length} more on ${e.name}`}</span>
                  <span aria-hidden className="w-4 flex-none text-center text-lg leading-6 text-accent transition group-open/more:rotate-45">+</span>
                </summary>
                <Columns rows={e.items.map(row)} />
              </details>
            ))}
          </Group>
        );
      })}
    </div>
  );
}

/**
 * Filings made after 3:30 pm on the covered day, then the previous day's late arrivals (when there are any) as
 * one closed row. Both are grouped by industry, each industry a closed row the reader opens; news links that
 * tell the same story are folded into one (lib/daily/clean foldSameStory).
 */
export function AfterTheBell({
  rows,
  late,
  covers,
  marketDay,
  follows = new Set(),
}: {
  rows: SizedFiling[] | undefined;
  late: { filings: SizedFiling[]; headlines: Story[] } | undefined;
  covers: string;
  marketDay: boolean;
  follows?: Set<string>;
}) {
  if (!rows && !late) return null;
  const firstLate = late?.headlines[0] ? Date.parse(late.headlines[0].publishedAt) : NaN;
  const lateOn = late?.filings[0]?.lateOn ?? (Number.isFinite(firstLate) ? istDay(firstLate) : null);
  const hasLate = !!late && (late.filings.length > 0 || late.headlines.length > 0);
  const lateItems: Item[] = late
    ? [...late.filings.map((f): Item => ({ kind: "filing", f })), ...foldSameStory(late.headlines.filter(onTopic)).map(({ story, also }): Item => ({ kind: "headline", s: story, also }))]
    : [];
  const lateFilings = lateItems.filter((i) => i.kind === "filing").length;
  const lateNews = lateItems.length - lateFilings;
  const lateIndustries = new Set(lateItems.map((i) => slugOf(i) || "-")).size;
  const lateCount = [lateFilings && plural(lateFilings, "filing", "filings"), lateNews && plural(lateNews, "news story", "news stories")].filter(Boolean).join(" · ") + ` in ${plural(lateIndustries, "industry", "industries")}`;
  return (
    <Section id="bell" title="After the bell" sub={marketDay ? `Filed after 3:30 pm on ${dayMid(covers)}, so not yet in the share price` : `Filed after 3:30 pm on ${dayMid(covers)}, a day with no trading`}>
      {rows && rows.length > 0 ? (
        <div className="border-t border-ink">
          <Grouped items={rows.map((f): Item => ({ kind: "filing", f }))} follows={follows} onDay={covers} />
        </div>
      ) : rows ? (
        <Quiet>No covered company filed anything material after the close on {dayMid(covers)}.</Quiet>
      ) : null}
      {hasLate && (
        <details className="group/late mt-6 border-y border-ink">
          <summary className="flex min-h-12 cursor-pointer list-none items-start gap-3 py-2.5 hover:bg-panel [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{lateOn ? `Filed late on ${dayShort(lateOn)}, after the last edition was built` : "Filed late, after the last edition was built"}</span>
              <span className="block text-label text-ink-soft">{lateCount}</span>
            </span>
            <span aria-hidden className="w-4 flex-none text-center text-lg font-semibold leading-6 text-accent transition group-open/late:rotate-45">
              +
            </span>
          </summary>
          <div className="border-t border-line pl-3 sm:pl-4 [&>div>details:last-child]:border-b-0">
            <Grouped items={lateItems} follows={follows} onDay={lateOn} />
          </div>
        </details>
      )}
    </Section>
  );
}
