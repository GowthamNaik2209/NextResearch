# Signals: rule-based entry and exit backtests

A signed-in tool at `/signals`: the user builds entry and exit rules from technical indicators,
backtests them on one covered stock's past prices, and sees every indicator's reading on the last
close. Rules describe what happened ("closed above its 200-day average"); the tool never says buy or
sell. Mock-up: [mockups/signals-preview.html](mockups/signals-preview.html).

| Version | Scope | Database |
| --- | --- | --- |
| v1 | One stock: indicators, rule builder, backtest, readings now; the rules live in the URL | none (reads the price store) |
| **v2 (this)** | Baskets (an industry or the user's own); saved rules per stock or basket that reopen where left; nightly email alerts; the indicators guide; plain-English rules, verdict and badges, "why it traded" | `SignalStrategy`, `SignalEvent` |
| Later | A screen over a whole universe with a holdings cap; valuation and ownership metrics; comparing rule sets side by side | |

## 1. Data

- **Stock:** daily open, high, low, close and volume from the price store (`PriceBar`, about five
  years; `src/lib/prices/store.ts storedDailyBars`), demergers adjusted as on every other chart.
- **Nifty 50:** the store's `^NSEI` daily closes, for relative strength, beta and the benchmark line.
- **Covered stocks (the panel):** every covered company's daily closes, for the Trend percentile and
  relative strength against the industry (`src/lib/signals/data.ts`). Built only when a rule uses one
  of those two, once per server instance at a time, and kept for six hours. A request waits up to 25
  seconds for it; past that it answers "still loading, run again in a minute" while the build carries
  on. Until then the readings show those two as "When used". The default rules don't
  need it, so a first visit never waits on it.
- **Missing inputs:** a stock priced from Screener (two NSE SME listings) has closes and volume but no
  open, high or low; every indicator that needs them is marked unavailable for it, and a rule using
  one is refused with that reason.

## 2. Indicators

Every indicator is a daily series aligned to the stock's bars (`src/lib/signals/indicators.ts`,
`compute.ts`); a value needing more history than there is stays empty, and a rule on an empty value
is false. Catalogue: `src/lib/signals/metrics.ts`.

| Group | Indicators |
| --- | --- |
| Trend | Price; SMA 20/50/100/200; EMA 9/21/50; MACD 12,26,9 (line, signal, histogram); ADX 14 with +DI / −DI; Supertrend 10,3; Parabolic SAR 0.02/0.2; Ichimoku 9,26,52 (Tenkan, Kijun, cloud top and bottom); Aroon 25 up / down |
| Momentum | RSI 14 (Wilder); Stochastic %K 14,3 and %D 3; Stochastic RSI 14; Williams %R 14; CCI 20; return over 1, 3, 6 and 12 months; momentum 12-1 |
| Volatility | Bollinger 20,2 (upper, middle, lower, %B, width); ATR 14 as % of price; Keltner 20, 2×ATR 10; historical volatility 60 days |
| Volume | Volume vs its 20-day average; OBV and its 20-day average; Money Flow Index 14; Chaikin Money Flow 20; VWAP 20 days |
| Levels | 52-week high and low and the distance from each; 20- and 55-day highs, 20-day low (all before the day, so a close above is a breakout); gap at the open; classic pivot, R1 and S1 from the day before |
| Relative | Trend percentile (past-year return ranked among covered stocks that day); return minus the Nifty 50's over 3 months; return minus the industry median's over 3 months; Mansfield RS (52 weeks); beta 1 year |

## 3. Rules

- A **condition** is an indicator, a comparison and a number or another indicator of the same kind
  (a price level with a price level, %K with %D, +DI with −DI, MACD with its signal).
  Comparisons: is above, is below, crosses above, crosses below, higher than N days ago, lower than N
  days ago, within X% of.
- **Entry** and **exit** each hold conditions joined by *all* or *any*.
- **Exit controls**, checked on every close: trailing stop (% below the highest close since entry),
  stop loss (% below entry), ATR stop (Chandelier: highest close since entry less k × ATR 22), take
  profit (% above entry), time stop (trading days).
- **When rules are checked:** every close, the last close of each week, or the last of each month.
  Exit controls are checked every close whatever the rule check. A cross is read between one check
  and the one before: on monthly checks, "crosses above" means at or below at the month before's
  last close and above at this month's (on daily checks, the day before and the day).
- **Execution:** a signal on a close trades at the **next** close, so a backtest never uses a price
  it could not have known. Costs (0.2% round trip by default) are taken half on entry, half on exit.
- Validation (`src/lib/signals/strategy.ts`): 1-8 entry conditions, 0-8 exit conditions, numbers
  clamped to sensible ranges; unknown indicators or mismatched kinds are refused.
- The strategy is written into the page's URL (`?s=`), so a strategy is kept by bookmarking or
  sharing the link. Saving to the account comes in v2.

## 4. Results

- Growth of ₹100: the rules, the stock bought and held, and the Nifty 50, over the chosen range
  (1, 2, 3 or 5 years; indicators use the history before it, so a 200-day average exists from day one
  when there is enough).
- CAGR (only over 1.1 years or more, `MIN_CAGR_YEARS` in `src/lib/math.ts`; under it the plain
  return), largest fall, Sharpe and Sortino (risk-free rate: the RBI repo rate, `MARKET.rf`), trades,
  win rate, average win and loss, payoff, average days held, share of time invested, and the open
  trade, if any.
- First 60% of the range against the last 40%: a rule that only works in the earlier part was
  probably fitted to it.
- Fewer than 5 closed trades: a note that the figures rest on too few trades to mean much.
- Price chart with the price-level indicators the rules use, entry and exit markers, and the first
  other indicator they use in a strip below. Trade list with each exit's reason.
- **Readings now:** every indicator's value on the last close with a plain state (above / below,
  overbought / oversold, trending), and a + that adds it to the entry rules.
- Trend percentile in the readings is the company table's, as every other page shows it. The
  backtest ranks each past day from the price store's closes with the same 1Y definition (the last
  close on or before the same date a year earlier), so on the last day the two agree.
- Rules that never enter a trade show "—" for Sharpe and Sortino: a line that stays in cash has no
  risk to measure against.

## 4b. Baskets

- A basket is an industry ("industry:<slug>", every listed stock mapped in it) or one of the user's
  own baskets (`src/lib/signals/targets.ts`). The same rules run on every stock, each in its own
  slot: in the stock while its rules hold it, in cash otherwise (`src/lib/signals/basket.ts`).
- A mix (`src/lib/mix/`, the picker's "+ Add") is several picks tested as one basket: industries,
  single stocks, the user's own baskets and their watchlist. Its target is "mix:<picks>", kept only in
  the page's link (`?b=`). A stock in two picks counts once; the mix is equal weight by default, and
  Market cap can be picked. It holds up to 75 stocks; an industry by itself has no cap (banks has about
  100), so one that big can't have anything added. A mix's rules can't be saved or emailed: "Save as a
  basket" opens it as a new basket, and creating that comes back to the tester on it with the same rules.
  A pick that can't be used (a deleted basket, a broad index) is left out, and the page says so.
- Slots are sized by a weighting (`src/lib/signals/weighting.ts`): equal, market cap (each stock's cap
  on the slot's first day: today's cap x that day's close / the latest close), or the user's own %.
  The tester's Weighting control picks it (`Strategy.weighting`); left alone it is the basket's saved
  one (an own basket's as stored, an industry basket's equal). Custom is the basket's own %, so it is
  offered only for a basket saved with them. A paragraph over the results says which was used.
- Rebalancing (`Strategy.rebalance`, `band`; the basket page's rules and dates, `lib/baskets/walk.ts
  newPeriod`): Never (the default), Monthly, Quarterly or Drift. Never: the basket's value is the
  weighted average of its slots, each left to grow or shrink on its own. Otherwise (`basket.ts
  walkSlots`) on the first trading day of each month or quarter, or on the close after any slot is
  more than the band off its target, every slot, the cash of a stock the rules are out of included, is
  set back to its target share of the basket (by market cap: its cap on that day). No cost is taken
  for a rebalance, as on the basket page; the rules' own trades keep the cost set.
- "Held" is every stock bought on the first day at the same weights and kept, rebalanced the same
  way, so the two lines differ only by the rules. A stock listed after the range starts keeps its
  slot in cash until its first close.
- The three settings are optional parts of the saved rules (the `rules` JSON) and of `?s=`, left out
  at their defaults, so rules saved without them run as they always did. The nightly alerts only
  read which rules were met on a close, which no weighting or rebalancing changes.
- A stock that can't give an indicator the rules use (no high/low) sits the basket out and is named.
- Results: the tiles, growth of ₹100 with the number of stocks held each day, the split, a signal
  heatmap (each stock's key readings now and whether the rules hold it) and each stock's own figures.
  A click on a stock opens its own backtest with the same rules.

## 4c. Making it easy to read

- **Start from an idea:** the presets as one dropdown in the settings row, each option naming the rule and the idea behind it.
- **Rules in a sentence** above the builder ("Get in when … Get out when …"), from `describe.ts`.
- **Verdict line** over the results: what ₹1 lakh became under the rules and held, then badges: beat
  holding or not, too few trades (under 5), weaker in recent years (the later part ≥ 10 points a year
  below the earlier one).
- **Indicator picker** grouped by the question each answers, with search, showing each indicator's
  one-line note under its name. **One "i" per section**, never one per indicator: the Rules, Readings
  now and heatmap notes link to the **indicators guide** (`/signals/indicators`, content in
  `src/lib/signals/guide.ts`); a readings row or heatmap heading shows its note on hover.
- **Why it traded:** a click on a trade arrow or a trade row shows the close the rule was met on and
  the rules' indicators then.
- **Status strip:** whether the rules hold the stock (or how many of the basket) now, with Run
  backtest, Save and "Save + email alerts". The tester runs by itself when it opens, when
  another stock or basket is picked and when an idea card or saved rules are opened. Any other change
  marks the results out of date: they stay, dimmed, until Run backtest (or Enter in a rule's number
  field). Saving with results out of date runs first.
- **Download PDF** (top right): opens the browser's print dialog on a report drawn only for print
  (`SignalReport.tsx`), white in both themes: settings, the rules in words, the verdict, the figures
  against holding and the Nifty 50, growth of ₹100 as SVG, what the rules hold now, the latest 25
  trades (18 with the yearly table of section 4d) and the disclaimer. Out-of-date results are run first.

## 4d. Hindsight rules

**Hindsight rules · last 1 year** (one stock only, in the settings row) finds the rules with the highest
return on the stock over its last year, opens them and runs them. It is a look back, never offered as a
forecast or a recommendation: the word "best" isn't used for it anywhere.

- **What is tried** (`src/lib/signals/hindsight.ts`, pure): 161 conditions covering every indicator at its
  usual levels. Each one and each pair as the entry (*all* of them met), with each one as the exit, alone or
  with one exit control (10% trailing stop, 8% stop loss, 15% take profit, 20 trading days, 3 × ATR), or an
  exit control alone. Daily checks, 0.2% round trip. That is up to 12.7 million combinations; entries met on the same
  days are tried once, and the page shows how many different ones ran. Three or more entry conditions and
  other levels aren't tried. Ties go to the simpler rules.
- **Same figures as a backtest:** the search follows the engine's timing and costs, and
  `hindsight.test.ts` holds the two to the same return.
- **Did it hold up?** The same search is run on the year before, and its rules are then followed through
  the last year: their return in their own year, in the year after, and holding's. Left out when the
  stock hasn't that earlier year, or it holds a corporate-action jump. The PDF prints the same line. Both
  have it only after a search on this visit: rules reopened from a link or a saved strategy keep the
  warning without it until the search is run again.
- **Year by year** (`src/lib/signals/years.ts`, `YearTable.tsx`): over more than the year searched, a table
  between the charts and the trades gives the rules', holding's and the Nifty 50's return in each year,
  newest first: the searched year marked, the years before it "Not searched", and closes after the search
  "Since found". A link under the headline result scrolls to it, an i button explains it, and the PDF prints
  the same rows with a shorter note, and lists 18 trades instead of 25 so it stays at two pages. The rows are slices of the result's own daily values, so they multiply to
  the whole range; a year can differ from a backtest of that year alone, as a trade may already be
  open when it starts. The oldest row can be shorter (a newly listed stock). Left out when all there is beside the searched
  year is under 15 days. Needs no search on this
  visit, so saved rules and links have it too.
- **Newly listed stocks** are searched over the prices they have; the note gives the dates searched.
- **Refused** for under 60 closes, or a one-day move past about 80% up or 45% down (an unadjusted
  corporate action).
- **The label stays.** The rules carry the last close they were found on (`Strategy.found`), so the
  "Found in hindsight" note and badge (in place of "Beat holding", which says nothing of rules picked for
  their past return; "Didn't beat holding" still shows) show
  when they reopen from a link or a saved strategy, and in the PDF. Editing a rule, an exit control or
  how often rules are checked takes it away; another range or cost doesn't. Another stock opens without it.
- **A search never overwrites newer work:** editing a rule, picking an idea, opening saved rules, saving or
  moving to another stock stops one still running.
- **No email alerts:** the button is hidden, the switch in My strategies is off, and the API refuses
  them. Saving hindsight rules over rules that had emails turns those off and says so.
- **Serving** (`hindsight-data.ts`, `POST /api/signals/hindsight`): signed-in only. A result is kept in
  the shared cache until new prices are written, so a stock is searched about once a trading day. A search
  takes a second or two, one at a time on an instance, giving way to other requests as it goes. The first on a new
  instance also waits for the covered-stock panel (section 1), building it again if a price read fails,
  for up to 100 seconds; without it the request is refused, never searched on fewer conditions.

## 5. Access and wording

- Signed-in only: signed out, `/signals` says what the tool does and offers a sign-up; a link with a stock,
  basket or rules goes to the log-in page and back (`needsLogin`, `src/proxy.ts`). `POST /api/signals` answers 401.
- Tablets and computers only for now: under 640 px the Signals button is hidden and the page shows a
  short note instead of the tool (`SignalsGate`), which isn't mounted, so no backtest runs.
- Every result carries: past prices only, no taxes, dividends not added, costs as set; a research
  tool, not investment advice. Words are "entry rule met" and "exit", never "buy" or "sell" calls.

## 6. Saved rules and alerts

- One saved set of rules per user and stock or basket (`SignalStrategy`, `src/lib/signals/saved.ts`),
  at most 50. Opening that stock or basket again loads them; `/signals` with no stock in the link
  reopens the most recently saved one. Saving, the email switch and delete are in "My signals".
- The daily check (`/api/signals/alerts`, 5:30 pm IST on weekdays after the afternoon price
  top-up, 8:30 pm as the backup; it checks only once the day's prices are finished) runs every saved signal with its email on against each close since it was last checked (up
  to 5, so a missed night is caught up) and logs each entry or exit met (`SignalEvent`, unique per
  close, so a second run adds nothing). Each user then gets one
  email listing them (`alert-email.ts`), with a one-click unsubscribe that turns all their alerts off.
- Emails go out only with `SIGNAL_ALERTS_SEND=1` (and the brief's Resend keys); otherwise the check
  logs and sends nothing. `POST /api/signals/alerts/test-send?email=` (local dev only) sends a preview
  built from that user's saved signals and writes nothing.

## 7. Checks

- Unit tests: `src/lib/signals/*.test.ts` (indicator values against hand-worked figures, next-close
  execution, costs, each exit control, weekly checks, validation).
- Before release: phone 360-390, tablet 768, desktop 1280-1920, light and dark, by a fresh reviewer.
