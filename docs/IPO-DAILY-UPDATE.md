# Daily IPO update

An IPO deck has two kinds of content.

- **Written analysis** lives in code (`src/lib/ipo-content/<slug>.ts`): the business, financials,
  thesis, risks and outlook. It changes only when the deck is rerun.
- **Moving facts** live in the database table `IpoLive`, one row per deck: price band, issue size,
  valuation, lot, reservation, final issue price, dates, anchor book, subscription and listing prices.

The site lays the row over the code at read time (`live-store.ts`). From the row it builds the dated
timeline rows and the status sentence (`live.ts`), and rolls the status chip forward by date
(`status.ts`). A change shows on the site within about half an hour, with no code change or deploy.

A scheduled task runs this check on weekdays at 8:45 pm IST, after the exchanges publish the day's
final subscription figures.

## 1. See what is due

The job works in its own worktree, `.claude/worktrees/ipo-daily`, and never in the main checkout.

- Create it once with `git worktree add --detach .claude/worktrees/ipo-daily origin/staging`.
- Each run: `git fetch` and `git reset --hard origin/staging`. Run `npm ci` and
  `npx prisma generate` when `package-lock.json` or the schema changed, and copy `.env` and
  `.env.local` from the main checkout if they are missing.

Then:

```bash
npx tsx scripts/ipo-due.ts
```

It lists each deck with something to check today: the anchor book, subscription so far, the final
figure, listing prices, the final issue price, or any band or dates for an approved issue. Lines marked
`[owner]` are decisions for the owner, not for the job.

## 2. Find the facts

- Search the news for each due item. A figure goes in only when two independent sources agree, or one
  primary source gives it: the RHP, an exchange notice, the registrar or the company.
- Subscription figures carry their time (`"asOf": "7 Dec, 4:45 pm"`). Set `"final": true` only for the
  figure after bidding closes.
- No grey-market premium (GMP), ever.
- If sources disagree, leave the fact as it is and say so in the log.

## 3. Write them

Write only what changed, as a JSON update (an `IpoLivePatch`, see `live-store.ts`), and dry-run it
first:

```bash
npx tsx scripts/ipo-live-set.ts encube-ethicals /tmp/encube.json            # dry run
npx tsx scripts/ipo-live-set.ts encube-ethicals /tmp/encube.json --write    # store it
```

Example update:

```json
{
  "checked": "8 Dec 2026",
  "issue": { "issuePrice": 657 },
  "live": {
    "subscription": { "asOf": "7 Dec", "final": true, "overall": 86.1, "qib": 238.4, "nii": 66.2, "retail": 8.3, "employee": 6.2 }
  },
  "sources": [{ "title": "Encube Ethicals IPO final subscription", "source": "NSE", "url": "https://..." }]
}
```

- `checked` is today, always.
- `issue` holds only the moving terms: `size`, `totalCr`, `freshCr`, `ofsCr`, `priceBand`,
  `issuePrice`, `lotSize`, `valuation`, `valuationCr`, `reservation`.
- `live` holds `dates` (`anchor`, `open`, `close`, `allotment`, `listing`, as "11 Dec 2026"),
  `anchor` (`amountCr`, `investors`), `subscription`, `listing` (`nse`, `bse` opening prices) and
  `note` (one optional sentence).
- `sources` lists the page each new figure came from.
- The update is combined with the stored row: issue terms and live keys replace, dates merge key by
  key, sources add up.
- **An approved deck that gets its RHP:** the first update carries the price band, size, lot,
  valuation and all the dates. The deck then shows as upcoming, and its "still to come" milestones
  drop out.

The script refuses an update that would break the deck: wrong types, a date that is not a day, dates
out of order, sizes that do not add up. It also lists **rerun needed** lines, where the written
analysis now contradicts the facts:

- "no price band yet" after a band is out;
- an old band;
- an old subscription figure.

Those lines do not block the write. They go in the log for the owner.

When a band or valuation changes, also look at the deck's valuation lines (the valuation key stat,
`valuationNote`, `stance`, `outlook`). If they quote the old figure, add them to the rerun list.

## 4. Check

```bash
npx tsx scripts/check-ipo.ts --live
```

Every deck must be `ok` or `RERUN`. `FAIL` means a stored row broke a deck: fix that row first.

## 5. Never

- Edit the code, commit, push or open a pull request. The daily run only writes `IpoLive` rows.
- Draft a deck for a new IPO. List new mainboard RHPs or price bands in the log; the owner picks.
- Add listed companies to the company table, retire a deck, or apply migrations. These are `[owner]`
  items.

## 6. Log

Every run writes `/Volumes/PortableSSD/NextResearch Collateral/NextResearch Ops/ipo-daily-log/YYYY-MM-DD.md`
(IST date), which the Ops dashboard checks. It holds:

- the due list;
- each deck's changes, with sources;
- what could not be confirmed;
- the rerun-needed lines;
- the `[owner]` items;
- new IPOs that have no deck.

## Rerunning a deck

A rerun rewrites the written analysis for the current facts: business, financials, valuation, stance,
risks and outlook. It is done by hand, when the owner asks. The row stays and keeps the facts current.
To move a fact into the code instead, put it in the deck's `live` / `issue` and leave it out of
future updates.
