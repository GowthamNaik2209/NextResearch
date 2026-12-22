# Ask NextResearch watchlist: plan

**Goal:** `fund_flows`, `rank_companies` and `latest_news` accept "watchlist" as the place.
**Spec:** docs/superpowers/specs/2026-12-22-ask-watchlist-design.md

## Interfaces
- `types.ts`: `Saved = { ticker; name }`; `MAX_TABLE_ROWS = 30`.
- `lookups.ts`: `ReadSaved = () => Promise<Saved[] | null>` (null: could not be read). `rankCompanies(i, saved?)`,
  `latestNews(about, kind, saved?)`, `fundFlows(period, where, saved?)`.
- `flows/query.ts`: `flowsForStocks(saved, period, from)`, shared by the Updates card and the lookup.
- `claude.ts`: `runTool(name, input, saved?)`. `ask.ts`: `askQuestion({ ..., saved? })`.
- `watchlist.ts`: `savedReader(userId): ReadSaved`, one read per question.

## Tasks
- [ ] Lookups, test-first (`watchlist.test.ts`): figures equal the card's; every stock listed; ranking stays inside
      the list; answers built from the lookup pass `check.ts`.
- [ ] Loop and route: the reader's id comes from the session only, never from the model or the request body.
- [ ] Instructions, privacy note, help topic, llms.txt, ARCHITECTURE.md.
- [ ] Tests, lint, types, build; phone and desktop check; independent review; staging.

## Review focus
- Empty and unreadable lists are told apart.
- No signed-in reader: never market-wide figures passed off as theirs.
- A saved stock with no filing, or no longer covered, is named rather than dropped.
- More stocks than the table holds: says how many are shown.
- A question that isn't about the watchlist never reads it.
