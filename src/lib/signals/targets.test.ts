import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { isBroadIndex, listIndustryBaskets } from "@/lib/baskets/industry";
import { resolveTarget, signalIndustry } from "./targets";

before(installFinancialsFromDatabase);

test("signals: every industry and the Nifty 50 stay targets; the broad indices are not", () => {
  for (const b of listIndustryBaskets()) {
    const want = !isBroadIndex(b.slug) && b.stocks.length > 1;
    assert.equal(signalIndustry(b), want, `${b.slug} (${b.stocks.length} stocks)`);
  }
  assert.ok(listIndustryBaskets().some((b) => b.slug === "nifty50" && signalIndustry(b)));
});

test("signals: a broad index can't be asked for by URL either", async () => {
  // Industry targets are resolved from the content alone (no database read).
  for (const slug of ["nifty500", "niftymidcap150", "niftysmallcap250"]) assert.equal(await resolveTarget("basket", `industry:${slug}`, "nobody"), null, slug);
  const rail = await resolveTarget("basket", "industry:railways", "nobody");
  assert.ok(rail && rail.tickers.length > 1);
});
