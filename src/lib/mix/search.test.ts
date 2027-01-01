import { test } from "node:test";
import assert from "node:assert/strict";
import { enterPick, pickState, searchPicks, type PickGroup } from "./search";

const many = (n: number, p = "T") => Array.from({ length: n }, (_, i) => `${p}${i}`);
const GROUPS: PickGroup[] = [
  { label: "Your baskets", items: [] },
  { label: "Industries", items: [{ id: "industry:railways", name: "Railways", also: "train", tickers: ["RVNL", "IRFC"] }, { id: "industry:ai", name: "AI servers", tickers: ["NETWEB"] }] },
];
const STOCKS: [string, string][] = [["TATAPOWER", "Tata Power"], ["TATASTEEL", "Tata Steel"], ["M&M", "Mahindra & Mahindra"], ["ITC", "ITC"], ["ITCHOTELS", "ITC Hotels"]];
const ids = (q: string) => searchPicks(GROUPS, STOCKS, q).flatMap((g) => g.items.map((i) => i.id));

test("nothing typed lists the groups without the stocks; empty groups stay out", () => {
  assert.deepEqual(searchPicks(GROUPS, STOCKS, " ").map((g) => g.label), ["Industries"]);
});

test("a stock is found by name or ticker, the exact ticker first", () => {
  assert.deepEqual(ids("tata"), ["stock:TATAPOWER", "stock:TATASTEEL"]);
  assert.deepEqual(ids("tata po"), ["stock:TATAPOWER"]);
  assert.deepEqual(ids("m&m"), ["stock:M&M"]);
  assert.equal(ids("itc")[0], "stock:ITC");
  assert.deepEqual(ids("train"), ["industry:railways"]);
  assert.deepEqual([ids("(.*"), ids("zzz")], [[], []]);
});

test("a name or ticker typed in full comes first and is what Enter adds; nothing else is added in its place", () => {
  const groups: PickGroup[] = [
    { label: "Industries", items: [{ id: "industry:naval", name: "Naval Shipbuilding", tickers: ["GRSE"] }, { id: "industry:5g", name: "5G Mobile Masts", tickers: ["HFCL"] }, { id: "industry:pli", name: "PLI", also: "acc battery", tickers: ["X"] }] },
  ];
  const stocks: [string, string][] = [["MAPMYINDIA", "C. E. Info Systems"], ["INFY", "Infosys"], ["NAVA", "Nava"], ["ACC", "ACC"], ["GULFOILLUB", "Gulf Oil Lubricants India"], ["OIL", "Oil India"], ["KOTAKBANK", "Kotak Mahindra Bank"], ["M&M", "Mahindra & Mahindra"], ["M&MFIN", "Mahindra & Mahindra Financial"], ["ITC", "ITC"], ["ITCHOTELS", "ITC Hotels"], ["LT", "Larsen & Toubro"]];
  const enter = (q: string, added: string[] = []) => enterPick(searchPicks(groups, stocks, q), q, (i) => (added.includes(i.id) ? "added" : "ok"))?.id ?? null;
  assert.equal(enter("infosys"), "stock:INFY");
  assert.equal(enter("info"), "stock:INFY", "a name that starts with it, before one that has it inside");
  assert.equal(enter("nava"), "stock:NAVA");
  assert.equal(enter("acc"), "stock:ACC");
  assert.equal(enter("oil india"), "stock:OIL");
  assert.equal(enter("m&m"), "stock:M&M");
  assert.equal(enter("Mahindra & Mahindra"), "stock:M&M");
  assert.equal(enter("l&t"), "stock:LT");
  assert.equal(enter("naval"), "industry:naval");
  assert.equal(enter("itc", ["stock:ITC"]), null, "already there: not ITC Hotels instead");
  assert.deepEqual(searchPicks(groups, stocks, "m&m").flatMap((g) => g.items.map((i) => i.id)), ["stock:M&M", "stock:M&MFIN"]);
});

test("the list says what a pick would do to the mix", () => {
  const have = new Set(["RVNL", "IRFC"]);
  const at = (tickers: string[], tool: "pro" | "test" = "pro", id = "industry:x") => pickState({ id, name: "X", tickers }, ["industry:railways"], have, tool);
  assert.equal(at(["RVNL", "IRFC"], "pro", "industry:railways"), "added");
  assert.equal(at(["RVNL"]), "inside");
  assert.equal(at(many(148)), "ok");
  assert.equal(at(many(149)), "over");
  assert.equal(at([...many(148), "RVNL"]), "ok", "a company in both counts once");
  assert.equal(at(many(74), "test"), "over");
  assert.equal(pickState({ id: "industry:big", name: "Big", tickers: many(500) }, [], new Set(), "pro"), "ok", "an industry by itself opens whole");
});
