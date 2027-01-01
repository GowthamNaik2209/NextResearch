import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { isBroadIndex, listIndustryBaskets } from "@/lib/baskets/industry";
import { signalIndustry } from "./industry";
import { resolveMixTarget, resolveTarget } from "./targets";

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

test("signals: a mix is one equal-weight basket, each stock once", async () => {
  const mix = await resolveTarget("basket", "mix:industry:railways,stock:TATAPOWER,stock:RVNL", "nobody");
  const rail = (await resolveTarget("basket", "industry:railways", "nobody"))!;
  assert.ok(mix);
  assert.deepEqual(mix.tickers, [...rail.tickers, "TATAPOWER"], "RVNL is in Railways already");
  assert.deepEqual(mix.weighting, rail.weighting);
  assert.match(mix.name, / \+ Tata Power \+ /);
});

test("signals: a mix over 75 stocks, or of nothing covered, says so and isn't run", async () => {
  const error = async (t: string) => {
    const r = await resolveMixTarget(t, "nobody");
    return "error" in r ? r.error : null;
  };
  assert.match((await error("mix:industry:banks,stock:BEL"))!, /holds up to 75/);
  assert.match((await error("mix:stock:NOSUCH,stock:NOTHERE"))!, /Nothing in this mix/);
  assert.equal(await error("mix:industry:railways,industry:nosuch"), null, "what is there still runs");
  assert.equal(await resolveTarget("basket", "mix:industry:banks,stock:BEL", "nobody"), null);
  assert.ok((await resolveTarget("basket", "industry:banks", "nobody"))!.tickers.length > 75, "banks by itself still runs");
});
