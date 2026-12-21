import { test } from "node:test";
import assert from "node:assert/strict";
import {
  basketsDegraded,
  briefBuildDegraded,
  briefSendDegraded,
  cronJson,
  financialsDegraded,
  flowsDegraded,
  landingDegraded,
  indexTopUpDegraded,
  priceTopUpDegraded,
  signalsDegraded,
} from "./cron-status";
import type { PricesReady } from "@/lib/prices/run-status";
import type { FlowsSummary } from "@/lib/flows/refresh";

const READY: PricesReady = { day: "2026-12-07", state: "finished", indexCurrent: true, done: 965, total: 965, failed: 0, waitedMs: 0 };
// 16:25 IST, a slot before the last (16:35); 16:41 IST, the figures slot after it.
const AT_1625 = Date.parse("2026-12-07T10:55:00Z");
const AT_1641 = Date.parse("2026-12-07T11:11:00Z");
// The index job's middle slot (15:55 IST) and its last (16:05).
const AT_1555 = Date.parse("2026-12-07T10:25:00Z");
const AT_1605 = Date.parse("2026-12-07T10:35:00Z");

test("cronJson: 200 for a good outcome, 503 with the same body for a degraded one", async () => {
  const ok = cronJson({ status: "sent" }, false);
  const bad = cronJson({ status: "partly sent" }, true);
  assert.equal(ok.status, 200);
  assert.equal(bad.status, 503);
  assert.deepEqual(await bad.json(), { status: "partly sent" });
});

test("financials: blocked, failed and held are degraded; progress, busy, up-to-date and published are not", () => {
  for (const s of ["blocked", "failed", "held"] as const) assert.equal(financialsDegraded({ status: s }), true, s);
  for (const s of ["progress", "busy", "up-to-date", "published"] as const) assert.equal(financialsDegraded({ status: s }), false, s);
});

test("flows: only a source that failed outright", () => {
  const ok: FlowsSummary = {
    target: "2026-12-07",
    cash: { status: "missing", day: "2026-12-04" },
    oi: { status: "partial", written: [], missing: [] },
    deals: { status: "ok", source: "api", days: 1, rows: { BULK: 1, BLOCK: 0 }, failed: [] },
    sectors: { status: "up-to-date", written: [], missing: [] },
    official: { status: "ok", days: 1, latest: { fpi: null, dii: null, mf: null }, failed: [] },
  };
  assert.equal(flowsDegraded(ok), false);
  assert.equal(flowsDegraded({ ...ok, cash: { status: "failed", day: null } }), true);
  assert.equal(flowsDegraded({ ...ok, sectors: { status: "failed", written: [], missing: [] } }), true);
});

test("price top-up: stopped, or after the last slot not done or without the Nifty 50's bar", () => {
  assert.equal(priceTopUpDegraded({ status: "finished" }, READY, AT_1625), false);
  assert.equal(priceTopUpDegraded({ status: "up-to-date" }, READY, AT_1641), false);
  assert.equal(priceTopUpDegraded({ status: "stopped" }, { ...READY, state: "unfinished" }, AT_1625), true);
  // A finished run still missing the Nifty 50's bar: the next slot retries it; after the last, degraded.
  assert.equal(priceTopUpDegraded({ status: "finished" }, { ...READY, indexCurrent: false }, AT_1625), false);
  assert.equal(priceTopUpDegraded({ status: "finished" }, { ...READY, indexCurrent: false }, AT_1641), true);
  // Work left at 16:25 is for the next slot; at 16:41 there is none.
  assert.equal(priceTopUpDegraded({ status: "progress" }, { ...READY, state: "unfinished" }, AT_1625), false);
  assert.equal(priceTopUpDegraded({ status: "progress" }, { ...READY, state: "unfinished" }, AT_1641), true);
  assert.equal(priceTopUpDegraded({ status: "busy" }, { ...READY, state: "running" }, AT_1625), false);
  // Another call holding the run (a cron delivered twice, a manual run) is not a failure, even late.
  assert.equal(priceTopUpDegraded({ status: "busy" }, { ...READY, state: "running" }, AT_1641), false);
});

test("index job: stopped, or from its last slot the Nifty 50 without the day's bar", () => {
  const behind = { ...READY, state: "unfinished" as const, indexCurrent: false };
  assert.equal(indexTopUpDegraded({ status: "finished" }, { ...READY, state: "unfinished" }, AT_1605), false);
  assert.equal(indexTopUpDegraded({ status: "up-to-date" }, { ...READY, state: "unfinished" }, AT_1605), false);
  assert.equal(indexTopUpDegraded({ status: "stopped" }, behind, AT_1555), true);
  // Yahoo without the day's index close yet: the next slot asks again; from the last, degraded.
  assert.equal(indexTopUpDegraded({ status: "finished" }, behind, AT_1555), false);
  assert.equal(indexTopUpDegraded({ status: "finished" }, behind, AT_1605), true);
  // The day's run unfinished (the stocks come later) is not the index job's failure.
  assert.equal(indexTopUpDegraded({ status: "finished" }, { ...READY, state: "missing" }, AT_1605), false);
  assert.equal(indexTopUpDegraded({ status: "busy" }, behind, AT_1605), false);
  assert.equal(indexTopUpDegraded({ status: "finished" }, { ...behind, state: "disabled" }, AT_1605), false);
});

test("baskets, landing: degraded on unfinished prices or their own shortfall", () => {
  const unfinished = { ...READY, state: "unfinished" as const };
  assert.equal(basketsDegraded(READY, { skipped: [] }, { built: true }), false);
  assert.equal(basketsDegraded(unfinished, { skipped: [] }, { built: true }), true);
  assert.equal(basketsDegraded(READY, { skipped: ["defence 1Y"] }, { built: true }), true);
  assert.equal(basketsDegraded(READY, { skipped: [] }, null), true);
  assert.equal(landingDegraded(READY, { done: true }), false);
  assert.equal(landingDegraded(READY, { done: false }), true);
  assert.equal(landingDegraded({ ...READY, indexCurrent: false }, { done: true }), true);
});

test("signals: unfinished prices, unconfirmed emails, or more than a tenth of signals failing", () => {
  const send = { users: 3, sent: 3, dryRun: false };
  assert.equal(signalsDegraded(READY, { checked: 50, skipped: 0, failed: 2, events: 4 }, send), false);
  assert.equal(signalsDegraded(READY, { checked: 40, skipped: 0, failed: 10, events: 4 }, send), true);
  assert.equal(signalsDegraded(READY, { checked: 0, skipped: 0, failed: 3, events: 0 }, send), true);
  assert.equal(signalsDegraded(READY, { checked: 50, skipped: 0, failed: 0, events: 4 }, { ...send, unconfirmed: 1 }), true);
  assert.equal(signalsDegraded({ ...READY, state: "missing" }, { checked: 50, skipped: 0, failed: 0, events: 0 }, send), true);
});

test("brief build: no close, or a close behind the latest due day, is degraded; the morning after a holiday is not", () => {
  assert.equal(briefBuildDegraded({ status: "built", day: "2026-12-07" }, "2026-12-07", READY), false);
  assert.equal(briefBuildDegraded({ status: "already sent", day: "2026-12-07" }, "2026-12-07", READY), false);
  // The Nifty 50 missed Monday's bar: Friday's close, already sent, so no brief at all.
  assert.equal(briefBuildDegraded({ status: "already sent", day: "2026-12-04" }, "2026-12-07", READY), true);
  assert.equal(briefBuildDegraded({ status: "no close" }, "2026-12-07", READY), true);
  assert.equal(briefBuildDegraded({ status: "built", day: "2026-12-07" }, "2026-12-07", { ...READY, state: "unfinished" }), true);
});

test("brief send: only partly sent", () => {
  assert.equal(briefSendDegraded({ status: "partly sent" }), true);
  for (const s of ["sent", "nothing to send", "dry run"] as const) assert.equal(briefSendDegraded({ status: s }), false, s);
});
