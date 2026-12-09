// The price store is the only source of past prices (./store.ts): when it can't be read, its readers
// throw StoreUnreadable rather than answer null (which callers keep as "no prices") or fall back to
// Yahoo; a range it doesn't keep answers null for the baskets and goes to Yahoo only for the pop-up.
// Run with no database at all, so every query fails at once (src/lib/prisma.ts noDatabaseClient)
// and nothing here can reach the network.
import { before, test } from "node:test";
import assert from "node:assert/strict";

// Unset before src/lib/prisma.ts is first loaded (by the import below), which makes its client then.
delete process.env.DATABASE_URL;
let store: typeof import("./store");
let StoreUnreadable: typeof import("./store").StoreUnreadable;
before(async () => {
  store = await import("./store");
  StoreUnreadable = store.StoreUnreadable;
});

// Each failed read logs a line (as on the server); kept out of the test output.
const quiet = async <T>(f: () => Promise<T>): Promise<T> => {
  const error = console.error;
  console.error = () => {};
  try {
    return await f();
  } finally {
    console.error = error;
  }
};

test("a store read that fails throws StoreUnreadable from every reader, never null", async () => {
  await quiet(async () => {
    for (const range of ["1M", "1Y", "5Y"] as const) {
      await assert.rejects(store.basketChart("STORE-SOURCE-A", range), StoreUnreadable);
      await assert.rejects(store.basketSymbolChart("^STORE-SOURCE", range), StoreUnreadable);
      await assert.rejects(store.storedChart("STORE-SOURCE-A", range), StoreUnreadable);
      await assert.rejects(store.storedDailyChart("STORE-SOURCE-A", range), StoreUnreadable);
      await assert.rejects(store.storedDailyBars("STORE-SOURCE-A", range), StoreUnreadable);
    }
  });
});

test("the pop-up's charts read the store alone for every range it keeps", async () => {
  await quiet(async () => {
    for (const range of ["1M", "6M", "1Y", "2Y", "3Y", "5Y"] as const) {
      await assert.rejects(store.popupChart("STORE-SOURCE-B", range), StoreUnreadable);
      await assert.rejects(store.popupOhlc("STORE-SOURCE-B", range), StoreUnreadable);
      await assert.rejects(store.popupSymbolChart("^STORE-SOURCE-B", range), StoreUnreadable);
    }
  });
});

test("a range the store doesn't keep (All) is null for the baskets, never Yahoo's", async () => {
  assert.equal(await store.basketChart("STORE-SOURCE-C", "MAX"), null);
  assert.equal(await store.basketSymbolChart("^STORE-SOURCE-C", "MAX"), null);
});

test("a batch whose chunk fails leaves its stocks to the single read, which throws", async () => {
  await quiet(async () => {
    const h = store.startStoredChartsBatch(["STORE-SOURCE-D", "STORE-SOURCE-E"], "1Y", { shared: false });
    await h.done;
    assert.equal(h.charts.size, 0);
    assert.deepEqual([...h.settled].sort(), ["STORE-SOURCE-D", "STORE-SOURCE-E"]);
    const read = store.batchedBasketCharts("1Y");
    await assert.rejects(read("STORE-SOURCE-F"), StoreUnreadable);
  });
});
