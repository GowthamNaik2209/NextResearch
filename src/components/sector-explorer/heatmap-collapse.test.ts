import { test } from "node:test";
import assert from "node:assert/strict";
import { COLLAPSE_ABOVE, collapsesOnPhones, PHONE_GROUP_SIZE, phoneVisible } from "./heatmap-collapse";

const mk = (n: number) => Array.from({ length: n }, (_, i) => ({ key: `s${i}`, mcapCr: (n - i) * 100 }));
const none = () => false;

test("constants", () => {
  assert.equal(COLLAPSE_ABOVE, 50);
  assert.equal(PHONE_GROUP_SIZE, 6);
});

test("returns: largest market cap first", () => {
  const stocks = [...mk(10)].reverse();
  const got = phoneVisible(stocks, "returns", () => 0, none);
  assert.deepEqual([...got].sort(), ["s0", "s1", "s2", "s3", "s4", "s5"]);
});

test("returns: missing market cap sorts last", () => {
  const stocks = [{ key: "x", mcapCr: null }, ...mk(6)];
  assert.equal(phoneVisible(stocks, "returns", () => 0, none).has("x"), false);
});

test("impact: stocks with a note first, then |value|, then market cap", () => {
  const stocks = mk(10);
  const vals: Record<string, number> = { s9: 1, s8: -5, s7: 3 };
  const got = phoneVisible(stocks, "impact", (k) => vals[k] ?? 0, (k) => k === "s9" || k === "s8");
  // noted s8 (|5|), s9 (|1|); then |value| s7 (3); then market cap s0, s1, s2
  assert.deepEqual([...got].sort(), ["s0", "s1", "s2", "s7", "s8", "s9"]);
});

test("history: by |value|, then market cap", () => {
  const stocks = mk(10);
  const vals: Record<string, number | null> = { s9: -8, s8: 4, s6: null };
  const got = phoneVisible(stocks, "history", (k) => vals[k] ?? 0, none);
  assert.deepEqual([...got].sort(), ["s0", "s1", "s2", "s3", "s8", "s9"]);
});

test("a group of 4 returns all 4", () => {
  assert.equal(phoneVisible(mk(4), "returns", () => 0, none).size, 4);
});

test("ties fall back to market cap", () => {
  const got = phoneVisible(mk(9), "history", () => 2, none);
  assert.deepEqual([...got].sort(), ["s0", "s1", "s2", "s3", "s4", "s5"]);
});

test("null values rank below any value", () => {
  const stocks = mk(8);
  const got = phoneVisible(stocks, "history", (k) => (k === "s7" ? 0.1 : null), none);
  assert.equal(got.has("s7"), true);
});

test("collapsing counts distinct stocks: 50 stocks, one in two zones, does not collapse", () => {
  const keys = Array.from({ length: 50 }, (_, i) => `k${i}`);
  assert.equal(collapsesOnPhones([...keys, "k0"]), false);
  assert.equal(collapsesOnPhones([...keys, "extra"]), true);
});

test("a pinned (selected) stock stays visible beyond the usual few", () => {
  const got = phoneVisible(mk(10), "returns", () => 0, none, "s9");
  assert.equal(got.has("s9"), true);
  assert.equal(got.size, PHONE_GROUP_SIZE + 1);
  assert.equal(phoneVisible(mk(10), "returns", () => 0, none, "nope").size, PHONE_GROUP_SIZE);
});
