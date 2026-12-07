import { test } from "node:test";
import assert from "node:assert/strict";
import { memoryTtlMs } from "./store";

const at = (utc: string) => Date.parse(`2026-12-07T${utc}:00Z`);

test("memory TTL: a minute from 19:25 to 20:45 IST (the top-up and the jobs after it), half an hour otherwise", () => {
  assert.equal(memoryTtlMs(at("13:54")), 30 * 60_000); // 19:24 IST
  assert.equal(memoryTtlMs(at("13:55")), 60_000); // 19:25 IST
  assert.equal(memoryTtlMs(at("14:30")), 60_000); // 20:00 IST, the basket figures
  assert.equal(memoryTtlMs(at("15:14")), 60_000); // 20:44 IST
  assert.equal(memoryTtlMs(at("15:15")), 30 * 60_000); // 20:45 IST
  assert.equal(memoryTtlMs(at("05:00")), 30 * 60_000); // 10:30 IST, market hours
});
