import { test } from "node:test";
import assert from "node:assert/strict";
import { listCompanyMetrics } from "@/lib/sector-content/insights";
import { institutionalDeals } from "./query";
import { OLD_SYMBOLS, symbolsFor, underTickers } from "./symbols";

const row = (symbol: string, day: string) => ({ day: new Date(day), kind: "BULK" as const, symbol, clientName: "HDFC MUTUAL FUND", side: "BUY" as const, quantity: BigInt(500_000), price: 528 });

test("a deal from before a symbol change shows under today's ticker", () => {
  assert.deepEqual(symbolsFor(["HEGAM", "BEL"]), ["HEGAM", "HEG", "BEL"]);
  const [d, ...rest] = institutionalDeals(underTickers([row("HEG", "2026-09-07")], ["HEGAM"]));
  assert.equal(rest.length, 0);
  assert.deepEqual([d.ticker, d.party, d.side], ["HEGAM", "DII", "BUY"]);
});

test("an old symbol given to another company later isn't taken for this one", () => {
  assert.deepEqual(underTickers([row("HEG", "2026-09-22")], ["HEGAM"]), []);
  // Unless that company is asked for itself.
  assert.deepEqual(underTickers([row("HEG", "2026-09-22"), row("HEG", "2026-09-21")], ["HEGAM", "HEG"]).map((r) => r.symbol), ["HEG", "HEGAM"]);
});

test("a company renamed twice keeps the deals of both old symbols", () => {
  assert.deepEqual(underTickers([row("LTM", "2026-05-04"), row("LTIM", "2025-07-14"), row("LTI", "2022-11-14")], ["LTM"]).map((r) => r.symbol), ["LTM", "LTM", "LTM"]);
});

test("every renamed company is covered under its new ticker, and each old symbol leads to one company", () => {
  const covered = new Set(listCompanyMetrics().map((c) => c.ticker));
  const olds = Object.values(OLD_SYMBOLS).flat();
  for (const t of Object.keys(OLD_SYMBOLS)) assert.ok(covered.has(t), `${t} is not a covered ticker`);
  assert.equal(new Set(olds.map(([o]) => o)).size, olds.length);
  for (const [o, until] of olds) assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(until) && !Number.isNaN(Date.parse(until)), o);
});
