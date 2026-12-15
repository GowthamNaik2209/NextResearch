# NextResearch Intelligence tab (stock pop-up) - design

Approved by the owner 15 Dec 2026 from the chat mockup.

## Intent

A fifth tab in the stock pop-up, after Fundamentals: "NextResearch Intelligence", with the site's
"N" badge (theme colours, so it follows light and dark). It answers "what has changed lately and who
is moving money" for one company, from data the platform already stores. It does not repeat Summary
(standing facts, supply chains) or Fundamentals (ratios, annual tables).

## Sections (top to bottom; an empty section is hidden, one i button per section)

1. **What's new, last 90 days** - one timeline, newest first: exchange filings (StoredFiling: results,
   orders with ₹ cr, deals & stakes, payouts, ratings, management; "other" left out), FII / DII bulk
   and block deals (flows `deals()`: institutions only, ≥ ₹1 cr, grouped per day and side into one
   line), and the latest quarterly stake change when it falls in the window.
2. **Who's buying** - FII, DII and promoter stakes, last 4-8 quarter ends (Shareholding table), the
   change vs the quarter before, a streak line ("FIIs raised their stake 3 quarters running"), then
   this stock's FII / DII deals in the last year (party, side, ₹ cr, price).
3. **Sector money** - NSDL FPI net equity flow into the company's home industry's BSE sector, last 6
   fortnights. Industry → NSDL sector is a hand-set map (src/lib/intelligence/nsdl-sector.ts); an
   industry with no fair match (indices, policies) shows no section.
4. **Technical pulse** - price vs SMA 50 and SMA 200, RSI 14, from the price store via the Signals
   engine (`loadStock`, `readingsNow`), with the Signals page's own plain states.
5. **Across NextResearch** - links: idea screens the stock is in (getIdeas), Daily editions that used
   its headlines or filings in the last 30 days, its IPO deck if one names the ticker, and Signals.

## Shareholding moves out of Fundamentals

The Screener shareholding bar in Fundamentals is removed; the stored quarterly history lives in "Who's
buying" (no near-duplicates).

## How it is built

- `GET /api/stock/[ticker]/intelligence` → one JSON payload; each part best-effort (null on failure,
  the section then hides or says "unavailable right now"). CDN cached (s-maxage 900).
- Pure shaping in `src/lib/intelligence/*.ts` with unit tests; the route only loads.
- `IntelligenceView.tsx` fetches on first open of the tab (like ChartView), phones stack the panels,
  tablet/desktop put Who's buying beside Sector money + Technical pulse.
- Tab label: "NextResearch Intelligence" from sm up; "Intel" with the badge on phones.

## Approaches considered

- **Separate endpoint, fetched on tab open (picked):** the pop-up's main request stays as fast as now.
- Add the data to `/api/stock/[ticker]`: one request, but every pop-up open would pay for the DB reads
  and the price-store load.
- Server-render into the company page only: no pop-up tab, which is what the owner asked for.

## Non-goals

No new data feeds (pledges, insider trades, delivery %, MF scheme holdings are phase 2). No
recommendations or buy/sell words. No SEO page of its own (it is a pop-up tab; the company page is
unchanged).
