import type { ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/JsonLd";
import { ensureFinancials } from "@/lib/financials/load";
import { listSectors } from "@/lib/sector-content";
import { listCompanyPages } from "@/lib/sector-content/companies";
import { dataAsOf } from "@/lib/sector-content/insights";
import { listJoin } from "@/lib/faq";
import { dailyEnabled } from "@/lib/daily/enabled";
import { BLUME_WEIGHT, IC, MARKET, MIN_YEARS, VOL_FLOOR, Z_MAX } from "@/lib/baskets/projection";
import { ACCOUNT_NEEDS } from "@/lib/landing/account";
import { CONTACT_EMAIL, INSTAGRAM_URL, SITE_URL, shareMeta } from "@/lib/site";

// The trust page: what NextResearch is, how each kind of figure is made, the sources it reads,
// what it is not (advice), and how to report a wrong figure. Every statement here describes what the
// code does today (docs/ARCHITECTURE.md, "Data layers"); when a source, a schedule or a method changes,
// change the matching line here. It names only sources the site already names beside its figures.
// The projection constants are read from the model itself, so the formulas cannot drift from a basket's figures.

// The coverage line reads the company table: rebuilt when the figures change, with a 12-hour backstop.
export const revalidate = 43200;

const PATH = "/about";
const TITLE = "About NextResearch";
const DESCRIPTION =
  "What NextResearch is, how its figures are made, the public sources they come from, why it is research and not investment advice, and how to report a wrong figure.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  ...shareMeta({ title: TITLE, line: "How the numbers are made, and where they come from.", path: PATH }),
};

const SECTIONS = [
  ["about", "What NextResearch is"],
  ["numbers", "How the numbers are made"],
  ["sources", "Sources"],
  ["disclaimer", "Research, not tips"],
  ["corrections", "Corrections"],
  ["contact", "Contact"],
] as const;

/** What is covered today, from the content and the company table; null when the table can't be read (the page still serves). */
async function coverage() {
  try {
    await ensureFinancials();
    const sectors = listSectors().filter((s) => !s.muted);
    const indices = sectors.filter((s) => s.category === "index");
    return { themes: sectors.length - indices.length, indices: indices.map((s) => s.name), companies: listCompanyPages().length, asOf: dataAsOf() };
  } catch (e) {
    console.error("[about] coverage could not be read", e);
    return null;
  }
}

const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

const LINK = "font-medium text-ink underline decoration-1 underline-offset-4 hover:text-accent";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="flex scroll-mt-24 flex-col gap-4 border-t border-ink pt-5">
      <h2 id={`${id}-h`} className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
        {title}
      </h2>
      {children}
    </section>
  );
}

const P = ({ children }: { children: ReactNode }) => <p className="max-w-[68ch] leading-relaxed text-ink">{children}</p>;

/** One ruled row of a list: what it is on the left, how it is made (or what it is used for) on the right. */
function Item({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[13rem_minmax(0,1fr)]">
      <dt className="font-semibold text-ink">{term}</dt>
      <dd className="max-w-[62ch] leading-relaxed text-ink-soft">{children}</dd>
    </div>
  );
}

/** A formula, set apart in the figure face. It wraps on phones, so the whole of it is visible. */
const Formula = ({ children }: { children: ReactNode }) => (
  <span className="num my-2 block border-l-2 border-ink bg-panel px-3.5 py-2.5 text-[13px] leading-loose text-ink">{children}</span>
);

export default async function AboutPage() {
  const c = await coverage();
  const daily = dailyEnabled();
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-page flex-1 px-5 pb-16 pt-8 sm:pt-12">
        <header className="flex max-w-3xl flex-col gap-3">
          <p className="eyebrow">About</p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">{TITLE}</h1>
          <p className="text-lg leading-relaxed text-ink-soft">
            What this site is, how each figure on it is made, where the data comes from, and what to do when a figure looks wrong.
          </p>
        </header>

        <div className="mt-8 grid gap-x-14 gap-y-8 sm:mt-12 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
            <p className="border-b border-ink pb-2 text-[13px] font-semibold text-ink-soft">On this page</p>
            <ul className="flex flex-col">
              {SECTIONS.map(([id, label]) => (
                <li key={id} className="border-b border-line">
                  <a href={`#${id}`} className="flex min-h-10 items-center text-[15px] font-medium text-ink hover:text-accent">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex min-w-0 flex-col gap-12">
            <Section id="about" title="What NextResearch is">
              <P>
                NextResearch is thematic research on India&rsquo;s listed companies. It maps an industry or a government policy as a supply chain,
                step by step, and shows the listed companies that earn at each step, with each company&rsquo;s financials, peers and risks.
              </P>
              <P>
                A screener starts from numbers. NextResearch starts from the industry: which layer of the chain a company sits in, how exposed
                it is, and what its peers in that layer look like. Then it gives you the numbers. You can shortlist companies in a watchlist and
                track a group of them as a basket.
              </P>
              {c && (
                <P>
                  <span className="mk">
                    Today it covers <span className="num font-semibold">{c.themes}</span> industries and policies and{" "}
                    <span className="num font-semibold">{c.companies}</span> NSE-listed companies
                  </span>
                  {c.indices.length > 0 && <>, plus the {listJoin(c.indices)}</>}. Company figures are as of <span className="num">{c.asOf}</span>.
                </P>
              )}
              <P>
                {ACCOUNT_NEEDS}
              </P>
            </Section>

            <Section id="numbers" title="How the numbers are made">
              <P>
                Figures are read from public sources by code, on a schedule, and stored. Pages are drawn from the stored figures, so a
                company&rsquo;s figures are the same on every page.
              </P>
              <dl className="border-t border-line">
                <Item term="Company figures">
                  Price, market cap, P/E, ROCE, ROE and five years of revenue and profit come from public filings and market data, read from
                  Screener.in. They are one snapshot, refreshed after each trading day, and every company shares the snapshot date. A company
                  that could not be read that day keeps its previous snapshot and its own date. Company pages and stock pop-ups show the date.
                  A refresh that fails its checks is held back, and the site stays on the last good snapshot.
                </Item>
                <Item term="Prices and returns">
                  NextResearch keeps five years of daily prices for every covered listed company and benchmark index in its own price store,
                  topped up from Yahoo Finance after the market closes each trading day. Basket performance, backtests and industry returns
                  are worked out from these stored closes.
                </Item>
                <Item term="Basket past performance">
                  A basket is bought once at its target weights and held. Its value on a day is each stock&rsquo;s weight times its price
                  change since the start, added up:
                  <Formula>
                    value(t) = &Sigma; w<sub>i</sub> &times; P<sub>i</sub>(t) &divide; P<sub>i</sub>(0)
                  </Formula>
                  Weights drift with prices, the way a real holding does. Rebalancing (monthly, quarterly or on drift) is optional and counts
                  trades and turnover. Returns are price change only: dividends, taxes and costs are not included. A stock listed during the
                  period is left out of the basket&rsquo;s return, and its row shows its own move since listing.
                </Item>
                <Item term="Live price in a stock pop-up">
                  From Yahoo Finance, about 15 minutes delayed while the market is open. After the close it is the last trade, and the pop-up
                  says when that was. Live figures are labelled live. If a live source cannot be reached, the stored figures show instead.
                </Item>
                <Item term="Supply-chain maps">
                  The steps of each industry or policy, the companies placed at each step, and how directly each one is exposed are written by
                  hand from publicly available information. Industry reports list their primary sources.
                </Item>
                <Item term="Exposure and scenarios">
                  Each listed company is tagged by how it takes part in a step (direct or indirect supplier, operator, owner, enabler or
                  emerging entrant) and how strongly: high, medium or low. A what-if scenario names the steps it touches and how hard, and
                  ranks the companies in them by that severity times their exposure. It is a reading of the chain, not a price forecast.
                </Item>
                <Item term="One-off filter">
                  A company is left out of screens and rule-based baskets when its results show a one-off: a lone loss year between
                  profitable ones, or profit that moved by more rupees than revenue did. You can still add it to your own basket, where it
                  carries a one-off note with the reason.
                </Item>
                <Item term="Trend and P/E in context">
                  Trend is where a stock&rsquo;s past-year return ranks among covered stocks, from 0 to 100:
                  <Formula>Trend = (stocks with a lower return + &frac12; &times; stocks with an equal return) &divide; (stocks ranked &minus; 1) &times; 100</Formula>
                  P/E in context sets today&rsquo;s P/E against the stock&rsquo;s own month-end P/Es since 2022 (its usual range is the middle
                  half) and against the median of covered stocks in its main industry. Both are context, not calls.{" "}
                  <Link href="/baskets/signals" className={LINK}>
                    How the ranking and P/E in context are worked out
                  </Link>
                  .
                </Item>
                <Item term="IPO deep dives">A summary of the offer document and public reporting. Each lists its sources, the offer document first.</Item>
                <Item term="News">
                  Live headlines via Google News, refreshed every 15 minutes and filtered to headlines that are about the company. If the live
                  feed is unavailable, curated headlines show instead, and the page says so.
                </Item>
                <Item term="Filings">The latest material NSE announcements from covered companies: results, order wins, acquisitions and stake changes, dividends and buybacks, credit ratings and management changes.</Item>
                <Item term="FII and DII flows">
                  Daily cash-market flows from NSE&rsquo;s evening figures, with the official confirmed figures from NSDL and SEBI&rsquo;s
                  mutual-fund figures for earlier dates. Sector flows are NSDL&rsquo;s fortnightly figures. Stake changes come from each
                  company&rsquo;s quarterly shareholding filing. Bulk and block deals are NSE&rsquo;s. Each card names its source and dates.
                </Item>
                <Item term="Basket projections">
                  Bear, Base and Bull ranges for 1 and 2 years are a model, not a forecast. The average is what the market prices in for the
                  stock&rsquo;s risk, nudged by its fundamentals:
                  <Formula>
                    Average, 1 year = rf + &beta; &times; ERP &minus; dividend yield + {IC} &times; &sigma; &times; z
                    <br />
                    Average, 2 years = (1 + Average, 1 year) &times; (1 + rf + &beta; &times; ERP &minus; dividend yield) &minus; 1
                  </Formula>
                  Base is the typical outcome, and Bear and Bull are the 10th and 90th percentile at the stock&rsquo;s own volatility over h
                  years (1 or 2):
                  <Formula>
                    Base = (1 + Average) &times; e<sup>&minus;&sigma;&sup2;h &divide; 2</sup> &minus; 1
                    <br />
                    Bear, Bull = (1 + Base) &times; e<sup>&#8723;1.28 &times; &sigma; &times; &radic;h</sup> &minus; 1
                  </Formula>
                  rf is the RBI repo rate, {pct(MARKET.rf)} ({MARKET.rfAsOf}). ERP is India&rsquo;s equity risk premium, {pct(MARKET.erp)}{" "}
                  (Damodaran, {MARKET.erpAsOf}). &beta; is pulled {Math.round((1 - BLUME_WEIGHT) * 100)}% of the way to 1, and &sigma; is the
                  stock&rsquo;s 1-year volatility, never below {Math.round(VOL_FLOOR * 100)}%. z is the stock&rsquo;s growth-and-margin score
                  against every covered company, capped at &plusmn;{Z_MAX}. A stock needs {MIN_YEARS} years of results and {MIN_YEARS} years
                  of trading, and a loss-maker gets the market return only.{" "}
                  <Link href="/baskets/projections" className={LINK}>
                    How basket projections are worked out
                  </Link>
                  .
                </Item>
                <Item term="How the model is checked">
                  The projection model is run on every covered stock as it stood one and two years ago, and its ranges are set against what
                  happened: how many outcomes landed between Bear and Bull, whether a higher Base went with a higher return, and how far the
                  typical stock ended from Base. The results, misses included, are on the{" "}
                  <Link href="/baskets/projections" className={LINK}>
                    projections method page
                  </Link>
                  .
                </Item>
                <Item term="Strategy tester">
                  Rules are tested on the stored daily prices of NSE-listed stocks (open, high, low, close and volume, from Yahoo Finance).{" "}
                  <Link href="/signals/indicators" className={LINK}>
                    The indicators guide
                  </Link>{" "}
                  says what each indicator measures, how it is worked out and where it misleads.
                </Item>
                {daily && (
                  <Item term="NextResearch Daily">
                    One edition a day on the previous day in Indian markets, built in the evening and published at midnight IST from the price
                    store, NSE announcements, NSE flow data, Yahoo Finance for global markets and the day&rsquo;s news. Sizes compare a filing with
                    the company&rsquo;s latest full-year revenue, profit or market value. An edition has a permanent page that does not change once
                    published.
                  </Item>
                )}
                <Item term="NextResearch Intel Beta">
                  An AI assistant, in testing. Every figure in an answer comes from the site&rsquo;s own data, with the table behind it. It may
                  explain market terms in general words. It does not give advice.
                </Item>
              </dl>
            </Section>

            <Section id="sources" title="Sources">
              <P>These are the outside sources behind the figures.</P>
              <dl className="border-t border-line">
                <Item term="Screener.in">Company ratios, growth, shareholding and annual results, from public filings.</Item>
                <Item term="Yahoo Finance">Prices and price history for stocks and indices, and global markets in the Daily.</Item>
                <Item term="NSE">Company announcements, the evening FII and DII cash figures, participant open interest in index futures, and bulk and block deals.</Item>
                <Item term="NSDL">Confirmed foreign portfolio (FPI) figures, and fortnightly FPI flows by sector.</Item>
                <Item term="SEBI">Mutual-fund equity figures, used for domestic flows on earlier dates.</Item>
                <Item term="Google News">Headlines for companies and industries.</Item>
                <Item term="Offer documents">The draft and final prospectus of each IPO covered.</Item>
                <Item term="RBI">The policy repo rate, used as the risk-free rate in basket projections.</Item>
              </dl>
            </Section>

            <Section id="disclaimer" title="Research, not tips">
              <P>
                <span className="mk">NextResearch is not registered with SEBI as a research analyst or investment adviser.</span> It plans to apply for registration soon.
              </P>
              <P>
                Everything here is for information and research only. Nothing on this site is investment advice, a recommendation or an offer to
                buy or sell any security. Projections are model outputs from market pricing, past prices and reported financials, not forecasts.
                Backtests and rules describe what prices did. They are not buy or sell calls.
              </P>
              <P>
                Data is compiled from public sources and may be incomplete or out of date. Investments in securities are subject to market risk.
                Do your own research or consult a registered investment adviser before making decisions.
              </P>
            </Section>

            <Section id="corrections" title="Corrections">
              <P>
                If a figure looks wrong, write to{" "}
                <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Correction")}`} className={LINK + " [overflow-wrap:anywhere]"}>
                  {CONTACT_EMAIL}
                </a>
                . Say which page it is on, which figure, and what you believe is right. A link to the filing or source that shows the right figure
                helps most.
              </P>
              <P>
                Most figures are read from the sources above by code, so a wrong figure usually means the source has it wrong or the site read it
                wrongly. Both are worth reporting.
              </P>
            </Section>

            <Section id="contact" title="Contact">
              <P>
                Write to{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className={LINK + " [overflow-wrap:anywhere]"}>
                  {CONTACT_EMAIL}
                </a>{" "}
                for questions, corrections or anything else about the site. NextResearch is also on{" "}
                <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
                  Instagram
                </a>
                .
              </P>
            </Section>
          </div>
        </div>
        <JsonLd
          graph={[
            { ...webPageLd({ type: "AboutPage", path: PATH, name: TITLE, description: DESCRIPTION }), about: { "@id": `${SITE_URL}/#org` } },
            breadcrumbLd([[TITLE, PATH]]),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
