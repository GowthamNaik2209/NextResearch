# Plans: Free, Pro and firm seats

Prices, dates and limits are in `src/lib/plans.ts`. Who has Pro is in the table `AccountPlan`, read by
`src/lib/plan.ts`. No row, or one past its last day, is the Free plan.

## The switch

The Free limits apply only when both are true:

1. the free period is over (`PRO_FREE_UNTIL`), and
2. `NEXT_PUBLIC_PLAN_LIMITS=1` is set in Vercel and the site has been redeployed.

Set the variable after the date has passed, not before: the redeploy is what refreshes every cached page.

Until then everyone has Pro and the table is never read, so the code can ship before the migration.
To undo, remove the variable and redeploy. If the table can't be read, people are treated as Pro.

**Before switching it on:** apply the migration `20270101120000_account_plan`, give every paying account its plan,
and email account holders (the privacy policy promises notice of important changes).

## What each feature does on Free

| Feature | Checked in | On Free |
|---|---|---|
| Own baskets | `POST /api/baskets` | No new ones past the limit. Existing ones stay and can be edited |
| Typed questions | `POST /api/assistant/ask` | The Free daily count, then page links |
| Strategy tester, Hindsight rules | `POST /api/signals`, `/hindsight`, the `/signals` page | Refused; the page points to Pricing |
| Saved strategies and alerts | `/api/signals/saved`, `lib/signals/alerts.ts` | Kept, but not checked or emailed. They can be deleted on the `/signals` page |
| Excel downloads | `lib/plan-client.ts`, in the browser | The button says it is part of Pro. Not a strict lock: the figures are on the page |

A new Pro feature calls `accessOf(user.id)` on the server and is added to `plan.test.ts`.

## Giving someone Pro

Everyone signs up first. Then `npx tsx scripts/plan.ts` (usage at the top of the file). It is a dry run
until `--write`, which changes the live database: staging and production share one.

## Not built

Payments on the site, renewals, and firms managing their own seats.
