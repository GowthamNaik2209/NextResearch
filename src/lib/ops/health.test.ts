import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSlot, dueDay, evaluateHealth, healthSummary, READY_AT, skippedChecks, type HealthInputs } from "./health";

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const iso = (x: Date) => x.toISOString().slice(0, 10);
const MON_0900 = new Date("2026-12-07T03:30:00Z"); // Monday 09:00 IST
const MON_2130 = new Date("2026-12-07T16:00:00Z"); // Monday 21:30 IST

test("dueDay: the Monday morning check expects Friday everywhere", () => {
  for (const name of ["financials", "prices", "baskets", "flows", "brief"] as const) assert.equal(iso(dueDay(MON_0900, READY_AT[name])), "2026-12-04", name);
});

test("dueDay: the Monday evening check expects Monday's figures, Friday's flows and brief", () => {
  assert.equal(iso(dueDay(MON_2130, READY_AT.financials)), "2026-12-07");
  assert.equal(iso(dueDay(MON_2130, READY_AT.prices)), "2026-12-07");
  assert.equal(iso(dueDay(MON_2130, READY_AT.baskets)), "2026-12-07");
  assert.equal(iso(dueDay(MON_2130, READY_AT.flows)), "2026-12-04");
  assert.equal(iso(dueDay(MON_2130, READY_AT.brief)), "2026-12-04");
});

test("dueDay: a brief is due the next weekday morning, holidays skipped as trading days", () => {
  // Tuesday 09:00 IST: Monday's brief went out at 08:00.
  assert.equal(iso(dueDay(new Date("2026-12-08T03:30:00Z"), READY_AT.brief)), "2026-12-07");
  // Before 08:30 IST it is still the one before.
  assert.equal(iso(dueDay(new Date("2026-12-08T02:30:00Z"), READY_AT.brief)), "2026-12-04");
  // Christmas (Friday 25 Dec 2026) is a holiday: Thursday's brief went out that morning, and Monday
  // morning still expects Thursday's.
  assert.equal(iso(dueDay(new Date("2026-12-25T03:30:00Z"), READY_AT.brief)), "2026-12-24");
  assert.equal(iso(dueDay(new Date("2026-12-28T03:30:00Z"), READY_AT.brief)), "2026-12-24");
  assert.equal(iso(dueDay(new Date("2026-12-28T03:30:00Z"), READY_AT.prices)), "2026-12-24");
});

const FRESH: HealthInputs = {
  financialsPublished: d("2026-12-07"),
  financialsRun: { status: "PUBLISHED", done: 916, total: 916, failed: 0 },
  pricesFinished: d("2026-12-07"),
  indexLast: d("2026-12-07"),
  priceRun: { done: 965, total: 965, failed: 0, finished: true },
  basketsOldest: d("2026-12-07"),
  basketsNewest: d("2026-12-07"),
  flowsLatest: d("2026-12-04"),
  briefSent: d("2026-12-04"),
};

test("evaluateHealth: all fresh on Monday evening", () => {
  const checks = evaluateHealth(FRESH, MON_2130);
  assert.deepEqual(checks.map((c) => [c.name, c.status]), [["financials", "ok"], ["prices", "ok"], ["baskets", "ok"], ["flows", "ok"], ["brief", "ok"]]);
});

test("evaluateHealth: stale checks, and what they say", () => {
  const checks = evaluateHealth(
    {
      ...FRESH,
      financialsPublished: d("2026-12-04"),
      financialsRun: { status: "FAILED", done: 800, total: 916, failed: 60 },
      indexLast: d("2026-12-04"),
      basketsOldest: d("2026-12-04"),
      briefSent: null,
    },
    MON_2130,
  );
  const by = new Map(checks.map((c) => [c.name, c]));
  assert.equal(by.get("financials")!.status, "stale");
  assert.match(by.get("financials")!.note!, /FAILED.*manual run/);
  // The run finished, but the Nifty 50 lacks Monday's bar.
  assert.equal(by.get("prices")!.status, "stale");
  assert.match(by.get("prices")!.note!, /Nifty 50 last bar 2026-12-04/);
  assert.equal(by.get("baskets")!.status, "stale");
  assert.match(by.get("baskets")!.note!, /mixed days/);
  assert.equal(by.get("flows")!.status, "ok");
  assert.equal(by.get("brief")!.status, "stale");
  assert.equal(by.get("brief")!.latest, null);
});

test("evaluateHealth: a run held by the pre-publish check says why", () => {
  const checks = evaluateHealth(
    { ...FRESH, financialsPublished: d("2026-12-04"), financialsRun: { status: "FAILED", done: 916, total: 916, failed: 0, held: ["roe blank for 98% of companies (was 2%)"] } },
    MON_2130,
  );
  const fin = checks.find((c) => c.name === "financials")!;
  assert.equal(fin.status, "stale");
  assert.match(fin.note!, /held before publishing.*roe blank for 98%/);
});

test("evaluateHealth: a switched-off job is skipped, not stale", () => {
  const checks = evaluateHealth({ ...FRESH, briefSent: null }, MON_2130, new Set(["brief"]));
  assert.equal(checks.find((c) => c.name === "brief")!.status, "skipped");
});

test("skippedChecks follows the cron routes' env flags; no mailer skips the brief", () => {
  assert.deepEqual([...skippedChecks({}, true)], []);
  assert.deepEqual([...skippedChecks({}, false)], ["brief"]);
  assert.deepEqual([...skippedChecks({ PRICES_AUTO_REFRESH: "0", FLOWS_AUTO_REFRESH: "0", BRIEF_AUTO_SEND: "0" }, true)].sort(), ["brief", "flows", "prices"]);
});

test("healthSummary: stale checks first, one line each; the text names only the half-day", () => {
  const checks = evaluateHealth({ ...FRESH, flowsLatest: d("2026-12-03"), briefSent: d("2026-12-03") }, MON_2130);
  const { subject, text } = healthSummary(checks, MON_2130);
  assert.equal(subject, "NextResearch data check: flows, brief stale (2026-12-07 evening)");
  const lines = text.split("\n").filter((l) => /^(OK|STALE|SKIPPED)/.test(l));
  assert.equal(lines.length, 5);
  assert.match(lines[0], /^STALE\s+flows\s+expected 2026-12-04, has 2026-12-03/);
  assert.match(lines[1], /^STALE\s+brief/);
  // A minute later (a cron delivered twice) the email is the same, so Resend drops the repeat.
  assert.deepEqual(healthSummary(checks, new Date(MON_2130.getTime() + 60_000)), { subject, text });
  assert.equal(checkSlot(MON_0900), "2026-12-07 morning");
});
