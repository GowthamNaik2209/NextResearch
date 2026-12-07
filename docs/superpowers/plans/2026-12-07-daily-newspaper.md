# NextResearch Daily Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A daily edition of the previous IST day at `/daily`, built before midnight and visible from 12:00:00 am IST, with a personal section for signed-in users and the 8 am email as its teaser.

**Architecture:** Evening jobs store headlines and filings for every covered company; an 11:15 pm build (retry 11:40 pm) assembles the shared edition into one `DailyEdition` row with a `publishAt` gate; `/daily` reads the newest row whose `publishAt` has passed and renders the personal section per request from stored data. Every source is read on its own and a failed one hides its section.

**Tech Stack:** Next.js 16.3 (App Router; read `node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md` before Task 12), Prisma 7 + Postgres (Supabase, shared with production), Vercel Cron, `node:test` via `tsx --test`, Tailwind, Resend, Playwright (new dev dependency, Task 14).

**Spec:** `docs/superpowers/specs/2026-12-07-daily-newspaper-design.md` (read it whole); mock-up `docs/superpowers/mockups/daily-2026-12-08.html` is the layout reference.

## Global Constraints

- The edition dated D+1 covers IST day D; it is visible from `publishAt` = 12:00:00 am IST on D+1 (= D 18:30:00 UTC), never before. Frozen after the 11:40 pm retry.
- Crons (UTC, every day): news sweep `30 12 * * *`, `30 14 * * *`, `30 16 * * *`, `35 17 * * *`; build `45 17 * * *`, `10 18 * * *`; missed-build check `25 18 * * *`. Email build/send keep their Mon–Fri times.
- Six text sizes only (phone / ≥1024 px): masthead 40/56, lead 28/40, section 22/28, story 17/18, body 15/16, labels 13; 12 px only for chart axis labels.
- Numbers: Indian grouping; ₹ cr; daily moves 2 decimals, longer periods 1; always signed with "+" or "−" (U+2212); number+unit never wraps; times "9:07 pm".
- No "…" truncation anywhere; industry names from the short-name list; tables ≤4 columns on phones.
- No advice: no buy/sell lists, broker targets or rating changes, grey-market premiums, F&O levels. Reuse the filters in `src/lib/live/news.ts`.
- Wording: "covered companies", never "our companies"; footer "For information only, not investment advice."
- Company figures only from the company table (`FinancialSnapshot`, one snapshot); prices only from the price store.
- A size the filing does not state is "not stated"; never estimated.
- The database is shared with production: **no migration is applied and no row written outside tests' read paths without the owner's OK** (Task 1 stops for it).
- Every cron route uses `cronAuthorized` from `src/lib/cron-auth.ts`; `DAILY_ENABLED=0` turns the jobs off.
- Release per `docs/SOP-NEW-MODULE.md` Gate 6b and Gate 7: staging first; `main` only on the owner's word.
- Tests: `npm test` (`--test-concurrency=1` if the pooler drops). Unit tests take plain data; no test writes to the database.

## Review Focus

1. **Midnight boundary:** a request at 11:59:59.999 pm IST gets the previous edition, one at 12:00:00.000 am gets the new one; a build that finishes at 12:03 am must not change an already-published edition. Tests in Task 2 and Task 10.
2. **Buyback per-share price read as the total:** "1,400 per share, totaling Rs. 200 crores" must size as ₹200 cr, not ₹1,400 cr; "INR 4,397.69 Million" is ₹439.77 cr. Tests in Task 4.
3. **Every upstream down at build time** (NSE, Yahoo, Screener): the edition still builds with news only, records which sources failed in `notes`, and renders no empty market section. Test in Task 10.
4. **Personal data leaking into shared HTML:** a signed-out request and a search-engine fetch of `/daily` contain no watchlist text even right after a signed-in request; a signed-in user with an empty watchlist sees the empty-state line, not a broken section. Tests in Task 11 and Task 12.
5. **A weekday NSE holiday** (no Nifty bar for day D) is treated as a closed day: spotlight shown, market sections hidden, email uses the last close. Tests in Task 2 and Task 9.

---

### Task 1: Database tables

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20261208120000_daily_edition/migration.sql`

**Interfaces:**
- Produces: Prisma models `DailyEdition`, `StoredHeadline`, `StoredFiling`, `DailyRun`; enum value names below are used by every later task.

- [ ] **Step 1: Add the models** (comment each like the existing ones):
  - `DailyEdition { covers DateTime @id @db.Date; editionDate DateTime @unique @db.Date; publishAt DateTime; builtAt DateTime @default(now()); status String /* "built" | "partial" */; marketDay Boolean; spotlight String?; data Json; notes String[] @default([]) ; @@index([publishAt]) }`
  - `StoredHeadline { url String @id; ticker String; sectorSlug String; headline String; source String; publishedAt DateTime; fetchedAt DateTime @default(now()); editionCovers DateTime? @db.Date; @@index([publishedAt]); @@index([ticker, publishedAt]) }`
  - `StoredFiling { key String @id /* NSE seq id, else the PDF url */; ticker String; type String; subject String; summary String; url String; filedAt DateTime; valueCr Float?; editionCovers DateTime? @db.Date; @@index([filedAt]); @@index([ticker, filedAt]) }`
  - `DailyRun { id String @id @default(cuid()); day DateTime @db.Date; kind String /* "sweep" */; cursor Int @default(0); total Int @default(0); leaseUntil DateTime?; finishedAt DateTime?; startedAt DateTime @default(now()); @@unique([day, kind]) }`
- [ ] **Step 2:** Write the migration SQL by hand in the folder's existing style (see `20261206120000_pro_table_prefs/migration.sql`); run `npx prisma validate` and `npx prisma generate`. Expected: both succeed.
- [ ] **Step 3: STOP. Ask the owner** to approve applying the migration to the shared database (it only creates four new tables). Apply only on a clear yes: `npx prisma migrate deploy`.
- [ ] **Step 4: Commit** `prisma/schema.prisma` and the migration folder: `git commit -m "Daily: edition, stored headline/filing and run tables"`.

### Task 2: Edition dates and the publish gate

**Files:**
- Create: `src/lib/daily/dates.ts`, `src/lib/daily/types.ts`, `src/lib/daily/dates.test.ts`

**Interfaces:**
- Produces:
  - `publishAtFor(editionDate: string): Date` — "YYYY-MM-DD" → that day 00:00 IST as a UTC instant.
  - `coversFor(editionDate: string): string` and `editionDateFor(covers: string): string`.
  - `istDay(ts: number): string` — the IST calendar day of an instant.
  - `buildCovers(now: Date): string` — the IST day a build running at `now` covers (the IST date of `now`).
  - `isPublished(publishAt: Date, now: Date): boolean` — `now >= publishAt`.
  - `types.ts`: `EditionData` (all shared sections, each optional so a failed source drops out: `global`, `market`, `brief30`, `lead`, `stories`, `afterBell`, `late`, `results`, `tape`, `industries`, `filings`, `flows`, `ahead`, `spotlight`), and one exported type per section named `GlobalRow`, `MarketPart`, `Story`, `SizedFiling`, `ResultRow`, `TapePart`, `IndustryBlock`, `FlowsPart`, `AheadItem`, `SpotlightPart`. Fields follow the spec's section table; plain data only (it goes through JSON).

- [ ] **Step 1: Write the failing tests**
```ts
test("publishAt is 00:00 IST on the edition date", () => {
  assert.equal(publishAtFor("2026-12-08").toISOString(), "2026-12-07T18:30:00.000Z");
});
test("the edition dated D+1 covers D", () => {
  assert.equal(coversFor("2026-12-08"), "2026-12-07");
  assert.equal(editionDateFor("2026-12-31"), "2027-01-01");
});
test("the gate flips at exactly midnight IST", () => {
  const p = publishAtFor("2026-12-08");
  assert.equal(isPublished(p, new Date("2026-12-07T18:29:59.999Z")), false);
  assert.equal(isPublished(p, new Date("2026-12-07T18:30:00.000Z")), true);
});
test("a build at 11:15 pm IST covers that IST day", () => {
  assert.equal(buildCovers(new Date("2026-12-07T17:45:00Z")), "2026-12-07");
  assert.equal(istDay(Date.parse("2026-12-07T18:31:00Z")), "2026-12-08");
});
```
- [ ] **Step 2:** `npx tsx --test src/lib/daily/dates.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `dates.ts` and `types.ts`.
- [ ] **Step 4:** Run the test → PASS.
- [ ] **Step 5: Commit** `git commit -m "Daily: edition dates and publish gate"`.

### Task 3: Formatting helpers and short names

**Files:**
- Create: `src/lib/daily/format.ts`, `src/lib/daily/short-names.ts`, `src/lib/daily/format.test.ts`

**Interfaces:**
- Produces: `signedPct(v: number, decimals: 1 | 2): string` ("+0.87%", "−5.39%", "0.00%"); `signedCr(v: number): string` ("+₹684 cr", "−₹1,250 cr"); `timeIst(ts: number): string` ("9:07 pm", "12:00 pm", "8:56 am"); `inrPrice(v: number): string` ("₹2,664.60"); `shortName(slug: string): { bar: string; headline: string }`.

- [ ] **Step 1: Write the failing tests**
```ts
test("moves are signed with the true minus", () => {
  assert.equal(signedPct(0.865, 2), "+0.87%");
  assert.equal(signedPct(-5.389, 2), "−5.39%");
  assert.equal(signedPct(0, 2), "0.00%");
  assert.equal(signedPct(9.44, 1), "+9.4%");
});
test("money and times", () => {
  assert.equal(signedCr(3344.6), "+₹3,345 cr");
  assert.equal(timeIst(Date.parse("2026-12-07T15:37:00Z")), "9:07 pm");
  assert.equal(inrPrice(2664.6), "₹2,664.60");
});
test("every live industry and policy module has a short name", () => {
  for (const s of listSectors().filter((x) => !x.muted && x.category !== "index")) {
    const n = shortName(s.slug);
    assert.ok(n.bar && n.bar.length <= 30, s.slug);
  }
  assert.equal(shortName("itservices").headline, "IT");
});
```
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. `short-names.ts` is a hand map slug → `{ bar, headline }` for every live module, using the mock-up's bar names (e.g. `itservices` → `{ bar: "IT Services & GCCs", headline: "IT" }`); unknown slugs fall back to the module name.
- [ ] **Step 4:** Run → PASS. **Step 5: Commit** `"Daily: number formats and short names"`.

### Task 4: Filing sizes and clean-up

**Files:**
- Create: `src/lib/daily/sizing.ts`, `src/lib/daily/clean.ts`, `src/lib/daily/sizing.test.ts`

**Interfaces:**
- Produces: `parseValueCr(summary: string): number | null`; `sizeLine(f: { type: FilingType; subject: string; summary: string; valueCr: number | null }, co: { revenueCr: number | null; netProfitCr: number | null; mcapCr: number | null; close: number | null; fy: number }): string | null`; `dedupeFilings<T extends { ticker: string; type: string; summary: string }>(fs: T[]): T[]`; `isRoundTrip(deals: { symbol: string; clientName: string; side: "BUY" | "SELL"; day: string }[], d: same): boolean`.

- [ ] **Step 1: Write the failing tests** (strings from real 7 Dec filings)
```ts
test("values are read in ₹ crore", () => {
  assert.equal(parseValueCr("received orders aggregating to INR 4,397.69 Million from DRDO"), 439.769);
  assert.equal(parseValueCr("capital expenditure of Rs. 242.10 crore for a greenfield project"), 242.1);
  assert.equal(parseValueCr("buyback of up to 14,28,571 equity shares at Rs. 1,400 per share, totaling Rs. 200 crores"), 200);
  assert.equal(parseValueCr("LoI from HDFC Bank worth Rs. 159 crore"), 159);
  assert.equal(parseValueCr("a contract of Rs 50 lakh"), 0.5);
  assert.equal(parseValueCr("orders of Rs 100 crore and Rs 300 crore"), null);
  assert.equal(parseValueCr("has informed the Exchange about Resignation of Director"), null);
});
test("sizes compare with the company's own figures", () => {
  assert.equal(sizeLine({ type: "orders", subject: "", summary: "", valueCr: 439.77 }, { revenueCr: 904, netProfitCr: 107, mcapCr: 16421, close: 441.75, fy: 2026 }), "49% of FY26 revenue");
  assert.equal(sizeLine({ type: "payouts", subject: "General Updates", summary: "buyback ... at Rs. 1,400 per share, totaling Rs. 200 crores", valueCr: 200 }, { revenueCr: 1405, netProfitCr: 148, mcapCr: 5269, close: 1104.6, fy: 2026 }), "27% above the day's close · 3.8% of market value");
  assert.equal(sizeLine({ type: "orders", subject: "Capacity addition", summary: "capital expenditure of Rs. 242.10 crore", valueCr: 242.1 }, { revenueCr: 14596, netProfitCr: 952, mcapCr: 35231, close: 2505.4, fy: 2026 }), "25% of FY26 net profit");
  assert.equal(sizeLine({ type: "orders", subject: "Capacity addition", summary: "capex", valueCr: 50 }, { revenueCr: 953, netProfitCr: -52, mcapCr: 6121, close: 4146.9, fy: 2026 }), null);
  assert.equal(sizeLine({ type: "deals", subject: "Acquisition", summary: "acquisition of 99.20 percent of Gleneagles from promoter", valueCr: null }, { revenueCr: 9128, netProfitCr: 1064, mcapCr: 65791, close: 871, fy: 2026 }), "Value not stated · related-party deal");
});
test("repeats collapse and round trips are spotted", () => {
  const f = { ticker: "FORTIS", type: "deals", summary: "Fortis Healthcare Limited board approved the acquisition of approximately 99.20 percent" };
  assert.equal(dedupeFilings([f, { ...f }, { ...f, summary: f.summary + " of Gleneagles" }]).length, 1);
  const buy = { symbol: "TATAELXSI", clientName: "GRAVITON RESEARCH CAPITAL LLP", side: "BUY" as const, day: "2026-12-07" };
  assert.equal(isRoundTrip([buy, { ...buy, side: "SELL" }], buy), true);
  assert.equal(isRoundTrip([buy], buy), false);
});
```
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Rules: a number immediately followed by "per share"/"per equity share" is never a total; two or more different totals → null; capex is a filing whose subject or summary says "capital expenditure"/"Capacity addition"; buybacks are payouts whose summary says "buyback"; dedupe key = ticker + type + the first 80 characters of the lower-cased, whitespace-squashed summary.
- [ ] **Step 4:** Run → PASS. **Step 5: Commit** `"Daily: filing sizes, repeats and round trips"`.

### Task 5: Stored filings and late arrivals

**Files:**
- Modify: `src/lib/live/filings.ts` (export a day reader)
- Create: `src/lib/daily/filings-store.ts`, `src/lib/daily/filings-store.test.ts`

**Interfaces:**
- Consumes: `parseValueCr`, `dedupeFilings` (Task 4); `istDay` (Task 2).
- Produces: in `live/filings.ts` `getFilingsForDay(day: string): Promise<FilingItem[] | null>` (NSE market-wide for `from=to=day`, covered companies only, uncached; null when NSE fails); in `filings-store.ts` `storeFilings(items: FilingItem[]): Promise<number>`, `filingKey(f: Filing): string`, `pickLate(stored: { key: string; filedAt: Date; editionCovers: Date | null }[], prevCovers: string): string[]` (keys filed on `prevCovers` and not in any edition).

- [ ] **Step 1: Write the failing test** for `pickLate` and `filingKey` (pure): an item filed 2026-12-07 23:50 IST with `editionCovers` null is late for prevCovers "2026-12-07"; one already marked with an edition is not; one filed on 2026-12-08 is not.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Check `parseAnnouncements` in `classify.ts` for NSE's id field (`seq_id` in `__fixtures__/nse-announcements.json`) and use it as the key, else the PDF URL. `storeFilings` upserts by key and never clears `editionCovers`.
- [ ] **Step 4:** Run → PASS. **Step 5: Commit** `"Daily: stored filings and late arrivals"`.

### Task 6: News sweep

**Files:**
- Modify: `src/lib/live/news.ts` (export `liveForCompany`, renamed nothing)
- Create: `src/lib/daily/sweep.ts`, `src/lib/daily/sweep.test.ts`, `src/app/api/daily/sweep/route.ts`
- Modify: `vercel.json` (the four sweep crons)

**Interfaces:**
- Consumes: `DailyRun`, `StoredHeadline` (Task 1); `istDay` (Task 2).
- Produces: `sweepCompanies(): CompanyMetrics[]` (every covered company, each once, under its home industry); `nextChunk(cursor: number, total: number, size: number): [number, number] | null`; `runSweep(deadlineMs: number): Promise<{ day: string; done: number; total: number; stored: number }>`.

- [ ] **Step 1: Write the failing tests**: `sweepCompanies()` has no duplicate tickers and includes every ticker in `listCompanyMetrics()` with centrality ≥ `CORE_CENTRALITY`; `nextChunk(0, 935, 60)` → `[0, 60]`, `nextChunk(900, 935, 60)` → `[900, 935]`, `nextChunk(935, 935, 60)` → `null`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. One `DailyRun` row per IST day with `kind: "sweep"`; a run claims the lease (`leaseUntil` = now + 4 min), works chunks of 60 companies at 6 at a time until `deadlineMs`, saves `cursor`, releases. When the cursor reaches the end it starts again from 0 (later sweeps refresh). Each headline is upserted by URL; `editionCovers` is never touched here. The route has `maxDuration = 300`, passes a deadline of 270 s, and returns the result JSON. Also delete headlines and filings older than 14 days at the end of the 6 pm run.
- [ ] **Step 4:** Run → PASS. **Step 5:** Add crons `30 12 * * *`, `30 14 * * *`, `30 16 * * *`, `35 17 * * *` for `/api/daily/sweep`. **Step 6: Commit** `"Daily: evening news sweep"`.

### Task 7: Global strip, VIX and the tape

**Files:**
- Create: `src/lib/daily/global.ts`, `src/lib/daily/tape.ts`, `src/lib/daily/market-data.test.ts`

**Interfaces:**
- Produces: `GLOBAL_SYMBOLS` (`BZ=F` Brent, `INR=X` USD/INR, `GC=F` gold, `^TNX` US 10-year, `^GSPC` S&P 500, `^IXIC` Nasdaq, `^FTSE` FTSE 100; `us: true` on the last three US ones and `^TNX`); `lastCompleted(points: PricePoint[], buildDay: string, us: boolean): { day: string; close: number; prev: number } | null`; `globalStrip(buildDay: string): Promise<GlobalRow[]>` (adds RBI repo from `MARKET.rf`); `parseIndiaVix(csv: string): { close: number; prev: number } | null` (NSE `ind_close_all_DDMMYYYY.csv`, row "India VIX"); `type Bar = { day: string; close: number; high: number | null; low: number | null; volume: number | null }`; `tape(bars: Map<string, Bar[]>, day: string): TapePart` with `isNewHigh(close: number, prior: Bar[]): boolean`, `isNewLow`, `volumeMultiple(today: number, prior: (number | null)[]): number | null`.

- [ ] **Step 1: Write the failing tests**:
  - `lastCompleted` for a US symbol with bars dated 12-04 and 12-07 and buildDay "2026-12-07" returns the 12-04 bar; for Brent it returns 12-07.
  - `isNewHigh(963.05, prior)` true when the highest high of 250 prior bars is 952.5; false with only 150 prior bars.
  - `volumeMultiple(3_000_000, Array(20).fill(1_000_000))` → 3; with 10 prior bars → null.
  - `parseIndiaVix` on a two-line fixture CSV with the header NSE uses and an "India VIX" row returns its close and previous close.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Highs use the previous 250 sessions and need ≥200; spikes need ≥15 of the previous 20 volumes and a multiple ≥3; groups highs by home industry; spikes carry `roundTrip: boolean` from `isRoundTrip` (Task 4). VIX is fetched with `fetchText` from `src/lib/flows/nse.ts` at `https://nsearchives.nseindia.com/content/indices/ind_close_all_<DDMMYYYY>.csv`; save one real file as `src/lib/daily/__fixtures__/ind_close_all.csv`.
- [ ] **Step 4:** Run → PASS. **Step 5: Commit** `"Daily: global strip, India VIX, highs and volume"`.

### Task 8: Results and the week ahead

**Files:**
- Modify: `src/lib/live/screener-company.ts` (add a quarterly parser)
- Create: `src/lib/daily/results.ts`, `src/lib/daily/calendar.ts`, `src/lib/daily/results.test.ts`, fixtures under `src/lib/daily/__fixtures__/`

**Interfaces:**
- Produces: `parseQuarters(html: string): { quarters: string[]; sales: (number|null)[]; opm: (number|null)[]; netProfit: (number|null)[] } | null`; `resultRow(q, ticker, move): ResultRow` (latest quarter vs the same quarter a year earlier, index −1 vs −5); `isReported(f: Filing): boolean` (results type, not a clarification request or resubmission); `parseCorporateActions(json: unknown): AheadItem[]`, `parseBoardMeetings(json: unknown): AheadItem[]`, `weekAhead(from: string, days: 7): Promise<AheadItem[]>`.

- [ ] **Step 1:** Save a real Screener page for Intellect Design Arena (`/company/INTELLECT/consolidated/`) and one real response each from NSE `api/corporates-corporateActions` and `api/corporate-board-meetings` as fixtures.
- [ ] **Step 2: Write the failing tests**:
  - `resultRow` from the Intellect fixture for "Sep 2026": revenue 847 (+11.7% YoY), operating margin 20 (0 pt change), net profit 104 (+2.0%).
  - `isReported` false for subject "Clarification - Financial Results" and for a summary containing "resubmitted".
  - `parseCorporateActions` keeps ex-dividend and record dates for covered companies only, each as `{ day, what: "<company> ex-dividend" }`; `parseBoardMeetings` keeps meetings whose purpose mentions financial results.
- [ ] **Step 3:** Run → FAIL. **Step 4:** Implement. NSE calls go through `fetchText`; the IPO listings and `keyDates()` from `src/lib/brief/key-dates.ts` join the week ahead.
- [ ] **Step 5:** Run → PASS. **Step 6: Commit** `"Daily: results scorecard and week ahead"`.

### Task 9: Stories, lead, In 30 seconds and the closed-day spotlight

**Files:**
- Create: `src/lib/daily/stories.ts`, `src/lib/daily/spotlight.ts`, `src/lib/daily/stories.test.ts`

**Interfaces:**
- Consumes: section types (Task 2), formats and short names (Task 3).
- Produces: `type StoryCandidate = { kind: "headline" | "filing"; ticker: string; industry: string; text: string; source: string; url: string; ts: number; mcapCr: number | null; sizePctOfRevenue: number | null; outlets: number; movePct: number | null }`; `rankStories(cands: StoryCandidate[], n = 7): Story[]`; `fitHeadline(s: string, max = 110): string`; `leadHeadline(m: { niftyPct: number; niftyClose: number; industry: { slug: string; ret: number }; names: { name: string; pct: number }[] }): string`; `closedLead(top: Story): { headline: string; dek: string }`; `brief30(e: EditionData, personal?: string): string[]` (exactly 5 lines); `spotlightOrder(slugs: string[]): string[]`; `nextSpotlight(order: string[], previous: string | null, has1M: (slug: string) => boolean): string`; `buildSpotlight(slug: string, asOf: string): Promise<SpotlightPart>`.

- [ ] **Step 1: Write the failing tests**:
  - `leadHeadline({ niftyPct: 0.865, niftyClose: 25921.2, industry: { slug: "itservices", ret: 2.5 }, names: [{name:"TCS",pct:4.66},{name:"Infosys",pct:4.32},{name:"HCL Tech",pct:5.09}] })` → `"IT lifts the Nifty 0.9% to 25,921 as TCS, Infosys and HCL Tech climb 4–5%"`; with negative values it says "drags" and "fall".
  - `rankStories`: never two stories for one company, never three for one industry; a headline matching `NOISE_TITLE` (e.g. "Citi downgrades … target ₹1,500" — extend the filter with `\b(downgrades?|upgrades?)\b.*\b(target|rating)\b` if it does not match) is dropped; a filing sized ≥10% of revenue outranks a plain headline about a smaller company.
  - `fitHeadline` leaves a 100-character headline alone and cuts a 140-character one at a word boundary to ≤110 characters with no "…".
  - `brief30` returns 5 lines; on a closed day it has no market or flows line and has one spotlight line.
  - `nextSpotlight(["autos","banks","itservices"], "banks", () => true)` → `"itservices"`; after the last it wraps to the first; a slug failing `has1M` is skipped; `previous` null starts at the first.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Lead industry = the sector (not policy, not index) with the largest 1D move in the Nifty's direction; names = its three largest companies by market value that moved that way; range shows rounded min–max. Spotlight data per the spec's "Closed-day spotlight": basket returns 1W/1M/3M/1Y/3Y vs Nifty 50 (`readBasketReturns`), five largest companies with 1-month move and FY26 revenue growth, past-week 52-week highs, past-week stored headlines and filings, links to `/sector/<slug>` and its Pro table.
- [ ] **Step 4:** Run → PASS. **Step 5: Commit** `"Daily: story ranking, lead, 30-second box and spotlight"`.

### Task 10: The edition build and the missed-build alert

**Files:**
- Create: `src/lib/daily/build.ts`, `src/lib/daily/build.test.ts`, `src/app/api/daily/build/route.ts`, `src/app/api/daily/check/route.ts`
- Modify: `vercel.json`

**Interfaces:**
- Consumes: Tasks 2–9; `buildMarketBrief` pieces in `src/lib/brief/market.ts` (index closes, flows, breadth) — import them, do not copy.
- Produces: `type EditionInputs = { covers: string; nifty: Bar[] | null; indices: IndexClose[] | null; flows: BriefFlows | null; breadth: Breadth | null; vix: { close: number; prev: number } | null; global: GlobalRow[] | null; basket1D: Record<string, number> | null; bars: Map<string, Bar[]> | null; headlines: StoredHeadline[]; filings: StoredFiling[]; late: StoredFiling[]; deals: DealView[] | null; results: ResultRow[] | null; ahead: AheadItem[] | null; companies: Map<string, { revenueCr: number | null; netProfitCr: number | null; mcapCr: number | null; fy: number }>; previousSpotlight: string | null }`; `assembleEdition(inputs: EditionInputs): { data: EditionData; notes: string[]; marketDay: boolean; spotlight: string | null }` (pure; `EditionInputs` holds every fetched source or `null` for a failed one); `buildEdition(now: Date): Promise<{ status: "built" | "partial" | "published-already"; covers: string; notes: string[] }>`; `checkMissed(now: Date): Promise<boolean>`.

- [ ] **Step 1: Write the failing tests** for `assembleEdition`:
  - all market sources `null` (NSE, Yahoo, Screener down) and 20 headlines → `marketDay` from the price store input, `data.market`, `data.global`, `data.results` absent, `data.stories` present, `notes` lists each missing source.
  - no Nifty bar for day D (weekday holiday) → `marketDay: false`, `spotlight` set, `data.market` absent.
  - late filings input → `data.late` holds them, and they are not counted in `data.filings` totals.
  - industries: a block only for an industry with a headline or a material filing on D; the bar list holds every live industry and policy module; the quiet count equals modules with neither.
  - after the bell holds only filings with `filedAt` after 3:30 pm IST on D, newest first, each with `sizeLine`.
  - `canWrite(publishAt, now)` (exported, = `!isPublished`) is false at 12:00:00 am and after, so a build finishing at 12:03 am returns `"published-already"` and writes nothing.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `buildEdition`: covers = `buildCovers(now)`; refuse with `"published-already"` when the row's `publishAt` ≤ now; gather sources in parallel, each in its own try (as `settle` in `market.ts`); store filings for D (Task 5) first; upsert the row; mark the used headlines' and filings' `editionCovers`. Spotlight: previous closed-day edition's `spotlight` from the table. The build route: `maxDuration = 300`, `DAILY_ENABLED=0` → `{ status: "disabled" }`. `checkMissed`: if no row exists for the covers day at 11:55 pm IST, email the owner via `sendBatch` (`src/lib/brief/mailer.ts`) to `DAILY_ALERT_TO` (set to the owner's NextResearch address in Vercel env) and return true.
- [ ] **Step 4:** Run → PASS. **Step 5:** Crons `45 17 * * *`, `10 18 * * *` → `/api/daily/build`; `25 18 * * *` → `/api/daily/check`. **Step 6: Commit** `"Daily: edition build, retry and missed-build alert"`.

### Task 11: Reading editions and the personal section

**Files:**
- Create: `src/lib/daily/read.ts`, `src/lib/daily/personal.ts`, `src/lib/daily/personal.test.ts`

**Interfaces:**
- Produces: `type EditionRow = { covers: string; editionDate: string; publishAt: Date; marketDay: boolean; spotlight: string | null; data: EditionData; notes: string[] }`; `type PersonalPart = { empty: true; line: string } | { empty: false; alerts: string[]; stocks: WatchRow[]; news: Story[]; industries: { slug: string; ret: number }[]; baskets: { name: string; ret: number }[]; ahead: AheadItem[] }`; `latestPublished(now: Date): Promise<EditionRow | null>`; `editionByDate(editionDate: string, now: Date): Promise<EditionRow | null>` (null for future or missing); `listEditions(now: Date): Promise<{ editionDate: string; headline: string }[]>`; `personalFor(userId: string, e: EditionRow): Promise<PersonalPart>`; pure `personalPart(input: PersonalInput): PersonalPart`.

- [ ] **Step 1: Write the failing tests** for `personalPart`:
  - alerts: a 52-week high, a crossed level (`crossedLevel` from `src/lib/brief/watchlist.ts`), a `SignalEvent` on D, a filing on a saved stock (after-the-bell flagged when filed after 3:30 pm), and a late filing from the `late` block.
  - a saved stock that moved −5.39% with no headline or filing gets "fell 5.4% with no news or filing on <day>"; one that moved 2% does not.
  - followed industries come first, each with its 1D move; baskets carry their day move.
  - an empty watchlist returns `{ empty: true }` and the section's empty-state line.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Reads use stored data only: price store, `SignalEvent`, `StoredHeadline` (published on D), the edition's filings and late block, `IndustryFollow`, baskets (day move via the existing basket return code). `personalFor` only for the latest edition (spec).
- [ ] **Step 4:** Run → PASS. **Step 5: Commit** `"Daily: reading editions and the personal section"`.

### Task 12: Pages, navigation and SEO

**Files:**
- Create: `src/app/daily/page.tsx`, `src/app/daily/[date]/page.tsx`, `src/app/daily/editions/page.tsx`, `src/app/daily/fixture/page.tsx`, `src/components/daily/*` (one component per section; `NiftyChart` and the section chip row are the only client components)
- Modify: `src/components/NavPill.tsx` (`SECTIONS`), `src/app/globals.css` (the six sizes as theme tokens), `src/app/sitemap.ts`, `src/app/llms.txt/route.ts`, `src/app/seo.test.ts`

**Interfaces:**
- Consumes: Task 11's readers; Task 2's types.
- Produces: `<Edition data={EditionData} personal={PersonalPart | "signed-out" | "archive"} />`.

- [ ] **Step 1: Write the failing tests**: in `src/components/daily/edition.test.tsx`, render `<Edition personal="signed-out" />` and `<Edition personal="archive" />` from the fixture with `renderToStaticMarkup` and assert the HTML contains none of the fixture watchlist's stock names in the watchlist section and does contain the sign-up card or the today's-edition line; in `seo.test.ts`: `/daily` and `/daily/[date]` have canonicals, `shareMeta`, `<JsonLd>`, a sitemap entry (`/daily` plus one per published edition from `listEditions`) and an llms.txt line; `/daily/fixture` is `index: false`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Pages are `force-dynamic` (as `/baskets/signals`) so the gate is read on every request; the frozen `data` is read through `unstable_cache` keyed by edition date. The personal section renders only for a signed-in user on the latest edition; past editions show the "your watchlist is in today's edition" line. Add `{ href: "/daily", shortcut: "D", label: "Daily", match: ["/daily"] }` to `SECTIONS` between Updates and How it works; check the pill still fits at 1024 px. One `<h1>` "NextResearch Daily"; one i button in the masthead. `/daily/fixture` renders `src/lib/daily/__fixtures__/edition-2026-12-07.json` only when `DAILY_FIXTURE=1`, else `notFound()`. Build that fixture from the mock-up's data arrays, typed as `EditionData` plus a sample `PersonalPart`, with a closed-day variant `edition-2026-12-06.json` showing a spotlight.
- [ ] **Step 4:** Run `npm test` → PASS. Open `/daily/fixture` locally at 375 and 1280 and compare with the mock-up.
- [ ] **Step 5: Commit** `"Daily: pages, navigation and search wiring"`.

### Task 13: The 8 am email becomes a teaser

**Files:**
- Modify: `src/lib/brief/run.ts`, `src/lib/brief/email.ts`, `src/lib/brief/types.ts`, `src/lib/brief/brief.test.ts`

**Interfaces:**
- Consumes: `latestPublished` (Task 11), `personalPart` alert counts.
- Produces: `teaserEmail(e: EditionRow, alerts: number, headlines: number, us: GlobalRow[], links: BriefLinks): BriefEmail`.

- [ ] **Step 1: Write the failing tests**: the subject is the edition lead + its top after-the-bell item; the body has the market line, an "Overnight:" line built from US closes completed after the edition was built, "Your watchlist: 2 alerts, 2 headlines", and a button to `/daily/<editionDate>`; for a closed-day edition the market line is "Friday's close: Nifty 25,921" linking to that close's edition.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; `MorningBrief` and `BriefSend` key on the send day (no schema change: the `day` column now holds the send day). Recipients, opt-out and unsubscribe stay as they are.
- [ ] **Step 4:** Run → PASS. **Step 5: Commit** `"Daily: the morning email becomes the edition's teaser"`.

### Task 14: Rendering test

**Files:**
- Create: `scripts/check-daily-render.ts`
- Modify: `package.json` (dev dependency `playwright`, script `"check:daily": "tsx scripts/check-daily-render.ts"`)

- [ ] **Step 1:** Write the script: start from a base URL argument (default `http://localhost:3000`), open `/daily/fixture` and `/daily/fixture?closed=1` at widths 360, 375, 768, 1024, 1280 in light and dark (`data-theme`), and fail (exit 1, listing each) on: page `scrollWidth` > viewport; any element in `main`/`header` (outside the section chip row and SVGs) with `scrollWidth > clientWidth + 1`; any text under 12 px; overlapping chart label boxes; "NaN" or "undefined" in the page text. Save a screenshot per width and theme to `.daily-render/`. The checks used on the mock-up (this session) are the starting point.
- [ ] **Step 2:** Run against `DAILY_FIXTURE=1 npm run dev`: `npm run check:daily`. Expected: "all 20 views clean". Fix any failure in the components, not the check.
- [ ] **Step 3: Commit** `"Daily: rendering test"`.

### Task 15: Release

- [ ] **Step 1:** Gate 7 checks: types, lint (`src scripts`), `npm test`, `npm run check:daily`, production build.
- [ ] **Step 2:** Neutral review by a fresh agent per Gate 7 (phones 360/375/390, tablet 768, desktop 1280/1440/1920, light and dark), then fix and run a regression pass by finding number.
- [ ] **Step 3:** Push to `staging`. Crons do not run there: call `/api/daily/sweep` and `/api/daily/build` by hand with `CRON_SECRET`, then check the midnight flip by building with `publishAt` a few minutes ahead (a staging-only `?publishInMinutes=` parameter on the build route, refused in production).
- [ ] **Step 4:** Add the four new jobs to the ops dashboard's `tracked.json` with today's date. Set `DAILY_ALERT_TO` in Vercel.
- [ ] **Step 5:** `main` only on the owner's word, via a merged PR; then fetch the live `/daily`, `/sitemap.xml` and `/llms.txt` and check title, canonical, `<h1>` and structured data.
