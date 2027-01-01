import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { proTableCompanies } from "@/lib/protables/companies";
import { getIndustryBasket } from "@/lib/baskets/industry";
import { coveredPicks, resolveMix } from "./resolve";

before(installFinancialsFromDatabase);

test("a mix holds every company of its picks once", async () => {
  const { picks, tickers } = await resolveMix(["industry:defenceproc", "industry:railways", "stock:BEL", "stock:TATAPOWER"], "pro", null);
  assert.deepEqual(picks.map((p) => p.problem), [undefined, undefined, undefined, undefined]);
  const want = new Set([...["defenceproc", "railways"].flatMap((s) => proTableCompanies(s)!.map((r) => r.ticker)), "BEL", "TATAPOWER"]);
  assert.equal(tickers.length, want.size);
  assert.deepEqual(new Set(tickers), want);
  assert.ok(picks.reduce((n, p) => n + p.tickers.length, 0) > tickers.length, "these picks do overlap");
});

test("the tester counts an industry as its basket does, and has no broad index", async () => {
  const { picks } = await resolveMix(["industry:railways", "industry:nifty500"], "test", null);
  assert.deepEqual(picks[0].tickers, getIndustryBasket("railways")!.stocks.map((s) => s.ticker));
  assert.equal(picks[1].problem, "broad");
});

test("picks that can't be used say why; the rest still open", async () => {
  const { picks, tickers } = await resolveMix(["industry:nosuch", "stock:NOSUCH", "watchlist", "stock:BEL"], "pro", null);
  assert.deepEqual(picks.map((p) => p.problem), ["gone", "gone", "signin", undefined]);
  assert.deepEqual(tickers, ["BEL"]);
});

test("the list offered matches what each pick then opens", async () => {
  for (const tool of ["pro", "test"] as const) {
    const { groups, stocks } = coveredPicks(tool);
    const items = groups.flatMap((g) => g.items);
    assert.ok(items.length > 30 && stocks.length > 400);
    const { picks } = await resolveMix(items.map((i) => i.id), tool, null);
    picks.forEach((p, i) => assert.deepEqual([p.name, p.tickers, p.problem], [items[i].name, items[i].tickers, undefined], `${tool} ${p.id}`));
  }
  assert.ok(!coveredPicks("test").groups.flatMap((g) => g.items).some((i) => i.id === "industry:nifty500"));
});
