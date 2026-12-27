import Link from "next/link";
import { SignupLink } from "@/components/SignupLink";
import type { PersonalPart } from "@/lib/daily/types";
import { inrPrice } from "@/lib/daily/format";
import { CompanyName, Go, Head, LINK, Label, Num, Out, Pct, ROW, Scroll, Section, Txt, dayShort, industryName } from "./ui";

/** What the watchlist section shows: the reader's own part, a could-not-load (null), signed-out, or a past edition. */
export type PersonalProp = PersonalPart | null | "signed-out" | "archive";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Set on a closed-day edition: the covered day and the last close before it. */
export type ClosedOn = { covers: string; lastClose: string | null } | null;

/** A name on the left and its figure on the right, on one ruled row. */
const PAIR = "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-line py-2.5";

function Mine({ p, closed }: { p: Extract<PersonalPart, { empty: false }>; closed: ClosedOn }) {
  // A closed day has no day move: the Day column and the industry and basket moves go, and the closes are named as the last close's.
  const open = !closed;
  return (
    <>
      {closed && (
        <p className="mb-4 text-ink-soft">
          Markets were closed on {dayShort(closed.covers)}
          {closed.lastClose ? `: closes are from ${dayShort(closed.lastClose)}, so` : ", so"} there are no day moves.
        </p>
      )}
      {/* One column until the section is about 900px wide, two from there: the reader's stocks, then what was said about them. */}
      <div className="grid grid-cols-1 gap-x-12 gap-y-7 @4xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0">
          {p.alerts.length > 0 ? (
            <ul className="m-0 mb-5 list-none border-t border-ink p-0">
              {p.alerts.map((a, i) => (
                <li key={i} className={`${ROW} flex gap-3`}>
                  <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 flex-none bg-gold" />
                  <span className="min-w-0 font-medium">
                    {a.url ? (
                      <Out href={a.url}>
                        <Txt>{a.text}</Txt>
                      </Out>
                    ) : (
                      <Txt>{a.text}</Txt>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-3 text-ink-soft">No alerts on your saved stocks this edition.</p>
          )}
          {p.stocks.length > 0 && (
            <Scroll min={open ? "min-w-[26rem]" : "min-w-[21rem]"}>
              <table className="ruled [&_td]:align-middle!">
                <thead>
                  <tr>
                    <th>Stock</th>
                    <th className="r">{open ? "Close" : "Last close"}</th>
                    {open && <th className="r">Day</th>}
                    <th className="r">1 month</th>
                    <th className="r">Since added</th>
                  </tr>
                </thead>
                <tbody>
                  {p.stocks.map((s) => (
                    <tr key={s.ticker}>
                      <td>
                        <CompanyName name={s.name} slug={s.slug} className="font-semibold" tall underline />
                      </td>
                      <td className="r">
                        <Num>{inrPrice(s.close)}</Num>
                      </td>
                      {open && (
                        <td className="r">
                          <Pct v={s.dayPct} className="font-semibold" />
                        </td>
                      )}
                      <td className="r">
                        <Pct v={s.monthPct} d={1} className="font-semibold" />
                      </td>
                      <td className="r">
                        <Pct v={s.sincePct} d={1} className="font-semibold" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Scroll>
          )}
          {p.baskets.length > 0 && (
            <div className="mt-5">
              <Head>Your baskets</Head>
              {p.baskets.map((b) => (
                <div key={b.name} className={PAIR}>
                  <span className="flex-[1_1_12em] [overflow-wrap:anywhere]">
                    <b className="font-semibold">{b.name}</b>
                    {open && <Label> day move</Label>}
                  </span>
                  {!open ? null : b.ret != null ? <Pct v={b.ret} className="ml-auto font-semibold" /> : <Label className="ml-auto">not known from stored prices</Label>}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <Head>News on your stocks</Head>
            {p.news.length ? (
              <ul className="m-0 list-none p-0">
                {p.news.map((s) => (
                  <li key={s.url} className={ROW}>
                    <Out href={s.url}>
                      <Txt>{s.headline}</Txt>
                    </Out>{" "}
                    <Label className="whitespace-nowrap">·&nbsp;{s.source}</Label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-2.5 text-ink-soft">No headlines on your saved stocks.</p>
            )}
          </div>
          {p.industries.length > 0 && (
            <div>
              <Head>Your industries</Head>
              {p.industries.map((f) => (
                <div key={f.slug} className={PAIR}>
                  <Link href={`/sector/${f.slug}`} className={`flex-[1_1_12em] [overflow-wrap:anywhere] ${LINK}`}>
                    {industryName(f.slug)}
                  </Link>
                  {!open ? null : f.ret != null ? <Pct v={f.ret} className="ml-auto font-semibold" /> : <Label className="ml-auto">not available</Label>}
                </div>
              ))}
            </div>
          )}
          <div>
            <Head>Coming up for your stocks</Head>
            {p.ahead.length ? (
              <ul className="m-0 list-none p-0">
                {p.ahead.map((a) => (
                  <li key={`${a.day}-${a.label}`} className={`${ROW} flex gap-4`}>
                    <span className="num w-[5.5rem] flex-none whitespace-nowrap font-semibold">{dayShort(a.day)}</span>
                    <span className="min-w-0">
                      <Txt>{a.label}</Txt>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pt-2.5">No results or dividend dates in the next 14 days.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

/** "Your watchlist": the reader's own part on the latest edition; a sign-up card when signed out; a pointer to today's edition on past ones. */
export function YourWatchlist({ personal, closed = null }: { personal: PersonalProp; closed?: ClosedOn }) {
  const sub =
    personal && typeof personal === "object" && !personal.empty
      ? [plural(personal.stocks.length, "saved stock", "saved stocks"), plural(personal.industries.length, "followed industry", "followed industries"), plural(personal.baskets.length, "basket", "baskets")].join(" · ")
      : undefined;
  return (
    <Section id="yours" title="Your watchlist" sub={sub} side={sub ? <Go href="/watchlist">Open your watchlist</Go> : undefined}>
      {personal === "signed-out" ? (
        <div className="max-w-[44rem]">
          <h3 className="font-display text-story font-semibold text-balance">Your stocks, in every edition</h3>
          <p className="mb-4 mt-1.5">
            Save stocks and follow industries, and this section shows each one&apos;s move, the news and filings on it, levels crossed and the
            signal rules of yours that were met, every night at midnight.
          </p>
          <SignupLink from="daily" className="btn btn-solid">
            Sign up free
          </SignupLink>
        </div>
      ) : personal === "archive" ? (
        <p className="max-w-[44rem]">
          Your watchlist is in today&apos;s edition: your saved stocks, followed industries and baskets, as of the latest close.{" "}
          <Link href="/daily" className={`whitespace-nowrap font-semibold ${LINK}`}>
            Read today&apos;s edition
          </Link>
        </p>
      ) : personal === null ? (
        <p>Your watchlist could not be loaded just now. Please try again in a few minutes.</p>
      ) : personal.empty ? (
        <p className="max-w-[44rem]">
          <Txt>{personal.line}</Txt>{" "}
          <Link href="/watchlist" className={`whitespace-nowrap font-semibold ${LINK}`}>
            Your watchlist
          </Link>
        </p>
      ) : (
        <Mine p={personal} closed={closed} />
      )}
    </Section>
  );
}
