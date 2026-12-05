# Pro tables: one sortable, filterable metric table per industry

Date: 5 Dec 2026. Status: mock-up approved by the owner (`docs/mockups/pro-tables-preview.html`);
open questions answered the same day (below).

## Intent

On an industry page, a **Pro tables** button opens a full-screen table of every listed covered company
in that industry, with the figures the visitor picks as columns. It works like the Stock heatmap and
Industry pools views: same full-screen shell, same industry picker in the header, same close
behaviour (✕, Esc, Back), same `?view=…&sector=…` link.

## What the visitor sees

- **Button row.** Pro tables sits right after Industry pools. From 1280 px (`xl`) every button sits on
  one line; to fit, three desktop labels get shorter: `Open <industry|policy|index> basket` → `Open
  basket`, `Explore bottlenecks` → `Bottlenecks`, `Read curated report` → `Curated report`. Tablets
  wrap the row as today. Phones never see the button (`max-sm:hidden`, like Industry pools).
- **Phone and a shared link.** A `?view=pro` link opened on a phone shows only: "Pro tables needs a
  wider screen. Open this page on a tablet or a computer to build your table." with a way back.
- **Toolbar.** `+ Add metrics` (primary), `Reset`, `Download Excel`, the count line ("Showing 23 of 35
  covered companies · 12 left out by ⏷ Above SMA 200 · 9 columns"), and ONE `i` (the header's
  InfoTip, as the other views) explaining chips, ✕, filters and sorting.
- **Metric picker.** Searchable; group tabs that scroll sideways (All, Fundamentals, Returns & risk,
  Technical filters, Technical readings, Projections, Ownership, Lenders & insurers, Industry); a list
  with sticky group headings, each row a checkbox, label, one-line note and a `⏷ filter` tag where it
  filters. A metric with no figure for any company in this industry (insurer ratios in Transmission)
  is listed greyed with "none in this industry". Metrics that need new data are **not listed** (owner).
  Outside tap and Esc close it.
- **Chips.** Each picked metric is a chip, in column order. ✕ on a chip **hides** its column and keeps
  the chip (dashed, `+` to show again; tapping the chip body toggles too). Unticking in the picker
  removes the chip. Chips can be dragged to reorder columns (pointer drag, works on iPad).
- **Filters.** Chips marked ⏷ are yes/no technical conditions. While shown, only companies that pass
  stay; several filters combine (all must pass). A company with no reading for a filter is left out
  and counted ("2 have no reading"). The filter's column shows the reading behind it (distance from
  the average, ADX value…), tinted by pass.
- **Table.** Company column fixed on the left (name links to the stock pop-up, ticker · layer under
  it); header row fixed; the box scrolls down and sideways. Every column sorts: first tap is the
  column's natural order (high to low; P/E, P/B, PEG, volatility, beta, NPAs low to high; text A to
  Z), second tap flips. Blank cells ("—") always sort last and say why on hover.
- **Default set** (first visit, and Reset): shown Market cap, P/E, ROCE, Revenue growth 1Y, Net
  margin, Return 1Y, Trend percentile, RSI 14, ⏷ Above SMA 200; hidden P/B, Promoter holding, Base 1Y.
  Sorted by market cap, high to low.
- **Download Excel.** The table as shown: visible columns in chip order, rows after filters and sort,
  one header line with the industry, the as-of dates and the filters in use.
- **Remembered.** Chips (with on/off and order) and sort are kept **in the account** for signed-in
  visitors (one set for every industry: switching industry keeps them), and in the browser for
  signed-out visitors. On sign-in, the account's set wins; with none saved yet, the browser's set is
  saved to the account.
- **Who.** Everyone, signed in or not (owner).

## Metric catalogue (first build: data the site already has)

| Group | Metrics | Source |
|---|---|---|
| Fundamentals | Market cap, P/E, P/B, PEG (3Y), Dividend yield, ROCE, ROE, Revenue growth 1Y/3Y, Profit growth 1Y/3Y, Net margin, Revenue, Net profit | company table (`SupplierFinancials`, `keyRatios`) |
| Returns & risk | Return 1D, 1W, 1M, 3M, 6M, 1Y, 3Y (yearly), 5Y (yearly), 1Y vs Nifty 50, From 52W high, Above 52W low, Largest fall 1Y, Volatility, Beta | market returns cache, company table, price store, risk stats |
| Technical filters | Above SMA 20/50/200, Above EMA 21/50, SMA 50 above SMA 200, Supertrend up, MACD above signal, Trending (ADX above 25), Above Ichimoku cloud, Within 5% of 52W high, New 20-day high, Volume 1.5× average, RSI above 70, RSI below 30 | signals metrics on the last close |
| Technical readings | RSI 14, ADX 14, Bollinger %B, ATR 14 %, Volume vs 20D average, Trend percentile, RS vs industry 3M, RS vs Nifty 50 3M, Mansfield RS, Momentum 12-1, Stochastic %K, Money flow index 14 | signals metrics; trend percentile from the company table |
| Projections | Bear 1Y, Base 1Y, Bull 1Y, Base 2Y | `projectionFor` |
| Ownership | Promoter, FII, DII, Public holding; Promoter, FII, DII change QoQ; Shareholders | `Shareholding` table (latest vs previous quarter) |
| Lenders & insurers | Gross NPA, Net NPA, Financing margin, Return on assets, Deposit growth, Balance sheet growth, VNB margin, P/EV, Combined ratio, Solvency | company table lender/insurer figures |
| Industry | Layer, Exposure, Exposure strength, Company kind, Index | sector content |

Left out until new data feeds exist: EBITDA/operating margin, debt to equity, interest cover, cash
flow, EV/EBITDA, order book, promoter pledge, capital adequacy, CASA.

## Rules it follows

Plain words; "covered companies"; no advice words (the filters describe where a reading sits, as
Signals does); buttons/chips/segments `border-btn`, cards/inputs `border-line`; light and dark; one
`i` per section; figures from the one company-table snapshot (no second source).

## Overlap (for the fewer-comparison-views audit)

Basket stock table (trend, P/E, market cap, projections), Industry pools' layer table, landing idea
screens, Signals readings. Pro tables could later take over the basket table's sort-by-figure role.
Not changed in this build.
