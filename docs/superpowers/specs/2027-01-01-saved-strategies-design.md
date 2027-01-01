# Saved strategies, a Pro tables page, and both tools in the top row

Date: 1 Jan 2027. Status: on hold. On 1 Jan 2027 the owner chose a smaller first
version: both tools in the top row, a simple Pro tables page and the landing list
(`docs/superpowers/plans/2027-01-01-pro-tables-page.md`). Saved strategies and the combined search are not built. A fresh
reviewer checked the saved-strategies part; the top row, picker, Pro tables page and landing section came
after that and have not been reviewed.

## Intent

The owner saw EquiSense (equisense.ai) and asked for the same idea here: save a strategy, then use it
on various stocks, and let people search Pro tables by strategy. We take the reason to be that people
should build their own way of picking stocks once and come back to it, instead of starting over each
time (our reading; the owner has not corrected it).

Asked on 1 Jan 2027 what a strategy contains, the owner chose **figures and chart rules**, not chart
rules only.

Later the same day the owner added:

- Pro tables and the Strategy tester each get a place in the site's top row, with a picker for
  industries, baskets and stocks like Create basket's, under a headline along the lines of "select your
  stocks/basket and do analysis".
- Pro tables gets a small write-up, and people can search it by stock, industry, baskets they made,
  their saved strategies and so on.
- The landing page should outline its sections the way EquiSense's does, suited to our platform.

What EquiSense shows without an account: a "Screen" page with ready-made cards, each a short list of
criteria, and a plain-English search box. How saving works there could not be seen.

## Today

- **Strategy tester** (`/signals`, docs/SIGNALS.md): saved rules belong to one stock or basket
  (`SignalStrategy`, unique per user + scope + target) and take its name. They can't be named or picked
  for another stock. The same row carries the email alert.
- **Pro tables** (`src/components/protables`, `src/lib/protables`): one remembered set of columns per
  user (`ProTablePref`). The only filters are 15 fixed yes/no technical checks (the ⏷ chips). No
  filter on a number the reader picks. One industry at a time, opened from an industry page or the 3D
  map. It has no page of its own.
- **Top row:** Analysis, Baskets, Connections, Updates, Daily (`NavPill.tsx`). The tester is reached from
  Baskets, a basket or a stock pop-up, and picks its stock from two long dropdowns. Signed out, it goes
  straight to the sign-in page.
- **Landing:** hero, market by industry, this week's note, Analysis, the Daily, "How NextResearchers use
  it" (three steps), questions.

## Goals

1. One list, **My strategies**, used by both the tester and Pro tables.
2. A strategy is picked by name and run on any stock, industry or basket in the tester.
3. In Pro tables, picking a strategy keeps only the companies that pass and shows what it checked.
4. Rules people have already saved keep working and appear in the list.
5. Both tools are one tap from any page, and a visitor can start from a stock, an industry, an index,
   their own basket, their watchlist or a saved strategy.
6. The landing page shows what the site does at a glance, still led by industries.

## Not in this build

Chart rules run across all covered companies at once (figure checks can be); typing a strategy in plain English; sharing a strategy with
others; backtesting figure checks; email alerts for figure checks; building strategies on a phone.

## It fails if

- A table quietly hides companies and the reader can't tell why.
- The table says a stock passes a chart strategy and the tester, on the same rules and range, says
  otherwise.
- Anyone loses saved rules or alert emails they have today without choosing to replace them.
- It reads like a recommendation.
- The landing page turns into a trader's tool page, or a copy of EquiSense's design.

## Order of work

One design, four stages, each reviewed and put on staging before the next:

1. **Pro tables page**, the shared picker and the top row.
2. **Saved strategies** in Pro tables (the database change lands here).
3. **Strategy tester**: the picker, headline and named strategies.
4. **Landing section**, last because its pictures are of the finished pages.

## Top row

Order: **Analysis · Baskets · Pro tables · Strategy tester · Connections · Updates · Daily**.

- Seven don't fit at tablet width, where five already fill the row. Where they don't all fit, the last
  ones (Connections, Updates, Daily) move under "More". Pro tables and Strategy tester always show.
- **Phones:** the five bottom tabs stay. Pro tables joins the ☰ menu. The Strategy tester doesn't, as it
  doesn't work on phones yet.
- The Strategy tester lights up its own tab, no longer Baskets. Links to it from baskets and stock
  pop-ups stay.

## The picker (both pages)

One search box, and below it the Create basket way of browsing (choose an industry, then its stocks).

```
Select your stocks or basket and do your analysis

[ Search a stock, industry, basket or strategy                          ]
   STOCKS          Bharat Electronics · BEL
   INDUSTRIES      Defence procurement · 41        INDICES    Nifty 50
   YOUR BASKETS    My defence picks · 9            YOUR WATCHLIST · 14
   YOUR STRATEGIES Quality in uptrend

Showing:  Defence procurement ✕   + HAL ✕   + My power basket ✕        [Clear]
```

- Results are grouped: Stocks, Industries and policies, Indices, Your baskets, Your watchlist, Your
  strategies, Ready-made strategies. Signed out, the "Your" groups read "Sign in to use yours".
- **Mixing:** picks add up, and a stock in two of them shows once. A mix holds up to 150 companies (our
  call; the builder confirms it against loading time). One industry or index by itself opens whole.
- **All covered companies** is also a choice.
- The pick is kept in the page's link, so Back, reload and bookmarks work. A private basket in a link
  opens only for its owner.
- Stocks in a basket that are no longer covered are left out and named.

## Pro tables page (`/pro-tables`)

- **Headline:** "Select your stocks or basket and do your analysis". Then the picker, then a few industries
  and ready-made strategies to start from, then the write-up. Once something is picked, the same table as
  today opens under the picker and the write-up moves below it.
- **Write-up** (draft, for the owner to edit):

  > **What Pro tables does.** Put any companies side by side and choose what to compare: growth, margins,
  > valuation, returns, chart readings and who owns the shares. Sort by any column. Keep only the
  > companies that pass your checks, such as ROCE above 15, and save those checks as a strategy to use
  > again. Turn the list into a basket, or download it to Excel. Figures come from company filings and
  > each day's closing prices. This is for research, not investment advice.

- **Choosing a strategy with nothing picked** runs it on all covered companies if it has figure checks
  only. If it has chart rules, the page asks for an industry or basket first: working those out for every
  company takes too long to wait for.
- **Figures that depend on the industry** (layer, exposure, strength) use each company's home industry in
  a mix. Share of revenue and size rank are worked out within the companies showing, as for a layer now.
- Open to everyone, phones included. The Pro tables buttons on industry pages and the 3D map work as now.
- It is a public page, so it ships with everything in Gate 6b of docs/SOP-NEW-MODULE.md: title,
  description, text in the HTML, structured data, sitemap and llms.txt.

## What a strategy is

A name (1 to 60 characters, unique per account ignoring case) plus either or both of:

- **Checks:** up to 8 tests on Pro tables figures, all of which must pass. A number figure is "above"
  or "below" a value the user types. A ⏷ technical filter is simply on, with its existing test.
- **Chart rules:** one set of entry and exit rules exactly as the tester holds them today
  (`Strategy` in `src/lib/signals/strategy.ts`), including its range, costs and how often it checks.
  Basket weighting and rebalancing are not saved with a named strategy: they belong to the basket.

An account keeps at most 50. At least one check or one entry rule is needed to save.

**Figures that can't be checks** (our call): text columns (layer, exposure, kind, index), and the
whole Projections group, because screening on a projected return reads like a recommendation.

## Strategies in the Pro table

```
[+ Add metrics] [Strategy: Quality in uptrend ▾] [Reset] [Download Excel] [Create basket]
Showing 6 of 35 covered companies · 29 left out by Quality in uptrend (2 have no reading)

ROCE above 15 ✕   P/E below 30 ✕   Above SMA 200 ✕   [+ Add check]   [Update] [Save as new] [Clear]

Company          ROCE ▼   P/E    Above SMA 200   Market cap   ...the reader's own columns
```

- **Strategy menu:** "My strategies", then "Saved for one stock or basket" (today's saved rules), then
  "Ready-made" (the tester's 8 presets), and "New strategy". Saved Hindsight rules are not listed, and the
  server refuses them here: they were picked for one stock's past. Same menu in the industry page's own table
  ("See all") and when one map layer is open.
- **Columns:** the checked figures come first, then the reader's own columns without repeats. The
  reader's remembered columns are never changed by picking a strategy. Sorting works as now.
- **The reader's own ⏷ chips don't filter while a strategy is on.** They keep their columns and show as
  "not applied" with the existing Apply link. Otherwise the default ⏷ Above SMA 200 chip would quietly
  narrow every strategy. Clearing the strategy brings the chips' filtering back.
- **Editing:** tap a check to change its value, ✕ removes it, "+ Add check" opens the metric list.
  Changes apply at once. A changed saved strategy offers Update and Save as new; a new or ready-made
  one offers Save.
- **No reading never passes** and is counted in the line above the table.
- **One-off years:** a company whose checked figure carries the ⚠ flag is left out and counted ("1 left
  out for a one-off year · Show"). Show brings it back with its ⚠. This follows the site's rule that
  one-offs stay out of screens but people may add them with the note.
- **Chart rules in the table** add a column, "Rules", right after Company:
  - "In since 12 Nov": the rules hold the stock. Passes.
  - "Entry met 31 Dec": met on the last close, so the tester would enter at the next. Passes.
  - "Exit met 31 Dec": would leave at the next close. Doesn't pass.
  - "Out": doesn't pass. "Loading": not judged yet, and never counted as failing.
  Showing stocks the rules are in, not only the day's triggers, keeps the table from being empty most days.
- **Same engine as the tester** (`runSignals`), over the strategy's own range: 5 years for the ready-made
  ones. The range can change who is "in", so the table states it ("Rules run over the last 5 years"), and
  "Open in tester" on a company carries the strategy with that range, so the two agree. In the tester,
  picking a ready-made idea keeps the range on screen, as today. A stock that can't give an indicator the rules use is a "no reading", with the reason.
- **Broad indices** (Nifty 500, Midcap 150, Smallcap 250): checks work; strategies with chart rules are
  greyed with the reason, as the tester doesn't run on them either (`signalIndustry`). The same goes for
  All covered companies. Arriving on one
  with such a strategy on, it is not applied at all, never just its checks: every company shows, the
  reader's ⏷ chips stay "not applied", and a line says "Quality in uptrend isn't applied here: chart rules
  don't run on the Nifty 500." Excel doesn't name it. It applies again on the next industry.
- **Stays on** when the reader switches industry or changes the pick, so one strategy can be tried across several. A new
  visit opens with no strategy.
- **Nothing passes:** "No covered company here passes every check", with the checks still editable.
- **Excel and Create basket** use the rows showing. The Excel header line names the strategy and lists
  its checks.

## Strategy tester

- **Headline:** "Select a stock or basket and test your strategy". The two dropdowns give way to the
  picker above. One stock tests that stock; anything else tests as a basket.
- **A mix of stocks that isn't a saved basket** is tested at equal weight, up to the 75 stocks a basket
  holds. Emails need a saved stock or basket, so here the button reads "Save as a basket to get emails".
- **Signed out**, the tab opens a short page saying what the tester does, with a Sign in button, instead of
  jumping to the sign-in page. Links that carry a stock or rules still go to sign-in and come back.
- **What is open is one of three things**, and the page says which: a named strategy, this stock's (or
  basket's) own saved rules, or rules not saved yet.

  | Open | Buttons |
  |---|---|
  | Not saved yet | Save strategy (asks for a name) · Email alerts for BEL |
  | Named strategy, edited | Update · Save as new · Email alerts for BEL |
  | BEL's own saved rules, edited | Update for BEL · Save as strategy |
  | Hindsight rules | Save for BEL |

- **My strategies** lists named strategies first, then "Saved for one stock or basket". Opening a named
  strategy runs it on the stock or basket on screen.
- **A stock whose saved rules are a copy of a named strategy** opens as that stock's own rules, with
  "From Quality in uptrend" and a link to open the strategy itself. So an edit made there changes that
  stock only.
- **`/signals` with no stock in the link** reopens whichever was saved last: a stock's or basket's own
  rules, or a named strategy with chart rules, which opens on the default stock.
- **Switching stock keeps the named strategy.** If the new stock has its own saved rules, a line says so
  with a link to open them. With no named strategy open, they load by themselves as today.
- **A strategy with both parts** runs its chart rules only, and a line says which checks are left out:
  "ROCE above 15 and P/E below 30 aren't in this backtest: it uses past prices only." The basket is not
  cut down to today's passing companies, as that would flatter the past result.
- **A strategy with checks only** is listed greyed: "Figures only. Use it in Pro tables."
- **Updating from the tester never drops the checks, and updating from Pro tables never drops the chart
  rules.** Chart rules are edited only in the tester; Pro tables shows them in one sentence
  (`describeStrategy`) with a link to the tester.
- **Hindsight rules** can't be saved as a named strategy: they were picked for one stock's past. They
  can still be saved for that stock as today. Once edited they are ordinary rules.

## Email alerts

Alerts stay per stock or basket, in `SignalStrategy`, run by the same evening job.

- Turning emails on with a named strategy open saves a copy of its chart rules for that stock or
  basket, linked to the strategy. With rules not saved yet it works as today: they are saved for that
  stock, with no name needed.
- There is still one saved set per stock or basket. If it already has different rules, a confirm box
  names them, says whether their emails are on, and replaces them only on a yes.
- Updating the strategy's chart rules updates its linked copies in the same transaction and restarts
  their checks from the next close, as saving does today. The note says how many emails now use the new
  rules. Renaming, or changing checks only, touches no alert.
- "Update for BEL" on a linked copy changes that copy only and breaks its link.
- Deleting a strategy keeps its linked copies and their emails. The confirm box names them.

## Who can do what

| | Signed out | Free, once plan limits are on | Pro (everyone until then) |
|---|---|---|---|
| Pro tables page, any stock, industry or index | Yes | Yes | Yes |
| Their own baskets and watchlist in the picker | Sign in first | Yes | Yes |
| Ready-made strategies in Pro tables | Yes | Yes | Yes |
| Add checks without saving | Yes | Yes | Yes |
| Save or update | Sign in first | Pro | Yes |
| Use saved strategies | No | Kept, can be deleted, not run | Yes |
| Strategy tester | No | Pro | Yes |

Signed-out visitors who tap Save keep their checks through sign-in. **Phones:** the Strategy menu works
in Pro tables; adding, editing and saving don't show, and the tester stays off.

## Landing section

What EquiSense does well: a numbered list on the left, each row a name and a few plain words, split by
thin lines. One row is lit, and a card beside it shows that part of the product with a link to open it. On
phones the list becomes a row of tabs over the card.

Ours keeps the structure in our own look: white, serif names, thin rules, a gold underline on the lit row.

```
What you can do here

01  Analysis         Every industry and policy, step by step   |  [ picture of the page, real figures ]
02  Baskets          Group stocks and see how they did         |
03  Pro tables       Compare companies on any figure           |
04  Strategy tester  Try entry and exit rules on past prices   |
05  IPOs             The offer document, read for you          |  Open Analysis →
06  Daily            The market day on one page                |
```

- **It replaces "How NextResearchers use it"**, which repeats the four steps already in the hero, and sits
  right under the hero. Links to `/#how` still land on it. The hero, headline and other sections stay.
- **Industries come first** and the trading tools come after baskets, so the page stays industry-led.
- Rows change on tap, and move on slowly by themselves until someone touches them. They don't move for
  people who have asked their device for less motion.
- Pictures are still images of our real pages, light and dark, in periods where the figures are up. No
  films. With the Daily switched off, its row goes.
- Not taken from EquiSense: their colours, rounded cards, background of stock names, wording or offers.
- **The owner sees a mock-up before this is built.**

## Words

"Passes", "left out", "rules met", "in since". Never "buy", "sell", "best" or "top pick". "Covered
companies". One i for the strategy strip, saying what a check is, that one-off years are left out, and
that it is a research tool, not investment advice.

## Approaches

**The Pro tables page:** (1) its own page using the same table and a picker shared with the tester
(chosen: search, write-up and links all have a home, and there is one table to maintain); (2) a top-row
link to today's full-screen table, which is quick but has no stocks, baskets or write-up; (3) one page
holding both tools, which hides the tester inside a busier screen when the owner asked for both in the
top row.

**Saved strategies.** Storage and structure were our call; the owner speaks in outcomes.

1. **A new table for named strategies, with today's per-stock rows kept and linked (chosen).** One
   list, both parts in one place, and nothing already saved is moved or rewritten. Costs one additive
   database change.
2. **Store named strategies inside today's saved-rules table** under a new scope. No database change,
   but that table needs chart rules in every row and the evening email job reads it, so figures-only
   strategies would be a special case everywhere.
3. **Save views in Pro tables separately from the tester.** Quickest, but gives people two lists that
   both look like "strategies" and can't share a chart rule. The owner wants fewer overlapping features.

## Data

- New table `SavedStrategy`: id, userId (cascade on account deletion), name, checks (JSON), rules (JSON,
  nullable), createdAt, updatedAt; unique per user on the lower-cased name.
- `SignalStrategy` gains a nullable `strategyId`, set to null when the strategy is deleted.
- Additive only, as staging and production share one live database and the deployed code must keep
  working. **Applying the migration waits for the owner's OK.** No existing row is changed: "Saved for
  one stock or basket" is read from today's rows.
- Everything read back is re-validated, as `parseStrategy` and `parsePref` do; an unknown figure drops
  out of a strategy and the strategy says so, rather than quietly passing more companies.
- The 50 cap uses the per-user lock the other saved lists use (`lockUserCap`).

## Serving chart rules in the table

- Checks run in the browser on the figures the table already has.
- Chart rules run on the server for the industry's companies and return each one's state and date.
  Ready-made ones are the same for everyone, so they are open to all and kept in the shared cache per
  industry and trading day. A user's own need sign-in (and Pro once limits are on) and are never
  shared-cached.
- A new server takes a while to read prices (a 28-stock basket took about 37 s cold), so answers come
  part-loaded and the view asks again, as Pro tables do now. A part-loaded answer is never cached for
  the day.

## Serving any pick of companies

- Industry tables keep today's daily cache. A mix is put together from the same per-company figures, never
  a second source, so a company reads the same everywhere.
- A pick from someone's own basket or watchlist is never kept in a shared cache.
- All covered companies is built and kept per day, as the Nifty 500 table is now.

## Also updated with it

docs/SIGNALS.md, docs/PLANS.md and `plan.test.ts`, the pricing page's line, the footer and account menu
links, the assistant's site guide, the keyboard shortcuts, the About page's Strategy
tester entry, llms.txt's Pro tables line, the Pro tables i text.

## Done when

- Unit tests: check logic (above, below, ⏷, no reading, ⚠), strategy parsing, the linked-copy update,
  the plan rules, and one test holding the table's in/out state to the tester's for the same rules and range.
- Existing saved rules, alerts and their emails behave as before, checked against the current tests.
- Types, lint, tests and production build pass; a fresh reviewer checks phone, tablet and desktop, light
  and dark; then staging. Main only on the owner's word.

## Left to the builder

Route names and shapes, component split, the menu's and the check editor's exact controls within the
site's existing styles, number limits per figure, analytics event names, and the order of work.
