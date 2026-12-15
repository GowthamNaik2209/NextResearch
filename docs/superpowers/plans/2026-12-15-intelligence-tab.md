# NextResearch Intelligence tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A fifth stock pop-up tab, "NextResearch Intelligence", showing what changed lately and who is moving money in one company.

**Architecture:** Pure shaping functions in `src/lib/intelligence/` (unit tested with node:test), one loader that reads the stored tables, one route `GET /api/stock/[ticker]/intelligence`, and a client `IntelligenceView` fetched on first open of the tab.

**Tech Stack:** Next.js app router, Prisma, Tailwind, node:test via `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-15-intelligence-tab-design.md`

## Global Constraints

- One i button (InfoTip) per section, never per row. Buttons and chips `border-accent`; cards `border-line`.
- No buy/sell advice words; plain-word states only (Signals' own states).
- Say "covered companies", never "our companies".
- Every figure from the database (no typed figures). Empty section → hidden; failed read → "unavailable right now".
- Phones: tab label "Intel" with the N badge; the tab row must not scroll at 375 px.

## Review Focus

- A stock with no stored shareholding, deals or filings (a fresh listing): the tab shows only what exists and a one-line empty state, never a blank panel. Test: `buildIntelligence` with all-empty inputs returns all sections null and `empty: true`.
- A block deal split across many funds on one day (Meesho 10 Dec): one timeline line, not nine. Test: `groupDeals` merges same day + side + party.
- A non-quarter-end shareholding filing (corporate-action column): ignored in the trend. Test: `stakeTrend` drops a 31 Oct row.
- An industry with no NSDL sector (indices, policies): no Sector money section. Test: `nsdlSectorFor("nifty50")` is null.
- A price store miss (technical pulse throws): the other sections still render. Covered by the loader's per-part `safe()`.

---

### Task 1: Pure shaping (`src/lib/intelligence/shape.ts`, `nsdl-sector.ts`)

**Files:** Create `src/lib/intelligence/types.ts`, `shape.ts`, `nsdl-sector.ts`, `shape.test.ts`.

**Interfaces (produces):**
- `nsdlSectorFor(industrySlug: string): string | null` - hand-set map of every industry slug to a BSE/NSDL sector name.
- `stakeTrend(rows: {quarter: Date; promoters: number|null; fii: number|null; dii: number|null}[], max = 8): StakeTrend | null` - quarter ends only, oldest first, with `fiiStreak`/`diiStreak` (signed: +n rising, -n falling) and change vs previous quarter.
- `groupDeals(deals: DealView[]): DealGroup[]` - per day + side + party: `{ day, side, party, funds: number, valueCr, price (value-weighted), names: string[] }`, newest first.
- `timeline(input: { filings: FilingRow[]; deals: DealGroup[]; stake: StakeTrend | null; now: Date }, days = 90): TimelineItem[]` - `{ day: string; kind: "results"|"orders"|"deals"|"payouts"|"ratings"|"management"|"deal"|"stake"; text: string; url?: string }`, filings of type "other" left out.
- `sectorSeries(rows: {periodEnd: Date; periodLabel: string; netEquityCr: number}[], n = 6)`.

- [ ] Write tests (the Review Focus cases above plus: streak 3 rising; timeline newest first and 90-day cut; order filing text carries "₹420 cr").
- [ ] Run `npx tsx --test src/lib/intelligence/shape.test.ts` → FAIL.
- [ ] Implement.
- [ ] Run → PASS. Commit.

### Task 2: Loader + route

**Files:** Create `src/lib/intelligence/load.ts`, `src/app/api/stock/[ticker]/intelligence/route.ts`.

**Interfaces:** `getIntelligence(ticker: string): Promise<IntelligencePayload | null>` (null = unknown ticker). Parts via `safe()` with a 10 s cap each: shareholding (prisma, one company), deals (`storedDeals()` from flows, filtered to ticker, last 365 days), filings (`prisma.storedFiling`, ticker, last 90 days), sector (`prisma.sectorFpiFlow` for `nsdlSectorFor(primarySector(ticker))`), pulse (`loadStock(ticker,false)` + `readingsNow(mx, undefined, ["sma50","sma200","rsi14"])`), platform (`getIdeas()` membership, Daily editions from StoredHeadline/StoredFiling `editionCovers` last 30 days → DailyEdition.editionDate, `listIpos()` ticker match). Route: 404 on unknown ticker, `Cache-Control: public, s-maxage=900, stale-while-revalidate=900`.

- [ ] Implement; `npx tsc --noEmit` clean.
- [ ] Hit `/api/stock/MEESHO/intelligence` on the dev server; payload has stakes (4 quarters), the 10 Dec block deal group, the 10 Dec management filing. Commit.

### Task 3: Tab UI + Fundamentals change

**Files:** Create `src/components/stock/IntelligenceView.tsx`, `src/components/NrMark.tsx` (the header's N badge, reused by SiteHeader). Modify `StockModal.tsx` (TABS + render), `types.ts` (`StockTab` adds `"intelligence"`), `FundamentalsView.tsx` (remove the shareholding section and its footer mention).

- [ ] Implement per spec layout: What's new full width; then `sm:grid-cols-[1.3fr_1fr]` with Who's buying left, Sector money + Technical pulse right; Across NextResearch full width.
- [ ] `npx tsc --noEmit`, `npx eslint` on touched files, `npm test` (serial if the pooler drops). Commit.

### Task 4: Browser check

- [ ] Dev server; open Meesho at 375, 768, 1440 px, light and dark; tab row fits on phones; each section's i opens; links work. Screenshot.
