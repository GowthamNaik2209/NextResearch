// A basket's new stocks' prices at add (./store.ts fillAddPrices): one UPDATE for all of them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addPricesUpdate } from "./store";

test("one UPDATE ... FROM unnest sets every price not set yet, prices sent as the number's own text", () => {
  const q = addPricesUpdate("b1", [
    { ticker: "TCS", price: 3123.45 },
    { ticker: "INFY", price: 0.1 + 0.2 },
  ]);
  assert.match(q.text, /UPDATE "BasketItem" AS i SET "priceAtAdd" = v\.price\s+FROM unnest\(\$1::text\[\], \$2::numeric\[\]\)/);
  assert.match(q.text, /i\."priceAtAdd" IS NULL/);
  // The decimal stored is the number as JavaScript writes it, as Prisma's Decimal conversion stores it.
  assert.deepEqual(q.values, [["TCS", "INFY"], ["3123.45", "0.30000000000000004"], "b1"]);
});
