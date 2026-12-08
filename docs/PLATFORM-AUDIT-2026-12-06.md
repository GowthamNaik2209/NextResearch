# Platform audit — 6 Dec 2026

Full QA of the platform code at `main` @ c4d44b9 (after Pro tables, PR #104). Six independent
reviewers, each a PM with one specialty, read the code without seeing each other's work:
database, scheduled data pulls, page speed, calculations, security, and dead code. The top claims
were then re-checked by hand against the code.

**How it was checked.** Static reading only. Nothing touched the live database, no cron or script
was run, and nothing was deployed. Type-check and lint pass (2 trivial lint warnings). All 771
tests that need no database pass; the other 133 need `DATABASE_URL` and were not run.

**Status labels.** *Verified* = re-checked by hand after the review. *Confirmed* = the reviewer
traced it in code. *Suspected* = depends on live data or settings that can't be seen from the code.

---

## Fix first (priority list)

| # | Issue | Area | Status | Effort |
|---|---|---|---|---|
| P0-1 | Row Level Security off on 15 of 25 tables. **Live check 7 Dec: `anon` / `authenticated` have no grants on any table, so not exposed**; defence in depth only | Security / DB | Verified live (read-only) | Migration `20261207120000_enable_rls`, apply on OK |
| P0-2 | Preview and staging deployments write financials into the live company table | Data pulls | Verified | 1 line |
| P0-3 | NSE holiday list covers 2026 only; it breaks on 26 Jan 2027 | Data pulls | Verified | 15 min |
| P0-4 | Morning brief and signal alerts can be emailed twice when two runs overlap | Data pulls | Verified | ~1 hr |
| P1-1 | Price top-up gets one 4-minute chunk a day, and later jobs never check it finished (a missed `^NSEI` means no brief, with no warning) | Data pulls | Verified | half day |
| P1-2 | No alert when a cron fails: every degraded state returns HTTP 200 | Data pulls | Confirmed | half day |
| P1-3 | Market-cap backtests weight past start dates by **today's** market caps (look-ahead, overstates winners) | Calculations | Verified | 2–3 hrs |
| P1-4 | Every page is rendered per request (header reads cookies), so ISR, CDN and prefetch never apply | Speed | Verified | 1 day |
| P1-5 | `/api/episodes`: an anonymous visitor can run unbounded scans of the price table | DB / Security | Verified | 2–3 hrs |
| P1-6 | The in-memory cache never evicts entries, and anyone can create new keys (memory growth) | DB / Security | Verified | 1–2 hrs |
| P2 | Everything else below | — | — | — |

---

## 1. Security and data access

**P0-1 Row Level Security never applied.**
- No migration enables RLS or revokes the Supabase API roles' grants.
- The lock-down sits in `prisma/proposed/2026-10-22_cleanup.sql` §4. `docs/ARCHITECTURE.md` marks it "not applied".
- On Supabase's default grants, `anon` / `authenticated` can therefore read and write every `public` table through `/rest/v1`. That includes every Profile email, EmailPref and SignalStrategy unsubscribe tokens, private baskets and watchlists.
- **Mitigating:** the browser bundle doesn't contain the anon key today. The only browser client, `src/lib/supabase/client.ts`, is dead code; the proxy and the server client are server-only. The anon key isn't meant to be secret, though, and any future client-side use of supabase-js would ship it.
- **Live check (7 Dec 2026, read-only):** `anon` and `authenticated` hold no privileges on any public table, and the `postgres` default privileges no longer grant them new ones. So the REST API can't read or write the tables today. RLS is on for 10 tables and off for the 15 added since 22 Oct, which Security Advisor flags. The app's `postgres` role owns every table and has BYPASSRLS.
- **Fix (done in code, not applied):** migration `prisma/migrations/20261207120000_enable_rls` enables RLS on every public table and re-states the revokes (idempotent). `src/lib/migrations-rls.test.ts` fails if a later migration creates a table without RLS.

**Medium**
- **Staging bypass reach** (`src/lib/staging-user.ts:10`):
  - Skip-login applies whenever `STAGING_SKIP_LOGIN=1` and the environment isn't production.
  - If the staging URL isn't behind Vercel Deployment Protection, any anonymous visitor is signed in and writes to the live DB. If the flag is set for all Preview branches, every PR preview gets the bypass.
  - **Fix:** require `VERCEL_GIT_COMMIT_REF === "staging"` as well.
- **Unconfirmed emails get the brief** (`src/app/auth/actions.ts:71-75` + `brief/run.ts:52-54`):
  - Signing up creates a Profile, and the brief is opt-out.
  - If Supabase "Confirm email" is ever off, anyone can subscribe someone else's address to a daily email, which hurts the sending domain's reputation.
  - **Fix:** only send to confirmed users.
- **No rate limiting** on `POST /api/signals` (300 s), `GET /api/baskets/backtest?tickers=…` (anonymous, 75 tickers) and `/api/industry/[slug]/pro`.
  - **Fix:** a Vercel WAF rate-limit rule on these paths.

**Low**
- **Weak unsubscribe token:** `EmailPref.token` uses `cuid()`, which isn't cryptographically random. Use `randomBytes`, as signals already do.
- **`constructor` / `__proto__` slugs** pass the "unknown industry" check (`sector-content/index.ts:36`, `reports/index.ts:166`). They give 500s and junk follow rows. Use `Object.hasOwn`.
- **Malformed `cw=`** (`%E0`) throws `URIError` in `parseWeights` (`baskets/strategy.ts:45`) and returns a 500.
- **Login page error text:** `/login?error=` shows any text, which makes a ready-made phishing message. Map error codes to fixed messages.
- **Caps exceeded by parallel requests:** the 50-basket and 50-saved-signal caps count, then insert.
- **Stale private backtest:** a basket made private keeps its backtest in the CDN for up to ~20 min (`s-maxage=300, swr=900`).
- **Test address in alerts:** signal alerts don't filter `TEST_EMAIL`. Staging-tester signals would be mailed from production and hard-bounce.
- **Display name length:** no cap. Add `.slice(0, 60)`.
- **Host-built redirect links:** sign-in redirect links fall back to the Host header when `NEXT_PUBLIC_SITE_URL` is unset. Make it required in production.

**Checked and fine:**
- Ownership: user A cannot read or change user B's data.
- Cron routes: `CRON_SECRET` is compared in constant time and refused when unset.
- Outbound requests: every `/api/stock/*` route checks the ticker allowlist before calling out.
- Every outbound fetch has a timeout.
- Open-redirect guards are in place.
- One-click unsubscribe meets RFC 8058 and is safe from mail scanners.
- HTML in emails is escaped.
- No secrets reach the client.
- Error responses are generic.

## 2. Scheduled data pulls (crons)

Cron order and IST date handling are correct. The price-store protections all work: leases, upsert keys, split checks, and no intraday bar stored as a close.

**P0-2 Preview and staging write to live financials.**
- `src/lib/financials/auto.ts:33` turns visit-triggered refreshes on for `VERCEL_ENV === "preview"`.
- Prod and staging share one database. Any page view on any PR preview therefore runs that branch's unreviewed Screener parser and can publish a FinancialsRun to production.
- **Fix:** production only, unless `FINANCIALS_AUTO_REFRESH=1` is set explicitly.

**P0-3 Holiday list ends with 2026.**
- `NSE_HOLIDAYS` (`src/lib/financials/trading-day.ts:17`) has only 2026 dates.
- From 26 Jan 2027 the financials run dates the previous close on a holiday, NSDL flows map to holiday trade dates, and the signals' week and month ends drift.
- **Fix:** add NSE's 2027 calendar now, plus a test that fails when the current year has no entries.

**P0-4 Emails can go out twice.**
- **Brief:** `brief/run.ts:101-112` reads who has been sent, then claims each batch with `createMany({skipDuplicates})`, but ignores how many rows were inserted. Two overlapping runs both send. Vercel can deliver a cron twice, and a manual run can overlap.
- **Resend timeout:** if Resend accepts a batch but replies after the 30 s timeout, the claims are deleted and the 08:15 run sends again.
- **Signal alerts** (`signals/alerts.ts:156-160`) mark `emailedAt` only after sending.
- **Fix:**
  - Claim with `INSERT … ON CONFLICT DO NOTHING RETURNING "userId"` and send only to the ids it returns.
  - Add a Resend `Idempotency-Key` per batch.
  - Claim alert events before sending them.

**P1-1 Price top-up is undersized and unchecked.**
- One cron gets one 240 s chunk with 4 workers (`api/prices/refresh/route.ts`). The design dates from ~290 series; the universe is now ~700 companies plus the Nifty 500 with deep history.
- Series it doesn't reach wait a day, but the store still treats yesterday's bar as fresh (`MAX_QUOTE_AGE_DAYS = 6`). Backtests, movers and 1D returns then mix dates.
- If `^NSEI` isn't reached, `lastTradingDay()` goes back a day and the brief reports "already sent", so **no brief goes out**.
- **Fix:**
  - Loop chunks inside the route, and add 2–3 more cron slots that exit cheaply once done.
  - Have the baskets, landing, signals and brief jobs wait for `PriceRun.finishedAt` for the day.
  - Check now with: `SELECT day, done, total, "finishedAt" FROM "PriceRun" ORDER BY day DESC LIMIT 10`.

**P1-2 Nobody hears about failures.**
- `failed`, `blocked`, `stopped`, `partly sent` and `no close` all return HTTP 200, and there is no alert hook.
- Some states need a manual fix. A financials run marked FAILED can't be reclaimed for that date, and every later chunk says "busy".
- **Fix:**
  - Return non-200 for degraded states, or post a one-line status to the Ops dashboard.
  - Add a daily freshness check over FinancialsRun, PriceRun, MorningBrief, MarketFlowDay and BasketReturn.

**Medium**
- **Financials publishing depends on traffic.**
  - The cron runs one 230 s chunk; page visits do the rest.
  - On quiet days the run can miss 18:30 the next day. It is then marked FAILED, and the work is thrown away.
  - Screener 500/502 responses count as failures, not back-offs, so a 20-minute outage can push the day past 5% failures and fail it.
  - **Fix:** more cron slots, one retry pass for the failed list, and treat 5xx like 503.
- **Brief "best themes" date** (`brief/market.ts:45-53`): only checks that basket returns are under 4 days old, not that they are from the brief's day. Filter on `asOf === day`, as the flows section already does.
- **Price cache can stay stale.**
  - `revalidateTag(PRICES_TAG)` runs only after the chunk returns. If the function is killed at 300 s, the tag never expires and readers keep old bars for up to 24 h.
  - Instance memory also holds series for 30 min, so a warm instance can backtest on yesterday's bars.
  - **Fix:** expire the tag as series are written, and use a shorter budget.
- **No sanity check before publishing a financials run.** A Screener markup change can publish blank ratios for everyone in one step. Compare null rates and big jumps against the previous run first.

**Low**
- **Manual run during market hours:** `scripts/refresh-financials.ts` uses today's date, not `latestDueTradingDay`, so a run in market hours freezes intraday prices as that day's figures.
- **Wasted chunk at the end of cron runs:** `ensureFinancials` in cron routes queues a financials chunk after the route's work, which is usually killed. Its lease then blocks visit-triggered chunks.
- **Missed alert days:** signal alerts judge only the newest close, so a crossing on a missed day is never alerted.
- **Duplicate bulk deals:** `BulkDeal` has no unique key. Two overlapping flows runs can store each deal twice.

## 3. Database layer

**P1-5 `/api/episodes` scans without limits** (`src/app/api/episodes/route.ts`, `lib/prices/episodes.ts`).
- The route needs no sign-in and accepts any 40 date windows.
- Each window runs two `DISTINCT ON` queries. For `sector=nifty500` with deep history from 2000, each query reads every bar in the range (millions of rows).
- The 80 queries go through `Promise.all`, past the price store's read gate.
- A new date pair is a new cache key, so the CDN doesn't help.
- **Fix:**
  - Accept only the scenario windows defined in the content.
  - Use one index seek per key (`unnest(keys) … LEFT JOIN LATERAL (… ORDER BY day LIMIT 1)`).
  - Run the windows one after another through the gate.

**P1-6 In-memory cache never evicts** (`src/lib/live/cache.ts:3`).
- Entries are overwritten but never deleted.
- It holds 5-year series per stock (~150 KB each × ~940 × 2), daily-changing keys, and keys anyone can create: `cw=` weights on the backtest, any ticker on `/projection`, and episode windows.
- **Fix:** an LRU capped by entry count, drop expired entries on read, and don't cache nulls for unknown tickers.

**Medium**
- **Company-table load gets slower every day** (`financials/query.ts:39-43, 73`).
  - `groupBy … _max asOf` over every snapshot, plus a `_count` of all snapshots per company just to test `> 0`.
  - KpiSnapshot gains ~940 rows a trading day, the retention delete isn't applied, and there's no index with `asOf` first.
  - It runs every 15 min, in each of the ~7 build workers and at the start of each refresh chunk.
  - **Fix:** read `WHERE "asOf" = cutoff` first, add `@@index([asOf])`, use an EXISTS check, and apply the retention delete.
- **Price-store reads are one stock at a time.**
  - Landing movers, `ensureRiskStats`, idea history and P/E history each read one stock with two queries: `findUnique`, then 1,840 bars.
  - After the nightly tag expires, that is ~1,900 round trips.
  - **Fix:** use the batch lateral reader (`queryChunk`) that backtests already use, or store each stock's period returns and beta/volatility nightly, as `BasketReturn` does for baskets.
- **A failed price read hides P/E history for 24 h** (`valuation/pe-data.ts:25-32`): the null result is cached for a day. Throw instead of returning null, and check whether the store is paused.

**Low**
- **Every instance reloads the whole table at once:** publishing a refresh makes each instance re-read the full table on its next request.
- **Landing reads BasketReturn uncached:** `findMany` with no select, on every landing visit.
- **Deleted accounts keep their Profile.** The brief keeps going to the old address, and a re-signup with the same email hits a unique-email error, so every save returns 500.
- **Prices stored as rounded text** (`"Rs 1,74,575 Cr"`, rounded rupee prices) are parsed back for share counts, with up to ~0.5% error. Store numeric columns alongside.
- **Row-at-a-time writes:**
  - `fillAddPrices`: up to 75 `updateMany` calls inside `after()`.
  - Flows upserts inside 30 s transactions.
  - ~320 BasketReturn upserts.
  - **Fix:** batch each into one `INSERT … ON CONFLICT`.
- **No statement timeout.** A slow query holds its pooler connection until it finishes. Set `ALTER ROLE … SET statement_timeout='15s'`.
- **Missing indexes:** `BriefSend(day)`, `KpiSnapshot(asOf)` and `Watchlist(companyId)`.
- **Fail fast without `DATABASE_URL`:** with it unset, pg quietly connects to localhost (seen in the test run). Fail early instead.

**Checked and fine:**
- The adapter works with the transaction pooler (unnamed statements).
- The pool settings suit it.
- Functions and the database are in the same region (syd1 / ap-southeast-2).
- All raw SQL is parameterised.
- Basket PATCH uses `FOR UPDATE` plus a single `unnest` update.
- The PriceBar primary key serves every read.
- The company table is cached by tag at ~0.5 MB.
- Per-user data is bounded by caps.
- Money columns are Decimal.
- Day columns are `@db.Date`.

## 4. Page speed and lag (phones)

**P1-4 Every page renders per request.**
- `SiteHeader` calls `getCurrentUser()`, which calls `cookies()`. Without Cache Components, that makes every route dynamic.
- The `revalidate = 900` and `generateStaticParams` on company, sector, companies, connections, docs and industry-basket pages therefore do nothing.
- No HTML comes from the CDN, every tap is a fresh render in Sydney, and dynamic routes without `loading.tsx` aren't prefetched.
- **Fix:** move the header's signed-in bits to the client (the browser session, or the `signedIn` that `/api/watchlist` already returns). The content pages then become real 15-minute ISR pages.

**High**
- **No loading screens.** The only `loading.tsx` is `baskets/[id]`, and its layout's awaits block even that one.
  - **Fix:** add cheap skeletons for company, sector, docs, updates, watchlist, baskets and signals, and move the basket layout's checks into the page.
- **Two Supabase Auth round trips per signed-in page, and one on every API call.**
  - The proxy (`src/proxy.ts`) calls `getUser()` on every request, including the public `/api/stock/*` routes. The header calls it again.
  - **Fix:** use `getClaims()` (local JWT check), and narrow the proxy matcher to the protected routes.
- **Basket editor ships the whole covered universe with projections** (`baskets/page-props.ts:26-29` → `/baskets/new`, and owner views). That is probably hundreds of KB, and `ProjectionStatsPending` re-sends it up to 8 times.
  - **Fix:** send a slim picker list and fetch full records when a stock is added.
- **Watchlist waits on live Yahoo quotes before any HTML** (`watchlist/page.tsx:33-65`): batches of 8 in series, after four serial awaits.
  - **Fix:** render from the snapshot first and stream the live prices.

**Medium**
- **Full supplier record per company card.** Every card (`OpenStockCard`) gets the full supplier object, ~500 on index pages. Pass the ticker only; `/api/stock/[ticker]/supplier` already exists for this.
- **three.js on heatmap pages.** three.js is imported statically by `SectorExplorer`, so heatmap explorers download it too, and 3D explorers wait for it before showing panels. Use a dynamic `import("./engine")`.
- **3D loop runs while idle.** The `requestAnimationFrame` loop never stops and reads layout (`getBoundingClientRect`) every frame, which costs battery and heat on iPhones. Pause it when idle.
- **Risk-stats load.** `ensureRiskStats` reads one cache entry per ticker and waits up to 1.5 s on cold instances, in 13 places, including the backtest route that doesn't need it.
- **Landing search index.** The landing page builds the search index (~1,000 entries) into the hero, and `searchParams` keeps `/` and `/docs` dynamic.
- **BasketDetail re-sorts on every render.** It rebuilds Maps and re-sorts every render, with O(n²) lookups. That causes input lag on ~500-stock baskets; add `useMemo` and index maps.

**Low**
- **Full-screen views always loaded.** Every sector page loads `ProTablesView`, `IndustryPools` and the picker even if never opened.
- **Scenarios bundle.** The explorer bundle carries every sector's scenarios (~180 KB of source).

**Checked and fine:**
- API routes send correct `s-maxage` headers.
- Cache tags are expired by the crons.
- No client file imports the sector-content index or the generated files.
- Charts are lazy-loaded.
- three.js cleans up after itself.
- The landing page streams behind Suspense.
- Fonts are self-hosted.

## 5. Calculations (numbers users see)

**P1-3 Market-cap weights look ahead.**
- `basketWeights` (`baskets/backtest.ts:146`), `rebalance.ts targetWeights` and `signals/weighting.ts slotWeights` weight a 1Y–5Y backtest's first day by today's market caps.
- **Example:** A and B are both ₹100 Cr three years ago. A rises 200%, so today's caps weight them 75/25. The M-cap backtest shows +150% where cap weights at the start give +100%.
- **Fix:** start-date cap = today's cap × close(start) ÷ close(today). The share-count method in `pe-context.ts` already does this.

**High (disclosure)**
- **Rule-based basket cards.** The 1Y return on these cards (Turnarounds, Compounders, Highest ROCE…) comes from lists picked with today's FY26 figures and today's ratios. Stocks are in the list *because* their good news landed during the window.
- **Fix:** label it "this list's return over the past year (picked with today's figures)", or rebuild the lists point in time.

**Medium**
- **Signals CAGR from 3 months** (`signals/engine.ts:163`): annualises from as little as 0.25 years. A stock listed 4 months ago at +25% shows CAGR +95%. Use ≥ 1 year (stats.ts uses 1.1), else show the plain return.
- **"Beta 1Y" is a 2-year beta.** The Pro tables "Beta 1Y" is a raw 2-year weekly beta (`projection-risk.ts:25`), while the projection pages show the Blume-adjusted beta. The same stock reads 1.30 here and 1.20 there.
- **Pools P/E disagrees** (`baskets/pools.ts:193`): pools use market cap ÷ FY26 profit, everywhere else uses the table's TTM P/E (40.0x vs 33.3x in the example). Companies without FY26 also drop out of the pools. This breaks the "same number everywhere" rule.
- **Landing screens skip caution notes** (`insights.ts:87-104`): they read only the FY26 slot and ignore `keyRatios().caution`. A reverse-merger company can top "Fastest revenue growth" while its pop-up says "See note".
- **One Pro tables row, two 1-year returns:** "Return 1Y" comes from the price store; "1Y vs Nifty", "Sharpe 1Y" and "Trend" come from the snapshot's figure.
- **Four volatility formulas:** log vs simple returns, with or without mean removal, ×250 vs ×252. The basket page can show two different volatilities for the same basket and year.

**Low**
- **Share of revenue** adds up unlike years and kinds (FY25 + FY26 + CY25, lenders' income, conglomerates' whole-company revenue).
- **Sortino** means two things: target 0 on baskets, the repo rate on signals.
- **Upper median:** the stand-in market cap uses the upper median (`known[floor(n/2)]`).
- **Hard-coded fiscal years:** `FY26` and `22+i` offsets in `outliers.ts`, `kpi-screens.ts`, `projection-data.ts`, `projection-check.ts` and `projection.ts` will break when the year columns roll to FY27.
- **Two `roceMeaningful` functions** disagree (`insights.ts` vs `ideas.ts`).
- **DII definition:** long-period DII totals mix two definitions (mutual funds only before June 2026).
- **Survivorship:** industry baskets at 3Y/5Y use today's members, without the caveat the index pages carry.

**Checked and correct:**
- Held and rebalanced backtests, with no look-ahead in the timing.
- Custom weights.
- Signals trade at the next close.
- All indicators match their standard definitions.
- `stats.ts` CAGR, drawdown and capture.
- Projections v2 maths, with rf = the repo rate everywhere.
- The projection back-check is point in time.
- `keyRatios` guards.
- Trend percentile.
- P/E in context.
- Flows arithmetic in ₹ crore.
- One-off exclusion.
- FY mapping.
- `format.ts` signs.

## 6. Dead code and duplication

No leftovers from parked features (Ask AI, concalls, book rules, bhavcopy prices, Learn). `brief/bhavcopy.ts` is the live brief's breadth figure, so keep it.

**Remove (about 800 lines, or ~2,000 with the research scripts)**
- **Guided tour:** `GUIDED_TOUR_ENABLED = false` since 3 Oct. About 125 lines in `SectorExplorer.tsx` and the CSS, plus 154 `narration:` strings (~290 lines) that still ship in every explorer chunk.
- **Landing "% up" panel:** `LANDING_UP_PANEL_ENABLED = false`, so `UpPanel` and `shareUp` are dead, yet the `up` figure is still computed and cached. Removing both flags deletes `feature-flags.ts`.
- **Unused seed data in the bundle:** `prisma/seed-source/extracted.json` (2 MB) is bundled by `insights.ts`, which only uses `.news` (15 KB). Split the news into its own file: **−1.4 MB server bundle**.
- **One-off scripts:** `migrate-financials-to-db.ts` and `fix-blank-year-notes.ts` (already ran).
- **Research prototypes:** `validate-projections.ts`, `validate-projections-v2.ts` and `lib/projection-v1.ts` (~1,200 lines). Archive them to a tag.
- **Applied migration copy:** `prisma/proposed/2026-10-22..._production_financials_runs.sql` is already applied.
- **Dead exports and files:**
  - `components/ipo/status.ts`
  - `lib/supabase/client.ts`
  - `BrowseThemesButton`, `getSaved`, `MOVER_FILTERS`, `RULE_SHORT`, `PE_NOTE`
  - test-only: `pickSnapshot`, `parseDealsJson`, `TONE_REASONS`, `getIpo`, `strategyShort`
  - `/account` in `proxy.ts` and `robots.ts` (no such route)
- **Dependencies:** `pg` and `@types/pg` (already pulled in by the Prisma adapter).
- **`.env.example`:** remove the three `RAZORPAY_*` variables; add the missing `SIGNAL_ALERTS_SEND`, `SIGNAL_ALERTS_CHECK`, `LANDING_AUTO_REFRESH` and `BASKET_RETURNS_AUTO_REFRESH`.

**Merge (duplicates that can disagree)**
- **Volatility:** 4 formulas. Merge into one in `stats.ts`.
- **Beta:** 3 versions. Share one covariance helper.
- **Median:** 8+ versions, some "upper median". Merge into one `lib/math.ts`.
- **CAGR:** 5 versions. Use `cagrOf`.
- **IST day helpers:** 6 versions. Merge into one `lib/ist.ts`.
- **Market-cap weights:** copied between baskets and signals.
- **Projection method page:** re-implements `usualGrowth` and `RANGE_TO_VOL`.
- **User-Agent:** the scraper UA constant is in 9 files.
- **Signed-crore format:** 3 versions. The email shows `+₹0 Cr` where the pulse shows `₹0 Cr`.
- **`slugOf`** duplicates `slugify`.

**Overlapping views (fewer comparison features)**
- **Pools vs Pro tables:** the Industry pools `LayerTable` (~250 lines) duplicates Pro tables with `?layer=`, and the two use different P/E definitions. Keep the pools' 100% bars and open Pro tables for the layer list.
- **`CompanyComparison`:** now only a phone fallback. Retire it once phones get Pro tables.
- **Naming:** `/baskets/signals` (Trend and P/E method page) vs `/signals` (rule backtester). Consider renaming the first.

**Stale docs**
- `ARCHITECTURE.md` predates the brief, signals, Pro tables, follows and the newer crons. It also sizes the price store at "~290 series".
- `STRATEGIES.md` still says baskets are "bought once and held".

---

## Not covered

- **Live database:** query plans, table sizes, `PriceRun`/`FinancialsRun` history and the actual RLS state. These need read-only access to the live DB.
- **Runtime:** a real build, bundle sizes and Lighthouse runs on a phone.
- **Settings:** Vercel environment-variable scoping and Deployment Protection.
