# Broad-Market Index Pages (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Nifty 500, Nifty Midcap 150 and Nifty Smallcap 250 pages that work like the Nifty 50 page (heatmap, Impact and History what-ifs), built from NSE constituent files and a shared scenario library, with full price history and new benchmark lines.

**Architecture:** A script turns NSE constituent CSVs into generated TypeScript data (stocks, NSE industry, supplier text copied from each company's current home record). A shared builder makes a `SectorDef` per index from that data plus hand-written industry copy. One shared scenario library, stock notes owned by the stock, and per-index tweaks resolve into the existing `Scenario[]` shape, so downstream code (`scenarios.ts` consumers, `HeatmapStage`, `MacroPanel`) keeps its types. The Nifty 50 moves onto the same library with byte-identical output.

**Tech Stack:** Next.js (read `node_modules/next/dist/docs/` before touching app code, per AGENTS.md), TypeScript, Prisma/Postgres (Supabase, shared prod+staging), `node:test` via `tsx --test`, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-03-broad-market-indices-design.md`

**Phase 2 (Nifty Total Market) is not in this plan.** It gets its own plan when it starts.

## Global Constraints

- Slugs, names, Yahoo series: `nifty500` "Nifty 500" `^CRSLDX`; `niftymidcap150` "Nifty Midcap 150" `NIFTYMIDCAP150.NS`; `niftysmallcap250` "Nifty Smallcap 250" `NIFTYSMLCAP250.NS`.
- Constituent sources: `https://niftyindices.com/IndexConstituent/ind_nifty500list.csv`, `.../ind_niftymidcap150list.csv`, `.../ind_niftysmallcap250list.csv`. Saved as `data/nifty500.csv`, `data/niftymidcap150.csv`, `data/niftysmallcap250.csv`. `DUMMY*` rows ignored.
- **No write to the database without the owner's go-ahead in chat** (shared live DB). Every data step below says STOP.
- The Nifty 50 page must look exactly the same: same zones, text, readings and scenario text.
- Company homes covered today never change (owner decision, spec "Company home page rule").
- Counts of stocks or industries in copy are computed, never typed.
- Copy rules: "covered companies" (never "our companies"); `whyNow` and `thesisSummary` at most 3 bullets of about 90 characters; method copy describes how it works now; one `i` help button per panel, never per row.
- Buttons, chips and segments use `border-accent`; cards, dividers and inputs keep `border-line`.
- Tests: `npm test` (use `--test-concurrency=1` if the pooler drops connections). Also `npx tsc --noEmit`, `npx eslint src scripts`, `npm run validate:content`.
- Worktree setup is Claude's job: `npm ci` and `npx prisma generate` in the worktree before the first test run.
- Work on branch `claude/broad-market-indices` (from `origin/staging`). `main` only on the owner's word via a merged PR.

## Review Focus

1. **A stock in two indices reads differently on two pages.** Expected: the same note and severity on the Nifty 50 and the Nifty 500, unless that index overrides the whole industry. Test in Task 4.
2. **A constituent-file symbol that isn't a covered company (rebalance joiner, renamed ticker).** Expected: a test fails and names it. The page never shows a blank tile. Test in Task 2.
3. **A Yahoo weekly whole refetch on Midcap 150 deleting the imported pre-2019 bars.** Expected: bars before 2019-01-14 survive every refresh mode. Test in Task 7.
4. **An episode before a stock listed, or before the index's own history.** Expected: the stock shows "not listed then"; the index line says "before the index's history". Never 0% or a gap shown as a move. Test in Task 6.
5. **The phone layout of a 98-stock industry (Nifty 500 Financial Services).** Expected: at most 6 tiles until "Show all 98"; the 6 chosen follow the view. The Nifty 50 page is unchanged on phones. Test in Task 8.

---

### Task 1: Freeze today's behaviour

Fixtures that later tasks must keep green.

**Files:**
- Create: `scripts/snapshot-index-baseline.ts`
- Create: `src/lib/sector-content/__fixtures__/nifty50-scenarios.json`
- Create: `src/lib/sector-content/__fixtures__/homes.json`
- Create: `src/lib/sector-content/baseline.test.ts`

**Interfaces:**
- Produces: `homes.json` as `Record<ticker, slug>` for every listed ticker; `nifty50-scenarios.json` as `JSON.parse(JSON.stringify(listScenarios("nifty50")))`. These are the fixtures Tasks 4 and 5 compare against.

- [ ] **Step 1:** Write `scripts/snapshot-index-baseline.ts`. It writes both fixtures from the current registry (`listCompanyPages()` tickers → `primarySector(t)`; `listScenarios("nifty50")`, JSON round-tripped). Run it: `npx tsx scripts/snapshot-index-baseline.ts`.
- [ ] **Step 2:** Write `baseline.test.ts`:
  - `test("Nifty 50 scenarios are unchanged")`: `assert.deepStrictEqual(JSON.parse(JSON.stringify(listScenarios("nifty50"))), fixture)`.
  - `test("company homes covered before the broad indices are unchanged")`: for every `[t, slug]` in `homes.json`, `assert.equal(primarySector(t), slug, t)`.
- [ ] **Step 3:** Run: `npx tsx --test src/lib/sector-content/baseline.test.ts`. Expected: PASS.
- [ ] **Step 4:** Commit: "Index baseline: freeze Nifty 50 scenarios and company homes".

### Task 2: Constituent files to generated data

**Files:**
- Modify: `src/lib/sector-content/index-coverage.ts`: move `parseLine` here from `scripts/check-index-coverage.ts` as `export function parseCsvLine(line: string): string[]`, and add `export function readConstituents(csv: string): IndexRow[]` (header check, DUMMY rows dropped, duplicates once).
- Modify: `scripts/check-index-coverage.ts`: use `readConstituents`; add `--index=<slug>` (default `nifty500`).
- Create: `src/lib/sector-content/indices/broad/keys.ts`
- Create: `src/lib/sector-content/indices/broad/new-companies.ts`
- Create: `scripts/build-index-constituents.ts`
- Create (generated): `src/lib/sector-content/indices/broad/<slug>.generated.ts` (full records) and `<slug>.members.generated.ts` (keys and zones only) for the three slugs
- Create: `src/lib/sector-content/indices/broad/constituents.test.ts`
- Data: download the three CSVs (Global Constraints) into `data/`, all on the same day.

**Interfaces:**
- Produces: `keyOf(symbol: string): string` = lower-case, non-alphanumerics removed (`"M&M"` → `"mm"`, `"BAJAJ-AUTO"` → `"bajajauto"`).
- Produces, in `keys.ts`: `type BroadIndexSlug = "nifty500" | "niftymidcap150" | "niftysmallcap250"`, and `INDUSTRY_ZONE: Record<string /* NSE industry name */, string /* zone id */>` (the 20 ids listed in Task 3).
- Produces: `type ConstituentRecord = { symbol: string; key: string; industry: string; name: string; role: string; strengths?: string[]; risks?: string[]; aka?: string[] }`.
  - Each `<slug>.generated.ts` exports `CONSTITUENTS: ConstituentRecord[]` and `AS_OF: string` (CSV download date).
  - Each `<slug>.members.generated.ts` exports `MEMBERS: { key: string; zone: string }[]`.
  - The members file exists because `scenarios.ts` runs in the browser (`SectorExplorer`, `MacroPanel`). It may import only these small files, never the full records or `index.ts`.
- Produces: `NEW_COMPANIES: Record<symbol, Omit<ConstituentRecord, "symbol" | "key" | "industry">>` for the 25 tickers that no module covers today: AIAENG, ACE, CPPLUS, CARBORUNIV, ELECON, GPIL, GRAPHITE, JINDALSAW, KSB, RHIM, TEGA, USHAMART, WELCORP, JSL, LLOYDSME, NSLNISP, SARDAEN, ATGL, BHARATCOAL, IGL, MGL, SWANCORP, IRB, PFOCUS, MMTC. In this task, the name plus a one-line role (Task 9 writes strengths and risks).
- Produces: `NOT_YET_COVERED: Record<symbol, string>` (symbol → reason) in `new-companies.ts`, empty after this task.
- Script rule: the record text is the company's current home supplier record (`findSupplierByTicker`), excluding the broad indices themselves; otherwise `NEW_COMPANIES`; otherwise the script fails and names the symbol. Figures are never copied: Task 3 adds `f: co(symbol)` at runtime. Why generated rather than imported: industry sector files import their 3D models, so importing them into an index chunk would ship every model to the browser.

- [ ] **Step 1: Write the failing tests** in `constituents.test.ts`:
  - `keyOf` cases: `"M&M"`→`"mm"`, `"BAJAJ-AUTO"`→`"bajajauto"`, `"HDFCBANK"`→`"hdfcbank"`.
  - "every Nifty 50 supplier key is keyOf(its ticker)": loop the nifty50 sector's listed suppliers.
  - "every constituent symbol is a covered company or a named gap": for each generated file, each `symbol` is in `listCompanyPages()` tickers, or in `NEW_COMPANIES`, or in `NOT_YET_COVERED`.
  - "generated files are current": for each slug, the script's pure builder `buildConstituentRecords(rows, lookup)` run on the CSV now deep-equals `CONSTITUENTS`. Failure message: `run npx tsx scripts/build-index-constituents.ts`.
  - "a leaver is named": the script's `diffConstituents(prev, next)` returns `{ joined: string[]; left: string[] }`. Test it on two small arrays.
- [ ] **Step 2:** Run: `npx tsx --test src/lib/sector-content/indices/broad/constituents.test.ts`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement `keys.ts`, `new-companies.ts`, `readConstituents`, and the script with its exported pure functions `buildConstituentRecords(rows: IndexRow[], lookup: (symbol: string) => Omit<ConstituentRecord,"symbol"|"key"|"industry"> | null): ConstituentRecord[]` and `diffConstituents`. The script prints joiners and leavers against the previous generated file before overwriting it.
- [ ] **Step 4:** Run the script, then the test. Expected: PASS. `npx tsx scripts/check-index-coverage.ts --index=niftysmallcap250` prints a coverage line.
- [ ] **Step 5:** Commit: "Index constituents: NSE files to generated data, with joiner/leaver checks".

### Task 3: Shared index builder, registered muted

**Files:**
- Create: `src/lib/sector-content/indices/broad/industries.ts`
- Create: `src/lib/sector-content/indices/broad/define.ts`
- Create: `src/lib/sector-content/indices/{nifty500,niftymidcap150,niftysmallcap250}.ts`
- Create: `src/lib/sector-content/sectors/{nifty500,niftymidcap150,niftysmallcap250}.ts` (three-line binders like `sectors/nifty50.ts`)
- Modify: `src/lib/sector-content/products.ts` (`PRODUCTS`: insert right after `nifty50`, in the order nifty500, niftymidcap150, niftysmallcap250), `sectors/load.ts`, `docs.ts` (stub `[]`)
- Create: `src/lib/sector-content/indices/broad/define.test.ts`

**Interfaces:**
- Produces: `INDUSTRIES: Record<string /* NSE industry name */, IndustryCopy>`, where `IndustryCopy = { id: string; color: string; domainId: string; desc: string; roleInSystem: string; whyItMatters: string; valuePoolDescription: string; bottlenecks: string[]; keyDrivers: string[]; keyRisks: string[]; investorMetrics: string[]; relatedComponents: string[] }`.
  - The 15 Nifty 50 ids are reused (`fin it oilgas auto fmcg telecom construction health metals power durables consvc constmat capgoods services`).
  - New ids: `chem` (Chemicals → `energy`), `realty` (Realty → `infra`), `textiles` (Textiles → `consumption`), `media` (Media Entertainment & Publication → `consumption`), `diversified` (Diversified → `infra`).
  - Copy is size-neutral and names no company. In this task, short placeholders that pass `validate:content`; Task 9 writes the real copy.
- Produces: `DOMAINS`: the Nifty 50's six domain objects, moved here and imported back by `nifty50.ts` (its output must not change).
- Produces: `defineBroadIndex(h: { co; ASOF }, spec: BroadIndexSpec): SectorDef`, where `BroadIndexSpec = { slug: BroadIndexSlug; icon: string; name: string; headerTitle: string; tagline: string; headerSub: (n: { stocks: number; industries: number }) => string; whyNow: string[]; thesisSummary: string[]; featuredSignals: string[]; constituents: ConstituentRecord[]; zoneOverrides?: Partial<Record<string /* zone id */, Partial<IndustryCopy>>> }`.
  - Output: `category: "index"`, `stage: "heatmap"`, `muted: true` (Task 10 removes it), `layerNames: [name]`, and the same `views` and opacity fields as `nifty50.ts`.
  - One zone per industry present, ordered by number of stocks (descending), then name.
  - Suppliers keyed by `key`, each `op(key)` in its zone, with `f: co(symbol)` and `sourceDate: ASOF`.
  - The index slug list lives once: `export const BROAD_INDICES: BroadIndexSlug[]` in `define.ts`.

- [ ] **Step 1: Write failing tests** in `define.test.ts`:
  - Each broad index has one zone per distinct industry in its constituents.
  - Its listed supplier count equals its constituent count.
  - Every zone id is in `INDUSTRIES`, and `INDUSTRIES[name].id === INDUSTRY_ZONE[name]` for all 20 industries.
  - `headerSub` text contains the computed stock count.
  - `listSectors()` includes all three and `getSector("nifty500")?.muted === true`.
  - `SECTOR_LOADERS` has all three.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement. Header copy is placeholder in this task (Task 9 writes it). Then run `npm run validate:content`.
- [ ] **Step 4:** Run `define.test.ts` and `baseline.test.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: "Broad indices: shared builder; Nifty 500, Midcap 150, Smallcap 250 registered muted".

### Task 4: Shared scenario library; the Nifty 50 moves onto it

**Files:**
- Create: `src/lib/sector-content/indices/broad/scenarios.ts` (library + resolver)
- Create: `src/lib/sector-content/indices/broad/stock-notes.ts`
- Modify: `src/lib/sector-content/indices/nifty50.extras.ts` (keeps `NIFTY50_DOCS` and the Nifty 50 tweaks; scenario bodies move out)
- Modify: `src/lib/sector-content/scenarios.ts` (`SCENARIOS` and `SCENARIO_SECTIONS` entries for nifty50 + three broad slugs come from the resolver)
- Create: `src/lib/sector-content/indices/broad/scenarios.test.ts`

**Interfaces:**
- Produces: `type SharedScenario = Omit<Scenario, "stocks"> & { only?: (BroadIndexSlug | "nifty50")[] }`. `only` means "shown only on these indices"; absent means shown on all.
- Produces: `SHARED_SECTIONS: ScenarioSection[]` (the Nifty 50's 9 sections) and `SHARED_SCENARIOS: SharedScenario[]` (the Nifty 50's 26, same order). Impacts for the 5 new industry ids are appended after the existing impacts, so the Nifty 50, which filters them out, keeps its order.
- Produces: `STOCK_NOTES: Record<string /* scenario id */, StockImpact[]>`, keyed by `keyOf(symbol)`. The Nifty 50's current `stocks` arrays move here unchanged.
- Produces: `type IndexTweaks = { story?: Record<string, string>; impacts?: Record<string, Partial<Record<string /* zone id */, Partial<Omit<ScenarioImpact, "zone">>>>> }`.
  - `story` replaces the shared story on that index. The Nifty 50 uses it wherever its current story names a company, so its text stays identical, and the shared story is the company-free version.
  - An `impacts` override changes only the fields it sets.
- Produces: `resolveScenarios(slug: "nifty50" | BroadIndexSlug, zoneIds: ReadonlySet<string>, stockKeys: ReadonlySet<string>, tweaks: IndexTweaks): Scenario[]`, which:
  1. drops scenarios whose `only` excludes the slug;
  2. applies story and impact overrides;
  3. keeps impacts whose zone is in `zoneIds`;
  4. adds `stocks` = `STOCK_NOTES[id]` filtered to `stockKeys` (property omitted when empty, as today);
  5. keeps library order.
- Produces: `sectionsFor(scenarios: Scenario[]): ScenarioSection[]`: the sections that have at least one scenario, in library order.
- Tweaks live with their index: `NIFTY50_TWEAKS` in `nifty50.extras.ts`, and `NIFTY500_TWEAKS`, `NIFTYMIDCAP150_TWEAKS`, `NIFTYSMALLCAP250_TWEAKS` in a new `indices/broad/tweaks.ts`. The tweaks are kept out of `indices/<slug>.ts` so the browser's scenario code doesn't pull in the sector definition.
- Zone ids and stock keys passed to the resolver come from static data only:
  - broad indices: `MEMBERS` (Task 2);
  - Nifty 50: a new `NIFTY50_ZONE_IDS` (its 15 ids) and `NIFTY50_KEYS` (its 50 supplier keys) exported from `nifty50.extras.ts`, with a test that they equal the Nifty 50 sector's zones and listed keys.

- [ ] **Step 1: Write failing tests** in `scenarios.test.ts`:
  - The Nifty 50 resolved output JSON-equals `__fixtures__/nifty50-scenarios.json` (`baseline.test.ts` checks this too).
  - "a stock reads the same on every index": for each scenario and each key in both the Nifty 50 and the Nifty 500, the `stocks` entries are deep-equal.
  - An impact override changes only the overridden field.
  - A story override replaces only that index's story.
  - `only: ["niftysmallcap250"]` appears on smallcap and nowhere else.
  - A note for a stock not in the index is dropped.
  - Shared stories name no constituent company: no broad-index `ConstituentRecord.name` appears in a shared `story`. Compare the name with its legal suffix (" Ltd.", " Limited") removed, case-sensitive and whole-word, so a word like "Power" in a sentence doesn't count.
  - `scenarios.ts` imports no `*.generated.ts` file other than `*.members.generated.ts` (read the file's import lines).
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement and move the content. Broad-index tweaks start empty `{}`.
- [ ] **Step 4:** Run `scenarios.test.ts`, `baseline.test.ts` and `npm run validate:content`. Expected: PASS.
- [ ] **Step 5:** Commit: "Scenarios: one shared library for every index; stock notes belong to the stock".

### Task 5: Home rule for the new indices

**Files:**
- Modify: `src/lib/sector-content/index.ts` (`homePenalty`, `overSide`)
- Modify: `src/lib/sector-content/home-sector.test.ts:65` (the `=== "nifty50"` assertion)

**Interfaces:**
- Produces: `INDEX_HOME_RANK: Record<string, number> = { nifty50: 0, niftymidcap150: 1, niftysmallcap250: 1, nifty500: 2 }` in `index.ts`.
  - Index penalty becomes `50 + INDEX_HOME_RANK[slug]`.
  - `overSide` (an index beating a side link) applies only to `nifty50`.
  - A broad index is a home only for a ticker no live non-index sector lists at all and the Nifty 50 doesn't hold.

- [ ] **Step 1: Write failing tests** in `home-sector.test.ts`:
  - Each of the 25 `NEW_COMPANIES` tickers is homed in `niftymidcap150` or `niftysmallcap250` when it is in one, else `nifty500`.
  - Line 65 becomes: home is nifty50 iff the ticker is in the Nifty 50 and not direct.
- [ ] **Step 2:** Run: `npx tsx --test src/lib/sector-content/home-sector.test.ts src/lib/sector-content/baseline.test.ts`. Expected: the new tests FAIL. Note whether `baseline` fails too (it shows the drift the rule prevents).
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the same command. Expected: PASS, including every entry in `homes.json`.
- [ ] **Step 5:** Commit: "Homes: broad indices only home companies nothing else lists; smallest index wins".

### Task 6: Benchmarks, episodes against the page's own index

**Files:**
- Modify: `src/lib/sector-content/benchmarks.ts`
- Modify: `src/lib/prices/episodes.ts`, `src/app/api/episodes/route.ts`
- Modify: `src/components/sector-explorer/{HeatmapStage,MacroPanel,SectorExplorer}.tsx`, `macro.ts` comments
- Modify: `src/components/stock/StockBacktest.tsx` (`MARKET` list)
- Modify: `src/lib/sector-content/coverage.test.ts` (`NO_DECK` gets the three slugs with the same reason as the Nifty 50)
- Test: `src/lib/prices/episodes.test.ts` (create if absent), `src/lib/sector-content/benchmarks.test.ts` (create)

**Interfaces:**
- Produces: three `BENCHMARKS` entries:
  - `nifty500: { id: "nifty500", name: "Nifty 500", symbol: "^CRSLDX" }`
  - `niftymidcap150: { id: "niftymidcap150", name: "Nifty Midcap 150", symbol: "NIFTYMIDCAP150.NS" }`
  - `niftysmallcap250: { id: "niftysmallcap250", name: "Nifty Smallcap 250", symbol: "NIFTYSMLCAP250.NS" }`
- `MARKET_BENCHMARKS = ["nifty50", "sensex", "nifty500", "niftymidcap150", "niftysmallcap250"]`. Default selections stay `["nifty50"]` everywhere.
- `SECTOR_INDEX`: each broad slug → its own id.
- Produces: `INDEX_SERIES: Record<string, BenchmarkId> = { nifty50: "nifty50", nifty500: "nifty500", niftymidcap150: "niftymidcap150", niftysmallcap250: "niftysmallcap250" }` and `indexSeriesFor(slug: string): Benchmark` (default `BENCHMARKS.nifty50`).
- `episodeMoves(tickers: string[], windows: EpisodeWindow[], indexSymbol: string = BENCHMARKS.nifty50.symbol): Promise<EpisodeResult[]>`. The route passes `indexSeriesFor(sector).symbol`. The cache key gains the symbol.
- `HeatmapStage` and `MacroPanel` take `indexName: string` from `indexSeriesFor(sector.slug).name` and use it wherever the text now says "Nifty 50".

- [ ] **Step 1: Write failing tests:**
  - `indexSeriesFor("niftymidcap150").symbol === "NIFTYMIDCAP150.NS"` and `indexSeriesFor("autos")` is the Nifty 50.
  - `windowMoves` leaves out a stock whose first close is 30 days after `from` ("not listed then"; existing behaviour, now pinned).
  - `MARKET_BENCHMARKS` contains the three new ids.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Confirm `rg "against the Nifty 50" src/components/sector-explorer` has no hits.
- [ ] **Step 5:** Commit: "Index series: Nifty 500, Midcap 150, Smallcap 250 lines; episodes measured against the page's index".

### Task 7: Full history for the Nifty 500, kept older bars for Midcap 150

**Files:**
- Modify: `src/lib/prices/refresh.ts`
- Create: `scripts/import-index-history.ts`
- Test: `src/lib/prices/refresh.test.ts` (create or extend)
- Modify: `scripts/refresh-prices.ts` (`--only=nifty50` becomes `--only=deep`; keep `nifty50` as an alias)

**Interfaces:**
- `DEEP_INDEX` becomes `DEEP_INDICES = new Set(["nifty50", "nifty500"])`. `storeKeys()` marks a stock deep if any appearance is in the set, and marks a benchmark deep if its id is in `DEEP_INDICES` or is `niftymidcap150` / `niftysmallcap250`.
- Produces: `KEEP_BEFORE: Record<string, string> = { "NIFTYMIDCAP150.NS": "2019-01-14" }`. Bars older than this date come from NSE's file and no refresh mode deletes them.
- Produces: the pure function `deleteWhere(key: string, mode: "replaceAll" | "recent" | "topUp", first: Date, cutoff: Date): Prisma.PriceBarWhereInput`, extracted from `topUp`. For a `KEEP_BEFORE` key it adds `day: { gte: keepDate }`, combined with the existing condition.
- Script: `npx tsx scripts/import-index-history.ts --key=NIFTYMIDCAP150.NS --file=data/index-history/niftymidcap150.csv [--apply]`.
  - Reads NSE's Historical Data CSV export (columns `Date, Open, High, Low, Close`; date format `dd-MMM-yyyy`).
  - Inserts only days before `KEEP_BEFORE[key]` and after 2000-01-01, with `skipDuplicates`.
  - Recomputes `PriceSeries.firstDay`.
  - Prints the database label and the row count first. Without `--apply` it writes nothing.

- [ ] **Step 1: Write failing tests:**
  - `deleteWhere("NIFTYMIDCAP150.NS", "replaceAll", ...)` includes `day >= 2019-01-14`.
  - `deleteWhere("LT", "replaceAll", ...)` is `{ key: "LT" }`.
  - `storeKeys()` marks a Nifty 500-only stock (e.g. `CARBORUNIV` once added, or any Nifty 500 ticker outside the Nifty 50) as deep.
  - The NSE CSV parser reads `"14-Jan-2019"` as `2019-01-14`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Run `npx tsx scripts/refresh-prices.ts` (status only, no writes) and read the number of deep series due.
- [ ] **Step 5:** Commit: "Prices: full history for the Nifty 500; imported index history survives refreshes".

### Task 8: Phone layout for big indices

**Files:**
- Create: `src/components/sector-explorer/heatmap-collapse.ts`
- Modify: `src/components/sector-explorer/HeatmapStage.tsx`
- Test: `src/components/sector-explorer/heatmap-collapse.test.ts`

**Interfaces:**
- Produces: `COLLAPSE_ABOVE = 50` (an index with more stocks than this collapses on phones; the Nifty 50 never does) and `PHONE_GROUP_SIZE = 6`.
- Produces: `phoneVisible(stocks: { key: string; mcapCr: number | null }[], view: "returns" | "impact" | "history", valueOf: (key: string) => number | null, hasNote: (key: string) => boolean): Set<string>`. It returns the `PHONE_GROUP_SIZE` keys to show:
  - returns: largest market cap first;
  - impact: stocks with a note first, then by |value|, then market cap;
  - history: by |value|, then market cap.
- Tiles keep market-cap order at every size. On phones, tiles outside `phoneVisible` get `max-sm:hidden` until that group's "Show all N" button (`border-accent`) is tapped. Expanded state is per group and resets when the view changes.

- [ ] **Step 1: Write failing tests** for `phoneVisible`:
  - All three orders.
  - A group of 4 returns all 4.
  - Ties fall back to market cap.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the function and wire it into `HeatmapStage` (only when the sector's listed stock count > `COLLAPSE_ABOVE`).
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** On the local preview (`preview_start`, `/sector/nifty500/explore` reached by direct URL while muted), check 375 px and 1440 px in light and dark. Expected: on 375 px, Financial Services shows 6 tiles and "Show all"; on 1440 px, every tile shows. On 375 px, `/sector/nifty50/explore` has no "Show all".
- [ ] **Step 6:** Commit: "Heatmap: big indices collapse industry groups on phones, ordered by the view".

### Task 9: Content

One content author (the SOP's consultant role) owns `indices/broad/industries.ts` copy, `indices/broad/scenarios.ts` content, `stock-notes.ts`, the three `indices/<slug>.ts` header copy and tweaks, `new-companies.ts` text, and the reading lists. The lead owns `src/lib/live/news.ts` and its tests.

**Files:** as listed above, plus `src/lib/sector-content/docs.ts` lists (2-4 opened links per index) and `src/lib/live/news.ts` / `news.test.ts`.

- [ ] **Step 1: Industry copy.** All 20 industries, size-neutral, naming no company, in investor lens. The 15 shared ones are written fresh; the Nifty 50 keeps its own zone text untouched.
- [ ] **Step 2: Scenario impacts** for `chem realty textiles media diversified` in each of the 26 shared scenarios, where they apply.
- [ ] **Step 3: Size-specific scenarios.** 3-5 scenarios with `only` set, each with an episode inside stored history. Topics from the spec: SIP inflow slowdown; SEBI small/midcap froth warnings and stress tests (Feb-Mar 2024); retail F&O or margin curbs; broad small-cap correction (Jan-Mar 2018; Oct 2024-Mar 2025).
- [ ] **Step 4: Per-index tweaks.** Impact overrides where a whole industry reads differently by size (at least Financial Services on Smallcap 250 under the rate scenarios), plus header copy for the three indices with computed counts.
- [ ] **Step 5: Stock notes** for clear outliers among Midcap 150 and Smallcap 250 names. No quota.
- [ ] **Step 6: The 25 new companies.** Role, two strengths and two risks each, checked against current filings. News-matcher entries and a `news.test.ts` case for each tricky name (IGL vs Indraprastha Medical, MGL vs Mahanagar Telephone, IRB vs IRB InvIT, MMTC vs MMTC-PAMP, ACE, KSB, GRAPHITE as an ordinary word).
- [ ] **Step 7:** Re-run `npx tsx scripts/build-index-constituents.ts` (new company text). Then run `npm run validate:content` and `npm test`. Expected: PASS.
- [ ] **Step 8:** Commit: "Broad indices: industry copy, size scenarios, stock notes, new-company records".

### Task 10: Data (STOP before each write: owner's go-ahead in chat)

- [ ] **Step 1:** `npx tsx scripts/refresh-financials.ts --add=<the 25>` dry run. Show the owner the report. On a yes, `--apply`. Set `screenOut` where a latest year is one-off dominated, with the reason in `financialsNote`.
- [ ] **Step 2:** `npx tsx scripts/refresh-prices.ts --only=<the 25> --apply`, then `--only=deep --refetch --apply` (about 450 series, about 1M bars, about 170 MB). Check the status output: no deep series still at five years.
- [ ] **Step 3:** Owner downloads NSE's Midcap 150 history (niftyindices.com → Historical Data → Index: NIFTY MIDCAP 150, from 2005 to 2019-01-13) to `data/index-history/niftymidcap150.csv`. Dry run `import-index-history.ts`, show the count, then `--apply` on a yes.
- [ ] **Step 4:** `npx tsx scripts/backfill-shareholding.ts --only=<the 25>` dry run, then `--apply`.
- [ ] **Step 5:** `npx tsx prisma/extract-source-data.ts`, then `npm run db:seed`, then `npx tsx scripts/refresh-basket-returns.ts` for the three slugs (each on a yes).
- [ ] **Step 6:** `npx tsx scripts/check-coverage.ts`. Expected: no unexplained gaps.

### Task 11: Turn the pages on

**Files:** `src/lib/sector-content/indices/broad/define.ts` (drop `muted: true`), `define.test.ts` (expect not muted), marketing copy that lists indices (`lib/site.ts` keywords if indices are named; `app/opengraph-image.tsx` stays industry-only).

- [ ] **Step 1:** Unmute. Run `npm test` (coverage.test.ts across every surface, seo.test.ts), `npx tsc --noEmit`, `npx eslint src scripts`, `npm run validate:content`, `npm run build`. Expected: all PASS. Fix any surface gap at its source; a skip is allowed only as a named rule with its reason.
- [ ] **Step 2: Speed check** on the production build (`npm run build && npm start` via a `.claude/launch.json` entry). Record the warm load of the industry series for `nifty50` and `nifty500` (Network panel, the `loadSeries` request), and the time until the heatmap is interactive at 375 px. Pass: Nifty 500 within 2× the Nifty 50. Otherwise profile `src/lib/baskets/run.ts` for that request and fix before going on.
- [ ] **Step 3:** Commit: "Broad indices live: Nifty 500, Midcap 150, Smallcap 250".

### Task 12: Rebalance routine and release

- [ ] **Step 1:** Add a "Refresh an index's constituents" section to `docs/PLAYBOOK.md`:
  1. Download the three CSVs.
  2. Run the build script and read its joiners and leavers.
  3. Joiners go through Task 10's data steps; leavers stay covered and keep their history.
  4. Run the tests.

  Add a half-yearly (March, September) entry with a since date to the Ops tracker `tracked.json` (path in the owner's Ops setup; ask if it is not found).
- [ ] **Step 2:** Neutral review by a fresh agent (SOP Gate 7):
  - Sizes: 360, 375, 390, 768, 1280, 1440 and 1920 px, light and dark.
  - The three new pages, every view and the scenario panel; the Nifty 50 page (unchanged); company pages of 3 of the new 25; basket and stock charts with the new lines; `/updates`, `/companies`, search and landing.
  - The console on every page.

  Fix everything, then run a regression pass by finding number.
- [ ] **Step 3:** Commit and push to `staging` on the owner's word. Check the Vercel preview, then fetch the live `/sector/nifty500`, `/sitemap.xml` and `/llms.txt` and confirm the title, canonical, `<h1>` and structured data.
- [ ] **Step 4:** `main` only on the owner's word, via a merged PR.
