// vercel.json's cron times (UTC) against the times the code assumes (IST): the slot constants, the
// due cutoffs and the price store's short-cache windows. A schedule moved in one place only fails here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CLOSE_DUE_MINUTES_IST, DUE_MINUTES_IST } from "@/lib/financials/trading-day";
import { LAST_INDEX_SLOT_IST_MIN, LAST_TOP_UP_SLOT_IST_MIN } from "@/lib/prices/run-status";
import { SETTLE_FROM_IST_MIN } from "@/lib/prices/refresh";
import { memoryTtlMs } from "@/lib/prices/store";

const crons: { path: string; schedule: string }[] = JSON.parse(readFileSync(join(process.cwd(), "vercel.json"), "utf8")).crons;

/** A cron field ("5", "0,30", "11-14", "*") as its values. */
function field(f: string, max: number): number[] {
  if (f === "*") return Array.from({ length: max + 1 }, (_, i) => i);
  return f.split(",").flatMap((part) => {
    const [a, b] = part.split("-").map(Number);
    return b == null ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });
}

/** Every IST time of day (minutes) a path's weekday crons run at, sorted. */
function istSlots(path: string): number[] {
  const out: number[] = [];
  for (const c of crons.filter((c) => c.path === path)) {
    const [min, hour] = c.schedule.split(" ");
    for (const h of field(hour, 23)) for (const m of field(min, 59)) out.push((h * 60 + m + 330) % 1440);
  }
  return out.sort((a, b) => a - b);
}
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** The UTC moment of IST minutes `m` on a weekday. */
const at = (m: number) => Date.parse("2026-12-21T00:00:00+05:30") + m * 60_000;

test("the index job runs from the close cutoff, its last slot is LAST_INDEX_SLOT_IST_MIN", () => {
  const slots = istSlots("/api/prices/indices");
  assert.deepEqual(slots.map(hm), ["15:45", "15:55", "16:05"]);
  assert.ok(slots[0] >= CLOSE_DUE_MINUTES_IST);
  assert.equal(slots.at(-1), LAST_INDEX_SLOT_IST_MIN);
});

test("the price top-up: afternoon slots after the index job, LAST_TOP_UP_SLOT_IST_MIN among them, backup in the re-read", () => {
  const slots = istSlots("/api/prices/refresh");
  assert.deepEqual(slots.map(hm), ["16:15", "16:25", "16:35", "16:41", "19:30", "19:40", "19:50", "19:56"]);
  assert.ok(slots[0] > LAST_INDEX_SLOT_IST_MIN);
  assert.ok(slots.includes(LAST_TOP_UP_SLOT_IST_MIN));
  // The backup slots fall in the evening re-read, after the company figures' cutoff.
  for (const s of slots.filter((s) => s >= 19 * 60)) assert.ok(s >= SETTLE_FROM_IST_MIN && s >= DUE_MINUTES_IST);
});

test("the jobs reading the store run after the top-up, each slot inside a short-cache window", () => {
  const afternoonEnd = Math.max(...istSlots("/api/prices/refresh").filter((s) => s < 18 * 60));
  for (const path of ["/api/baskets/returns/refresh", "/api/landing/refresh", "/api/signals/alerts"]) {
    const slots = istSlots(path);
    assert.ok(slots.length >= 2, `${path}: a slot and a backup`);
    assert.ok(slots[0] > afternoonEnd, `${path} at ${hm(slots[0])} runs before the top-up ends`);
    for (const s of slots) assert.equal(memoryTtlMs(at(s)), 60_000, `${path} at ${hm(s)} outside the short-cache windows`);
  }
  for (const s of [...istSlots("/api/prices/indices"), ...istSlots("/api/prices/refresh")]) assert.equal(memoryTtlMs(at(s)), 60_000, `top-up at ${hm(s)}`);
});

test("flows: every half hour from 16:02 to 20:02 IST, then 21:02 and 23:02 (two past, clear of the jobs on the hour)", () => {
  const slots = istSlots("/api/flows/refresh");
  assert.equal(slots[0], 16 * 60 + 2);
  assert.deepEqual(slots.slice(-2).map(hm), ["21:02", "23:02"]);
  assert.equal(slots.filter((s) => s >= 16 * 60 && s <= 20 * 60 + 2).length, 9);
});

test("the data check runs about every 15 minutes, day and night, every day", () => {
  const slots = istSlots("/api/data/check");
  const gaps = slots.map((s, i) => (slots[(i + 1) % slots.length] - s + 1440) % 1440);
  assert.equal(slots.length, 96);
  assert.ok(Math.max(...gaps) <= 16, String(Math.max(...gaps)));
  assert.ok(crons.filter((c) => c.path === "/api/data/check").every((c) => c.schedule.endsWith("* * *")));
});

test("no two jobs start on the same minute", () => {
  const seen = new Map<string, string>();
  for (const c of crons) {
    const [min, hour] = c.schedule.split(" ");
    for (const h of field(hour, 23))
      for (const m of field(min, 59)) {
        const key = `${h}:${m}`;
        const other = seen.get(key);
        assert.ok(!other || other === c.path, `${c.path} and ${other} both start at ${key} UTC`);
        seen.set(key, c.path);
      }
  }
});
