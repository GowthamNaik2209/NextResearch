// "My watchlist" in the lookups and the question loop, on the live company table with a made-up list.
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { flowsForStocks, getFlowsData } from "@/lib/flows/query";
import { signedPct } from "@/lib/format";
import { listCompanyPages } from "@/lib/sector-content/companies";
import { askQuestion } from "./ask";
import { problemsWith } from "./check";
import { systemPrompt, type Msg, type Reply, type Send } from "./claude";
import { fundFlows, isWatchlist, latestNews, rankCompanies, type RankInput } from "./lookups";
import { coveredNames } from "./names";
import { MAX_TABLE_ROWS, type Saved } from "./types";
import { savedReader } from "./watchlist";

before(async () => {
  await installFinancialsFromDatabase();
  // The first read of the filings can outlast a lookup's time limit from a machine far from the database.
  await getFlowsData("1M");
});

const pick = (...tickers: string[]): Saved[] => tickers.map((t) => ({ ticker: t, name: listCompanyPages().find((p) => p.ticker === t)!.name }));
const MINE = ["HAL", "AXISBANK", "SUNPHARMA", "CUPID"];
const mine = async () => pick(...MINE);
const RANK: RankInput = { where: "watchlist", sort_by: "mcap", order: "highest", columns: ["pe"], filters: [], layer: "", limit: 5 };

test("fund flows on the watchlist: every saved stock, with the Updates card's own figures", async () => {
  const r = await fundFlows("1M", "watchlist", mine);
  assert.deepEqual(r.table!.rows.map((x) => x.name), pick(...MINE).map((s) => s.name));
  assert.match(r.facts.join("\n"), /\(FII\): stake up in \d+ of the 4 saved stocks\./);
  const card = await flowsForStocks(pick(...MINE), "1M", (await getFlowsData("1M")).from);
  card.forEach((c, i) => {
    assert.ok(c.stake, c.name);
    assert.equal(r.table!.rows[i].cells[0], `${c.stake!.fii!.toFixed(1)}%`);
    assert.equal(r.table!.rows[i].cells[1], signedPct(c.stake!.dFii!, 1).replace(/%$/, " pts"));
  });
  assert.equal(r.links[0].href, "/updates?view=flows&period=1M");
});

test("an answer written from the watchlist's flows passes the checks, and a swapped figure does not", async () => {
  const r = await fundFlows("1M", "my watchlist", mine);
  const given = { facts: r.facts, names: r.names, covered: coveredNames(), question: "fii/dii for my watchlist" };
  const [a, b] = r.table!.rows;
  assert.deepEqual(problemsWith(`Foreign institutions hold ${a.cells[0]} of ${a.name}.`, given), []);
  assert.notDeepEqual(problemsWith(`Foreign institutions hold ${a.cells[0]} of ${b.name}.`, given), []);
});

test("rankings on the watchlist stay inside it", async () => {
  const r = await rankCompanies(RANK, mine);
  assert.deepEqual(r.table!.rows.map((x) => x.name).sort(), pick(...MINE).map((s) => s.name).sort());
  assert.match(r.table!.title, /^Your watchlist: highest/);
  assert.equal(r.links[0].href, "/watchlist");
});

test("an empty list, one that can't be read and nobody signed in are told apart, and none falls back to the market", async () => {
  for (const [saved, says] of [[async () => [], /is empty/], [async () => null, /could not be read/], [undefined, /could not be read/]] as const)
    for (const r of [await fundFlows("1M", "watchlist", saved), await rankCompanies(RANK, saved), await latestNews("watchlist", "news", saved)]) {
      assert.equal(r.empty, true);
      assert.match(r.facts.join(" "), says);
      assert.equal(r.facts.length, 1);
      assert.equal(r.links[0].href, "/watchlist");
    }
});

test("a saved stock we no longer cover is named, not dropped", async () => {
  const list = async () => [...pick("HAL"), { ticker: "GONEZZ", name: "Gone Industries" }];
  const f = await fundFlows("1M", "watchlist", list);
  assert.match(f.facts.join("\n"), /Gone Industries.*no shareholding filing/);
  assert.equal(f.table!.rows.find((x) => x.name === "Gone Industries")!.href, null);
  assert.match((await rankCompanies(RANK, list)).facts.join("\n"), /Gone Industries/);
});

test("a list longer than the table says how many are shown", async () => {
  const many = listCompanyPages().filter((p) => p.ticker).slice(0, MAX_TABLE_ROWS + 5).map((p) => ({ ticker: p.ticker, name: p.name }));
  const r = await fundFlows("1M", "watchlist", async () => many);
  assert.equal(r.table!.rows.length, MAX_TABLE_ROWS);
  assert.match(r.table!.note!, new RegExp(`${MAX_TABLE_ROWS} of ${MAX_TABLE_ROWS + 5}`));
});

test("every stock with a deal has its own in the facts, and the largest of all is named", async () => {
  const from = (await getFlowsData("1M")).from;
  const tickers = ["MEESHO", "MPHASIS", "PAYTM", "ADANIENT", "NCC", "ADANIPOWER"];
  const r = await fundFlows("1M", "watchlist", async () => pick(...tickers));
  const facts = r.facts.join("\n");
  const rows = await flowsForStocks(pick(...tickers), "1M", from);
  for (const x of rows) if (x.deals.length) assert.match(facts, new RegExp(`(?:bought|sold) ${x.name.replace(/[()&.]/g, "\\$&")} shares`), x.name);
  const all = rows.flatMap((x) => x.deals.map((d) => ({ ...d, name: x.name })));
  if (!all.length) return;
  const top = all.reduce((a, b) => (b.valueCr > a.valueCr ? b : a));
  assert.ok(r.facts.some((f) => f.startsWith("Largest") && f.includes(top.name)));
});

test("recent returns and holdings of saved stocks answer from their own industries", async () => {
  const r = await rankCompanies({ ...RANK, sort_by: "dii", columns: [] }, async () => pick("HAL", "AXISBANK"));
  assert.ok(r.table, r.facts.join(" "));
  assert.equal(r.table!.rows.length, 2);
});

test("a stock left out of a ranking is never said to have no figure", async () => {
  const one = (await rankCompanies({ ...RANK, sort_by: "pe", order: "lowest" }, async () => pick("RKFORGE"))).facts.join(" ");
  assert.doesNotMatch(one, /has a P\/E figure/);
  assert.match(one, /Ramkrishna Forgings/);
  const gone = (await rankCompanies(RANK, async () => [{ ticker: "GONEZZ", name: "Gone Industries" }])).facts.join(" ");
  assert.doesNotMatch(gone, /pass those filters/);
  assert.match(gone, /Gone Industries/);
});

test("a newly listed stock shows its holding when there is no filing old enough to compare", async () => {
  const r = await fundFlows("3Y", "watchlist", async () => pick("ATHERENERG"));
  assert.doesNotMatch(r.facts.join(" "), /no shareholding filing/);
  assert.match(r.table!.rows[0].cells[0], /^\d+\.\d%$/);
  assert.equal(r.table!.rows[0].cells[1], "—");
});

test("changes measured from different quarters say so on each row", async () => {
  const r = await fundFlows("3Y", "watchlist", async () => pick("HAL", "ASTRAMICRO", "ATHERENERG"));
  const rows = await flowsForStocks(pick("HAL", "ASTRAMICRO"), "3Y", new Date());
  const dates = new Set(rows.map((x) => x.stake?.base.getTime()));
  assert.equal(r.table!.columns.includes("Change since"), dates.size > 1);
});

test("a kind of company narrows the watchlist", async () => {
  const r = await rankCompanies({ ...RANK, layer: "bank" }, async () => pick("HAL", "AXISBANK", "SUNPHARMA"));
  assert.deepEqual(r.table!.rows.map((x) => x.name), ["Axis Bank"]);
  assert.equal((await rankCompanies({ ...RANK, layer: "bank" }, async () => pick("HAL"))).empty, true);
});

test("one company's stakes and deals can be asked for by name, and an industry is still an industry", async () => {
  const r = await fundFlows("1M", "Axis Bank");
  assert.deepEqual(r.table!.rows.map((x) => x.name), ["Axis Bank"]);
  assert.match(r.table!.title, /^Axis Bank: FII and DII stakes/);
  assert.doesNotMatch(r.facts.join(" "), /watchlist|saved/);
  assert.equal(r.links[0].href, "/company/axisbank");
  for (const w of ["banks", "defence", "all"]) assert.equal((await fundFlows("1M", w)).table, null, w);
});

test("the watchlist is known by the ways a model may write it, and an industry is not one", () => {
  for (const w of ["watchlist", "my watchlist", "my stocks", "my saved stocks", "watchlist stocks", "my watch-list", "Watchlists", "the reader's watchlist"]) assert.ok(isWatchlist(w), w);
  for (const w of ["all", "banks", "stocks", "defence stocks", ""]) assert.ok(!isWatchlist(w), w);
});

const usage = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } as Reply["usage"];
const looks = (name: string, input: unknown): Reply => ({ stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "u1", name, input }] as unknown as Reply["content"] });
const says = (answer: string, table = ""): Reply => ({ stop_reason: "end_turn", usage, content: [{ type: "text", text: JSON.stringify({ answer, table, followups: [] }), citations: null }] as Reply["content"] });

test("the loop reads the watchlist only when a lookup asks for it", async () => {
  let reads = 0;
  const saved = async () => (reads++, pick(...MINE));
  const run = async (...replies: Reply[]) => {
    const seen: Msg[][] = [];
    const send: Send = async (m) => (seen.push(structuredClone(m)), replies[seen.length - 1]);
    const steps: string[] = [];
    const o = await askQuestion({ question: "latest fii/dii info for stocks on my watchlist", pageKey: "platform", turns: [], send, signal: new AbortController().signal, saved, onStep: (s) => steps.push(s) });
    return { o, seen, steps };
  };
  const none = await run(says("NextResearch covers Indian markets only."));
  assert.equal(reads, 0);
  assert.doesNotMatch(JSON.stringify(none.seen), /Cupid/);
  const got = await run(looks("fund_flows", { period: "1M", where: "watchlist" }), says("Here are the latest stake changes in your saved stocks.", "t1"));
  assert.equal(reads, 1);
  assert.equal(got.o.reply.table!.rows.length, MINE.length);
  assert.deepEqual(got.steps, ["Checking fund flows on your watchlist"]);
});

test("the reader's list is read once a question, and someone with nothing saved gets an empty one", async () => {
  const read = savedReader("no-such-reader");
  assert.equal(read(), read());
  assert.deepEqual(await read(), []);
});

test("the instructions say how to ask for the watchlist, and hold nobody's list", () => {
  assert.match(systemPrompt(), /"watchlist"/);
});

test("a word for part of the watchlist picks out the stocks it means, in whole words", async () => {
  const mine = [["HAL", "Hindustan Aeronautics"], ["BEL", "Bharat Electronics"], ["TATAPOWER", "Tata Power"], ["POLYCAB", "Polycab India"], ["HBLENGINE", "HBL Engineering"], ["HDFCBANK", "HDFC Bank"], ["HDFCLIFE", "HDFC Life Insurance"], ["BAJFINANCE", "Bajaj Finance"], ["INFY", "Infosys"]].map(([ticker, name]) => ({ ticker, name }) as never);
  const pick = async (layer: string) => (await rankCompanies({ where: "watchlist", sort_by: "mcap", order: "highest", columns: [], filters: [], layer, limit: 15 }, async () => mine)).table?.rows.map((r) => r.name) ?? [];
  assert.deepEqual(await pick("bank"), ["HDFC Bank"]);
  assert.deepEqual(await pick("it"), ["Infosys"]);
  for (const w of ["defence", "defense"]) for (const n of ["Hindustan Aeronautics", "Bharat Electronics"]) assert.ok((await pick(w)).includes(n), `${w}: ${n}`);
  assert.ok((await pick("power")).includes("Tata Power"));
  for (const n of ["HBL Engineering", "Polycab India"]) assert.ok((await pick("data center")).includes(n), n);
  assert.ok(!(await pick("ev")).includes("HDFC Bank"));
});

test("an industry's word opens the industry, and a name several companies share lists them", async () => {
  for (const [w, slug] of [["Solar", "solarmodules"], ["rail", "railways"], ["healthcare", "hospitals"], ["travel", "hotels"]]) assert.ok((await fundFlows("1M", w)).links.some((l) => l.href === `/sector/${slug}`), w);
  assert.match((await fundFlows("1M", "HDFC")).facts[0], /could be HDFC Bank/);
  assert.match((await fundFlows("1M", "electronics")).facts[0], /not a covered industry/);
});
