# Broad-market index pages: Nifty 500, Midcap 150, Smallcap 250, Total Market

Date: 3 Dec 2026. Status: design, awaiting owner approval of the whole document.

## Intent

The site has one index page today, the Nifty 50 (`/sector/nifty50`). It is a heatmap of the 50 stocks
grouped by NSE industry, with what-if scenarios (Impact view) and real past episodes (History view).
The owner wants the same experience for the wider market:

- **Nifty 500**: large, mid and small caps together, the whole investable market.
- **Nifty Midcap 150** and **Nifty Smallcap 250**: NSE's official size buckets (they match SEBI's
  size ranks 101-250 and 251+).
- **Nifty Total Market** (750 stocks: the Nifty 500 plus the Microcap 250), as a second step.

Who it is for (assumed and stated to the owner, not contradicted): people holding mid and small caps
who want what-ifs and stock notes written for those sizes, and anyone who wants the whole market's
industry picture rather than only the 50 largest names.

## Goals

1. Four index pages that work like the Nifty 50 page: heatmap by NSE industry, period picker,
   Impact and History views, stock tiles that open the stock pop-up.
2. One shared setup (owner picked approach A): each index's stock list comes from NSE's own
   constituent file, stocks are grouped into NSE industries by code, and the what-if scenarios are
   written once at industry level and shared. Each index adds only its own stock notes and a few
   scenarios specific to it.
3. A half-yearly NSE rebalance (March, September) means swapping the constituent files, not editing
   content by hand.
4. Each index is also available as a comparison line on basket and stock charts (owner: yes).
5. Full daily price history (back to 2000 or listing) for every Nifty 500 stock, so the History view
   works for the old episodes (2008, 2013, 2016...). Owner: one-time load is fine; Supabase is on Pro.

## Non-goals

- No 3D model for these pages (same as the Nifty 50: `stage: "heatmap"`).
- No ten-slide Analysis deck per index (same exemption the Nifty 50 has in `coverage.test.ts`
  `NO_DECK`).
- Not adding the 25 uncovered Nifty 500 stocks to industry maps. They join as covered companies with
  the index as their home; placing them in industry modules is separate content work.
- No change to which benchmark is the default anywhere. The Nifty 50 stays the default line; the new
  indices are extra options.
- No index-weighted returns. Tiles show each stock's own return, as on the Nifty 50; the index's own
  line comes from its published series.

## Anti-goals (would make this a failure even if it works)

- A 500- or 750-tile wall on an iPhone that nobody can read.
- Four copies of the same 26 scenarios that drift apart.
- Hand-typed company or industry counts in copy that go stale at the next rebalance (see the
  "industry count from live site" rule: counts are always computed).
- A heavier page that makes the Nifty 50 page or the baskets page slower.
- Any write to the shared live database without the owner's go-ahead.

## What exists today (on `origin/staging`)

- `src/lib/sector-content/indices/nifty50.ts`: the authored index (15 NSE industry zones, 6 domains,
  each stock as `op("<key>")`). `indices/nifty50.extras.ts`: 26 scenarios in 9 sections, each with
  zone impacts, stock notes and an episode.
- `sectors/nifty50.ts` binds it; registered in `products.ts` and `sectors/load.ts`.
- `category: "index"` is already handled across surfaces: company home logic (`index.ts`
  `homePenalty`), llms.txt, OG images, `/updates` grouping, baskets table ("Its stocks at equal
  weight, not the index"), stock pop-up groups, company page "in index" chips, landing stats exclude
  indices, FAQ.
- `components/sector-explorer/HeatmapStage.tsx`: the heatmap. It reads the index's own industry
  basket backtest (same cache as the basket page).
- `lib/prices/refresh.ts`: `DEEP_INDEX = "nifty50"` marks which stocks keep full history.
  `lib/prices/episodes.ts` measures episodes against `BENCHMARKS.nifty50` (hard-coded).
- `data/nifty500.csv` and `scripts/check-index-coverage.ts`: 475 of 500 Nifty 500 stocks are covered
  companies today. Missing: 13 Capital Goods, 4 Metals & Mining, 4 Oil Gas & Consumable Fuels
  (incl. IGL, MGL), 1 each in Chemicals, Construction, Media, Services.
- Nifty 500 has 20 NSE industries. 15 are the Nifty 50's zones; the extra 5 are Chemicals, Realty,
  Textiles, Media Entertainment & Publication, Diversified.
- Database (read 3 Dec 2026): 256 MB total, `PriceBar` 199 MB / 1.19M bars. Full history for the
  Nifty 500 adds roughly 1M bars (~170 MB). Fine on Pro.

## Approaches considered

- **A. Shared setup, four thin index definitions (picked by the owner).** Constituent files drive
  the stock lists; one shared industry-level scenario library; per-index stock notes and extra
  scenarios. More upfront work; one fix reaches every index; rebalance is a file swap; the 750 is
  cheap once its companies exist.
- **B. Four hand-written copies of `nifty50.ts`.** Fastest for the first page, but 500+ hand-typed
  stock lists and four copies of the scenarios that drift, and hand edits at every rebalance.
- **C. One page with a size switch.** Least to build, but one URL instead of four (weaker for search,
  against Gate 6b's intent) and not what the owner asked for.

## Design (decided)

### Phasing

- **Phase 1:** Nifty 500, Nifty Midcap 150, Nifty Smallcap 250. Add the 25 uncovered Nifty 500
  stocks as covered companies. Full price history for the Nifty 500. Benchmark lines.
- **Phase 2:** Nifty Total Market. First add the Microcap 250 companies that are not yet covered as
  covered companies (financials, prices, shareholding, news matcher), then turn the page on.

### Identity

| Slug | Name | Constituent file (niftyindices.com/IndexConstituent/...) | Yahoo series |
| --- | --- | --- | --- |
| `nifty500` | Nifty 500 | `ind_nifty500list.csv` | `^CRSLDX` (from 2005) |
| `niftymidcap150` | Nifty Midcap 150 | `ind_niftymidcap150list.csv` | `NIFTYMIDCAP150.NS` (from Jan 2019 only) |
| `niftysmallcap250` | Nifty Smallcap 250 | `ind_niftysmallcap250list.csv` | `NIFTYSMLCAP250.NS` (from 2005) |
| `niftytotalmarket` (phase 2) | Nifty Total Market | `ind_niftytotalmarket_list.csv` | none usable (today's value only) |

All four constituent URLs answered on 3 Dec 2026. Constituent files live in `data/` beside
`nifty500.csv`, with the same columns. `DUMMY*` rows are ignored, as `index-coverage.ts` already does.

### Shared setup

- **Index definition from a file.** A builder function takes an index's identity (slug, name, icon,
  header copy, constituent rows) and returns the same `SectorDef` shape the Nifty 50 uses: one zone
  per NSE industry present in the file, each zone's suppliers the covered companies in that industry
  as `op(key)`. Zone ids are a fixed map from NSE industry name to id, reusing the Nifty 50's ids
  (`fin`, `it`, `oilgas`, `auto`, `fmcg`, `telecom`, `construction`, `health`, `metals`, `power`,
  `durables`, `consvc`, `constmat`, `capgoods`, `services`) plus new ids for the 5 extra industries.
  Domains: the Nifty 50's six buckets, with the 5 extra industries assigned to them.
- **Shared zone copy.** Each NSE industry's description, role, why-it-matters, drivers, risks and
  investor metrics are written once, size-neutral, and reused by every index. An index can override
  a zone's lines where its size changes the story (Smallcap 250 Financial Services is mostly
  NBFCs, small banks and AMCs, not the big private banks).
- **Constituent file is the source of truth.** A test fails when a symbol in a phase-1 constituent
  file is neither a covered company nor listed in a named "not yet covered" set with a reason. So a
  rebalance shows up as a failing test that names the new joiners.
- **Counts are computed.** Header lines and FAQ text that mention how many stocks or industries an
  index has read them from the built definition.

### What-ifs

- The Nifty 50's 26 scenarios become the **shared library**: same ids, sections, stories, zone
  impacts and episodes. Each scenario gets impacts for the 5 extra industries where they apply.
  Any sentence in a story that names a specific company moves into that index's stock notes, so the
  shared story is company-free.
- The **Nifty 50 reads the same library** and keeps its own stock notes. Its page must look the same
  as before (its 15 zones get the same impacts; the 5 new industries do not exist in it). A test
  pins this.
- **Stock notes**: only clear outliers that move against their industry. No target count; quality
  over coverage. Notes belong to the stock and show on every index that holds it (see "Settled
  after the builder review").
- **Size-specific scenarios** for Midcap 150 and Smallcap 250 (and shown on the Nifty 500 where they
  apply), each with an episode inside the stored history. Proposed topics, final list is the content
  author's call: mutual fund SIP inflows slowing; SEBI small/midcap froth warnings and stress tests
  (Feb-Mar 2024); retail F&O or margin curbs; a broad small-cap correction (Jan-Mar 2018 after the
  LTCG return; Oct 2024-Mar 2025).

### History view (episodes)

- `refresh.ts`: the "deep" flag covers every stock in any index that keeps full history: the Nifty
  50 and the Nifty 500 (which also covers Midcap 150 and Smallcap 250 stocks). One-time backfill via
  `refresh-prices.ts --only=<new flag> --refetch --apply`, then the daily top-up and weekly 5-year
  re-read as today.
- `episodes.ts`: measure against the page's own index series, not hard-coded Nifty 50.
- Midcap 150 has Yahoo history only from Jan 2019. Load NSE's own Midcap 150 history from
  niftyindices.com once (owner agreed in principle) into the same price store, then keep it
  updated from Yahoo daily.
- A stock that was not listed at the start of an episode shows as "not listed then", not as a gap
  or zero.

### Phone and tablet layout

Owner agreed to collapsed industry groups on phones: each industry shows its top stocks by market
cap, with a "Show all N" control per group. Tablet and desktop show every tile. Picking an industry
still lifts its group to the top, as on the Nifty 50.

### Benchmark lines

Add `nifty500`, `niftymidcap150` and `niftysmallcap250` to `BENCHMARKS`, and offer them wherever the
Nifty 50 and Sensex are offered as market lines (basket charts, stock backtest, Analysis charts).
Defaults stay Nifty 50. Each index page's `SECTOR_INDEX` points to its own series.

### Data steps (each one only after the owner's go-ahead, it is the shared live database)

1. `refresh-financials.ts --add=<25 tickers>` dry run, read, then apply.
2. `refresh-prices.ts --only=<25 tickers> --apply`, then the deep backfill for the Nifty 500.
3. `backfill-shareholding.ts --only=<25 tickers>`.
4. Midcap 150 history load from niftyindices.com.
5. `extract-source-data.ts`, `db:seed`, `refresh-basket-returns.ts` for the new index baskets.

### Release

Every gate in `docs/SOP-NEW-MODULE.md` (index modules are modules): `coverage.test.ts` over every
surface, Gate 6b SEO (own canonical, metadata, JSON-LD, sitemap and llms.txt from the registry, one
`<h1>`), news matcher entries and tests for every newly covered company, neutral review on phone /
tablet / desktop in light and dark, then staging. `main` only on the owner's word via a merged PR.

## Settled after the builder review (my calls, owner to check)

- **Industry readings can be adjusted per index.** A shared scenario's impact on an industry
  (severity, direction, the one-line why) can be overridden by one index, field by field. Anything
  not overridden follows the shared library, so a fix there reaches every index that has not
  overridden that line. Reason: the 26 scenarios were calibrated on the Nifty 50's mix. Smallcap
  Financial Services (NBFCs, small lenders) reads differently from big private banks, and writing it
  as dozens of stock notes would break "only clear outliers".
- **Stock notes belong to the stock, not the page.** One note per stock per scenario, shown on every
  index page that holds the stock. Bajaj Finance reads the same on the Nifty 50 and the Nifty 500.
  Same rule as financials: one figure, the same everywhere.
- **The Nifty 50 stays hand-written and looks exactly the same.** Its zones, header and text stay
  in `nifty50.ts`; only its scenarios come from the shared library. Same readings and same text:
  a story line that names a company is kept as an index-specific line of the story (shown only on
  that index), not deleted. A test pins the Nifty 50's scenario output.
- **Leaving an index at a rebalance.** A company that drops out stays a covered company (never
  untracked automatically: watchlists and saved baskets keep working), keeps the price history it
  already has (no trimming), and is re-homed by the home rule below. The swap is a manual
  half-yearly step (March and September) with an entry in the Ops tracker; the constituent-file test
  names joiners, and a second check names leavers.
- **Phone groups order by what the view is about.** Returns: largest stocks first (as agreed).
  Impact: stocks with a note or the strongest reading first. History: biggest movers first. The
  collapsed count stays the same; only the order changes.

## Company home page rule (owner decided 3 Dec 2026: keep today's homes, the "Proposed" rule)

Today an index takes a company's home (company page, stock pop-up, P/E peer group) whenever no
industry or policy maps it directly, even if one lists it on the side (`homePenalty` /
`overSide` in `sector-content/index.ts`). Left as is, the Nifty 500 would quietly re-home
side-linked companies outside the Nifty 50 and change their pages and P/E peers.

- **Proposed:** nothing changes for companies covered today. Only the Nifty 50 can take a home from
  a side link, as now. The new indices are a home only for companies no industry, policy or the
  Nifty 50 lists at all (the 25 new ones, later the microcaps). Among indices, the smallest one wins
  (Smallcap 250 or Midcap 150 over the Nifty 500), so P/E peers are similar-sized companies in the
  same NSE industry. A test pins every current company's home.
- **Alternative (not chosen):** the most specific index wins for side-linked companies too.
  Size-matched peers for more companies, but some existing company pages and P/E peer groups change.

## Left to the builder

- File layout for the shared setup, as long as content authors and the lead do not edit the same
  files (SOP roles).
- Ids for the 5 new industry zones and which of the six domains each joins.
- How many top stocks a collapsed phone group shows (start around 6 and check on an iPhone).
- How the niftyindices.com history is fetched (one-time script is enough for Midcap 150).
- Performance work if the 500-stock basket backtest makes the page slow; the page must not be
  noticeably slower than the Nifty 50 page on a phone.

## Open for phase 2 (decide when phase 2 starts)

- Daily source for the Total Market series (Yahoo has today's value only; NSE history needs a
  daily fetch).
- Whether the Microcap 250 companies get full price history too.
