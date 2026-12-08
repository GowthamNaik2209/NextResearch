-- One row per trade in BulkDeal: the natural key (day, kind, symbol, client, side, quantity, price)
-- becomes unique, so two flows runs writing the same day at once can never store a deal twice
-- (src/lib/flows/refresh.ts replaceDeals also serialises them and skips duplicates).
--
-- First the copies already stored go: every row whose key an older row (lower id) has. On 7 Dec 2026
-- that was 24 rows, each a trade NSE listed twice on one day (the deals view already showed each such
-- trade once). Rows differing only in securityName: none.

-- Dedupe
DELETE FROM "BulkDeal" a
USING "BulkDeal" b
WHERE a."day" = b."day"
  AND a."kind" = b."kind"
  AND a."symbol" = b."symbol"
  AND a."clientName" = b."clientName"
  AND a."side" = b."side"
  AND a."quantity" = b."quantity"
  AND a."price" = b."price"
  AND a."id" > b."id";

-- CreateIndex
CREATE UNIQUE INDEX "BulkDeal_day_kind_symbol_clientName_side_quantity_price_key" ON "BulkDeal"("day", "kind", "symbol", "clientName", "side", "quantity", "price");
