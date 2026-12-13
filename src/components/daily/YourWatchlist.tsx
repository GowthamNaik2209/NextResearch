import Link from "next/link";
import { SignupLink } from "@/components/SignupLink";
import type { PersonalPart } from "@/lib/daily/types";
import { inrPrice } from "@/lib/daily/format";
import { CompanyName, Kicker, Label, Num, Out, Pct, Quiet, Section, Txt, dayShort, industryName, stack } from "./ui";

/** What the watchlist section shows: the reader's own part, a could-not-load (null), signed-out, or a past edition. */
export type PersonalProp = PersonalPart | null | "signed-out" | "archive";

const card = "rounded-2xl border border-line bg-panel p-4 sm:p-5";
const btn = "inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-accent px-3.5 text-label font-medium";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Set on a closed-day edition: the covered day and the last close before it. */
export type ClosedOn = { covers: string; lastClose: string | null } | null;

function Mine({ p, closed }: { p: Extract<PersonalPart, { empty: false }>; closed: ClosedOn }) {
  // A closed day has no day move: the Day column and the industry and basket moves go, and the closes are named as the last close's.
  const open = !closed;
  return (
    <div className={card}>
      {closed && (
        <p className="mb-4 text-ink-soft">
          Markets were closed on {dayShort(closed.covers)}
          {closed.lastClose ? `: closes are from ${dayShort(closed.lastClose)}, so` : ", so"} there are no day moves.
        </p>
      )}
      {/* One column below 1024px, two from there. */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <div>
          {p.alerts.map((a, i) => (
            <div key={i} className="mb-2.5 flex gap-2.5 rounded-xl border border-line px-3 py-2.5 [overflow-wrap:anywhere]">
              <span aria-hidden="true" className="mt-2 h-2 w-2 flex-none rounded-full bg-accent" />
              <span>
                {a.url ? (
                  <Out href={a.url}>
                    <Txt>{a.text}</Txt>
                  </Out>
                ) : (
                  <Txt>{a.text}</Txt>
                )}
              </span>
            </div>
          ))}
          {p.alerts.length === 0 && <p className="mb-3 text-ink-soft">No alerts on your saved stocks this edition.</p>}
          {p.stocks.length > 0 && (
            <table className={`${stack.table} mt-2`}>
              <thead className={stack.thead}>
                <tr>
                  <th className={stack.th}>Stock</th>
                  <th className={stack.thR}>{open ? "Close" : "Last close"}</th>
                  {open && <th className={stack.thR}>Day</th>}
                  <th className={stack.thR}>1 month</th>
                  <th className={stack.thR}>Since added</th>
                </tr>
              </thead>
              <tbody>
                {p.stocks.map((s) => (
                  <tr key={s.ticker} className={stack.tr}>
                    <td className={stack.td}>
                      <CompanyName name={s.name} slug={s.slug} className="font-medium" tall />
                    </td>
                    <td className={stack.tdR}>
                      <Label className="sm:hidden">{open ? "Close " : "Last close "}</Label>
                      <Num>{inrPrice(s.close)}</Num>
                    </td>
                    {open && (
                      <td className={stack.tdR}>
                        <Label className="sm:hidden">Day </Label>
                        <Pct v={s.dayPct} />
                      </td>
                    )}
                    <td className={stack.tdR}>
                      <Label className="sm:hidden">1 month </Label>
                      <Pct v={s.monthPct} d={1} />
                    </td>
                    <td className={stack.tdR}>
                      <Label className="sm:hidden">Since added </Label>
                      <Pct v={s.sincePct} d={1} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {p.baskets.map((b) => (
            <div key={b.name} className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-dashed border-line py-1.5">
              <span className="flex-[1_1_12em] [overflow-wrap:anywhere]">
                <b className="font-display">{b.name}</b> <Label>{open ? "your basket, day move" : "your basket"}</Label>
              </span>
              {!open ? null : b.ret != null ? <Pct v={b.ret} className="ml-auto" /> : <Label className="ml-auto">not known from stored prices</Label>}
            </div>
          ))}
        </div>
        <div>
          <Kicker>News on your stocks</Kicker>
          {p.news.length ? (
            <ul className="m-0 list-none p-0">
              {p.news.map((s) => (
                <li key={s.url} className="border-b border-line py-2 [overflow-wrap:anywhere]">
                  <Out href={s.url}>
                    <Txt>{s.headline}</Txt>
                  </Out>{" "}
                  <Label className="whitespace-nowrap">·&nbsp;{s.source}</Label>
                </li>
              ))}
            </ul>
          ) : (
            <Quiet>No headlines on your saved stocks.</Quiet>
          )}
          {p.industries.length > 0 && (
            <>
              <Kicker className="mt-4">Your industries</Kicker>
              {p.industries.map((f) => (
                <div key={f.slug} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-dashed border-line py-1.5">
                  <Link href={`/sector/${f.slug}`} className="flex-[1_1_12em] hover:underline [overflow-wrap:anywhere]">
                    {industryName(f.slug)}
                  </Link>
                  {!open ? null : f.ret != null ? <Pct v={f.ret} className="ml-auto" /> : <Label className="ml-auto">not available</Label>}
                </div>
              ))}
            </>
          )}
          <Kicker className="mt-4">Coming up for your stocks</Kicker>
          {p.ahead.length ? (
            <ul className="m-0 list-none p-0">
              {p.ahead.map((a) => (
                <li key={`${a.day}-${a.label}`} className="border-b border-line py-1.5 [overflow-wrap:anywhere]">
                  <Label className="whitespace-nowrap">{dayShort(a.day)}</Label> <Txt>{a.label}</Txt>
                </li>
              ))}
            </ul>
          ) : (
            <p>No results or dividend dates in the next 14 days.</p>
          )}
        </div>
      </div>
    </div>
  );
}

/** "Your watchlist": the reader's own part on the latest edition; a sign-up card when signed out; a pointer to today's edition on past ones. */
export function YourWatchlist({ personal, closed = null }: { personal: PersonalProp; closed?: ClosedOn }) {
  const sub =
    personal && typeof personal === "object" && !personal.empty
      ? [plural(personal.stocks.length, "saved stock", "saved stocks"), plural(personal.industries.length, "followed industry", "followed industries"), plural(personal.baskets.length, "basket", "baskets")].join(" · ")
      : undefined;
  return (
    <Section id="yours" title="Your watchlist" sub={sub}>
      {personal === "signed-out" ? (
        <div className={card}>
          <h3 className="font-display text-sec font-bold text-balance">Your stocks, in every edition</h3>
          <p className="mb-3 mt-2 max-w-[60ch]">
            Save stocks and follow industries, and this section shows each one&apos;s move, the news and filings on it, levels crossed and the
            signal rules of yours that were met, every night at midnight.
          </p>
          <SignupLink from="daily" className={`${btn} bg-accent text-bg hover:opacity-90`}>
            Sign up free
          </SignupLink>
        </div>
      ) : personal === "archive" ? (
        <div className={card}>
          <p>
            Your watchlist is in today&apos;s edition: your saved stocks, followed industries and baskets, as of the latest close.{" "}
            <Link href="/daily" className="whitespace-nowrap font-medium text-accent hover:underline">
              Read today&apos;s edition ›
            </Link>
          </p>
        </div>
      ) : personal === null ? (
        <div className={card}>
          <p>Your watchlist could not be loaded just now. Please try again in a few minutes.</p>
        </div>
      ) : personal.empty ? (
        <div className={card}>
          <p>
            <Txt>{personal.line}</Txt>{" "}
            <Link href="/watchlist" className="whitespace-nowrap font-medium text-accent hover:underline">
              Your watchlist ›
            </Link>
          </p>
        </div>
      ) : (
        <Mine p={personal} closed={closed} />
      )}
    </Section>
  );
}
