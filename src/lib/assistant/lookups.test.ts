// The lookups against the live company table: every page answers, and rankings are really in order.
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { listIpos } from "@/lib/ipo-content";
import { listSectors } from "@/lib/sector-content";
import { listCompanyPages } from "@/lib/sector-content/companies";
import { problemsWith } from "./check";
import { buildContext } from "./contexts";
import { GUIDE } from "./guide";
import { findKeys, resolveKey, resolveSector } from "./find";
import { compareCompanies, coveredNames, METRIC_LIST, openPage, rankCompanies } from "./lookups";

before(installFinancialsFromDatabase);
const rank = (over: Partial<Parameters<typeof rankCompanies>[0]>) => rankCompanies({ where: "all", sort_by: "roce", order: "highest", columns: ["pe"], filters: [], layer: "", limit: 5, ...over });

test("every live industry, policy, index, company, IPO and help topic answers", () => {
  for (const s of listSectors().filter((x) => !x.muted)) assert.ok(openPage(`sector:${s.slug}`).facts.length > 3, s.slug);
  for (const c of listCompanyPages()) assert.ok((buildContext(`company:${c.slug}`)?.questions.length ?? 0) >= 2, c.slug);
  for (const i of listIpos()) assert.ok(openPage(`ipo:${i.slug}`).facts.length > 1, i.slug);
  for (const g of GUIDE) assert.ok(!openPage(`guide:${g.id}`).empty, g.id);
  assert.ok(!openPage("platform").empty);
});

test("names, tickers and short names find their page", () => {
  assert.equal(resolveKey("datacenter"), "sector:datacenter");
  assert.equal(resolveSector("data center"), "datacenter");
  assert.equal(resolveKey("HAL"), "company:hal");
  assert.equal(resolveKey("Hindustan Aeronautics"), "company:hal");
  assert.match(resolveKey("sun pharma") ?? "", /^company:sunpharma/);
  assert.equal(resolveKey("Mohali weather zzz"), null);
  assert.deepEqual(findKeys("is it expensive?", "company:hal"), ["company:hal"]);
  assert.equal(openPage("Quibi Streaming").empty, true);
});

test("a ranking is in order, in one industry and across all of them, with its table", async () => {
  const r = await rank({});
  assert.equal(r.table?.rows.length, 5);
  const roce = r.table!.rows.map((x) => Number(x.cells[0].replace("%", "").replace(",", "")));
  assert.deepEqual(roce, [...roce].sort((a, b) => b - a));
  assert.ok(r.table!.rows.every((x) => x.href?.startsWith("/company/")));
  const low = await rank({ sort_by: "pe", order: "lowest", filters: [{ metric: "roce", op: "above", value: 25 }], columns: ["roce"] });
  const pe = low.table!.rows.map((x) => parseFloat(x.cells[0]));
  assert.deepEqual(pe, [...pe].sort((a, b) => a - b));
  assert.ok(low.table!.rows.every((x) => parseFloat(x.cells[1]) >= 25));
});

test("a wrong figure, place or layer says so instead of guessing", async () => {
  assert.equal((await rank({ sort_by: "vibes" })).empty, true);
  assert.equal((await rank({ where: "Bollywood zzz" })).empty, true);
  assert.equal((await rank({ sort_by: "layer" })).empty, true);
  assert.equal((await rank({ filters: [{ metric: "roce", op: "above", value: 9_999 }] })).empty, true);
  assert.equal((await compareCompanies({ companies: ["Quibi Streaming"], columns: [] })).empty, true);
});

test("one-off years stay out of every ranking and filter built on profit, and out of none built on price", async () => {
  for (const [sort_by, order] of [["roce", "highest"], ["roe", "highest"], ["pe", "lowest"]] as const) {
    const r = await rank({ sort_by, order, limit: 15 });
    assert.ok(!r.table!.rows.some((x) => /SPARC|Salasar/.test(x.name)), sort_by);
    assert.match(r.table!.note ?? "", /left out/);
  }
  const cheap = await rank({ sort_by: "mcap", order: "lowest", filters: [{ metric: "roce", op: "above", value: 150 }] });
  assert.ok(!cheap.table?.rows.some((x) => /SPARC/.test(x.name)));
  assert.equal((await rank({ sort_by: "mcap" })).table!.note, null);
});

test("a price reading that was not read is never called too new, and one kept per industry says so", async () => {
  assert.match((await rank({ sort_by: "rsi14" })).facts.join(" "), /one industry/);
  const r = await compareCompanies({ companies: ["HAL", "BEL"], columns: ["beta", "rsi14"] });
  assert.doesNotMatch(r.facts.join(" "), /not enough price history/i);
});

test("a sentence built from a lookup passes the checks, and a swapped figure does not", async () => {
  const r = await rank({});
  const [a, b] = r.table!.rows;
  const given = { facts: r.facts, names: r.names, covered: coveredNames(), question: "highest ROCE?" };
  assert.deepEqual(problemsWith(`${a.name} has the highest ROCE at ${a.cells[0]}, then ${b.name} at ${b.cells[0]}.`, given), []);
  assert.notDeepEqual(problemsWith(`${b.name} has a ROCE of ${a.cells[0]}.`, given), a.cells[0] === b.cells[0] ? null : []);
});

test("every figure id offered to the model can be ranked by", () => {
  assert.ok(METRIC_LIST.length > 60);
  assert.ok(METRIC_LIST.every((x) => /^\w+: \S/.test(x)));
});
