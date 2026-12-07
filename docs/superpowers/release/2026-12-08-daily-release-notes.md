# Daily newspaper: rulings, release checks and open items (8 Dec 2026)

Branch `claude/daily-newspaper-feature-ab2718`. Spec: `docs/superpowers/specs/2026-12-07-daily-newspaper-design.md`. Plan: `docs/superpowers/plans/2026-12-07-daily-newspaper.md`.

State: plan tasks 1–15A are done and reviewed. The final whole-branch review and its fix wave are re-reviewed. A neutral phone, tablet and desktop QA ran with two regression passes; its last pass found no Critical or Important issues. The Daily, brief, SEO, live and component tests pass 225/225; tsc and eslint are clean; the render check is clean on all 20 views. Nothing is pushed, no migration is applied, and nothing was written to the shared database.

## Rulings made during the build (in order, each with its cost if wrong)

1. Migration deferred until the end; the owner is asked then (shared production DB). Cost: none, because the code only uses the generated client.
2. The watchlist row type is a new `PersonalStock`, not `WatchRow`, to avoid a name clash. Cost: a rename.
3. `indexClose` and its helpers are exported from `brief/market.ts` and imported, not copied. Cost: a slightly larger API.
4. `/daily/fixture?closed=1` shows the 6 Dec closed-day fixture; without it, the 7 Dec market-day fixture. The render check relies on this.
5. The staging push and anything on main stop for the owner.
6. `sizing.ts` also exports `sizeOf`, so the filing store never re-parses text. Cost: one extra small export.
7. Filings are stored raw and de-duplicated at build time, so late-arrival marking sees every filing. Cost: a repeat could show in the late list if the build missed it. The build does de-duplicate.
8. The 14-day prune runs only in the 6 pm sweep. Cost: if that sweep fails, the prune skips a day, which is harmless.
9. The sweep route also honours `DAILY_ENABLED=0`, so production can hold the crons off until the migration is applied. Cost: one env check.
10. Week-ahead and results rows get their company link from the company table at build time. Cost: unlinked rows if a company is missing.
11. "In 30 seconds" takes an explicit market-day flag and never fills with filler text. Thin closed days may show fewer than 5 lines.
12. Story company names and links come from company pages, never from a slug guessed from the ticker.
13. Lead fallback:
    - A market day where no industry moved the Nifty's way gets an index-only headline.
    - A closed day uses the top story.
    - With no top story, there is no lead section.

    Cost: a copy tweak.
14. The expected quarter is the last calendar quarter end before the results filing's IST day, labelled the Screener way ("Sep 2026").
15. A market day means the price store has a Nifty bar for that date.
16. Each edition stores 14 days of company dates for all covered companies, and the personal section filters them to saved stocks, with no NSE calls on page load. Cost: a few KB per edition.
17. Basket day moves come from the price store only, with a capped number of baskets. Baskets missing a stored bar show no day move.
18. If the personal read fails, the page shows a short could-not-load line instead of breaking.
19. **Keyboard shortcut:** Option+D opens the Daily on a Mac. On Windows and Linux, Alt+D is left to the browser (address bar), and the tooltip shows no shortcut there. Cost: no Daily shortcut on Windows or Linux.
20. Late filings appear in the Filings desk as a labelled "Filed late on <day>" block and are left out of its counts and chips.
21. **The 8 am email** becomes the teaser only when the Daily is on and a published edition exists for that day. Otherwise the old brief goes out unchanged, so the morning email never stops because the Daily failed. Cost: an old-style email on a bad morning.
22. The shared 11 px "i" help icon is left out of the small-text check, because it is an icon and changing it would alter every page. Cost: an 11 px glyph remains.
23. Task 15 was split. 15A, the staging-only test hook and checks, is done here. 15B waits for your OK: the staging push, the migration, staging DB writes, tracked.json, the Vercel env vars and main.
24. Formatting: non-finite values print "not available", and values below display precision print "0.00%".
25. Pages appear only after the row's stored publish time. The `?publishInMinutes=` test hook works only on preview and development. Its test rows must be deleted before main (see the release checks).
26. The news filter drops broker stock calls only: target prices and buy/sell/hold ratings. Credit-rating news (ICRA, CRISIL, CARE, India Ratings, Moody's, Fitch, S&P) and policy targets pass.
27. A closed day's "last close" link appears only when that day's edition was actually published.
28. `DAILY_ENABLED=0` removes the Daily everywhere: nav, phone menu, ⌥D, sitemap and llms.txt, with the /daily pages returning 404.
29. The year-ago quarter is matched by label, not position, because a wrong YoY would be a made-up number.
30. The news filter regression from the review is fixed here rather than parked. Rupee targets in crore, lakh or billion, such as government capex and disinvestment targets or company revenue goals, now pass on /updates. Cost: one regex change that no code reviewer looked at; it is covered by tests and the QA.
31. Parked: "Downgrade fears grip markets as FIIs rush to sell" is still filtered out. A tighter rule risks letting broker calls back in. Cost: an odd macro headline missing from /updates.
32. The phone-menu tap-through was fixed on this branch even though it predates the Daily. The Daily adds a menu entry, and you test on iPhone. Cost: a small extra change to a shared component.
33. Parked, your call: on phones the page-one highlights start on the second screen, below the global strip. On desktop there is blank space in the left column. Both follow the approved mock-up. Cost: phone readers scroll once to reach "In 30 seconds".
34. Parked: site search does not find "Daily". Search is a separate module; the Daily is reachable from the nav, the menu, ⌥D, the sitemap and llms.txt.
35. Parked: some odd industry tags (Indigo Paints under Real Estate, GAIL under Chemicals, Dalmia Bharat Sugar under FMCG). These come from the company-to-industry mapping data, not the Daily.
36. Parked: small polish items and site-wide conventions: a card % that wraps, a size mismatch on "not available", 40 px tap targets, 12 px text elsewhere, and quirks on pages the Daily did not touch.
37. A failed dated-edition read shows "could not be loaded, try again" with noindex. It is served as HTTP 200 because the page streams. Cost: an uptime monitor sees 200 during a database blip.
38. Two identical closes in a row count as missing data ("not available"), not 0.00%. This includes yields. Cost: on a rare day a yield truly doesn't move and shows "not available".
39. Parked: a few in-table and in-line links on phones stay at the site's table size (19 px), and the volume-spike list has no "your stock" tag.

## Release checks (before or after each step)

**Order**
- Apply the migration (`20261208120000_daily_edition`) before pushing to staging, or set `DAILY_ENABLED=0` in Vercel first. The nav entry ships on every page.
- Production needs `DAILY_ENABLED=0` until the migration is applied.
- Until production has the migration, each weekday 7:30 build logs one "reading the Daily edition failed" line and sends the old brief. This is expected.

**On staging**
- Time the ~250k price-row read, the Screener reads and the row-by-row filing upserts against the 300 s limit.
- Vercel staging is the first real `next build`. A local build hangs on this Mac, and does the same on the base branch.
- Test the midnight flip on /daily, not on /daily/<date>, because the hook moves only the publish time.
- Run one dry run of the email send path after the migration. The send paths have not run for real.

**Shared DB cautions**
- Staging and production share the database, so staging builds write real edition rows.
- Never call the brief build route on staging before the main merge. Production's old send code would fail on a stored teaser.
- Run hook tests on a day whose real edition doesn't matter. Before main, delete every row written through `?publishInMinutes` (owner OK needed), then revalidate the `daily-edition` cache tag or redeploy. The edition cache lasts 24 h.
- Avoid rollbacks between 7:30 and 8:00 IST while a teaser row is stored. Old code would return an error that morning; no broken email would go out.

**Ops**
- Set `DAILY_ALERT_TO` in Vercel.
- Add the 4 Daily jobs to NextResearch Ops tracked.json: the sweeps, the build, the retry and the missed-build check.
