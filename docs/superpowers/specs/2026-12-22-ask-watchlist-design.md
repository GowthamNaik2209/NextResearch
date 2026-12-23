# Ask NextResearch reads your watchlist: design

Approved by the owner on 22 Dec 2026 ("Yes, build it"), after "give me latest of fii/dii info for stocks on my
watchlist" was answered with market-wide figures.

## Intent
A signed-in reader can ask about "my watchlist" and get their own saved stocks, with the figures the site already shows.

## What the reader sees
- **FII/DII moves:** a table of every saved stock: FII %, change, DII %, change, and any bulk or block deals in the
  period. Same code as the "Your watchlist" card on Updates, so the figures match.
- **Rankings and screens** ("which is cheapest?") and **news or filings** on the saved stocks.
- **Empty watchlist:** says so and how to save a company. Unreadable: says that, never "empty".
- **Privacy:** only the signed-in reader's own list, read only when a question is about it. The note under the box
  says saved stocks go to Anthropic when asked about.

**Not in scope:** voice (parked by the owner), any database change.

## Approaches
- **"watchlist" as a place the existing lookups accept (picked):** no new tools for the model to choose between.
- **A separate watchlist lookup:** the model would still need ranking and news on top of it.
- **Send the watchlist with every question:** simple, but shares it with Anthropic when nobody asked about it.

## Added the same day, at the owner's request
- The assistant is now called **NextResearch Intel** ("Ask NextResearch" before).
- **Ask Intel** on the stock pop-up's Intel tab opens the panel over the pop-up, about that company.
- Fund flows can be asked for one company by name, which Ask Intel needs.
- **Since saved:** each watchlist stock's move since the day it was saved, the watchlist page's own figure.
- **The reader's baskets:** every basket's return against the Nifty 50 as the Baskets page works it out, one basket
  stock by stock, and rankings, news and FII/DII moves inside a basket. Always described as a test on past prices.
- **Faster first reads:** FII/DII figures for a few stocks read those stocks alone when the whole market's aren't in memory.
- **Beta:** readers see "NextResearch Intel Beta" ("Ask Intel Beta" on the button), with a one-line note under the question box: "Beta Stage, written from NextResearch Data, not investment advice." (owner, 23 Dec 2026).
