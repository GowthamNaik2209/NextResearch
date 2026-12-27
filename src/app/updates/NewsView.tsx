import Link from "next/link";
import { Suspense } from "react";
import { InfoTip } from "@/components/InfoTip";
import { NewsList } from "@/components/NewsList";
import { NEWS_SPARE, NewsSkeleton, NewsSourceLine } from "@/components/NewsFeed";
import { StockLink } from "@/components/stock/StockLink";
import { NewsTime } from "@/components/stock/NewsTime";
import { signedCr } from "@/components/flows/format";
import { toneText } from "@/components/flows/parts";
import { cleanSource, getLatestNews, getNewsForTickers, type NewsResult } from "@/lib/live/news";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLatestFilings, type FilingItem } from "@/lib/live/filings";
import { formatNewsDate } from "@/lib/live/news-date";
import { getStakeMoves, storedCashDays, type CashDay } from "@/lib/flows/query";
import { presentableNews } from "@/lib/news-display";
import { isListedTicker } from "@/lib/news-listed";
import { findSupplierByTicker } from "@/lib/sector-content";
import type { NewsItem } from "@/lib/sector-content/insights";
import type { Tone } from "@/lib/news-tone";
import type { Period } from "@/lib/flows/periods";
import { fmtDay } from "@/lib/format";
import { ToneChips } from "./ToneChips";
import { OPTION, OPTION_OFF } from "./FilterRow";
import { updatesHref } from "./controls";
import { LEAD_LABEL, listNews, pickLead, tagNews, watchTickers, type Lead } from "./news-rules";
import { WatchNote, WatchToggle, type WatchState } from "./WatchNote";

const LIMIT = 30;
// An arrow for links that leave the site, kept as text (the selector stops a phone drawing it as an emoji).
const OUT = "↗\uFE0E";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LINK = "underline decoration-ink/40 underline-offset-[3px] hover:text-accent hover:decoration-accent";
// The lead needs NSE's filings to tell a filed order win or result from a headline that only sounds like
// one. Headlines never wait longer than this for them: past it the lead is simply the newest headline.
const FILINGS_WAIT_MS = 3000;

/**
 * The last week's filings for the companies in view, or none when NSE is slow, refuses or fails: this never
 * rejects. With the filings already in the cache the answer comes at once (no network, no wait) and the
 * timer is cleared; only a cold cache can use the wait, and never more than FILINGS_WAIT_MS of it.
 */
function filingsSoon(sectorSlug?: string): Promise<FilingItem[]> {
  const got = (async (): Promise<FilingItem[]> => {
    try {
      const r = await getLatestFilings({ sectorSlug, limit: Infinity });
      return r.live ? r.items : [];
    } catch {
      return [];
    }
  })();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<FilingItem[]>((resolve) => {
    timer = setTimeout(() => resolve([]), FILINGS_WAIT_MS);
  });
  return Promise.race([got, late]).finally(() => clearTimeout(timer));
}

/**
 * The headlines on the signed-in reader's watchlist companies, whatever their industry. Read per request
 * and never stored: the reader's list only decides WHICH companies' headlines are read, and those come from
 * the same per-company store every other feed uses (keyed by ticker, never by reader). At most WATCH_MAX
 * companies are read, six at a time and within the feed's usual time budget (getNewsForTickers).
 */
async function watchlistNews(): Promise<{ state: WatchState; news: NewsResult | null }> {
  try {
    const user = await getCurrentUser();
    if (!user) return { state: { kind: "signedOut" }, news: null };
    const rows = await prisma.watchlist.findMany({ where: { userId: user.id }, select: { company: { select: { ticker: true } } }, orderBy: { addedAt: "desc" } });
    if (rows.length === 0) return { state: { kind: "empty" }, news: null };
    const tickers = watchTickers(rows.map((r) => r.company.ticker));
    return { state: { kind: "on", saved: rows.length, read: tickers.length }, news: await getNewsForTickers(tickers, LIMIT + NEWS_SPARE) };
  } catch (e) {
    console.error("updates watchlist read failed", e);
    return { state: { kind: "failed" }, news: null };
  }
}

type Props = { sectorSlug?: string; /** The picked industry's name, for the way back from the watchlist. */ sectorName?: string; tone?: Tone; hideMoves: boolean; /** List the reader's watchlist companies' headlines instead of the pick's. */ watch: boolean; period: Period };

/**
 * The News view of /updates: a lead story with the exchange filing behind it (see pickLead), the latest FII and DII
 * cash figures, then the headlines, filtered by tone and with or without the ones that only report a
 * share-price move. Wrapped in <Suspense>, so the page's heading and tabs show while headlines load.
 */
export function NewsView(props: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <div aria-hidden="true" className="flex animate-pulse flex-col gap-3 border-b border-line pb-7">
            <div className="h-3 w-48 max-w-full bg-panel-2" />
            <div className="h-8 w-full max-w-2xl bg-panel-2" />
            <div className="h-8 w-2/3 max-w-xl bg-panel-2" />
          </div>
          <NewsSkeleton rows={6} withHeader />
        </div>
      }
    >
      <NewsViewContent {...props} />
    </Suspense>
  );
}

async function NewsViewContent({ sectorSlug, sectorName, tone, hideMoves, watch, period }: Props) {
  const [fetched, cashDays, filings, mine] = await Promise.all([getLatestNews({ sectorSlug, limit: LIMIT + NEWS_SPARE }), storedCashDays(), filingsSoon(sectorSlug), watch ? watchlistNews() : null]);
  const picked = tagNews(presentableNews(fetched.items, isListedTicker).slice(0, LIMIT));
  // The lead story always belongs to the industry picked at the top, also while the list below is the
  // reader's watchlist: the block above the filter row is the same for every reader of that pick.
  const lead = pickLead(hideMoves ? picked.filter((n) => !n.priceMove) : picked, filings);
  // The list, the tone counts and the price-move count come from one set: the watchlist companies'
  // headlines while Watchlist is on (all of them: the lead is not one of that list), else the pick's
  // without its lead, which is shown once, above.
  const all = mine ? tagNews(presentableNews(mine.news?.items ?? [], isListedTicker).slice(0, LIMIT)) : picked;
  const { items, counts, moves } = listNews(all, { tone, hideMoves, skip: mine ? undefined : lead?.item });
  const live = mine ? (mine.news?.live ?? fetched.live) : fetched.live;
  const stakes = items.length ? await getStakeMoves([...new Set(items.map((n) => n.ticker))]) : undefined;
  const latestCash = cashDays?.at(-1);

  return (
    <div className="flex flex-col gap-6">
      {(lead || latestCash) && (
        <div className="flex flex-wrap gap-x-14 gap-y-7 border-b border-line pb-7">
          {lead && <LeadStory lead={lead} />}
          {latestCash && <MoneyBox day={latestCash} sectorSlug={sectorSlug} period={period} />}
        </div>
      )}
      {all.length === 0 && !mine ? (
        <p className="border-y border-line py-6 text-[15px] text-ink-soft">No recent headlines right now. Check back soon.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-9 gap-y-2">
            <ToneChips
              counts={counts}
              active={tone}
              sector={sectorSlug}
              period={period}
              hideMoves={hideMoves}
              watch={watch}
              info={
                <InfoTip label="How headlines are read and ordered">
                  The tone is read from the headline&rsquo;s words: green looks good for the company, red bad, grey routine or mixed. It is not a buy or sell call, so check the story. The lead story is the newest order win or reported result that the company has also filed with NSE; with none, the newest headline that is more than a share-price move. Watchlist lists the stories on every company you have saved, whatever is picked at the top; the lead story stays with that pick.
                </InfoTip>
              }
            />
            <div className="flex flex-wrap items-center gap-x-1 sm:gap-x-2">
              <WatchToggle on={watch} sector={sectorSlug} tone={tone} hideMoves={hideMoves} period={period} />
              <MovesToggle on={hideMoves} moves={moves} sector={sectorSlug} tone={tone} watch={watch} period={period} />
            </div>
          </div>
          {mine && <WatchNote state={mine.state} selection={sectorName ?? "all industries"} sector={sectorSlug} tone={tone} hideMoves={hideMoves} period={period} />}
          {mine && mine.state.kind !== "on" ? null : items.length === 0 ? (
            <p className="border-y border-line py-6 text-[15px] text-ink-soft">
              {all.length === 0
                ? "No recent headlines on your watchlist companies right now. Check back soon."
                : tone
                  ? "No headlines with that tone in the stories shown. Pick All to see every headline."
                  : mine
                    ? "Every headline on your watchlist companies right now reports a share-price move. Show price-move stories to see them."
                    : "Every other headline right now reports a share-price move. Show price-move stories to see them."}
            </p>
          ) : (
            // With one industry picked, every row would repeat its name; a watchlist spans industries.
            <NewsList items={items} showSector={!!mine || !sectorSlug} stakes={stakes} />
          )}
          <div className="max-w-[51rem] text-[15px] text-ink-soft">
            <p>Tone is a machine reading of the headline, and the tag after the source is its type. A note such as &ldquo;FII +1.0 pp last quarter&rdquo; is the change in institutions&rsquo; holding in the latest quarterly filing, in percentage points.</p>
            <NewsSourceLine live={live} />
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- the lead story

const FILING_NOUN = { orders: "order filing", results: "results filing" } as const;

function LeadStory({ lead }: { lead: Lead<NewsItem, FilingItem> }) {
  const { item, kind, filing } = lead;
  const label = [LEAD_LABEL[kind], kind === "orders" ? null : item.tag, item.sectorName].filter(Boolean).join(" · ");
  return (
    <article className="flex min-w-0 flex-[2_1_30rem] flex-col gap-2.5">
      <p className="eyebrow">
        {label}
        <span className="font-normal text-ink-soft">
          {" · "}
          <NewsTime label={item.date} ts={item.ts} />
        </span>
      </p>
      <h2 className="font-display text-[26px]/[1.14] font-semibold tracking-tight text-balance text-ink sm:text-[34px]/[1.12]">
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
          {item.headline}
        </a>
      </h2>
      {lead.kind !== "latest" && lead.filing.summary && (
        <p className="line-clamp-3 max-w-[42.5rem] text-base text-ink-soft sm:text-[17px]" title={lead.filing.summary}>
          <span className="font-semibold text-ink">
            The company&rsquo;s {FILING_NOUN[lead.kind]} with NSE, <NewsTime label={formatNewsDate(lead.filing.ts)} ts={lead.filing.ts} />:
          </span>{" "}
          {lead.filing.summary}
        </p>
      )}
      <p className="flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-ink pointer-coarse:gap-y-3">
        {findSupplierByTicker(item.ticker) && (
          <StockLink ticker={item.ticker} className={"tap-y font-semibold " + LINK}>
            {item.company}
          </StockLink>
        )}
        <a href={item.url} target="_blank" rel="noopener noreferrer" className={"tap-y " + LINK}>
          {cleanSource(item.source)} {OUT}
        </a>
        {filing && (
          <a href={filing.url} target="_blank" rel="noopener noreferrer" className={"tap-y " + LINK}>
            NSE filing (PDF) {OUT}
          </a>
        )}
        <Link href={`/sector/${item.sectorSlug}`} className={"tap-y font-semibold " + LINK}>
          See all of {item.sectorName}
        </Link>
      </p>
    </article>
  );
}

// ---------------------------------------------------------------- institutional money

/** The latest day's net FII and DII buying in the cash market, with the way to the FII / DII view. */
function MoneyBox({ day, sectorSlug, period }: { day: CashDay; sectorSlug?: string; period: Period }) {
  return (
    <aside aria-label="Institutional money" className="flex min-w-0 flex-[1_1_17.5rem] flex-col gap-2 self-start bg-panel px-5 py-4">
      <p className="text-sm font-semibold text-ink-soft">
        Institutional money, {WEEKDAYS[day.day.getUTCDay()]} {fmtDay(day.day)} · ₹ crore
      </p>
      <dl className="flex flex-wrap gap-x-9 gap-y-2">
        {[
          { label: "Foreign (FII)", value: day.fiiNetCr },
          { label: "Domestic (DII)", value: day.diiNetCr },
        ].map((x) => (
          <div key={x.label}>
            <dt className="text-sm text-ink-soft">{x.label}</dt>
            <dd className={"num text-3xl/[1.25] font-semibold " + toneText(x.value)}>{signedCr(x.value)}</dd>
          </div>
        ))}
      </dl>
      <Link href={updatesHref({ sector: sectorSlug, view: "flows", period })} scroll={false} className={"tap-y mt-1 self-start py-1 text-[15px] font-semibold text-ink " + LINK}>
        See FII / DII
      </Link>
    </aside>
  );
}

// ---------------------------------------------------------------- price-move stories

/** Leaves out (or brings back) the headlines that only report a share-price move. A link, so it works without JavaScript. */
function MovesToggle({ on, moves, sector, tone, watch, period }: { on: boolean; moves: number; sector?: string; tone?: Tone; /** Kept when the option changes. */ watch: boolean; period: Period }) {
  const cls = " min-h-10 px-3.5 text-sm";
  if (!on && moves === 0)
    return (
      <span aria-disabled="true" className={OPTION_OFF + cls}>
        No price-move stories now
      </span>
    );
  return (
    <Link href={updatesHref({ sector, view: "news", tone, hideMoves: !on, watch, period })} scroll={false} aria-current={on ? "true" : undefined} aria-label={on ? "Price-move stories are hidden. Show them." : undefined} className={OPTION + cls}>
      {on ? "Price-move stories hidden" : "Hide price-move stories"}
      <span className={"num font-normal " + (on ? "opacity-80" : "text-ink-soft")}>{moves}</span>
    </Link>
  );
}
