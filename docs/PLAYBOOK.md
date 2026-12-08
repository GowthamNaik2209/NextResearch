# Playbook

Step-by-step recipes for the work that keeps coming back, and what went wrong last time.
[ARCHITECTURE.md](ARCHITECTURE.md) explains how the pieces fit; this file is *how to do things*
without repeating old mistakes. Written after adding Real Estate and Pharma and the full
phone/desktop QA pass that followed (Oct 2026).

## 1. Add a new industry (sector)

A sector is done only when **every** surface knows about it: landing card and stats, search,
idea screens, `/updates`, `/connections`, `/companies`, company pages, the stock pop-up
footprint, `/docs` deck, sitemap - and the explorer on phone and desktop.

### 1.1 Fix the contract first, then work in parallel

Content (companies, write-ups, financials) and geometry (the 3D model) are separate jobs. Agree
the contract up front so they can run at the same time:

- **Slug, icon, name, `layerNames`** (usually 4: outside -> inside, e.g. Skyline / Construction /
  Building Systems / Land & Capital).
- **Zone ids and each zone's `layer`** - the layer where that system is visibly represented.
  Group zones so every layer has some (a layer with no systems shows every phone tag).
- **A model stub** `src/lib/sector-content/models/<slug>.ts` exporting `<SLUG>_ANCHORS`
  (`{ zoneId: { pos, side } }`), `<SLUG>_VIEWS` and `build<Slug>()`. Zones reference
  `pos: <SLUG>_ANCHORS.<id>.pos, side: <SLUG>_ANCHORS.<id>.side` and `views: <SLUG>_VIEWS`, so the
  model author moves anchors without touching the content file.
- **A temporary `muted: true` stub sector** `src/lib/sector-content/sectors/<slug>.ts` (copy an
  existing one: `const <slug> = {...}; export default <slug>;`, `build: function(ctx:
  Parameters<typeof build<Slug>>[0]){ return build<Slug>(ctx); }`), registered in **two** places:
  an import + entry in `products.ts` (the server registry, in site order) and a line in
  `sectors/load.ts` (the browser loader, one chunk per sector). validate:content fails if they
  differ. The content author fills it in and removes `muted`.
- Client code never imports `@/lib/sector-content` (index.ts pulls in every sector): use
  `@/lib/sector-content/core` for helpers and `import type` for types.
- **Placeholders** in shared files (`scenarios.ts`, `docs.ts`, `reports/index.ts`) so parallel
  edits never collide; remove every placeholder/marker comment before committing.

### 1.2 Content (investor lens)

- Map the real value chain: inputs -> manufacturing/build -> integrators -> distribution/finance.
  For each zone write `roleInSystem`, `whyItMatters`, `valuePoolDescription`, `bottlenecks`,
  `keyDrivers`, `keyRisks`, `investorMetrics`, `relatedComponents`; group zones into 4-6
  `domains`; set `integratorZoneId` (+ `integratorHeading`/`integratorBlurb` when "assembles the
  finished product" doesn't fit, e.g. developers, drugmakers, chipmakers).
- **Companies:** 2-6 per zone, listed and important unlisted (`listed:false` + `notes`). Supplier
  `role`, `strengths` and `risks` must be specific to *this* chain (pre-sales, occupancy, USFDA
  status, US/India mix...), never generic, and must not mention internal keys.
- **Financials are real or null.** Read each listed company's Screener.in page (consolidated,
  falling back to standalone): FY22-FY26 revenue and net profit, mcap, price, P/E, book value,
  dividend yield, ROCE, ROE, face value, 52-week range, 1/3/5-year price CAGR. Unknown -> `null`
  with the reason in the company's `financialsNote`; rev and np null in the same years.
- **Figures go in the database, never in the content.** A supplier says `f: co("TICKER", note)`
  and nothing more. A ticker not in the company table yet: `npx tsx scripts/refresh-financials.ts
  --add=TICKER` (dry run, then `--apply` with the go-ahead), then check its row and note. One-off
  dominated latest year -> set `Company.screenOut`.
- Use one supplier key per company within a sector, referenced from several zones with different
  `exposureType`/`exposureStrength`; its `role`/`strengths`/`risks` cover every part it plays
  there (validate:content fails a second record for the same ticker). Retiring a key (merging,
  renaming) -> add `keyAliases: { oldKey: "newKey" }` to the sector so old `?company=` links still
  work, then `db:extract`. Link genuine cross-sector companies (L&T, Polycab...) - that is what
  `/connections` shows.
- Lenders and other enablers: mark `exposureType: "enabler"` so they don't inflate sector revenue
  or crowd the news feed (centrality).
- **Also author:** 3-4 scenarios, 2-4 reading links (load each URL), and the 10-slide deck
  `reports/<slug>.ts` (sourced industry figures; dated, verified developments).

### 1.3 Wire-up checklist

1. `npx tsc --noEmit`, `npx eslint src scripts`, `npm test`, `npm run validate:content`,
   `npx tsx scripts/check-report.ts <slug>`.
2. **News matcher** (`src/lib/live/news.ts`), for every new company name:
   - `GENERIC`: words that don't identify a company ("pharma", "realty", "cement").
   - `GROUP`: family names that several listed companies share ("aarti", "finolex", "bosch").
   - `ALIASES`: the short names headlines use ("Sun Pharma", "Lodha", "Torrent Pharma").
   - `OTHER_COMPANIES`: look-alikes we don't cover ("SBI Life", "Zydus Wellness").
   - `WORD_TICKERS`: tickers that are ordinary words (EMBASSY).
   - `NOT_ABOUT`: sibling businesses that share a name (TMPV vs Tata Motors CV).

   Add a test in `news.test.ts` for each tricky case.
3. Marketing copy that lists sectors: `lib/site.ts`, `app/opengraph-image.tsx`,
   `app/docs/page.tsx`, `app/companies/page.tsx`.
4. **Analysis charts:** map the sector to its index in `sector-content/benchmarks.ts`
   (`SECTOR_INDEX`). Check the Yahoo symbol returns a year or more of history; NSE sector
   indices often return a day or two, so use an ETF that tracks the index and set `via`. No
   matching index: leave it out (the chart then says so).
5. `npx tsx prisma/extract-source-data.ts`, then (with the user's go-ahead) `npm run db:seed`
   and `refresh-financials.ts --add=` for new tickers.
   Afterwards compare DB tickers with content tickers; orphaned rows from ticker renames can be
   deleted once no watchlist uses them.
6. **Coverage check.** `npm test` runs `src/lib/sector-content/coverage.test.ts`: every listed
   company of every live sector must be on every derived surface (pop-up allowlist, `/companies` and
   its page, search, the industry basket and pools, rule-based screens, the picker, projections,
   price-store keys, footprint and `/connections`, the `/updates` feed and FII/DII view, the news
   matcher, the Analysis chart picker), and every live sector needs its card, search entry, basket,
   deck, scenarios, reading list and a `SECTOR_INDEX` entry or a named `NO_BENCHMARK` reason. A
   legitimate exclusion is a named rule in that file with its reason, never a skip. Then
   `npx tsx scripts/check-coverage.ts` (read-only) for the database side: a tracked `Company` row
   with figures, a recent `PriceSeries` (years held), `Shareholding` rows, and stored basket figures
   per sector; it prints the backfill command for each gap (`refresh-prices.ts --only=...`,
   `backfill-shareholding.ts --only=...`, `refresh-basket-returns.ts`) - run those only with the
   go-ahead, they write to the shared database. A module is not done until both are clean.
7. Run the QA routine (section 3).

### 1.4 Policies (since Oct 2026)

A policy (category "policy": a government move and the stocks it benefits) lives in its own files,
like every sector, so parallel authors never edit the same file:
`sector-content/policies/<slug>.ts` (the sector def; `define<Slug>(h)` gets co, ASOF, SRC; a
three-line `sectors/<slug>.ts` binds it and is registered in `products.ts` + `sectors/load.ts`),
`policies/<slug>.extras.ts` (typed scenarios and reading list, wired into scenarios.ts and
docs.ts), `models/<slug>.ts` and `reports/<slug>.ts`. Every company, new or reused, is `co()`;
a new ticker's figures go into the company table with `refresh-financials.ts --add`.

Every surface else is the same as an industry: news matcher entries and tests, `SECTOR_INDEX`,
marketing copy, extract + seed.
Before calling it done, the same coverage check as 1.3 step 6: `npm test` (coverage.test.ts) and
`npx tsx scripts/check-coverage.ts`.

### 1.5 One set of figures per company, one date

A listed company's numbers live once, in the database's company table, and every page reads them
from there: industries and policies via `co()`, IPO peer tables via `companyFinancials()` (a peer
with an NSE ticker carries no figures of its own; add it with `--add`). IPO valuation notes compare peers in words and
point to the table instead of restating multiples that drift.

**The site refreshes itself.** Every NSE trading day, once it is past 18:30 IST, the first page view
schedules a background chunk (after the response) that re-reads companies from Screener; later
views carry it on a chunk at a time, and a weekday cron at 19:00 IST (`/api/financials/refresh`) is
the backstop. Nothing shows until every company has been tried: then the run is published and the
whole site moves to the new date at once. Companies Screener can't read keep their older snapshot
and date; too many misses and the run isn't published at all (the site stays on yesterday). IPOs
whose deck has gone `listed` with a `ticker` set are added in the same run. Needs `CRON_SECRET` in
Vercel (Production + Preview); the visit trigger runs on production only, off on staging,
previews and locally (`FINANCIALS_AUTO_REFRESH=1` to force it - it writes to the shared database). Progress: the `FinancialsRun` table.
Details: ARCHITECTURE "Company figures".

**By hand** (checks, fixes, or when a run is stuck): `npx tsx scripts/refresh-financials.ts`
re-reads every company in one go; `--apply` writes a snapshot dated today (IST) and publishes it
(it prints which database first; the live one needs the go-ahead; it waits while an automatic chunk
holds the lease). The site shows it within about half an hour, no deploy:
1. Dry run. It lists failures and writes `scripts/.refresh-financials-report.json` with every
   company whose authored FY22-FY26 revenue/profit differs from Screener's by >3%. Read it: some
   are genuine errors (a history shifted by a year, standalone figures where consolidated
   belong), some deliberate (pre-listing years left blank, explained in the note).
2. `--fix-history=A,B,... --apply` refreshes price/valuation for everyone (one snapshot date)
   and replaces the listed companies' histories with Screener's. Update any note that the
   fix makes stale ("only FY26 available") in `Company.financialsNote`. History is never changed
   by the automatic refresh.
3. `--add=TICKER,...` adds companies we don't cover yet (IPO peers, a new sector's suppliers),
   dated at the published date so they show at once on the same date as everyone else.
`--only A,B` is a dry run with before/after for a few companies (never with `--apply`).

## 1b. Add or refresh an upcoming IPO

1. Create `src/lib/ipo-content/<slug>.ts` exporting an `IpoReport` (`types.ts` documents every
   field) and add it to `IPOS` in `index.ts`.
2. Read the offer document itself (SEBI "Public Issues" filings or the exchange), then dated
   reporting for status, price band and dates. Restated consolidated figures only; unknown ->
   `null`. Cross-check issue size and financials in two sources; never include grey-market premium.
3. `status.stage` drives the order and chip: `open` / `upcoming` (dates fixed) / `approved`
   (SEBI observation received) / `filed`. Update `status`, `timeline` and `issue` as the IPO moves;
   once bidding closes the card moves to "Recently closed" on `/ipos`; once it lists, set `ticker` and `issue.issuePrice`, add the ticker with `refresh-financials.ts --add=` (ask first: live DB) and put the company in its sector zone, so the card shows its price against the issue, its industries and its company page. Drop the deck from `IPOS` a few weeks after listing.
4. Peers use NSE tickers and carry only `name`, `ticker` and `note`: their market cap, FY26 revenue
   and P/E come from the company table (add a new one with `scripts/refresh-financials.ts --add=TICKER`). A peer
   we cover opens the stock pop-up from the deck. Only a peer with no NSE listing carries figures.
5. `npx tsx scripts/check-ipo.ts <slug>`, `npm test`, then open the deck on phone and desktop.

## 1c. Refresh an index's constituents

NSE rebalances the broad indices (Nifty 500, Midcap 150, Smallcap 250) in March and September.
Run this once the new lists are out, on a branch off `staging`.

1. Download the three files the same day over `data/nifty500.csv`, `data/niftymidcap150.csv` and
   `data/niftysmallcap250.csv`: `https://niftyindices.com/IndexConstituent/ind_nifty500list.csv`,
   `ind_niftymidcap150list.csv`, `ind_niftysmallcap250list.csv`.
2. `npx tsx scripts/build-index-constituents.ts --as-of=YYYY-MM-DD` (the download day). It rewrites
   the `*.generated.ts` and `*.members.generated.ts` files and prints, per index, the stock count,
   who joined and who left. Without `--as-of` it stops if anything changed.
3. A joiner already in an industry or policy module reuses that record. A joiner no module covers
   makes the build fail naming the symbol: add it to `NEW_COMPANIES` in
   `src/lib/sector-content/indices/broad/new-companies.ts` (name, role, two strengths, two risks,
   plain words, no figures), then run the build again. A symbol that cannot be written up yet goes
   in `NOT_YET_COVERED` with the reason.
4. Data steps for each joiner without a company record, as in SOP-NEW-MODULE Gate 4. The database is
   shared and live: ask the owner before each write.
   - `npx tsx scripts/refresh-financials.ts --add=<tickers>` (dry run), read it, then `--apply`.
   - `npx tsx scripts/refresh-prices.ts --only=<tickers> --apply`.
   - `npx tsx scripts/backfill-shareholding.ts --only=<tickers>` (dry run), then `--apply`.
   - `npx tsx prisma/extract-source-data.ts`, then `npm run db:seed`.
5. Joiners of the Nifty 500 are full-history ("deep") stocks. Once the code that lists them is live
   on `main`, fetch their history with `npx tsx scripts/refresh-prices.ts --only=<tickers> --refetch --apply`
   (ask the owner first).
6. Leavers stay covered companies and keep their price history. Their home is re-homed
   automatically. Nothing is untracked automatically; `Company.tracked=false` is a separate decision
   for the owner, only after `main` ships.
7. `npx tsx scripts/check-index-coverage.ts --index=<slug>` for each index, then
   `npm test` (`--test-concurrency=1` if the pooler drops). `constituents.test.ts` fails on a joiner
   with no covered company, no entry in `NEW_COMPANIES`, or stale generated files.
8. Release like every module: push to `staging`, check the preview, and merge to `main` only on the
   owner's word, via a PR.

## 2. Build or change a 3D model

- Procedural only (no external assets), using `models/kit.ts`. Quality bar: `ev4w.ts`,
  `energy.ts`, `datacenter.ts` - PBR materials, instanced repeats, merged small parts, ~150 draw
  calls.
- Materials go into `layerMats()` buckets; `applyLevel(v)` crossfades them (`tri()`/`smoothstep`)
  and ghosts context rather than hiding it. Each anchor sits **on** the part it labels and that
  part is visible at the zone's `layer`.
- Balance callout rails (3-4 per side) to avoid leader-line crossings from the default view.
- Views: 5-7, `overview` first. A view about one layer sets `layer` (it peels the model to it).
- Flat campuses (wide plinths) can set `portraitFit: true` on the sector: phone/tablet overviews are then
  tilted, turned up to 30 degrees and re-centred to fill the portrait stage. It is opt-in so sectors whose
  phone views were already approved keep them; desktop is never affected.
- Keep the scene compact (about +/-5 units); the engine fits default/top views to the stage, but
  very wide plinths still get small on phones.
- Anything that moves on its own (blinking LEDs, spinning rotors via `onBeforeRender`) needs
  `animated: true` in the object `build()` returns: the engine renders on demand and would
  otherwise freeze it once the camera stops.
- Verify every layer and every view in light and dark, at 375 px and 1440 px, with the tab in
  front (see the gotchas below).

## 3. QA and release routine

The bar the user set: **no omissions**. Before anything goes to `staging`:

1. **Checks:** types, lint (`src scripts`), tests, `validate:content`, every touched deck, and a
   production build.
2. **Neutral review by a fresh agent.** Give it URLs, viewports and what to inspect, never your
   own opinion of what's right. It reports observed problems only. Coverage:
   - Viewports: phone 360/375/390, tablet 768, desktop 1280/1440/1920.
   - Light and dark.
   - All sectors' overview pages and explorers.
   - The landing page, search, ideas, the stock pop-up (all tabs), `/docs` decks (every slide of
     the touched ones), `/connections`, `/updates`, `/companies`, company pages, login/signup,
     watchlist redirect, 404, sitemap/robots/OG images.
   - The console on every page.
3. Fix everything. For large batches, split by **file ownership** (explorer / live data + pop-up /
   pages + content) so parallel fixers never edit the same file.
4. **Final regression pass** that re-checks each earlier finding by number (FIXED / NOT FIXED /
   REGRESSED) plus a fresh sweep, then fix the leftovers and verify them yourself.
5. Commit to `staging` (leave `.claude/launch.json` out), push, then `staging` -> `main` via PR.

## 4. Gotchas we hit (and how to avoid them)

| Symptom | Cause | Avoid it by |
| --- | --- | --- |
| Dev server 500s with `JSON.parse ... position 760` after a build | `next build` and `next dev` share `.next/` | Stop the dev server, `rm -rf .next`, build, `rm -rf .next`, restart |
| 3D screenshots stale/blank, "0 fps" | The browser pane only renders the **fronted** tab | One tester drives 3D at a time; `tabs_select` before screenshots; judge the settled state |
| Theme flips mid-test | `nr-theme` in localStorage is shared by every tab | Set `document.documentElement.dataset.theme` directly when testing |
| REIT price "live" but from 2024 | Yahoo's plain `.NS` symbol is frozen after the move to the RR series | `isFreshQuote` + the `.NS`/`-RR.NS`/`-SM.NS`/`.BO` fallback chain |
| Fundamentals tab shows bare "%" | Empty consolidated template on Screener | `isUsablePage` -> standalone; drop empty sections |
| Same company twice on a sector page | Two supplier keys share a ticker | One record per company (validate:content); merge and add `keyAliases` |
| Explorer bundle carried every sector | Client code imported `@/lib/sector-content` | Import `core.ts`; the explorer loads its sector via `sectors/load.ts` |
| A model's animation freezes when idle | Render on demand stops drawing | Return `animated: true` from `build()` |
| Sector revenue/news dominated by banks | Side-exposed mega-caps | `exposureType: "enabler"`; centrality |
| One earnings story five times in a feed | Several outlets, different wording | `sameStory` dedupe |
| Netflix "Lupin" tagged to the drugmaker | Single-word company names | `NOT_BUSINESS` filter + tests |
| Seed died after ~10 minutes | Remote pooler drops connections | The seed's retry extension; re-running is safe |
| `npm run lint` fails on unrelated files | It scans the ignored `media/` folder and old worktrees | Lint `src scripts` |
| Callouts pointing at the wrong part in other camera views | Markers off-screen still drew labels | Off-screen callouts are hidden; set `layer` on layer-specific views |
| Deep-linked system cropped the model on phones | Focus measured mid-animation | `focusZone` judges from the camera's destination and pans sideways only when needed |
| A sub-agent stopped by mistake can't be resumed | Stopped agents are final | Relaunch with the same brief (keep briefs in the conversation) |
| Explorers throw `firstElem.toArray` / NaN leader lines in dev | HMR swapping a model module mid-render while another author saves files | Judge consoles only after all authors stop editing; a fresh load is clean |
| Parallel 3D authors fight over the browser pane | It renders only the fronted tab | Headless Chrome screenshots, one throwaway profile per call (SwiftShader WebGL works) |
| Same company, different numbers on an IPO deck and a sector page | Peer figures typed into the deck | Peers read the company table; `ipo-content.test.ts` enforces it |
