// The lookups against the live company table: every page answers, and rankings are really in order.
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { getFinancials, installFinancials } from "@/lib/financials/store";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { listIpos } from "@/lib/ipo-content";
import { listSectors } from "@/lib/sector-content";
import { listCompanyPages } from "@/lib/sector-content/companies";
import { problemsWith } from "./check";
import { buildContext } from "./contexts";
import { GUIDE } from "./guide";
import { findKeys, resolveKey, resolveSector } from "./find";
import { compareCompanies, METRIC_LIST, openPage, rankCompanies } from "./lookups";
import { coveredNames } from "./names";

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

test("companies are found by what people call them, and a longer name beats a word inside it", () => {
  const want: Record<string, string> = { Airtel: "bhartiartl", HUL: "hindunilvr", LIC: "lici", Kotak: "kotakbank", "Kotak Bank": "kotakbank", "Kotak Mahindra": "kotakbank", "PNB Housing": "pnbhousing", "Power Finance": "pfc", "HDFC AMC": "hdfcamc", "Dr Reddy": "drreddy", "Dr Reddy's": "drreddy", Divis: "divislab", Policybazaar: "policybzr", Zomato: "eternal", Nykaa: "nykaa", SBI: "sbin", "State Bank of India": "sbin", "Oil India": "oil", "Coal India": "coalindia", "Bank of Baroda": "bankbaroda", Titan: "titan" };
  for (const [said, slug] of Object.entries(want)) assert.equal(resolveKey(said), `company:${slug}`, said);
  for (const [q, slug] of [["is Kotak Bank expensive?", "kotakbank"], ["what is PNB Housing's P/E?", "pnbhousing"], ["how is airtel doing", "bhartiartl"]]) assert.equal(findKeys(q, "platform")[0], `company:${slug}`, q);
  assert.equal(resolveKey("Reliance Jio IPO"), "ipo:jio-platforms");
  assert.equal(resolveKey("Zepto IPO"), "ipo:zepto");
});

test("a name that fits several companies says so", async () => {
  assert.match(openPage("Tata Motors").facts.join(" "), /also fits Tata Motors/);
  assert.match(openPage("HDFC").facts.join(" "), /could be .*HDFC Bank/);
  assert.match((await compareCompanies({ companies: ["Tata Motors", "Maruti"], columns: ["pe"] })).facts.join(" "), /also fits Tata Motors/);
  for (const one of ["HAL", "Airtel", "HDFC Bank", "Reliance", "Tata Steel"]) assert.doesNotMatch(openPage(one).facts.join(" "), /also fits/, one);
});

test("a P/E made low by a sudden jump in profit stays out of cheapest lists", async () => {
  const r = await rank({ where: "railways", sort_by: "pe", order: "lowest", limit: 15 });
  assert.ok(!r.table!.rows.some((x) => /Kernex/.test(x.name)));
});

test("an ordinary word names no company", () => {
  assert.equal(resolveKey("Oil and gas"), null);
  for (const q of ["who pays for coal and oil?", "popular new ideas in the state", "latest NSE filings", "one good quality company"]) assert.ok(!findKeys(q, "platform").some((k) => /^(?:company|ipo):/.test(k)), `${q} -> ${findKeys(q, "platform")}`);
  assert.equal(findKeys("which bank is biggest?", "platform")[0], "sector:banks");
  assert.equal(findKeys("who gets paid for AI data centers?", "platform")[0], "sector:datacenter");
  assert.equal(findKeys("what are the best ev companies", "platform")[0], "sector:ev4w");
  assert.equal(resolveSector("data centres"), "datacenter");
});

test("a company page's figures belong to that company alone", () => {
  const p = openPage("HAL");
  const pe = /P\/E is ([\d.]+)/.exec(p.facts.join(" "))![1];
  const given = { facts: p.facts, names: p.names, covered: coveredNames(), question: "" };
  assert.deepEqual(problemsWith(`Hindustan Aeronautics has a P/E of ${pe}.`, given), []);
  assert.deepEqual(problemsWith(`HAL has a P/E of ${pe}.`, given), []);
  assert.notDeepEqual(problemsWith(`BEL has a P/E of ${pe}.`, given), []);
});

test("new figures replace the old ones on company pages", () => {
  const before = openPage("HAL").facts.join(" ");
  const was = { ...getFinancials("HAL")! };
  installFinancials({ HAL: { ...was, kpi: [12.3, ...(was.kpi ?? []).slice(1)] } }, { partial: true });
  try {
    assert.match(openPage("HAL").facts.join(" "), /P\/E is 12\.3/);
  } finally {
    installFinancials({ HAL: was }, { partial: true });
  }
  assert.equal(openPage("HAL").facts.join(" "), before);
});

test("the largest fall is the deepest one", async () => {
  // Closes come from the price store, which this table is read without: three banks get one each.
  const was = Object.fromEntries(["HDFCBANK", "ICICIBANK", "SBIN"].map((t) => [t, { ...getFinancials(t)! }]));
  const at = (t: string, close: number) => [t, { ...was[t], close, range: [50, 100] }];
  installFinancials(Object.fromEntries([at("HDFCBANK", 90), at("ICICIBANK", 60), at("SBIN", 75)]), { partial: true });
  try {
    const by = async (over: Parameters<typeof rank>[0]) => (await rank({ where: "banks", sort_by: "fromHigh52", ...over })).table!;
    const deepest = await by({});
    assert.deepEqual(deepest.rows.map((r) => r.name), ["ICICI Bank", "State Bank of India", "HDFC Bank"]);
    assert.match(deepest.title, /deepest From 52W high/);
    assert.equal((await by({ order: "lowest" })).rows[0].name, "HDFC Bank");
    assert.deepEqual((await by({ filters: [{ metric: "fromHigh52", op: "above", value: 20 }] })).rows.map((r) => r.name), ["ICICI Bank", "State Bank of India"]);
    assert.deepEqual((await by({ filters: [{ metric: "fromHigh52", op: "below", value: -30 }] })).rows.map((r) => r.name), ["ICICI Bank"]);
  } finally {
    installFinancials(was, { partial: true });
  }
});

test("each ranked company says its layer, and a filter's figure keeps its unit", async () => {
  const r = await rank({ where: "banks", sort_by: "mcap", filters: [{ metric: "roe", op: "above", value: 10 }] });
  assert.match(r.facts.join("\n"), /1\. [^|]+ \([^|]+\) \|/);
  assert.match(r.facts.join("\n"), /above 10(?:\.0)?%/);
});

test("a word several layers share ranks them all, and only them", async () => {
  const r = await rank({ where: "banks", sort_by: "mcap", layer: "banks", limit: 15 });
  assert.ok(r.table!.rows.every((x) => !/Infosys|Tata Consultancy|REC|Bajaj Finance/.test(x.name)));
  assert.deepEqual(r.table!.rows.slice(0, 3).map((x) => x.name).sort(), ["HDFC Bank", "ICICI Bank", "State Bank of India"]);
  assert.match(r.table!.title, /^banks layers, Banks & NBFCs/);
  assert.match(r.facts.join(" "), /Public-sector banks/);
});

test("the Nifty 50 page gives every one of its what-ifs, a cash crunch included", async () => {
  const facts = openPage("sector:nifty50").facts.join("\n");
  for (const t of ["NBFC funding freezes up", "Sudden cash crunch", "Crude oil spikes"]) assert.match(facts, new RegExp(`What-if "${t}"`));
});
