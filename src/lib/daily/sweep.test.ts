import test from "node:test";
import assert from "node:assert/strict";
import { isPruneRun, nextChunk, sweepCompanies, toHeadlineRow } from "./sweep";
import { CORE_CENTRALITY, listCompanyMetrics } from "@/lib/sector-content/insights";

test("sweepCompanies lists each covered ticker once and misses none", () => {
  const list = sweepCompanies();
  const tickers = list.map((c) => c.ticker);
  assert.equal(new Set(tickers).size, tickers.length);
  const covered = new Set(listCompanyMetrics().filter((c) => c.centrality >= CORE_CENTRALITY).map((c) => c.ticker));
  for (const t of covered) assert.ok(tickers.includes(t), t);
});

test("sweepCompanies picks the highest-centrality industry for each ticker", () => {
  const top = new Map<string, number>();
  for (const c of listCompanyMetrics()) top.set(c.ticker, Math.max(top.get(c.ticker) ?? 0, c.centrality));
  for (const c of sweepCompanies()) assert.equal(c.centrality, top.get(c.ticker));
});

test("nextChunk walks the list and ends with null", () => {
  assert.deepEqual(nextChunk(0, 935, 60), [0, 60]);
  assert.deepEqual(nextChunk(900, 935, 60), [900, 935]);
  assert.equal(nextChunk(935, 935, 60), null);
});

test("isPruneRun is true only in IST hour 18 (cron 30 12 UTC)", () => {
  assert.equal(isPruneRun(Date.UTC(2026, 11, 7, 12, 30)), true);
  assert.equal(isPruneRun(Date.UTC(2026, 11, 7, 14, 30)), false);
  assert.equal(isPruneRun(Date.UTC(2026, 11, 7, 17, 35)), false);
  assert.equal(isPruneRun(Date.UTC(2026, 11, 7, 12, 29)), false);
});

test("toHeadlineRow maps a news item and leaves editionCovers out", () => {
  const r = toHeadlineRow({ ticker: "ABC", company: "ABC Ltd", sectorSlug: "steel", sectorName: "Steel", date: "7 Dec", ts: 1_800_000_000_000, headline: "ABC wins order", source: "Mint", url: "https://x/y" });
  assert.deepEqual(r, { url: "https://x/y", ticker: "ABC", sectorSlug: "steel", headline: "ABC wins order", source: "Mint", publishedAt: new Date(1_800_000_000_000) });
  assert.equal("editionCovers" in r, false);
});
