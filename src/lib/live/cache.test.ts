import assert from "node:assert/strict";
import { test } from "node:test";
import { cached, createTtlCache, INFLIGHT_MAX_MS, shareInflight, sizeOf } from "./cache";

test("cached() serves repeat calls from memory", async () => {
  let calls = 0;
  const load = async () => ++calls;
  assert.equal(await cached("t:hit", 60_000, load), 1);
  assert.equal(await cached("t:hit", 60_000, load), 1);
  assert.equal(calls, 1);
});

test("cached() shares one in-flight load between concurrent callers", async () => {
  let calls = 0;
  const load = () => new Promise<number>((resolve) => setTimeout(() => resolve(++calls), 20));
  const [a, b] = await Promise.all([cached("t:inflight", 60_000, load), cached("t:inflight", 60_000, load)]);
  assert.equal(a, 1);
  assert.equal(b, 1);
  assert.equal(calls, 1);
});

test("cached() remembers a failed (null) load for only about a minute, not the full TTL", async () => {
  let calls = 0;
  const load = async () => (++calls === 1 ? null : "recovered");
  assert.equal(await cached("t:null", 6 * 60 * 60 * 1000, load), null);
  // Still within the short failure window: no refetch yet.
  assert.equal(await cached("t:null", 6 * 60 * 60 * 1000, load), null);
  assert.equal(calls, 1);
});

test("cached() does not let a hung load block later callers forever", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const hung = cached("t:hung", 60_000, () => new Promise<string>(() => {}));
  void hung;
  t.mock.timers.tick(INFLIGHT_MAX_MS + 1);
  assert.equal(await cached("t:hung", 60_000, async () => "fresh"), "fresh");
});

test("shareInflight: overlapping callers share one load; nothing is kept after it settles", async () => {
  let loads = 0;
  let release!: (v: string) => void;
  const load = () => (loads++, new Promise<string>((r) => (release = r)));
  const a = shareInflight("chunk:x", load);
  const b = shareInflight("chunk:x", load);
  assert.equal(loads, 1);
  release("rows");
  assert.deepEqual(await Promise.all([a, b]), ["rows", "rows"]);
  // Settled: the next caller loads again (the rows aren't held here).
  const c = shareInflight("chunk:x", async () => (loads++, "again"));
  assert.equal(await c, "again");
  assert.equal(loads, 2);
  // A failed load is shared too, then forgotten.
  const boom = () => Promise.reject(new Error("timed out"));
  await assert.rejects(Promise.all([shareInflight("chunk:y", boom), shareInflight("chunk:y", boom)]));
  assert.equal(await shareInflight("chunk:y", async () => "ok"), "ok");
});

// A cache on a hand-moved clock, each value counted as its own number of bytes.
function testCache(maxEntries: number, maxBytes = 1e9) {
  let t = 1_000_000;
  const c = createTtlCache({ maxEntries, maxBytes, now: () => t, sizeOf: (v) => (typeof v === "number" ? v : 0) });
  return { c, tick: (ms: number) => (t += ms), put: (key: string, value: number, ttl = 60_000) => c.cached(key, ttl, async () => value) };
}

test("LRU: past the entry cap the least recently used entry goes first", async () => {
  const { c, put } = testCache(3);
  await put("a", 1);
  await put("b", 1);
  await put("c", 1);
  // Using "a" makes "b" the oldest.
  assert.equal(c.peekCached("a", 60_000), 1);
  await put("d", 1);
  assert.equal(c.size, 3);
  assert.ok(c.has("a") && c.has("c") && c.has("d"));
  assert.ok(!c.has("b"), "least recently used evicted");
  await c.cached("c", 60_000, async () => 99); // a hit counts as a use too
  await put("e", 1);
  assert.ok(!c.has("a") && c.has("c"));
});

test("LRU: the byte budget evicts oldest first, and one value over a quarter of it isn't kept", async () => {
  // Each entry counts its value, its key and 64 bytes of overhead: 266 here, so four fit in 1200.
  const { c, put } = testCache(100, 1200);
  for (const k of ["a", "b", "c", "d"]) await put(k, 200);
  assert.equal(c.size, 4);
  await put("e", 200);
  assert.ok(c.bytes <= 1200, `total ${c.bytes}`);
  assert.equal(c.size, 4);
  assert.ok(!c.has("a"), "oldest went to make room");
  assert.ok(c.has("e"));
  // Too big to keep: still answered, just not held.
  assert.equal(await put("huge", 300), 300);
  assert.ok(!c.has("huge"));
});

test("expiry: a stale entry is dropped on read and loaded again", async () => {
  const { c, tick, put } = testCache(10);
  await put("k", 5, 1000);
  tick(999);
  assert.equal(c.peekCached("k", 1000), 5);
  tick(1);
  assert.equal(c.peekCached("k", 1000), undefined);
  assert.ok(!c.has("k"), "dropped, not just skipped");
  let loads = 0;
  assert.equal(await c.cached("k", 1000, async () => (++loads, 6)), 6);
  assert.equal(loads, 1);
});

test("expiry: a sweep drops entries past their own expiry that nobody read again", async () => {
  const { c, tick, put } = testCache(1000);
  await put("short", 1, 1000);
  await put("long", 1, 60_000);
  // A null is held a minute at most, a brief answer 10 s.
  await c.cached("null", 3_600_000, async () => null);
  await c.cached("brief", 3_600_000, async () => 2, () => true);
  tick(10_000);
  c.sweep();
  assert.ok(!c.has("short") && !c.has("brief"));
  assert.ok(c.has("long") && c.has("null"));
  tick(50_000);
  c.sweep();
  assert.ok(!c.has("long") && !c.has("null"));
  assert.equal(c.size, 0);
  assert.equal(c.bytes, 0);
});

test("overwriting a key replaces its bytes rather than adding to them", async () => {
  const { c, tick } = testCache(10);
  await c.cached("k", 1000, async () => 100);
  tick(1000);
  await c.cached("k", 1000, async () => 40);
  assert.equal(c.size, 1);
  assert.equal(c.bytes, 40 + 2 + 64);
});

test("sizeOf: a long series is estimated from a sample, near its real size", () => {
  const bars = Array.from({ length: 1250 }, (_, i) => ({ t: `2021-01-${String(i % 28).padStart(2, "0")}`, c: i }));
  const one = sizeOf(bars[0]);
  const all = sizeOf(bars);
  assert.ok(all > one * 1250 && all < one * 1250 + 1250 * 16 + 64, `estimate ${all}`);
  assert.ok(sizeOf({ points: bars }) > all);
  assert.equal(sizeOf(null), 8);
});
