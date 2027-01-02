# Architecture

A map of how NextResearch fits together, so you can change it without surprises. For setup and
commands see the [README](../README.md); for step-by-step recipes (adding a sector, building a
3D model, the QA and release routine, and lessons learned) see the [Playbook](PLAYBOOK.md).

## The big picture

```
 authored content (git)                    live data (fetched server-side, cached)
 ───────────────────────                   ─────────────────────────────────────────
 sector-content/sectors/*.ts  ──┐          Yahoo Finance (yahoo-finance2)  quote, price history
   zones, suppliers (tickers),  │          Screener.in (HTML parse)        ratios, growth,
   3D scene                     │                                          shareholding, P&L,
 prisma/seed-source/            │                                          industry medians
   news.json (fallback news)    │          Google News RSS                 latest headlines
                                │                         │
                                │                         │
 Postgres company table ────────┤  (src/lib/financials/: │
   figures per ticker, written  │   cached loader fills   │
   by refresh-financials.ts     │   every supplier.f)     │
                                ▼                         ▼
                  src/lib/sector-content/*        src/lib/live/*  ──►  /api/stock/[ticker][/chart]
                  (typed facade + derived         (cache, parsers)            │
                   numbers: stats, insights)                                  ▼
                                │                                    components/stock/*
                                └────────────► pages & components ◄──────────┘
```

Two rules shape most decisions:

1. **Live when possible, stored figures when not.** Every live source can fail (rate limits, markup
   changes, outages). The UI always renders from the company table's figures first and overlays live data
   on top (`components/stock/merge.ts`), labelling what is live vs cached. Never make a screen
   depend on a live fetch succeeding.
2. **Server fetches third parties, the browser never does.** The browser only talks to our own
   `/api/stock/*` routes. Those routes only serve tickers present in our sector content
   (`findSupplierByTicker` is the allowlist), so they are not an open proxy.

## Data layers

### Authored sector content - `src/lib/sector-content/`

- **One module per sector:** `sectors/<slug>.ts` (zones, suppliers, views, deep dive, the
  `build` hook) + `models/<slug>.ts` (geometry, `ANCHORS`/`VIEWS`). Policies keep their content in
  `policies/<slug>.ts` and `sectors/<slug>.ts` just binds it. `sectors/shared.ts` holds `co()`,
  `ASOF`, `SRC`. The industry modules type-check by inference (no `@ts-nocheck`); `SectorDef` is
  the shape and `validate:content` the guard for the graph.
- `products.ts` - the registry: imports every sector module in site order (also the tie-break
  for a company's home sector) plus the curated `NEWS` for the extract script.
- `core.ts` - types (`SectorDef`, `SectorZone`, `SectorSupplier`, `SupplierFinancials`) and pure
  helpers (link weights, labels, `tickerForSupplier`, `resolveSupplierKey`, `parseCrore`). **Client
  components import from here** (or `import type`), never from `index.ts`.
- `index.ts` - re-exports `core.ts` and adds the registry lookups (`getSector`, `listSectors`,
  `findSupplierByTicker`, `primaryLink`). It pulls in every sector, so it is for server code,
  scripts and tests.
- `sectors/load.ts` - the browser's loader: `loadSector(slug)` is one dynamic import per sector,
  so `/sector/<slug>/explore` downloads only its own sector (SectorExplorer reads it with
  `use()`). Its slug list must match `products.ts` (validate:content + `sector-load.test.ts`).
  A company in several sectors has one supplier record *per sector*; `findSupplierByTicker` (and
  `companies.ts` `primaryAppearance`) pick the record from its **strongest link** (`linkWeight`:
  high > medium > low, enablers/indirect lower), so the pop-up and company page describe it alike.
- **Financials live in one place per ticker: the company table in the database** (see "Company
  figures" below), never in the content files. Supplier rows say only `f: co("TICKER", "optional
  sector note")`; the loader fills that object with the ticker's figures and joins the company note
  with the sector note. A ticker the content names but the table lacks fails loudly (add it with
  `refresh-financials.ts --add`). Each company's `asOf` is the date of its latest snapshot, shown
  on company pages and the pop-up. `Company.screenOut` keeps a company whose latest year is
  dominated by a one-off (SPARC's FY26 voucher sale) out of the idea screens.
- **Zones carry `layer`** (index into `layerNames`): picking the zone peels the 3D model to the
  layer where that part is visible. Views may carry `layer` too ("Underground" -> Land & Capital).
  `validate:content` requires a valid `layer` on every zone of a live sector.
- `exposure.ts` - cross-sector footprint (same ticker joined across sectors; also returned by `/api/stock/[ticker]` as `footprint`). `scenarios.ts` - authored "what if" shocks per sector (zone severity + headwind/tailwind) and the ranking of exposed companies; the explorer lights the zones via `controller.setImpact`. Zone ids are checked by `validate:content`.
- `landing/hero.ts` - the home hero's three maps and the line under each (tablets and up; phones skip
  them). Their pictures (`components/landing/hero-map-*.jpg`) are retaken by
  `scripts/capture-hero-maps.mjs`; its "What you can do here" pictures by `scripts/landing-pictures.mjs`; the industry pages' map pictures (`app/sector/[slug]/maps/`) by
  `scripts/capture-sector-maps.mjs`. `landing/account.ts` - the one sentence on what a free account
  is for, shared by the About page and the home page's questions.
- `stats.ts` - landing numbers and the search index; `insights.ts` - per-sector medians, the
  rule-based "idea" screens, and the news feed; `docs.ts` - the curated reading list;
  `companies.ts` - company pages and `sectorCompanies()` (one card per *ticker* on a sector page).
- **One supplier record per company per sector**, linked from every zone it plays in (each link
  has its own `exposureType`/`exposureStrength`); validate:content fails a second record. A key
  retired by merging duplicates goes in the sector's `keyAliases` (old -> new), so old
  `?company=<key>` deep links still open the company (`resolveSupplierKey`). Aerospace's seven
  doubled companies and Energy's BHEL were merged this way in Oct 2026.
- **Centrality.** `CompanyMetrics.centrality` (0-1) is how central a sector is to a company (its
  strongest exposure there; enablers such as lenders are discounted). Sector revenue totals skip
  companies below `CORE_CENTRALITY`, and sector news feeds lead with core players - otherwise
  HDFC Bank/SBI dominate Real Estate's revenue and headlines.
- `SupplierFinancials` (`supplier.f`) holds the company table's figures (5-year revenue, KPIs,
  price CAGR, 52-week range). They are an *as of* snapshot (`dataAsOf()`) - the fallback under
  the live data.

### Upcoming IPOs - `src/lib/ipo-content/`

- One authored `IpoReport` per IPO (`<slug>.ts`, shape and field rules in `types.ts`): the DRHP/RHP
  summarised - issue split and timeline, business mix, restated financials, KPIs, use of
  proceeds, shareholding, peers, strengths/risks, sources (offer document first).
- `index.ts` registers them (`IPOS`), sorts by stage (open > upcoming > approved > filed) and
  builds the serializable `IpoDeck`; a peer whose NSE ticker we cover gets its supplier record,
  so the peer row opens the stock pop-up. `validate.ts` holds the shape rules
  (`npx tsx scripts/check-ipo.ts [slug]`, also run by `ipo-content.test.ts`).
- Shown by `components/ipo/*` (cards, `IpoSlides` - ten slides, `IpoDeckView`) inside the shared
  pop-up shell `components/research/Presentation.tsx`, which the sector decks use too. They
  appear under the IPOs tab of the Analysis block (the home page and `/docs`), on `/ipos`, and in
  search.

### Live data - `src/lib/live/`

| File | Source | Used for | Cache |
| --- | --- | --- | --- |
| `yahoo.ts` | Yahoo Finance via `yahoo-finance2` | quote (~15 min delayed on NSE), price history, fallback fundamentals | 1 min quote, 5-60 min charts |
| `freshness.ts` | - | `isFreshQuote`: a quote older than `MAX_QUOTE_AGE_DAYS` (6) is rejected, here and in the client | - |
| `screener-company.ts` + `screener-ratios.ts` | Screener.in HTML | ratios, growth, shareholding, annual P&L, **industry median** (peers table footer) | 6 h |
| `news.ts` | Google News RSS | latest headlines per company, the platform/sector feed and watchlist news; curated seed headlines are the fallback | 15 min (Next data cache + in-process) |
| `cache.ts` | - | in-memory TTL cache with in-flight de-duplication; failed (null) loads are only remembered ~1 min | - |

**Yahoo symbols.** Plain `<T>.NS` can answer with a *frozen* price (REITs moved to NSE's RR
series in 2024; SME stocks trade in the SM series). Quotes therefore try `.NS`, `-RR.NS`,
`-SM.NS`, then `.BO` and accept the first *fresh* one; charts try `.NS`, `-SM.NS`, `.BO`. A few
tickers need an alias (e.g. KRONECOMM -> ADCINDIA.BO). Every call has a timeout, and the cache
never shares an in-flight load older than 30 s (a hung call once stalled a route for 100 s+).

**Screener basis.** Companies without consolidated accounts (Abbott India, Netweb) have an
*empty template* consolidated page; `isUsablePage` detects it and the standalone page is used,
labelled as such. Empty growth rows/tables are dropped; an industry median of 0 means "n/a".
REITs (`isReit`): P/E, ROE and dividend yield are shown as "n/m" with an explanation.

News headlines are filtered to ones that are actually *about* the company (`isAbout`) and exclude
price-prediction pages, "stocks to watch/buy" tip lists, quote/profile pages, multi-company
round-ups, target-price and auto-generated P/E blurbs, and entertainment that shares a name
(Netflix's "Lupin"). When adding companies, extend the matcher's word lists in `news.ts`:
`GENERIC` (words that don't identify a company: "pharma", "realty"), `GROUP` (family names
several listed companies share: "aarti", "finolex"), `ALIASES` (short names headlines use:
"Sun Pharma", "Lodha"), `OTHER_COMPANIES` (uncovered look-alikes: "SBI Life"), `WORD_TICKERS`
(tickers that are ordinary words: EMBASSY) and `NOT_ABOUT` (TMPV vs Tata Motors CV) - each with a
test in `news.test.ts`. Feeds keep one copy per story (`sameStory`: same company within ~36 h,
both earnings headlines or mostly the same words). Relative ages ("3h ago") are computed on the
client from `ts`, because the server responses are cached. Aggregated feeds query each sector's
core players first (`feedCompanies`, bounded upstream requests); `<NewsFeed>` streams them behind
a Suspense skeleton so pages never wait on the news fetch.

Screener has no public API: we parse its HTML (one page + the peers table per company,
cached). It rate-limits bursts and the markup can change - the parsers are covered by tests
against saved fixtures in `lib/live/__fixtures__/`. If Screener is unreachable the Fundamentals
tab falls back to Yahoo's partial data and says so; if both fail it shows the stored figures.

### Company figures - `src/lib/financials/` (Postgres)

Every listed company's price, market cap, ratios, 52-week range, price CAGR and FY22-FY26
revenue/profit live **only** in the database: `Company` (`tracked`, `financialsNote`, `screenOut`,
Trendlyne ids), its `KpiSnapshot`s (one per refresh day) and its `FinancialSnapshot` years.
**Owner rule: every company's figures are identical everywhere and share ONE snapshot date.**

- `query.ts` - the one query: tracked companies, FY rows, and per company its latest snapshot dated
  **on or before the published date** (the latest `PUBLISHED` `FinancialsRun`; with none, the day
  before the first run; with no runs at all, the latest). `rows.ts` converts rows <->
  `SupplierFinancials`; `trading-day.ts` holds the pure date rules (tested).
- `load.ts` (server) - `ensureFinancials()` reads that published table through `unstable_cache`
  (tag `financials`, shared by all instances, kept until the figures change) and installs it. Every
  call also reads the table's *marker* (`marker.ts`, a hash of what the query reads) under the same
  tag: that links a cached page to the figures even on a server that already holds them, and makes a
  server holding the last ones load again at once. See "When cached pages are rebuilt" below. A ticker the content names but the table lacks stays blank and is logged (and fails
  `financials.test.ts`), rather than taking pages down. **Every page, route handler, OG image and
  the sitemap awaits it first**, including `generateMetadata` / `generateStaticParams` that read
  sectors. Inside the Next server, `listSectors()`, `getSector()` and `findSupplierByTicker()`
  throw if nothing is installed, so a missed call fails the build instead of rendering blanks.
- `store.ts` (server and browser) - the installed table; fills every `co()` placeholder in place
  and bumps a version so derived caches (`memoByFinancials`: insights metrics, basket stocks)
  rebuild. Client components get figures as props (stock pop-ups, decks) or, for the 3D explorer,
  as a `figures` prop the explore page loads for its sector; the browser bundle carries none.
- `refresh.ts` (server, no Next imports) - reads a company from Screener.in and runs the daily
  refresh; `auto.ts` (app only) triggers it; `write.ts` writes one company in one transaction
  (retried whole on a dropped connection), so a crash never leaves half a company.
- Tests that check real figures read the table from `DATABASE_URL` (`test-db.ts`), read-only.

**When cached pages are rebuilt.** When their data changes, not on a short clock: each rebuild costs
server time, transfer and a cache write, and there are about 1,500 pages.
- The jobs that write figures expire the `financials` tag (prices, company refresh).
- `/api/data/check` (every 15 minutes, `src/lib/data-check.ts`) compares the database with what the
  site is showing and expires `financials` or `ipo-live` when they differ: figures corrected by a
  script, the nightly IPO facts. Scripts need do nothing. Its first run on a new release expires both,
  since that release's pages were built before it went live; the build itself starts without the
  figures an earlier build kept (`npm run build`).
- The table, its marker and the IPO facts are kept with `cachedByName()` (`src/lib/backstop.ts`), not
  plain `unstable_cache`, whose key differs from route to route: the check must see the pages' copy.
- The pages' own clock (`export const revalidate = 43200`, `src/lib/backstop.ts`) is a 12-hour
  backstop. A page that shows something the clock itself changes (the day's edition, IPO status) keeps
  900; `src/app/page-timers.test.ts` lists them.
- A page that goes out with something missing because a read failed calls `rebuildSoon()`, so it is
  rebuilt in 15 minutes instead of standing until the next change.
- Crons run on production only, so staging and previews re-read the tables every 15 minutes.
- Never call `revalidatePath("/", "layout")` for a change to one reader: it rebuilds every page for
  everyone. Use `refresh()` in the server action.

**Automatic refresh (since 23 Oct 2026).** Figures for NSE trading day D are due from 18:30 IST on
D (weekends and the NSE holidays in `trading-day.ts` skipped; add next year's list each December).
- *Trigger on visit:* each `ensureFinancials()` checks, in memory, whether the installed table's
  published date is behind the latest due day; if so it schedules one chunk with `after()` (never
  blocks or fails the page; at most one attempt per instance a minute; skipped during `next build`).
  The other cron routes run inside `withoutVisitRefresh()` (`auto.ts`), so loading the table there
  queues nothing: a chunk queued at the end of a long cron call would be cut off and its lease would
  hold up the visit chunks. `ensureFinancials({ scheduleRefresh: false })` does the same for one call.
- *Chunk:* claims the day's `FinancialsRun` lease in one atomic `INSERT ... ON CONFLICT DO UPDATE
  ... WHERE leaseUntil IS NULL OR leaseUntil < now()` (refused while any run holds a live lease), so
  one chunk runs at a time across all instances. It snapshots the tracked companies that have no
  `KpiSnapshot` for D yet and are not in `failed`, two at a time with a 1s pause each, for ~40s
  (the cron: ~230s), saving progress after each company, then releases the lease. Screener
  answering 429/403/503 stops the chunk and holds the lease 15 minutes (back-off); so does
  500/502/504 on every attempt, unless another company's page loads (then it is that company's miss).
  A company left untried by a back-off is not a miss: a later chunk takes it.
- *Retry pass:* once every company has been tried, the ones that failed are tried once more (skipped
  when more than three times the publish limit failed). Its progress is kept in the run's `failed`
  list: a `~retry~` entry marks the start, a company read on the retry leaves the list, one that fails
  again moves behind the mark; the mark is dropped when the run is decided.
- *Publish:* when every company has been tried and the retry pass is done, the run is marked
  `PUBLISHED` and the `financials` tag is expired, so the whole site moves to D in one step (from a
  prerender, where Next refuses that, the data check expires it within 15 minutes). A company Screener could not
  read (DIGIFIBRE) keeps its previous snapshot and its own date. More than max(5, 5%) misses and the
  run is marked `FAILED` instead: the site stays on the last published date and the next day retries.
- *Check before publishing* (`sanity.ts`): the run's key ratios against the last published run's. A
  ratio (price, market cap, P/E, book value, ROCE, ROE) blank for 25 points more of the companies, or
  more than half the companies moving one (price, P/E, book value, ROCE, ROE) by over 3x, and the run
  is marked `FAILED` as "held": the cron answers 503 and the health check names the reasons. Nothing
  is judged with fewer than 30 companies on either side. Fix: check with the script's dry run, then
  `--apply` (it runs the same check; `--force` publishes anyway).
- *New listings:* each run also includes every IPO deck whose live stage (`liveIpoStatus`) is
  `listed` by D and that names a `ticker` the table doesn't track: it is created/tracked with its
  full FY history (as `--add` does) and snapshotted in the same run. Until the run publishes it has
  no snapshot on or before the published date, so `query.ts` leaves it out and it appears with
  everyone else. A listed deck with no `ticker` is skipped and logged (symbols are never guessed).
- *History:* automatic runs write only `KpiSnapshot`s for companies already in the table. FY revenue/profit (`FinancialSnapshot`) is
  curated and changes only by hand (`--fix-history`, `--add`), so a run in progress can never change
  the history the site shows.
- *Cron:* Vercel Cron calls `GET /api/financials/refresh` on weekdays every 10 minutes from 18:30 to
  19:20 IST, then at 20:00, 21:00, 22:00 and 23:00 IST (`vercel.json`; crons run on production only),
  authorised by `Authorization: Bearer $CRON_SECRET`, so a run publishes the same evening without any
  visits. Each call runs one ~230s chunk; once the day is published a call is one query
  (`up-to-date`). Without `CRON_SECRET` the route refuses everything. A chunk that ends `blocked`,
  `failed` or `held` answers 503, and every later call on a `FAILED` day says `failed` (see Cron jobs below).
- *Env:* `CRON_SECRET` must be set in Vercel (Production and Preview). The visit trigger is on by
  default only where `VERCEL_ENV` is `production` and off elsewhere (staging, PR previews, dev
  servers, tests), so only reviewed code on main publishes figures to the shared database; `FINANCIALS_AUTO_REFRESH=1` forces it on,
  `=0` turns it and the cron route off.
- *Status:* `SELECT * FROM "FinancialsRun" ORDER BY "snapshotDate" DESC` shows each day's progress
  (`done`/`total`, `failed`, lease). A stuck run (lease past, never published) is taken over by the
  next chunk; an older unfinished run is marked `FAILED` when a newer day starts.

**By hand:** `npx tsx scripts/refresh-financials.ts` (dry run, history report), `--apply` (claims the
latest due trading day's run - today from 18:30 IST, else the trading day before - waiting while a
chunk holds the lease, writes everyone dated that day and publishes after the same check as the
automatic run; refused between 09:00 and 18:30 IST on a trading day, when Screener's prices are live,
and when the check fails, unless `--force`),
`--only A,B` (dry run with before/after), `--fix-history=A,B --apply`, `--add=T,...` (a new
company, dated at the published date so it shows at once). See Playbook 1.5.

### Price store - `src/lib/prices/`

Every covered listed company with a page and a traded price, and every benchmark index in
`sector-content/benchmarks.ts`, keeps its last five years of daily bars (open, high, low, close,
volume) in the database (`PriceSeries`, `PriceBar`; the list is `storeKeys()` in `refresh.ts`), so
baskets don't fetch Yahoo on a visit (a cold rule-based list or industry table would otherwise fetch
hundreds of histories and could run past a function's 60 s). The Nifty 500's stocks (the Nifty 50's
included) and the broad indices (Nifty 50, Nifty 500, Midcap 150, Smallcap 250) keep their whole
daily history instead (from 2000, or their listing), for the explorer's what-if episodes: their
weekly re-read covers the last five years and keeps the older bars, and changed history (a split)
brings the whole series again. First fill of the deep series: `scripts/refresh-prices.ts
--only=deep --refetch --apply`.

- *Reads* (`store.ts`): the baskets (backtests, industry figures, rule-based lists, the projections'
  beta and volatility) read the store first and fall back to Yahoo when it can't serve: no series
  yet, the "All" range (not kept), or a last bar older than 6 days (the top-up has stopped). The
  stock pop-up's charts read Yahoo first (the day's live moves) and fall back to the store. Weekly
  bars for 3Y/5Y are rolled up from the daily ones the way Yahoo dates them (Monday). Daily ranges
  match the Yahoo charts point for point; weekly ones too, except a point or two in weeks with a
  weekend session, where Yahoo's weekly close disagrees with its own daily closes. Backtests from
  the store equal the Yahoo ones. Kept in memory 30 min per instance (1 min from 15:40 to 17:45
  and 19:25 to 20:45 IST, while the index job and the top-up write and the basket, landing and
  alert jobs read), in front of Next's
  shared data cache, which the top-up expires after each chunk; a read slower than 8 s falls back to
  Yahoo.
- *Top-up* (`refresh.ts`): after 15:45 IST each trading day (`latestClosedTradingDay`; the
  company figures wait for 18:30), one
  `PriceRun` per day holds a lease; each chunk fetches the series not yet checked for that day.
  A new series is fetched whole (Yahoo's symbol walk, else Screener's closes, but never because
  Yahoo was down); after that only the last two weeks. It is fetched whole again and replaced when
  those disagree with stored closes by more than 2%, when a day-to-day move tops 45% (a split Yahoo
  dates months from the drop), when it is on Screener's closes (Yahoo is asked again), and at least
  weekly. Bars after the day being topped up are never stored (no intraday price as a close).
  The Nifty 50 goes first, then the other benchmarks, then the stocks, least recently checked first
  within each; the Nifty 50 is asked again by every chunk until it has the day's bar (the "latest
  close" everywhere is dated by it). Eight failures in a row stop the chunk (Yahoo down); a day
  missed is caught up by the next top-up. Vercel Cron calls `/api/prices/indices` at 15:45, 15:55
  and 16:05 IST on weekdays for the benchmarks only (the same top-up over them; it never finishes the
  day or writes figures, and it marks the landing page for a rebuild so its pulse line and Indices
  tab show the day's index close first), then `/api/prices/refresh` at 16:15, 16:25, 16:35 and 16:41
  IST, with 19:30, 19:40, 19:50 and 19:56 as the backup (`CRON_SECRET`, as the financials cron;
  `PRICES_AUTO_REFRESH=0` turns both off): each call runs 75 s chunks for up to ~4 minutes
  (`top-up-loop.ts`), and an afternoon slot after the day's `PriceRun` is finished exits at once.
  An index still without the day's bar stays due until the day is finished (Yahoo can lag right
  after the close). From 19:25 IST on the day (`settleStart`) the backup slots re-read every series
  once (a close corrected after 16:15, a series that failed or had no bar yet), retrying the day's
  failures last, then write the day's price figures again. `refreshPriceFigures` never writes a day
  whose `PriceRun` isn't finished (unless forced), so the index job's early Nifty 50 bar can't date
  the stocks' old closes.
- *Readiness* (`run-status.ts`): the jobs that read the store after the top-up (basket figures,
  landing figures, signal alerts, the brief's build) wait up to 30-60 s while a chunk holds the
  day's lease, then go ahead either way and answer 503 unless the day's run is finished and the
  Nifty 50 has the day's bar.
- *By hand:* `npx tsx scripts/refresh-prices.ts` (status), `--apply` (the first fill, or catching
  up), `--only=LT,^NSEI --apply`. The status run prints how many series the store keeps and holds,
  and how many bars.
- *Status:* `SELECT * FROM "PriceRun" ORDER BY day DESC`, and `"PriceSeries"."checkedDay"` per series.
- Before the tables exist (code deployed ahead of its migration) the reads skip the store and use Yahoo.

### Institutional money - `src/lib/flows/`

The FII / DII view on `/updates` (`?view=flows`) and the stake tags beside headlines. Every figure is
published by an exchange or depository; there is no public per-stock daily FII/DII flow, so none is shown.

| Table | Source | Updates | Written by |
|---|---|---|---|
| `Shareholding` | each company's quarterly shareholding filing, from Screener's quarterly table (12 quarters) plus its yearly table's March filings back to 2017 | with the daily company refresh, no extra requests | `financials/refresh.ts` -> `flows/shareholding.ts`; `scripts/backfill-shareholding.ts` by hand |
| `MarketFlowDay` | NSE provisional FII/DII cash (NSE+BSE+MSEI, latest day only, collected from 30 Oct 2026); official confirmed history by trade date: NSDL FPI equity on the exchanges (back to 2010; loaded from Oct 2021), NSDL DII equity (from Jun 2026), SEBI mutual-fund equity (a DII proxy); NSE participant-wise index-futures open interest (back to 2021) | daily | `flows/refresh.ts` (`--official=YYYY-MM` backfill) |
| `SectorFpiFlow` | NSDL fortnightly FPI equity flows by sector (BSE classification) | fortnightly | `flows/refresh.ts` |
| `BulkDeal` | NSE bulk and block deals, every symbol; a day+kind is replaced together, one run at a time (a transaction lock per day and kind), fully identical rows stored once (unique on day, kind, symbol, client, side, quantity, price), which loses the second half of an order split into two equal trades on a few days. Kept under the symbol of that day: `flows/symbols.ts` reads a renamed company's older deals too, so add its old symbol there when a ticker changes | daily (last 5 days re-read) | `flows/refresh.ts` |

- *Reads* (`query.ts`): each table loaded once and kept 10 min, then cut to the period (`?period=` 1D-5Y,
  `periods.ts`), an industry (stake changes and deals only: their companies, as the news feed) or the
  user's watchlist (always all of it). Cash bars: daily up to 3M, weekly beyond, across the whole
  period; a day uses NSE provisional figures where collected, else NSDL (FII; DII from Jun 2026), else
  SEBI MF (DII), and the card names the source per date range. Stake changes compare the latest filing
  with the last one at least the period back (quarterly for 12 quarters, March filings back to 2017). A block that can't be read (table empty or
  not created) shows a "collected from ..." note in place; the others still show.
- *Industry filter:* only stake changes and deals (exact, per company); every other block is market-wide.
- *Deal clients* are tagged FII / DII / other from their names (`flows/parties.ts`); unsure is "other". When one name, or a fund house or bank listed in `sameHouse`, moves shares between its own accounts (same day, stock, quantity and price), neither side shows: iShares moved about ₹52,000 crore that way in 2022. Indian mutual fund schemes printed without "Mutual Fund" ("AXIS MIDCAP FUND") are matched by house and kind of scheme (`SCHEMES`), which keeps the same houses' alternative and overseas funds out. The bulk list prints the day's block deals again at the same price, sometimes under another of the house's names, added up or scheme by scheme: those bulk rows are dropped (`printedAgain`). Stored rows of one list all count, however alike: a block list's buys equal its sells only that way.
- *Collection:* Vercel Cron calls `/api/flows/refresh` hourly 16:00-21:00 IST and at 23:00 IST on
  weekdays (`CRON_SECRET`; `FLOWS_AUTO_REFRESH=0` turns it off); a source that could not be read at
  all answers 503. By hand: `npx tsx scripts/refresh-flows.ts` (dry run),
  `--apply --backfill=60`.
- *Headline tone* (`src/lib/news-tone.ts`): a traffic light per headline from keyword rules over the
  headline only (no model); shown by `NewsList` everywhere and filterable on `/updates` (`?tone=`).

If the database is unreachable, an instance keeps serving the table it has installed (and the data
cache its last copy); a cold instance with neither cannot render pages until it is back. Run the
migration and the data copy together: with `tracked` rows missing, the table reads as empty.

### Other subsystems

- **Morning brief** (`src/lib/brief/`): the market part of the latest close is built at 7:30 am IST
  (`MorningBrief`) and emailed at 8:00 am through Resend to every signed-up user who hasn't
  unsubscribed, each with their own watchlist (`BriefSend` stops a double send; `EmailPref` holds the opt-out).
- **Plans** (`src/lib/plans.ts`, `src/lib/plan.ts`; rules and runbook in [PLANS.md](PLANS.md)): Free, Pro and
  firm seats. Every Pro feature asks `accessOf`; the limits are switched off until `NEXT_PUBLIC_PLAN_LIMITS=1`.
- **Signals** (`src/lib/signals/`, `/signals`; method in [SIGNALS.md](SIGNALS.md)): rule backtests on
  one stock or a basket, saved per user (`SignalStrategy`); the evening check runs saved rules with
  alerts on each new close and emails what was met (`SignalEvent`, one row per rule met per close).
- **Pro tables** (`src/lib/protables/`, the industry full view's `pro` tab): a per-industry metric
  table built from the company table, the price store, the signals engine's readings and
  shareholding, cached per industry per trading day; each user's picked columns and sort are kept in
  `ProTablePref`.
- **Mixes** (`src/lib/mix/`, `src/components/mix/`): "+ Add" in Pro tables and the Strategy tester puts
  industries, policies, indices, single stocks, the reader's baskets and their watchlist together. The
  picks live in the link only (`/pro-tables/compare?mix=...`, `/signals?b=mix:...`). `/api/pro-tables/mix`
  joins the industries' own tables with the other companies, each once, read as its main industry has it
  (`lib/protables/mix.ts`), up to 150. `/api/picks/covered` and `/api/picks/mine` fill the picker.
- **Follows** (`src/lib/follows.ts`, `/api/follows`): the industries, policies and indices a user
  follows (`IndustryFollow`); their headlines show on `/watchlist` beside the saved stocks' news.
- **NextResearch Intel** (shown as "NextResearch Intel Beta" while in testing; the stock pop-up's Intel tab is stored data, not this; `src/lib/assistant/`, `components/assistant/`, `/api/assistant`): each page has
  ready-made questions whose answers our code writes (`contexts.ts`), open to everyone. A typed question,
  from the search box or the panel, needs an account and goes to Claude (`claude.ts`: the instructions,
  the model and eight lookups; `lookups.ts`: what they read). Rankings, news and fund flows also take "watchlist" or
  "basket: <name>" as the place: the signed-in reader's own stocks (`own.ts`), read only when a lookup asks for them,
  with the id from the session. `since_saved` gives the watchlist page's "since added" figures and `own_baskets` the
  Baskets page's returns. One stock's or list's FII/DII figures are read alone (`flowsOfStocks`), not the whole market's. "Ask Intel" on the stock pop-up's Intel tab opens the same panel over the pop-up, about that company
  (`openAssistantOn`), the 3D explorer included. The loop is `ask.ts`. The model never draws a
  table: it names one a lookup returned. `check.ts` then holds the answer back unless every figure in it
  is in a lookup, beside the right company, and it gives no advice; after one rewrite the reader gets
  links to the pages instead. General public knowledge (how a liquidity squeeze reaches lenders) may be used in
  words, never figures; an answer that opens on what NextResearch lacks (`opensOnALack`) is rewritten once, and shown
  as it was if the rewrite is worse. The panel's one-line note is the owner's wording. That questions go to Anthropic
  is only in the `data` guide topic, which Intel reads when asked; no page shows it. `AskUsage` counts typed questions per reader per IST day (`DAILY_LIMIT`;
  `SITE_DAILY_LIMIT` across everyone), never their text; a question that reached the model stays counted
  even when its answer fails. Everyday names ("Airtel", "HUL") are in `names.ts`: add new ones there. Without `ANTHROPIC_API_KEY` everything but typed questions works. To change the
  model (Haiku 5.5, the cheapest), run `scripts/ask-compare.ts --go --model=<name>` and set `MODEL`.
- **Crons**: every scheduled job, its time and its status codes are in the next section.

### Cron jobs - `vercel.json`

Vercel Cron runs on production deployments only, on UTC schedules (IST = UTC+5:30), weekdays
(Mon-Fri, NSE holidays included: each job finds nothing new and says so). Every route checks
`Authorization: Bearer $CRON_SECRET` (`src/lib/cron-auth.ts`).

| IST | UTC | Route | Job |
| --- | --- | --- | --- |
| 07:30 | 02:00 | `/api/brief/build` | the morning brief's market part for the latest close |
| 08:00, 08:15 | 02:30, 02:45 | `/api/brief/send` | sends it; the second run retries anyone left out |
| every 15 min, every day | :08 :23 :39 :53 | `/api/data/check` | expires cached pages whose figures or IPO facts changed in the database |
| 09:00 | 03:30 | `/api/ops/health` | data health check (below) |
| 15:45, 15:55, 16:05 | 10:15, 10:25, 10:35 | `/api/prices/indices` | the indices' close into the price store, ahead of the stocks |
| 16:02-20:02 every 30 min, 21:02, 23:02 | 10:32-14:32, 15:32, 17:32 | `/api/flows/refresh` | FII/DII cash, OI, deals, NSDL reports |
| 16:15, 16:25, 16:35, 16:41; backup 19:30, 19:40, 19:50, 19:56 | 10:45, 10:55, 11:05, 11:11; 14:00, 14:10, 14:20, 14:26 | `/api/prices/refresh` | price store top-up and price figures (later slots finish the day) |
| 17:04; backup 20:04 | 11:34; 14:34 | `/api/baskets/returns/refresh` | basket period figures, rule-based baskets warm-up |
| 17:15; backup 20:15 | 11:45; 14:45 | `/api/landing/refresh` | landing per-stock figures |
| 17:30; backup 20:30 | 12:00; 15:00 | `/api/signals/alerts` | signal check (only on a finished day's prices) and alert emails |
| 18:30-19:20 every 10 min, 20:00-23:00 hourly | 13:00-13:50, 14:30-17:30 | `/api/financials/refresh` | company figures run, one chunk a call (one query once published) |
| 21:30 | 16:00 | `/api/ops/health` | data health check (below) |

- *Status codes* (`src/lib/ops/cron-status.ts`): a job that ran but did not get its work done
  answers 503 with its usual JSON, so Vercel's cron log shows the run as failed: financials
  `blocked`/`failed`/`held`, prices `stopped` or not done after the last slot (or the Nifty 50 without the
  day's bar; for the index job, the Nifty 50 without it after 16:05), basket/landing/signal/brief jobs run on unfinished prices or short of their own work,
  brief `partly sent` or built for a close older than the latest due trading day, flows with a
  source `failed`. Nothing to do, already done, busy (another run holds the lease) and switched off
  stay 200; a thrown error is 500.
- *Health check* (`/api/ops/health`, `src/lib/ops/health.ts`): read-only. For each job it compares
  what the database holds with the latest NSE trading day the job should have reached by now:
  `FinancialsRun` published (due 21:00 IST on the day; a run held by its check is named with the
  reasons), `PriceRun` finished plus the Nifty 50's last
  bar (20:00), the oldest `BasketReturn` day (20:30), the latest `MarketFlowDay` with NSE's FII cash
  figure (23:30), the latest `MorningBrief` sent (08:30 the next weekday). A job switched off by its
  env flag, or the brief without a mailer, is skipped. Answers 503 when any check is stale and, with
  `OPS_ALERT_EMAIL` set and the brief's mailer configured, emails one plain summary to that address
  (once per half-day: a repeat delivery reuses the Resend idempotency key).

### Database (Postgres via Prisma)

**Region.** The Supabase database (and its auth) is in Sydney (`ap-southeast-2`), so `vercel.json` runs
every function in `syd1` beside it: a page makes several database/auth round trips but the reader's
request crosses the distance once. (Per-route `preferredRegion` is deprecated in Next 16 and Vercel's
Node functions don't support it.) Moving the database to Mumbai would let both move back to `bom1`.

`prisma/schema.prisma` models exactly what the code uses:

| Table | Holds | Written by |
| --- | --- | --- |
| `Company` | ticker, name, listed, role, Trendlyne ids, `tracked`, `financialsNote`, `screenOut` | `db:seed` (identity), `write.ts` (figure fields) |
| `KpiSnapshot` | one dated price/valuation/ratio row per company per refresh (the app reads the latest on or before the published date) | `write.ts` |
| `FinancialSnapshot` | FY22-FY26 revenue/net profit, one row per year | `write.ts` (by hand only) |
| `FinancialsRun` | one automatic refresh per trading day: `snapshotDate`, `status` (RUNNING/PUBLISHED/FAILED), progress, lease | `refresh.ts` |
| `PriceSeries`, `PriceBar` | the price store: per stock/benchmark its source (Yahoo symbol or `screener`), first/last/checked day; daily OHLCV bars keyed by (key, day) | `prices/refresh.ts` |
| `PriceRun` | one price top-up per trading day: progress, failures, lease | `prices/refresh.ts` |
| `Shareholding`, `MarketFlowDay`, `SectorFpiFlow`, `BulkDeal` | institutional money for the FII / DII view (see "Institutional money") | `financials/refresh.ts`, `flows/refresh.ts` |
| `Profile` | mirror of a Supabase auth user (`ensureProfile`, on sign-in and before a watchlist or basket write) | app |
| `Watchlist` | user x company, `priceAtAdd` | `/api/watchlist` |
| `Basket`, `BasketItem` | a user's baskets; items keyed by ticker, with `priceAtAdd`, custom `weight` and `pickedFrom` (industry slug) | `/api/baskets` |
| `BasketReturn` | each industry and policy basket's figures per period of the Baskets page's menu | `baskets/basket-returns.ts` (evening cron) |
| `InsurerMetric` | an insurer's quarterly disclosures (VNB margin, embedded value, combined and solvency ratios) | `scripts/insurer-metrics.ts` (by hand) |
| `MorningBrief`, `BriefSend`, `EmailPref` | the brief per close, one send row per user per brief, the email opt-out | `brief/run.ts`, the unsubscribe link |
| `SignalStrategy`, `SignalEvent` | a user's saved signal rules (with alerts on or off), and each rule met on a close | `/signals`, `signals/alerts.ts` |
| `IndustryFollow` | user x followed industry, policy or index | `/api/follows` |
| `ProTablePref` | a user's Pro tables columns and sort | `/api/pro-tables/pref` |

`npm run db:seed` writes company identity only (ticker, name, listed, role) from
`prisma/seed-source/extracted.json`; the curated news is in `prisma/seed-source/news.json`, read by
the app straight from the file, not from the database. The watchlist's `priceAtAdd` is the live quote when the heart is
tapped, else the company table's price; the column is NOT NULL, so 0 means "unknown" and the
watchlist shows no move for it. A basket PATCH locks the basket row (`SELECT ... FOR UPDATE`) inside
one transaction, so two edits at once can't lose each other's weights.

**Still in the database but no longer modelled** (Prisma ignores them): the tables
`FinancialStatementLine`, `PriceSnapshot`, `NewsLink`, `Subscription` and their enums, and the
columns `Company.dataStatus`, `Company.notes`, `Company.sectorSlugs`, `KpiSnapshot.note`.
`Company.role` stays modelled because it is NOT NULL with no database default. The drops, a default
for `role`, an optional `Watchlist(companyId)` index and a `KpiSnapshot` retention delete (latest
plus one per month) are drafted in **`prisma/proposed/2026-10-22_cleanup.sql`**. It sits outside
`prisma/migrations` on purpose; each section lists its prerequisites; take a backup first. (A
read-only check on 7 Dec 2026 found those four tables already gone from the live database.)

**Row Level Security.** The Supabase REST API's `anon` / `authenticated` roles have no privileges on
any public table (checked 7 Dec 2026), and migration `20261207120000_enable_rls` turns RLS on for
every table, with no policies. The app connects as `postgres` (owner, BYPASSRLS) and is unaffected.
A migration that creates a table must also `ENABLE ROW LEVEL SECURITY` on it
(`src/lib/migrations-rls.test.ts`).

**Connections.** `src/lib/prisma.ts` gives each server instance a pool of at most 5 connections
that close after 10s idle, because on Vercel every instance has its own pool. Runtime
`DATABASE_URL` should be Supabase's transaction pooler (port 6543); the Prisma CLI (migrations)
reads `DIRECT_URL` (direct connection or session pooler, port 5432) and falls back to
`DATABASE_URL` when it is unset (`prisma7.config.ts`, `.env.example`). The scripts use
`scripts/db.ts` (retries on dropped connections).

There is **one Supabase project** (`DATABASE_URL` in `.env`), shared by staging and production, so
`npm run db:seed`, `refresh-financials.ts --apply`, migrations and the proposal file write to live
data - ask before running them. The seed is idempotent (upserts by ticker) and retries dropped
connections. A ticker rename (HBLPOWER -> HBLENGINE) leaves an orphaned row behind; delete it only
after checking no watchlist references it (children cascade).

## Routes

| Route | Type | Notes |
| --- | --- | --- |
| `/` | server | Landing page, composed of `components/landing/*`: the hero (`Hero`, `HeroMaps`), what the site does (`WhatYouCanDo`, rows in `lib/landing/what.ts`), the market by industry (`MarketPulse`), the featured blog note, the Analysis block (`research/ReadingList`), the Daily block (`DailyCard`, with `DailyFront`: the latest edition's front page drawn small from the stored edition) and `FaqSection` |
| `/sector/[slug]` | server | Sector overview; company cards open the stock pop-up directly |
| `/sector/[slug]/explore` | server shell + client | 3D explorer; deep links via `?zone=&company=&scenario=` |
| `/company/[slug]`, `/companies` | server | One indexable page per listed company; A-Z list |
| `/updates`, `/docs`, `/docs/[slug]` | server | Live news feed with tone lights (industry dropdown `?sector=`, tone filter `?tone=pos\|neg\|neu`) and the FII / DII view (`?view=flows`); Analysis (nav label; route stays `/docs`): Reports view = 10-slide research deck per sector in a pop-up (`?report=<slug>` opens one); Charts view = `IndustryChartsView` (the industry basket's `BasketDetail`: its stocks vs the industry index and Nifty 50, rebased to % change; loaded only when opened) (`?view=charts&sector=<slug>`) |
| `/ipos` | server | Upcoming-IPO decks (`?ipo=<slug>` opens one; also works on `/` and `/docs`) |
| `/industry-pools` | server | Picks an industry, policy or index and opens its pools over that industry's page (`PoolsFinder` in `components/protables/IndustryFinder`, list from `lib/protables/finder.ts`) |
| `/pro-tables` | server | Picks an industry, policy or index and opens its Pro table over that industry's page (`components/protables/IndustryFinder`, list from `lib/protables/finder.ts`); a stock or one of the reader's baskets opens on the page below |
| `/pro-tables/compare` | static | One Pro table over several picks (`?mix=`), read in the browser; kept out of search |
| `/connections` | server | Companies present in 2+ supply chains, ranked by footprint (`sector-content/exposure.ts`) |
| `/watchlist` | server | Auth required; rows open the stock pop-up |
| `/login`, `/signup`, `/auth/callback` | server | Supabase auth |
| `/api/stock/[ticker]` | route | `{ quote, fundamentals, news, newsLive, footprint, return1y, seedAsOf }`, `s-maxage=300` |
| `/api/stock/[ticker]/chart?range=1M\|6M\|1Y\|3Y\|5Y\|MAX` | route | price history |
| `/api/benchmark/[id]/chart?range=...` | route | index history for the ids in `sector-content/benchmarks.ts` (Nifty 50, Sensex, sector indices; ETF stand-ins where Yahoo has no index history) |
| `/api/assistant?page=<key>` | route | A page's ready-made questions with their answers, `s-maxage=900` |
| `/api/assistant/ask` | route | GET `{ signedIn, ai }`; POST a typed question (signed in, 20 a day), answered as lines of JSON: `{step}` while it looks things up, then `{reply, left}` |
| `/api/watchlist` | route | GET (returns `signedIn`, always 200) / POST / DELETE; the heart checks GET first so signed-out taps show the prompt without a 401 |
| `/api/landing/refresh` | route | Vercel Cron (CRON_SECRET), 17:15 IST weekdays (backup 20:15): works out the landing page's per-stock figures (top movers, the watchlist strip; `lib/landing/market-data.ts`) so the day's first visitor gets them at once. `LANDING_AUTO_REFRESH=0` turns it off |
| `/api/flows/refresh` | route | Vercel Cron (CRON_SECRET): collects the day's FII/DII cash, participant OI, bulk/block deals and new NSDL fortnights |
| `/api/data/check` | route | Vercel Cron (CRON_SECRET), every 15 minutes: expires the cached pages whose data changed (see Company figures) |
| `/api/ops/health` | route | Vercel Cron (CRON_SECRET), 09:00 and 21:30 IST weekdays: data freshness check, 503 and an email to `OPS_ALERT_EMAIL` when stale (see Cron jobs) |

## Frontend structure

- **Server vs client.** Pages are server components. Client components are the interactive
  islands: `HeroSearch`, `HeroMaps`, `MarketPulse`, the Analysis block (`research/ReadingList`), the
  explorer, and the stock pop-up.
  Props crossing the boundary must be plain data (the explorer re-looks-up its sector on the
  client because `SectorDef` carries functions).
- **Stock pop-up (`components/stock/`).** `StockModal` is the shell (portal, blur backdrop,
  Esc / ✕ / backdrop-click to close, tabs). It is opened from three places - the explorer panel
  (`SupplierDetail`), company cards and the watchlist (`OpenStockCard` -> `StockModalHost`). The
  tabs are `SummaryView`, `ChartView` (lightweight-charts, lazy-loaded), `NewsView`,
  `FundamentalsView`. `merge.ts` holds the live-over-seed rules.
- **3D explorer (`components/sector-explorer/`).** `SectorExplorer.tsx` is the React shell,
  `engine.ts` the imperative three.js engine it drives. `explorer.css` is **nested under
  `.nr-explorer`** (CSS nesting), so classes there only apply inside the explorer - code
  rendered through a portal (the stock pop-up) therefore uses Tailwind, not these classes.
  Behaviour to preserve:
  - One button per layer (`layerNames`); breadcrumb, active button and slider (`dom.slider`) stay
    in sync through `applyLevel`. Picking a zone sets `targetLevel = zone.layer`; moving to a
    layer where the selected zone isn't visible deselects it.
  - Up to 1000 px the explorer uses the phone layout: floating controls, a bottom sheet with
    peek/full heights, and phone tags (only the current layer's systems, max ~150 px, 8 px off
    the edges). The engine measures the sheet and shifts the projection (`setViewOffset`) so the
    picked system sits in the strip above it; it pans sideways only when needed so the model
    isn't cropped, judging from where the camera is *heading* (deep links select mid-animation).
  - Default and "top" views are pulled back until the whole model fits (`fit`); close-ups keep
    their authored framing. Callouts whose marker is off-screen are hidden.
  - Each model file (`sector-content/models/<slug>.ts`) owns its geometry, `applyLevel` crossfade
    (`layerMats()` buckets) and, for new sectors, exported `ANCHORS`/`VIEWS` that
    `sectors/<slug>.ts` references - so content and geometry can be authored in parallel.
  - **Render on demand** (`engine.ts` `invalidate()` / `animate()`): the loop runs every frame but
    only redraws while something moves - a camera flight, OrbitControls damping, a layer
    crossfade, marker easing, a hover/pick/scenario change, a resize or theme switch, or a change
    in the stage/sheet/label layout. An idle explorer draws nothing. A model with its own motion
    returns `animated: true` from `build()` (data-centre LEDs, energy's wind turbines) and keeps
    drawing. Anything new that changes the scene from outside the loop must call `invalidate()`.
- **Theming.** Colour tokens are CSS variables in `globals.css` (light is the default; dark via
  `data-theme="dark"` on `<html>`, set before paint by the inline script in `layout.tsx`).
  `explorer.css` mirrors the tokens because the explorer scopes its own copy - **change both
  together**. Use the semantic Tailwind colours (`bg-panel`, `text-ink`, `text-pos`, ...), never
  hex values.
- **Responsive.** Mobile-first breakpoints at 640 / 700 / 1000 / 1280 px. In the explorer on
  phones the What if/Systems/Bottlenecks/Camera controls float over the stage and long write-ups collapse
  (see the phone block at the end of `explorer.css`). Site-wide: inputs are 16 px on phones (iOS
  zooms smaller ones), touch targets get a 40 px hit area via the `tap-target` utility in
  `globals.css`, and the header must fit at 360-390 px. The account button shows the user's name
  **only on the landing page** (bare avatar elsewhere).
- **Generated deck headlines** live in `components/research/headlines.ts` (pure functions, so all
  11 decks can be printed and read in one go): pluralise counts, never "and one other", describe
  balances accurately.
- **Inline scripts** (the pre-paint theme script) go through `components/InlineScript.tsx`; a raw
  `<script>` inside a server-rendered component logs a React warning on not-found routes.

## Conventions

- **Comments explain *why*** (constraints, gotchas, trade-offs) - the code shows what.
- **Add or unlock a sector / policy - complete the whole loop.** A sector is only done when every
  surface that lists companies knows about it. Checklist:
  1. Author it in `sectors/<slug>.ts` + `models/<slug>.ts`, registered in `products.ts` and
     `sectors/load.ts` (zones with `layer`, suppliers with `f: co(...)` - add new tickers'
     figures to the company table with `refresh-financials.ts --add`,
     domains, `whyNow`, `thesisSummary`, `integratorZoneId`, exposure links, 3D model) and leave
     `muted` off. The full recipe is in the [Playbook](PLAYBOOK.md).
  2. `scenarios.ts`: 3-4 "what if" shocks; `docs.ts`: reading links; `reports/<slug>.ts`: the research deck
     (register it in `reports/index.ts`; `npx tsx scripts/check-report.ts <slug>` checks one while authoring).
  3. `npm run db:extract` (regenerates `extracted.json` and `news.json`) + `npm run db:seed`, so every listed company has a `Company` row (the
     watchlist heart needs it). The seed hits the shared live DB - get a go-ahead first.
  4. Run `npm run validate:content` - it fails a live sector that lacks scenarios, reading links,
     an integrator zone, a thesis, or a valid `layer` on any zone/view.
  4b. Extend the news matcher for the new company names (see "Live data" above).
  5. Check by eye: landing card + stats, search, `/updates` chips, `/connections` (a company shared
     with another sector must show both), idea screens, `/docs`, the stock pop-up footprint, and the
     explorer on desktop *and* phone.
  Landing stats, search, news feed, ideas, connections and footprint all derive from the content
  (`!muted`), so nothing else should need a hand edit - if something does, that is a bug to fix.
- **Add a stock-pop-up tab:** add a view in `components/stock/`, register it in `StockModal`'s
  `TABS`, extend `StockTab` in `types.ts`.
- **Touching live data:** keep it behind `lib/live/` and the API routes; add/adjust a fixture
  test when a parser changes.
- **Before merging:** `npx tsc --noEmit && npx eslint src scripts && npm test && npm run validate:content`,
  `npx tsx scripts/check-report.ts <slug>` for touched decks, and `next build` (stop the dev
  server first - see the Playbook). `npm test` and `next build` read the company table, so they
  need `DATABASE_URL`. Then the QA routine in the Playbook. Work lands on `staging`
  first, then `main` via PR.

## Known gaps / tech debt

- `SectorExplorer.tsx` (~1,000 lines) and `engine.ts` mix layout, state and the zone panel - a
  candidate to split (rail / panel / header / camera framing) next.
- Energy's opening "Platform" layer has no systems of its own, so phones show all its tags there.
- DIGIFIBRE has no live quote source; it always shows the stored figures.
- Sector modules type-check by inference, not against `SectorDef` (its `build` signature and the
  deep-dive fields don't fit a `satisfies` check yet); policies and `products.ts` are still
  `@ts-nocheck`. `validate:content` guards the graph.
- `scenarios.ts` (every sector's "what if" text) still ships whole with the explorer; splitting it
  per sector like the content would trim the explorer bundle a little further.
- Screener scraping is fragile and sits in a legal grey area (see the note in
  `screener-company.ts`); a licensed data vendor would replace `lib/live/screener-*`.
- Yahoo NSE quotes are ~15 minutes delayed; the UI says so. There is no streaming.
- News comes from Google News RSS (unofficial, headline + link only); the curated set in `news.json` is only the fallback. A licensed news API would be the upgrade path.
- The Analysis page (`/docs`) shows research decks from `sector-content/reports/` (authored industry text; company
  figures pulled from the supplier seed data) viewed in `components/research/ResearchDeck.tsx`.
- No CI: tests/lint/types/build are run by hand (see the checklist above). A GitHub Action
  running them on PRs would be the highest-leverage next step.
- No end-to-end tests; the interactive flows were verified manually/headlessly.
