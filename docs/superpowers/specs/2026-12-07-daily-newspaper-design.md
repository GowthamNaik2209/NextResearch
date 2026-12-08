# NextResearch Daily: a newspaper of the previous day, out at 12:00 am IST

Approved mock-up: [docs/superpowers/mockups/daily-2026-12-08.html](../mockups/daily-2026-12-08.html)
(built from real data for Mon 7 Dec 2026; the watchlist, follows and basket in it are samples). The
mock-up is the reference for layout and look; this document is the reference for rules and data.

## Intent

A daily edition for savvy investors that gives them a reason to come back every morning. It covers
**only the previous IST calendar day**: the market close, every material headline and filing on
covered companies, platform data (industry moves, flows, 52-week highs, volume), and, for signed-in
users, their own watchlist, followed industries, baskets and signal rules. It is a section of the
site ("Daily" in the top row on desktop, in the menu on phones), and the 8 am email becomes its
teaser.

Success: signed-in users open the edition most mornings, the email's click-through to the edition
rises, and editions are indexed (one permanent page per day).

## Goals, non-goals, anti-goals

Goals
- One edition per calendar day, live at **12:00:00 am IST sharp**, built entirely before midnight.
- Pro-investor depth that ET and Moneycontrol morning pages carry, plus what only NextResearch can
  do: size every order and deal against the company's own figures.
- A personal section that makes the edition worth signing up for.
- Clean rendering on every width, held by an automated test (Formatting rules below).

Non-goals (v1)
- "Who else gets paid" (value-chain suppliers under a big order), promoter and insider trades and
  pledges, and a policy desk (government releases, SEBI and RBI circulars). These are v2.
- AI-written summaries. v1 shows the publisher's headline linked out (as /updates does) and writes
  its own lines only from platform data with fixed templates.
- Live or intraday updates. An edition is frozen once published.

Anti-goals (a failure even if it works)
- An edition that appears before 12:00 am, or late, or holds anything dated after the day it covers.
  The only items from outside the covered day are the previous day's late arrivals (after its last
  build), in their own labelled block (see "Late arrivals").
- Advice: no "stocks to buy", broker targets or rating changes, IPO grey-market premiums, or F&O
  support/resistance levels. The news filters in `src/lib/live/news.ts` (`NOISE_TITLE` etc.) apply.
- Figures that disagree with the rest of the site: company figures come only from the company table
  (one snapshot), prices from the price store.
- Made-up values: a size the filing does not state is shown as "not stated", never estimated.
- Text cut off, sideways scrolling, or a section that renders "NaN"/"undefined".

## Approaches considered

1. **Prebuilt edition snapshot (chosen; the owner's requirement that all work is done before
   midnight).** Evening jobs gather the day's data; one build at 11:15 pm writes the edition (the
   market part, the same for everyone) to the database; the page shows it from 12:00 am. The
   personal section is worked out at read time from stored data only.
2. Live page filtered to yesterday. No storage, but it cannot promise a fixed time, depends on
   upstreams at read time, gives no stable archive, and the current news feed only samples the
   biggest companies per industry.
3. Every user's full edition prebuilt at night. Scales with users for little gain: the personal part
   is a few small database reads.

## Timing

Edition dates: the edition dated D+1 covers day D (IST calendar day, 00:00 to 23:59 IST).

| IST | What | Exists today? |
|---|---|---|
| 7:30 pm | Price store top-up | yes |
| 8:00 pm | Industry and policy basket returns | yes |
| 8:30 pm | Signal rules checked (SignalEvent rows) | yes |
| 6:00, 8:00, 10:00, 11:05 pm | **News sweep**: headlines for every covered company stored | new |
| 4:00 to 11:00 pm | FII/DII flows (last run 11:00 pm) | yes |
| 11:15 pm | **Edition build** (retry 11:40 pm, which fills any section still missing) | new |
| 12:00:00 am | Edition becomes visible | new |
| 7:30 am | Email teaser built, adds the overnight US close | change |
| 8:00 am | Email sent (Mon to Fri, as today) | yes |

- Vercel crons are UTC: 11:15 pm IST is `45 17 * * *`, 11:40 pm is `10 18 * * *`. The edition jobs
  run every day, including weekends (today's crons run Mon to Fri).
- **Visibility is gated by time, not by when the job finishes.** Each edition row stores
  `publishAt` (12:00:00 am IST on its edition date). The page shows the newest edition whose
  `publishAt` has passed. A cron that runs early can never publish early; one that runs late only
  matters if it runs after midnight, in which case the previous edition stays up and an ops alert
  fires. The builder picks the caching that flips at exactly 12:00:00 am (dynamic read of one row,
  or revalidation timed to midnight).
- Frozen at publish: the 11:40 pm retry is the last write. Anything still missing then shows "not
  published by NSE at press time" (for example late FII/DII figures).
- Days with no market (weekends, NSE holidays): the edition still publishes, with news, filings and
  the week ahead, and a line "Markets were closed on <day>". Market sections are hidden, not empty.
  So the Sunday and Monday editions (covering Saturday and Sunday) are news-and-filings editions.
  *(Builder-check call)* On those editions the lead story is the top-ranked story (Top stories rules),
  the stats row becomes one line "Markets closed on <day>; last close <date>: Nifty <x>, Sensex <y>"
  linking to that close's edition, and "In 30 seconds" drops its market and flows lines and uses the
  next stories instead.
- Closed-day editions also carry an **industry spotlight** (owner's decision, see "Closed-day
  spotlight" below), placed right after page one.
- *(Builder-check call)* If an edition is not built by 11:55 pm, the owner gets an email through the
  existing Resend mailer (the NextResearch owner address) and the run is logged on the ops
  dashboard; the previous edition stays up.

## What the edition holds (in page order)

Every source is read on its own; a failed one hides its section (or prints its "nothing today" line)
and the edition still publishes, as `src/lib/brief/market.ts` does today.

| Section | Content | Source and rule |
|---|---|---|
| Masthead | Date, "Covers <day>", "Out at 12:00 am IST", previous edition, all editions, one i button | edition row |
| Global strip | Brent, USD/INR, gold, US 10-year, S&P 500, Nasdaq, FTSE 100, RBI repo | Yahoo daily bars at build time; US rows show the **last completed session** with its day ("Fri"); repo from `MARKET.rf`. Caption says when each was read. |
| In 30 seconds | Five lines: market, biggest after-the-bell item, highs/lows, flows, then the reader's top watchlist alert (signed in) or the biggest result (signed out) | built from the sections below with fixed templates |
| Lead story | Headline + dek on the day's market, Nifty 1-month chart, six stats: Nifty, Sensex, India VIX, breadth, FII, DII (each with day change; flows with month so far) | price store, bhavcopy breadth (exists), stored flows; **VIX from NSE's daily index close file**, not Yahoo (Yahoo's bar was stale on 7 Dec) |
| Top stories | About 7 stories, each linking out to the publisher and into the company page or industry map | ranked by the builder from: filing materiality (sized ≥10% of revenue, results, deals), company market cap, number of outlets carrying it, the stock's move; at most one per company and two per industry; advice filters applied |
| After the bell | Filings made after 3:30 pm, newest first, each with time, company, one line, and its size | NSE announcements; sizes below |
| Your watchlist (signed in) | Alerts (52-week high/low, level crossed since added, signal rules met, filings on saved stocks, after-the-bell flagged); each saved stock's close, day, 1 month, since added; news on saved stocks; a saved stock that moved 3% or more with no news or filing says so; followed industries' moves; each basket's day move; saved stocks' dates in the next 14 days | price store, `SignalEvent` for day D, stored headlines, the edition's filings, `IndustryFollow`, baskets, calendar below |
| Your watchlist (signed out) | Sign-up card | none |
| Results | Each covered company that filed results on day D: latest quarter revenue, operating margin, net profit, each vs the same quarter a year earlier, and the stock's move and volume multiple. NSE clarification requests listed separately with the line that these are usually format gaps. Off-season, the section says how many reported. | NSE filings (results type; resubmissions and clarifications are not "reported"); quarterly figures from Screener's quarterly table (a new parser beside `screener-company.ts`); if Screener has not updated by 11:40 pm: "figures not yet available" |
| Highs, lows and volume | Count of 52-week highs and lows among covered companies, grouped by industry; volume spikes; biggest gains and falls | price store. High: close above the highest high of the previous 250 sessions, needs 200 or more bars. Spike: volume at least 3× the average of the previous 20 sessions (needs 15). Spikes caused only by same-day round-trip bulk deals are marked ↻ |
| Industries | Diverging bar chart of every industry and policy basket's 1-day move (followed ones first, marked "Following"; ones with news in bold), then a block per industry with news or material filings: one line from data, headlines, filings, link to its map; a closing line counting quiet industries | `BasketReturn` 1D; company home industry (`primarySector`) |
| Filings desk | Every material filing of day D (repeats removed), with type chips and counts, time, and size | NSE announcements, `classify.ts` types, "other" excluded |
| Money flows | FII and DII cash (day and month so far), FII index-futures long share, bulk and block deals with round trips netted out | stored flows and deals |
| Week ahead | Next 7 days: IPO listings, market-wide dates (`key-dates.ts`), and covered companies' results dates, ex-dividend and record dates; says so when no covered company has results | IPO content; **NSE corporate actions and board meetings feeds** (Yahoo's calendar found 1 date across 935 companies) |
| Footer | Sources, build and publish times, "For information only, not investment advice" | |

### Closed-day spotlight (owner's decision)

Every edition covering a weekend day or an NSE holiday features one industry or policy module from
the platform, rotating, with figures as on the covered date (the last close on or before it).
- Rotation: the live (not muted) industry and policy modules, indices left out, in a fixed order
  (by slug); each closed-day edition takes the next one after the previous closed-day edition's
  spotlight, wrapping round. A module with no 1M basket return is skipped. A new module joins the
  rotation in its slug position. The chosen slug is stored in the edition's data.
- Contents *(my proposal, all existing data)*: its basket's return over 1W, 1M, 3M, 1Y and 3Y
  against the Nifty 50 (`BasketReturn`); its five largest covered companies by market value with
  each one's 1-month move and FY26 revenue growth (company table, the site's one snapshot); its
  52-week highs over the past week; the past week's headlines and material filings on its
  companies (stored headlines and filings); links to its map and Pro table.
- Heading: "Spotlight: <module name>", with "Figures as of <last close>" under it.
- It sits after page one; the In 30 seconds box gets one spotlight line.
- The Sunday Industry Week email lives outside the app (local content work), so the rotation does not
  check it; a Sunday spotlight may match that week's email industry.

### Late arrivals (owner's decision)

Filings made after the 11:40 pm build and headlines published after the 11:05 pm sweep, up to
11:59 pm on the covered day, are carried into the **next** edition. They open its After the bell
section as a block headed "Filed late on <day>, after the last edition was built", newest first,
sized and cleaned up like any other filing. Rules:
- An item appears in exactly one edition: anything already in an edition is never repeated.
- Late items count in the next edition's Filings desk under the late block only, not in its day's
  totals; a late results filing goes into the next edition's Results with a "filed late on <day>" tag.
- Late items reach the personal section (watchlist alerts) of the next edition too.
- This needs stored filings (below): the 11:40 pm build records what it saw, and the next evening's
  first run reads NSE for the previous day again to find what came after.

### Sizing rules (filings)

- Value read from the NSE summary: "Rs"/"INR"/"₹" with crore, lakh or million, converted to ₹ crore.
  No match or more than one conflicting match: "not stated".
- Order or contract: % of the latest full-year revenue (`FinancialSnapshot`, the site's one snapshot).
- Buyback: price vs the day's close (premium %) and total size as % of market value.
- Capex: share of the latest full-year net profit, only when that profit is positive.
- Acquisitions with no stated value: say "value not stated"; a promoter counterparty is flagged as a
  related-party deal.

### Clean-up rules (data)

- Filings: one entry per company, type and story on a day (Fortis filed the same acquisition four
  times on 7 Dec).
- Bulk and block deals: the same client buying and selling the same stock on the same day is a round
  trip and is not a stake change.
- News: only headlines timestamped within day D in IST; the existing advice and noise filters apply.
- Home industry: the company's primary industry, as everywhere on the site.

## News sweep (new)

Today's feed (`getLatestNews`) samples about five companies per industry, so on 7 Dec its 86 headlines
came from only 7 industries. The edition needs every covered company (935 traded on 7 Dec). New:
a stored-headline table filled by four evening runs, each working through all covered companies in
leased chunks (as `PriceRun` does), so no single function runs past its time limit; a headline is
stored once (by URL) with its timestamp, ticker and home industry. Kept for 14 days. /updates may
later read from it; that is not part of this build.

## Data model (needs the owner's OK before the migration: the database is shared with production)

- `DailyEdition`: covers day (key), edition date, `publishAt`, `builtAt`, status, market data (JSON,
  plain data like `MorningBrief.data`), and the run's notes (which sources were missing).
- `StoredHeadline`: URL (unique), ticker, home industry, headline, source, published time, fetched time,
  and the edition it appeared in (null until used).
- `StoredFiling`: NSE's own id or the filing URL (unique), ticker, type, subject, summary, filing time,
  parsed value (₹ cr, nullable), and the edition it appeared in. Lets late filings be found and keeps
  any filing from appearing twice. Kept for 14 days, like headlines.
- The personal section has no table: it is read per request from stored data.

## Pages, navigation and SEO

- `/daily` shows the latest published edition; `/daily/<edition date>` is each edition's permanent
  page (canonical); `/daily/editions` lists them. A date with no edition returns 404; an edition
  date in the future returns 404 until its `publishAt`.
- The market part is the same for everyone and can be cached; the personal section is rendered per
  user and must never end up in a shared cache or in what search engines see.
- *(Builder-check call)* The personal section shows only on the latest edition (`/daily` and its own
  date page). Past editions are the public edition alone, with a line linking to today's edition for
  "your watchlist". So `StoredHeadline` can keep its 14-day limit.
- "Daily" joins `SECTIONS` in `NavPill.tsx` (so the mobile menu gets it too), between Updates and How
  it works, keyboard shortcut D. On narrower desktop widths the pill must still fit (check 1024 px).
- SOP Gate 6b: title, description, canonical, `shareMeta`, one `<h1>` ("NextResearch Daily"),
  structured data (`CollectionPage`/`NewsArticle`-type nodes for each edition, `itemListLd` for the
  editions list), sitemap entries for every edition and for `/daily`, an llms.txt line. Editions are
  indexable; nothing personal is in the server HTML for signed-out visitors.
- Help: one i button in the masthead (house rule: one per section, never per row).

## The 8 am email becomes a teaser

Built at 7:30 am from that morning's edition: the subject is the edition's lead headline plus its
top after-the-bell item; the body has the market line, a line for the overnight US close (the one
thing the midnight edition cannot hold), "Your watchlist: N alerts, N headlines", and a "Read
today's edition" button to `/daily/<date>`. Recipients, opt-out, `BriefSend` and unsubscribe stay as
they are; the send stays Mon to Fri at 8 am (the Sunday Industry Week email keeps its slot).

*(Builder-check call)* Each email teases that morning's edition. When that edition covers a day with
no market (Monday's covers Sunday; a morning after an NSE holiday), the email's market line is the
last close ("Friday's close: Nifty <x>") with a link to that close's edition, and the subject comes
from the morning edition's lead story. So Friday's close reaches readers in Monday's email, as the
brief does today. `MorningBrief` and `BriefSend` are re-keyed to the send day (one email per
morning), not to the close.

## Formatting rules (the build must meet these; the rendering test enforces them)

Type: six sizes only (phone / desktop ≥1024 px): masthead 40/56, lead headline 28/40, section
heading 22/28, story headline 17/18, body 15/16, labels 13. 12 px only for chart axis labels. Space
Grotesk for headings, Plex Sans for text, Plex Mono with tabular figures for every number. Colours
are the site's tokens in both themes; buttons and chips carry accent borders.

Numbers: Indian grouping; money in ₹ cr; daily moves 2 decimals, longer periods 1; always signed
(+ or the true minus sign "−"), never colour alone; a number and its unit never split; numbers
right-aligned in tables; times as "9:07 pm" on one line.

Text: no truncation with "…" anywhere; headlines wrap in full, at most 3 lines (the build shortens
longer ones); industry names use a maintained short-name list; lines at most ~70 characters; long
strings wrap (`overflow-wrap: anywhere`).

Layout: one column below 640 px; two columns 640 to 1023 px where the mock-up shows them (the
watchlist stays one column below 1024 px); from 1024 px page one is 2:1 with column rules, at the
site's page width. The stats grid is 3×2 at every width above phones and 2×3 on phones. Only the
section chip row scrolls sideways. Tables have at most 4 columns on phones; wider ones stack as cards.

Charts: drawn at the real pixel size; labels never on marks; fewer ticks below 520 px; both themes.

Empty states: every section has a "nothing today" line; empty market sections are hidden; the
watchlist section always shows.

**Rendering test** (part of the release checks): opens the edition at 360, 375, 768, 1024 and 1280 px
in light and dark, and fails on any sideways page scroll, any element whose content is wider than
its box, any text under 12 px, overlapping chart labels, or "NaN"/"undefined" in the page. It saves a
screenshot per width and theme for the neutral review. It runs against a fixture edition (7 Dec 2026's
data, saved from the mock-up's sources) and against the latest real edition. The checks used on the
mock-up are the starting point.

## Release

SOP Gate 7: types, lint, tests, the rendering test, production build, then a neutral review on phone,
tablet and desktop in both themes, a regression pass, then `staging`. Crons run on production only,
so staging is tested by calling the news-sweep and build routes by hand (with `CRON_SECRET`) and by
checking the midnight flip with a `publishAt` set a few minutes ahead. `main` only on the owner's
word via a merged PR. The new jobs go into the ops dashboard's `tracked.json` with their start date.

## Left to the builder

- Top-stories ranking weights, within the principles above.
- How the page flips at exactly midnight (dynamic read or timed revalidation).
- Chunk size and leasing for the news sweep; headline retention mechanics.
- The rendering test's tool (a headless browser added as a dev dependency) and where its fixture lives.
- Template wording for the lead headline, dek and "In 30 seconds" lines, kept to the house style
  (plain words, covered companies, no advice).
