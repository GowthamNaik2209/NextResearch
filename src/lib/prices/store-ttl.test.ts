import { test } from "node:test";
import assert from "node:assert/strict";
import { memoryTtlMs } from "./store";

const at = (utc: string) => Date.parse(`2026-12-07T${utc}:00Z`);

test("memory TTL: a minute while the store is written and read (15:40-17:45 and 19:25-20:45 IST), half an hour otherwise", () => {
  assert.equal(memoryTtlMs(at("05:00")), 30 * 60_000); // 10:30 IST, market hours
  assert.equal(memoryTtlMs(at("10:09")), 30 * 60_000); // 15:39 IST
  assert.equal(memoryTtlMs(at("10:10")), 60_000); // 15:40 IST, before the index job
  assert.equal(memoryTtlMs(at("10:45")), 60_000); // 16:15 IST, the stocks' top-up
  assert.equal(memoryTtlMs(at("11:30")), 60_000); // 17:00 IST, the basket figures
  assert.equal(memoryTtlMs(at("12:14")), 60_000); // 17:44 IST
  assert.equal(memoryTtlMs(at("12:15")), 30 * 60_000); // 17:45 IST
  assert.equal(memoryTtlMs(at("13:54")), 30 * 60_000); // 19:24 IST
  assert.equal(memoryTtlMs(at("13:55")), 60_000); // 19:25 IST, the backup slots
  assert.equal(memoryTtlMs(at("14:30")), 60_000); // 20:00 IST, the baskets' backup
  assert.equal(memoryTtlMs(at("15:00")), 60_000); // 20:30 IST, the alerts' backup
  assert.equal(memoryTtlMs(at("15:14")), 60_000); // 20:44 IST
  assert.equal(memoryTtlMs(at("15:15")), 30 * 60_000); // 20:45 IST
});
