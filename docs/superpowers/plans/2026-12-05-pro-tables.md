# Pro Tables Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Pro tables" full-screen view on every industry page: every listed covered company in the industry as a row, the visitor's picked metrics as sortable columns, technical yes/no filters, chips that hide/show columns, Excel download, and the picked set remembered in the account (browser when signed out). Tablet and desktop only.

**Architecture:** A pure, client-safe catalogue (`src/lib/protables/catalogue.ts`) names every metric, its group, format, sort direction and filter test. The server builds one `ProTableData` per industry (`src/lib/protables/build.ts`): company-table figures synchronously, then prices, technical readings (the Signals `Metrics` engine), risk, projections and shareholding, cached per industry per trading day, and serves it from `GET /api/industry/[slug]/pro`. The client view (`src/components/protables/`) plugs into the existing full-screen shell in `IndustryHeatmap.tsx` as a third `ViewId`, `"pro"`; all its state logic is pure and tested in `src/lib/protables/state.ts`. Picked sets are saved through `GET/PUT /api/pro-tables/pref` to a new one-row-per-user `ProTablePref` table.

**Tech Stack:** Next.js 16 (read `node_modules/next/dist/docs/` before touching app code, per AGENTS.md; route handlers and `unstable_cache` as the repo already uses them), TypeScript, Prisma/Postgres (Supabase, shared prod+staging), Supabase auth (`getCurrentUser`), `node:test` via `tsx --test`, Tailwind, the repo's own `.xlsx` writer (`src/lib/xlsx.ts`).

**Spec:** `docs/superpowers/specs/2026-12-05-pro-tables-design.md` (mock-up: `docs/mockups/pro-tables-preview.html`).

## Global Constraints

- Branch `claude/pro-tables` from `origin/staging`. `main` only on the owner's word via a merged PR.
- **No database write and no migration applied without the owner's go-ahead in chat** (shared live DB). Task 5 says STOP.
- Another session is working on projection loading, strategy tester speed, search boxes and index idea cards: only *import* from `src/lib/baskets/projection*.ts`, `src/lib/signals/*`, `src/lib/landing/*`; do not edit them.
- Worktree setup is Claude's job: `npm ci` and `npx prisma generate` before the first test run.
- Checks: `npm test` (add `--test-concurrency=1` if the pooler drops connections), `npx tsc --noEmit`, `npx eslint src scripts`, `npm run validate:content`, `npm run build`.
- Client code never imports `@/lib/sector-content` (use `/core`), `@/lib/financials/*` loaders, Prisma or anything under `src/lib/protables/build.ts|holdings.ts|prefs.ts`.
- Copy: plain words; "covered companies" (never "our companies"); no advice words; ONE `i` (the header InfoTip) for the view, never per row or column; method copy says how it works now.
- Buttons, chips and segments `border-btn`; cards, inputs, dividers `border-line`; works in light and dark.
- Phones: Pro tables button hidden by CSS (`max-sm:hidden`), not by skipping the render.
- Metrics needing new data (EBITDA, debt, interest cover, cash flow, EV/EBITDA, order book, pledge, CRAR, CASA) are not in the catalogue.

## Review Focus

1. **A whole index (Nifty 500, ~475 rows) opened cold.** Expected: rows with company-table figures appear at once; price and technical cells for stocks whose prices are not read yet show "Prices loading" and the view asks again (like the heatmap's `pending`), never a timeout or an empty table. Test in Task 3.
2. **A saved set from an older build** (a metric id since removed, a duplicate id, a bad sort, junk JSON). Expected: unknown and duplicate ids dropped, the rest kept in order; a sort on a dropped metric falls back to market cap; junk gives the default set. Test in Task 1.
3. **Filters that leave nobody.** Expected: the table says "No covered company passes every filter" with the filters named; Excel still downloads the header lines. A company with no reading for a filter is left out and counted. Tests in Tasks 1 and 6.
4. **Sorting a column of blanks, booleans or text, both ways.** Expected: blanks last in both directions; Yes before No when high-to-low; text A to Z first. Test in Task 1.
5. **Signing in with a browser set when the account already has one, or none.** Expected: account set wins when it exists; otherwise the browser set is saved to the account; signing out keeps using the browser set. Test in Task 1 (`mergePrefs`) and Task 5 (route).

---

### Task 1: Catalogue and pure table state

**Files:**
- Create: `src/lib/protables/catalogue.ts`, `src/lib/protables/state.ts`, `src/lib/protables/state.test.ts`, `src/lib/protables/catalogue.test.ts`
- Modify: `src/components/charts/pool-table.ts` (widen `sortRows` to `sort: { desc: boolean }`; callers unchanged)

**Interfaces:**
- Produces (catalogue.ts, client-safe, no imports from server code):
  - `type ProGroupId = "fund" | "ret" | "tfilter" | "tread" | "proj" | "own" | "lend" | "ind"`; `PRO_GROUPS: { id: ProGroupId; name: string; question: string }[]` (names and questions as in the mock-up).
  - `type ProFormat = "signedPct" | "pct" | "pct2" | "multiple" | "crore" | "num" | "num2" | "int" | "ordinal" | "text" | "yesNo"`.
  - `type ProValue = number | boolean | string | null`.
  - `type ProMetric = { id: string; group: ProGroupId; label: string; note: string; format: ProFormat; lowFirst?: boolean; pass?: (v: ProValue) => boolean }` (`pass` present = a ⏷ filter).
  - `PRO_METRICS: ProMetric[]`, `PRO_METRIC_BY_ID: ReadonlyMap<string, ProMetric>`. Ids (exact, used by the server too): fund `mcap pe pb peg3 divYield roce roe revGrowth profitGrowth revGrowth3 profitGrowth3 netMargin revenue netProfit`; ret `ret1d ret1w ret1m ret3m ret6m ret1y ret3y ret5y vsNifty fromHigh52 fromLow52 maxFall1y vol beta`; tfilter `aboveSma20 aboveSma50 aboveSma200 aboveEma21 aboveEma50 goldenCross supertrendUp macdUp trending aboveCloud near52High break20 volSpike rsiAbove70 rsiBelow30`; tread `rsi14 adx14 bbPctB atrPct volRatio trendPct rsInd63 rsNifty63 mansfield mom12_1 stochK mfi14`; proj `bear1 base1 bull1 base2`; own `promoters dPromoters fii dFii dii dDii public shareholders`; lend `gnpa nnpa finMargin roa depositGrowth bsGrowth vnbMargin pev combinedRatio solvency`; ind `layer exposure strength kind index`.
  - Filter values and tests: `aboveSma20/50/200`, `aboveEma21/50`, `goldenCross` hold the % distance (close vs the average; SMA 50 vs SMA 200), pass `v > 0`; `near52High` holds `fromHigh52` as a negative %, pass `v >= -5`; `trending` holds ADX, pass `v > 25`; `volSpike` holds the volume ratio, pass `v >= 1.5`; `rsiAbove70` / `rsiBelow30` hold RSI, pass `v > 70` / `v < 30`; `supertrendUp`, `macdUp`, `aboveCloud`, `break20` hold booleans, pass `v === true`. `null` never passes.
  - `lowFirst: true` for `pe pb peg3 vol beta gnpa nnpa combinedRatio`.
- Produces (state.ts, pure):
  - `type ProChip = { id: string; on: boolean }`; `type ProSort = { id: string; desc: boolean }`; `type ProPref = { chips: ProChip[]; sort: ProSort }`.
  - `DEFAULT_PREF: ProPref` (spec "Default set"; sort `{ id: "mcap", desc: true }`).
  - `addChip(p, id)`, `removeChip(p, id)`, `toggleChip(p, id)`, `moveChip(p, from: number, to: number)`: each `(ProPref, …) => ProPref`, never mutating; hiding the sorted column resets sort to `{ id: "mcap", desc: true }`.
  - `nextProSort(sort: ProSort, id: string): ProSort` (`"name"` = company column: first tap A to Z).
  - `type ProRow = { ticker: string; name: string; layer: string; values: Record<string, ProValue>; why: Record<string, string> }`.
  - `applyTable(rows: ProRow[], p: ProPref): { rows: ProRow[]; columns: ProMetric[]; leftOut: number; noReading: number; filters: ProMetric[] }` (filters = shown chips with `pass`; then `sortRows` from pool-table: booleans as 1/0, text compared, blanks last).
  - `parsePref(raw: unknown): ProPref` (drops unknown and duplicate ids; invalid → `DEFAULT_PREF`; sort on an id not among the chips → market cap).
  - `mergePrefs(local: ProPref | null, account: ProPref | null): { pref: ProPref; upload: boolean }`.

- [ ] **Step 1: Write failing tests** in `state.test.ts`: `addChip` appends on; `toggleChip` keeps the chip; `removeChip` drops it; `moveChip(p, 0, 2)` order; hiding the sorted column resets sort; `applyTable` with `aboveSma200` on keeps only `v > 0` rows, `leftOut` and `noReading` counts (a row with `null` counts in both); two filters combine; a filter that leaves nobody gives `rows: []`; sorting desc and asc keeps `null` last; booleans Yes-first when `desc`; text A-Z on first `nextProSort` tap of `"name"` and `"layer"`; `parsePref` cases from Review Focus 2; `mergePrefs(local, null) → upload true`, `mergePrefs(local, account) → account, upload false`, `mergePrefs(null, null) → DEFAULT_PREF, upload false`. In `catalogue.test.ts`: ids unique; every `DEFAULT_PREF` id exists; every group has ≥ 1 metric; no metric label or note contains "buy", "sell", "should", "recommend" or "our companies".
- [ ] **Step 2:** Run `npx tsx --test src/lib/protables/*.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement `catalogue.ts` and `state.ts`; widen `sortRows`'s `sort` param to `{ desc: boolean }`.
- [ ] **Step 4:** Run the two test files plus `npx tsx --test src/components/charts/pool-table.test.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: "Pro tables: metric catalogue and table state".

### Task 2: Company rows from the company table (sync)

**Files:**
- Create: `src/lib/protables/companies.ts`, `src/lib/protables/companies.test.ts`

**Interfaces:**
- Consumes: `ProRow`, metric ids (Task 1); `getSector`, `sectorCompanies` (`src/lib/sector-content/companies.ts:161`), `keyRatios`, `lenderRatios` (`src/lib/financials/key-ratios.ts`), `SupplierFinancials.insurer`, `riskStatsFor` (`src/lib/baskets/projection-risk-data.ts:59`), `projectionFor` + `homeIndustryOf` (`src/lib/baskets/projection-data.ts`), `EXPOSURE_TYPE_LABEL`, `EXPOSURE_STRENGTH_LABEL` (`core.ts`).
- Produces: `proTableCompanies(slug: string): ProRow[] | null` (null for an unknown or muted sector). Needs `await ensureFinancials()` and `await ensureRiskStats()` first (caller's job).
  - One row per listed ticker (`supplier.listed && supplier.f?.ticker`), first appearance kept; `layer` = the first zone in the sector's zone order, other zones joined into `values.layer` as "A · B".
  - Fills `fund`, `lend`, `proj`, `ind` values and `ret3y` `ret5y` (`f.cagr[1]`, `f.cagr[2]`), `vsNifty`, `trendPct` (`f.trend`), `fromHigh52` / `fromLow52` from `f.range` and the snapshot price, `vol` and `beta` from `riskStatsFor` (vol as %). Projections: `ret["1"][0..2]`, `ret["2"][1]`, ×100. `index`: the broad index sectors (`nifty50`, `niftymidcap150`, `niftysmallcap250`, else `nifty500`) whose stock list holds the ticker, first match, else null.
  - `why` reasons (exact strings): lenders and insurers for `roce`/`netMargin` "Not meaningful for a lender" / "…for an insurer"; lender-only metrics on others "Lenders only"; insurer-only "Insurers only"; `depositGrowth` on non-banks "Banks only"; projection `{ ok:false }` → its `reason`; missing figures → the matching `missingRatioReason` text.

- [ ] **Step 1: Write failing tests** (read-only: `await installFinancialsFromDatabase()` from `src/lib/financials/test-db.ts`, as the other figure tests do): `proTableCompanies("transmission")` has one row per distinct listed ticker of the sector; `RECLTD` has `values.roce === null` and `why.roce === "Not meaningful for a lender"` and a number `gnpa`; `POWERGRID` has `why.gnpa === "Lenders only"`; every row's `mcap` equals `companyFinancials(t)` market cap in crore; a company in two Transmission zones (`GVT&D`) appears once with both layers in `values.layer`; `proTableCompanies("nope") === null`.
- [ ] **Step 2:** Run `npx tsx --test src/lib/protables/companies.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `proTableCompanies`.
- [ ] **Step 4:** Run it again. Expected: PASS.
- [ ] **Step 5:** Add to `src/lib/sector-content/coverage.test.ts` (Gate 6): every listed company of every live module is a row of `proTableCompanies(slug)`. Run `npx tsx --test src/lib/sector-content/coverage.test.ts`. Expected: PASS.
- [ ] **Step 6:** Commit: "Pro tables: company-table rows".

### Task 3: Prices, readings and shareholding; the cached table

**Files:**
- Create: `src/lib/protables/holdings.ts`, `src/lib/protables/build.ts`, `src/lib/protables/build.test.ts`

**Interfaces:**
- Consumes: `proTableCompanies` (Task 2); `loadBasket(tickers, false)` (`src/lib/signals/data.ts:121`); `readingsNow(mx, trendNow, only)` (`src/lib/signals/readings.ts:88`); `getMarketStocks()` (`src/lib/landing/market-data.ts:228`, returns in `PERIODS` order); `storedDailyChart(t, "1Y")` + `seriesStats` (`src/lib/baskets/stats.ts:84`) for `maxFall1y`; `prisma.shareholding`.
- Produces:
  - `latestHoldings(tickers: string[]): Promise<Map<string, { quarter: string; promoters: number | null; fii: number | null; dii: number | null; public: number | null; shareholders: number | null; dPromoters: number | null; dFii: number | null; dDii: number | null }>>`: latest quarter-end row and the one before per company, cached with `cached(key, 10 * 60_000, load)` from `src/lib/live/cache.ts`. REITs/InvITs (no rows) → absent; the builder sets `why` "REITs and InvITs file unitholding, which the shareholding table doesn't carry".
  - `type ProTableData = { slug: string; name: string; asOf: { figures: string; prices: string | null; holdings: string | null }; rows: ProRow[]; pending: string[] }`.
  - `fillMarket(rows: ProRow[], deps: ProDeps): Promise<{ rows: ProRow[]; pending: string[] }>` with `type ProDeps = { loadBasket: typeof loadBasket; marketStocks: typeof getMarketStocks; holdings: typeof latestHoldings; chart1y: (t: string) => Promise<{ t: string; c: number }[] | null> }` (injected so tests run without prices).
  - `buildProTable(slug: string): Promise<ProTableData | null>`: `ensureFinancials`, `ensureRiskStats`, `proTableCompanies`, `fillMarket` with the real deps. Wrapped in `unstable_cache(…, ["pro-table-v1", slug, latestDueTradingDay(new Date()).toISOString().slice(0, 10)], { revalidate: 3600, tags: [PRICES_TAG] })` (`latestDueTradingDay` from `src/lib/financials/trading-day.ts`, `PRICES_TAG` from `src/lib/prices/store.ts`) **only when `pending` is empty**; a partial answer is not cached.
  - Reading → value mapping (exact): distances `(close / level − 1) × 100` for `sma20 sma50 sma200 ema21 ema50`, `goldenCross` = `(sma50 / sma200 − 1) × 100`; `supertrendUp` = close > supertrend; `macdUp` = macd > macdSignal; `aboveCloud` = close > max(cloudTop, cloudBottom); `break20` = close > dch20; `near52High` = −fromHigh52; `trending` = adx; `volSpike` = volRatio; `rsiAbove70`/`rsiBelow30` = rsi14; readings ids map 1:1 (`rsi14`, `adx`→`adx14`, `bbPctB`, `atrPct`, `volRatio`, `rsInd63`, `rsNifty63`, `mansfield`, `mom12_1`, `stochK`, `mfi14`). A reading's `unavailable` text → `why`. A ticker `loadBasket` lists as missing → every price/technical metric `why` "Prices loading" and the ticker in `pending`.

- [ ] **Step 1: Write failing tests** with fake `ProDeps`: a stock whose fake `Metrics` reads close 110, SMA 200 100 gets `aboveSma200 === 10`; a fake reading with `unavailable` puts that text in `why`; a ticker missing from the fake basket is in `pending` and has `why.rsi14 === "Prices loading"` while its `mcap` stays; a trust ticker with no holdings gets the REIT/InvIT reason; `ret1d…ret1y` come from `marketStocks` in `PERIODS` order.
- [ ] **Step 2:** Run `npx tsx --test src/lib/protables/build.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `holdings.ts` and `build.ts`.
- [ ] **Step 4:** Run it again. Expected: PASS.
- [ ] **Step 5:** Time a real cold `buildProTable("nifty500")` with `npx tsx -e` (read-only). Record the time in the commit message; above 60 s, stop and report before going on.
- [ ] **Step 6:** Commit: "Pro tables: prices, readings and shareholding per industry".

### Task 4: The API route and the picker's option flag

**Files:**
- Create: `src/app/api/industry/[slug]/pro/route.ts`
- Modify: `src/components/charts/IndustryHeatmap.tsx` (type `IndustryViewOption` gains `pro: boolean`), `src/lib/baskets/industry-views.ts` (`industryViewOptions` sets `pro`, keeps options with `heat || pools || pro`), `src/lib/analytics.ts` (`open_industry_view.view` adds `"pro"`; new events `pro_table_metric: { metric: string; on: boolean }`, `pro_table_export: { sector: string; rows: number; cols: number }`), `src/lib/analytics.test.ts`

**Interfaces:**
- Consumes: `buildProTable` (Task 3), `proTableCompanies` (Task 2, for the `pro` flag: non-empty rows).
- Produces: `GET /api/industry/[slug]/pro` → `ProTableData` JSON; 404 `{ error: "Unknown industry" }`; headers `public, s-maxage=900, stale-while-revalidate=3600` when `pending` is empty, `public, s-maxage=60` when not. `export const maxDuration = 300`.

- [ ] **Step 1:** Write failing test in `analytics.test.ts` for the two new events' names (snake_case, ≤ 40 chars) and the `"pro"` view. Run `npx tsx --test src/lib/analytics.test.ts`. Expected: FAIL.
- [ ] **Step 2:** Implement the route, the option flag and the analytics types.
- [ ] **Step 3:** Run `npx tsx --test src/lib/analytics.test.ts` and `npx tsc --noEmit`. Expected: PASS, no errors.
- [ ] **Step 4:** Start the dev server (`preview_start`), fetch `/api/industry/transmission/pro` and `/api/industry/nope/pro`. Expected: JSON with ~38 rows and `pending` shrinking to `[]` on repeat calls; 404 for `nope`.
- [ ] **Step 5:** Commit: "Pro tables: industry API".

### Task 5: Saved sets in the account (migration needs the owner's OK)

**Files:**
- Modify: `prisma/schema.prisma` (new `ProTablePref`; relation on `Profile`)
- Create: `prisma/migrations/20261206120000_pro_table_prefs/migration.sql`, `src/lib/protables/prefs.ts`, `src/app/api/pro-tables/pref/route.ts`, `src/lib/protables/prefs.test.ts`

**Interfaces:**
- Consumes: `parsePref`, `ProPref` (Task 1); `getCurrentUser` (`src/lib/auth.ts:15`); `ensureProfile` (`src/lib/profile.ts:6`).
- Produces:
  - Model: `ProTablePref { userId String @id; profile Profile @relation(fields: [userId], references: [id], onDelete: Cascade); pref Json; updatedAt DateTime @updatedAt }`. SQL header comment: "-- Pro tables: each user's picked metrics and sort. Additive only: one new table; nothing existing changes."
  - `getProPref(userId: string): Promise<ProPref | null>` (re-validated with `parsePref`); `saveProPref(userId: string, p: ProPref): Promise<void>` (upsert).
  - Pure, in `src/lib/protables/state.ts`: `readPrefBody(raw: unknown): ProPref | null` (the PUT body check: `{ pref }` object, chips array of at most 120 `{ id: string; on: boolean }`, then `parsePref`; anything else null).
  - `GET /api/pro-tables/pref` → `{ signedIn: boolean; pref: ProPref | null }` (200 when signed out); `PUT` body `{ pref }` → `{ ok: true }`, 401 signed out, 400 bad body; `Cache-Control: private, no-store`; `typeof` checks as in `src/app/api/signals/saved/route.ts`.

- [ ] **Step 1:** Write failing `prefs.test.ts` for `readPrefBody` only: a good body passes; 121 chips, a non-boolean `on`, a missing `pref`, a string body → null. **No test writes to the database** (it is the live one).
- [ ] **Step 2:** Add the model and write the migration SQL file. **Do not run it.**
- [ ] **Step 3: STOP.** Show the owner the SQL and ask for the go-ahead to apply it to the shared database: apply with `npx prisma migrate status` then `npx prisma migrate deploy` (prisma7.config.ts uses DIRECT_URL; never `npm run db:migrate` / `migrate dev` against the shared DB). Continue only on a clear yes in chat.
- [ ] **Step 4:** After the yes: apply, `npx prisma generate`, implement `prefs.ts` and the route.
- [ ] **Step 5:** Run `npx tsx --test src/lib/protables/prefs.test.ts`. Expected: PASS. Then, in the preview with the staging login, PUT a set and GET it back once (the feature's own write, after the owner's yes in Step 3).
- [ ] **Step 6:** Commit: "Pro tables: saved sets in the account".

### Task 6: The Pro tables view

**Files:**
- Create: `src/components/protables/ProTablesView.tsx` (loads data, owns state, toolbar, count line, table), `src/components/protables/ProMetricPicker.tsx`, `src/components/protables/ProChips.tsx`, `src/lib/protables/format.ts`, `src/lib/protables/format.test.ts`, `src/lib/protables/workbook.ts`, `src/lib/protables/workbook.test.ts`, `src/lib/protables/pref-store.ts` (client: browser storage + account sync)

**Interfaces:**
- Consumes: Tasks 1, 4, 5; `buildXlsx`, `Sheet` (`src/lib/xlsx.ts`); `StockLink`; `track`.
- Produces:
  - `formatCell(m: ProMetric, v: ProValue): { text: string; tone: "up" | "down" | "soft" | null }` (signedPct "+12.3%"/"−4.1%" with U+2212; crore "₹1.04L Cr" ≥ 1 lakh crore, else "₹88,000 Cr" en-IN; ordinal "87th"; yesNo "Yes"/"No"; a filter column is toned by `pass`: "up" when it passes, "soft" when not; null → "—").
  - `proTableSheets(x: { name: string; asOf: ProTableData["asOf"]; columns: ProMetric[]; rows: ProRow[]; filters: ProMetric[] }): Sheet[]` (one sheet; first rows: industry name, "Figures as of …", "Filters: …" or "No filters"; then the header row (Company, Ticker, Layer, then column labels); numbers as numbers, blanks empty; `freezeTop`). File name `pro-table-<slug>-<YYYY-MM-DD>.xlsx`.
  - `useProPref(): [ProPref, (p: ProPref) => void]`: reads `localStorage["nr-pro-table"]` (try/catch), GETs `/api/pro-tables/pref` once per page load, applies `mergePrefs`, PUTs on change debounced 800 ms when signed in; always writes the browser copy.
  - `ProTablesView({ slug, name }: { slug: string; name: string })`: fetches `/api/industry/<slug>/pro` (module-level cache per slug; retries every 10 s up to 12 times while `pending` is non-empty, as the heatmap does); renders as in the approved mock-up: toolbar (`+ Add metrics` primary, `Reset`, `Download Excel`), count line, chips, table box (`overflow-auto`, sticky header `top-0`, sticky first column `left-0`, `border-line`), footer line with the as-of dates. Sort headers are buttons with `aria-sort`. Picker: search input, group tabs that scroll sideways, sticky group headings, metrics with no figure in any row listed disabled "none in this industry"; closes on outside tap and Esc. Chip drag uses pointer events (works on iPad) and calls `moveChip`.

- [ ] **Step 1: Write failing tests**: `format.test.ts` (each format above, null, a filter's tone both ways); `workbook.test.ts` (header lines name the filters; zero rows still gives header lines; column order follows chips; a blank cell is empty, not "—"; file name).
- [ ] **Step 2:** Run `npx tsx --test src/lib/protables/format.test.ts src/lib/protables/workbook.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `format.ts`, `workbook.ts`, `pref-store.ts` and the three components.
- [ ] **Step 4:** Run the tests again and `npx tsc --noEmit`, `npx eslint src`. Expected: PASS, clean.
- [ ] **Step 5:** Commit: "Pro tables: the view".

### Task 7: Wire it into the industry page

**Files:**
- Modify: `src/components/charts/IndustryHeatmap.tsx` (`ViewId` adds `"pro"`; Pro tables button after Industry pools with `actionClass(false) + " max-sm:hidden"`, shown when `options` says `pro` for this slug; `IndustryFullView` accepts `"pro"`; `LABEL.pro = "Pro tables"`; InfoTip text: "Every listed covered company in this industry, with the figures you pick as columns. ✕ on a chip hides its column; tap the chip to bring it back. ⏷ chips keep only the companies that pass. Tap a heading to sort. Pick another industry above."; on phones (`PHONE_QUERY` pattern from `src/components/signals/SignalsGate.tsx`) the body shows the spec's phone message and a "Back to the industry" button that closes the view)
- Modify: `src/app/sector/[slug]/page.tsx` (desktop labels: `Open basket`, `Bottlenecks`, `Curated report`; phone labels unchanged)
- Modify: `src/app/llms.txt/route.ts` (one line after the coverage line: every industry page has a Stock heatmap, Industry pools and Pro tables, a sortable table of its listed covered companies with chosen fundamentals, returns, technical readings, projections and shareholding) and `src/app/seo.test.ts` (asserts that line)

- [ ] **Step 1:** Add the `seo.test.ts` assertion. Run `npx tsx --test src/app/seo.test.ts`. Expected: FAIL.
- [ ] **Step 2:** Make the changes above.
- [ ] **Step 3:** Run `npm test`, `npx tsc --noEmit`, `npx eslint src scripts`, `npm run validate:content`, `npm run build`. Expected: all pass.
- [ ] **Step 4:** In the preview: `/sector/transmission` at 1280 and 1440 px — every button on one line; at 768 — row wraps, Pro tables there; at 390 — no Pro tables button; `?view=pro&sector=transmission` at 390 — the phone message. Open the view at 1440: picker search, add/remove, ✕ and re-show, drag a chip, sort every kind of column both ways, ⏷ Above SMA 200 on and off, switch to Railways (chips and sort kept), Download Excel opens in a spreadsheet app, light and dark. Then `?view=pro&sector=nifty500` cold. Signed out then signed in (staging login): the set follows the rules in the spec.
- [ ] **Step 5:** Commit: "Pro tables: industry page button and view".

### Task 8: Neutral review and staging

- [ ] **Step 1:** A fresh agent reviews the branch against the spec and the mock-up at 360/375/390/768/1280/1440/1920 in light and dark (SOP Gate 7), plus a final regression pass of the industry page's other buttons and views.
- [ ] **Step 2:** Fix what it finds; re-run Task 7 Step 3.
- [ ] **Step 3:** On the owner's OK, merge to `staging` and tell the owner it is pushed. `main` only on the owner's word via a merged PR with the Vercel check green.
