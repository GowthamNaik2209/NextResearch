-- Three indexes the app's reads lack. Additive only: nothing existing changes.
--
-- Plain CREATE INDEX (Prisma runs a migration in a transaction, so not CONCURRENTLY): each takes a
-- SHARE lock on its table while it builds, which holds back writes (reads go on). Sizes on 7 Dec 2026:
-- KpiSnapshot ~18,300 rows (5.7 MB), BriefSend ~500 rows, Watchlist ~50 rows: well under a second each.
-- IF NOT EXISTS: Watchlist_companyId_idx is already in the production database (made outside a
-- migration), so this records it without failing there.

-- The company table reads the published day's snapshots by date (src/lib/financials/query.ts kpisOn).
CREATE INDEX IF NOT EXISTS "KpiSnapshot_asOf_idx" ON "KpiSnapshot"("asOf");

-- The morning brief's sends are looked up by day (src/lib/brief).
CREATE INDEX IF NOT EXISTS "BriefSend_day_idx" ON "BriefSend"("day");

-- Deleting or untracking a company cascades to Watchlist by companyId.
CREATE INDEX IF NOT EXISTS "Watchlist_companyId_idx" ON "Watchlist"("companyId");
