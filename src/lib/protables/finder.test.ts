import assert from "node:assert/strict";
import { before, test } from "node:test";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { listSectors } from "@/lib/sector-content";
import { proTableCompanies } from "./companies";
import { industryPools } from "@/lib/baskets/pools-data";
import { poolGroups, proTableGroups } from "./finder";
import { filterGroups, poolsHref, proTableHref } from "./finder-search";

before(installFinancialsFromDatabase);

test("every live industry, policy and index is listed once, with its table's own company count", () => {
  const items = proTableGroups().flatMap((g) => g.items);
  const live = listSectors().filter((s) => !s.muted && (proTableCompanies(s.slug)?.length ?? 0) > 0);
  assert.deepEqual(items.map((i) => i.slug).sort(), live.map((s) => s.slug).sort());
  for (const i of items) assert.equal(i.count, proTableCompanies(i.slug)!.length, i.slug);
});

test("the Industry pools page lists every industry and policy with pools, and its link opens them", () => {
  const items = poolGroups().flatMap((g) => g.items);
  assert.deepEqual(items.map((i) => i.slug).sort(), listSectors().filter((s) => !s.muted && industryPools(s.slug)).map((s) => s.slug).sort());
  for (const i of items) assert.ok(i.count > 1, i.slug);
  assert.equal(poolsHref("power"), "/sector/power?view=pools&sector=power");
});

test("search finds an industry by the words people use, in any order, case or spacing", () => {
  const found = (q: string) => filterGroups(proTableGroups(), q).flatMap((g) => g.items.map((i) => i.slug));
  for (const [q, slug] of [["data centre", "datacenter"], ["  CENTER  data ", "datacenter"], ["EV", "ev4w"], ["electric vehicles", "ev4w"], ["defence", "defenceproc"], ["defense", "naval"], ["nifty50", "nifty50"], ["cars", "autos"], ["5g", "telecom5g"]]) assert.ok(found(q).includes(slug), q);
  assert.ok(!found("ai").includes("railways"), "the start of a word, not its middle");
  assert.deepEqual(filterGroups(proTableGroups(), "nifty").map((g) => g.label), ["Indices"]);
  assert.equal(found("   ").length, proTableGroups().flatMap((g) => g.items).length);
  assert.deepEqual([found("(.*"), found("zzz")], [[], []]);
});

test("an entry opens the industry page's own Pro table", () => {
  assert.equal(proTableHref("power"), "/sector/power?view=pro&sector=power");
});
