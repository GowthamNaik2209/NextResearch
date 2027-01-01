# Pro tables page, both tools in the top row, landing list: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Pro tables and the Strategy tester easy to find, without building saved strategies.

**Architecture:** A cached public page `/pro-tables` lists every industry, policy and index; each opens the
Pro table the industry page already has (`/sector/<slug>?view=pro`). The header's section list gains two
entries, with the last three behind "More" where they don't fit. The landing page's "How NextResearchers
use it" gives way to a six-row list with still pictures.

**Tech Stack:** Next 16, React 19, Tailwind 4, node:test. No new packages.

**Spec:** docs/superpowers/specs/2027-01-01-saved-strategies-design.md, sections "Top row", "Landing
section", and the headline and write-up of "Pro tables page" only. On 1 Jan 2027 the owner chose this
smaller version after seeing that 3 of 57 accounts had saved rules. Carried out in this session.

## Global Constraints

- No database change. No saved strategies, no combined stock/basket/strategy search.
- Order: Analysis, Baskets, Pro tables, Strategy tester, Connections, Updates, Daily. Pro tables and
  Strategy tester always show from tablet width up.
- Phones: the five bottom tabs stay; Pro tables joins the ☰ menu, the Strategy tester does not.
- The page says only what it does today: no "stocks or basket" in the headline, no saved checks in the write-up.
- Words: never "buy", "sell", "best", "top pick". "Covered companies". Every button has the accent border.
- `/#how` keeps landing on the how-it-works section.
- Gate 6b of docs/SOP-NEW-MODULE.md applies to `/pro-tables`.
- Pictures show periods where the figures are up, and nothing from a real account.

## Review Focus

- Signed-out visitor taps Strategy tester: a page saying what it is, not a bare log-in form; a link that
  carries a stock, basket or rules still goes to log-in and comes back to it.
- Row at 768 to 1279 px, signed in, on the landing page (the account name shows there): nothing wraps or overlaps.
- Closing a table opened from `/pro-tables` returns to `/pro-tables`.
- The Daily switched off: its tab, its More entry and its landing row all go.
- Reduced motion, keyboard and a hidden browser tab: the landing list does not move by itself.

### Task 1: Top row

**Files:** Modify `src/components/NavPill.tsx`, `MobileMenu.tsx`, `KeyboardShortcuts.tsx`, `SiteFooter.tsx`,
`src/lib/section-colour.ts`; create `src/components/NavMore.tsx`; test `src/components/NavPill.test.ts`,
`src/lib/daily/enabled.test.tsx`, `src/lib/section-colour.test.ts`.

**Produces:** `SECTIONS` entries `{ href: "/pro-tables", shortcut: "T" }` and `{ href: "/signals", shortcut: "S", phone: false }`;
`late?: boolean` on Connections, Updates, Daily; `NavMore({ sections })`.

- [ ] Tests: `sectionsFor(true)` labels in the order above; `sectionsFor(false)` the same without Daily;
  `phoneMenuFor(true)` labels are `["Pro tables", "Connections", "Updates"]`; the late ones are the last three;
  `routesFor(true).KeyT === "/pro-tables"`, `.KeyS === "/signals"`; `/pro-tables` has the hue of `/sector`.
- [ ] Run, see them fail, implement, run again.

### Task 2: Pro tables page and the tester's signed-out page

**Files:** Create `src/app/pro-tables/page.tsx`, `src/components/protables/IndustryFinder.tsx`,
`src/lib/protables/finder.ts` + test; modify `src/app/sitemap.ts`, `src/app/llms.txt/route.ts`,
`src/lib/assistant/guide.ts`, `src/proxy.ts` + test, `src/app/signals/(lab)/page.tsx`.

**Produces:** `proTableGroups(): { label: string; items: { slug; name; count }[] }[]`;
`filterGroups(groups, q)`; `needsLogin(url: { pathname: string; searchParams: URLSearchParams }): boolean` in `proxy.ts`.

- [ ] Tests: groups hold only entries with a Pro table and each count equals the rows `buildProTable` starts from;
  `filterGroups` ignores case and extra spaces and drops empty groups; `needsLogin` is false for bare
  `/signals`, true with any of `t`, `b`, `s`, `from`, true for `/watchlist`.
- [ ] Run, fail, implement, pass. `seo.test.ts` passes with the new page.

### Task 3: Landing list

**Files:** Create `src/components/landing/WhatYouCanDo.tsx`, `src/lib/landing/what.ts` + test,
`scripts/landing-pictures.mjs`, the pictures in `src/components/landing/`; modify `src/app/page.tsx`; delete `HowPeopleUseIt.tsx`.

**Produces:** `whatRows(daily: boolean): { id; name; line; href }[]`; `WhatYouCanDo({ daily }: { daily: boolean })`.

- [ ] Tests: six rows in the spec's order with its wording; five without the Daily; every href is a real page.
- [ ] Run, fail, implement, pass. Pictures from the running site by the script, light and dark, wide and phone.

### Task 4: Docs, checks, review

- [ ] `docs/ARCHITECTURE.md` routes and landing row; the spec's status line.
- [ ] `npx tsc --noEmit`, `npx eslint src scripts`, `npm test -- --test-concurrency=1`, `npm run build`.
- [ ] Look at 360, 390, 768, 1024, 1280, 1440 and 1920 px, light and dark; then a fresh reviewer; fix; recheck.
