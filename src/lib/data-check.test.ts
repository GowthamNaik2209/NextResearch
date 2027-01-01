import { test } from "node:test";
import assert from "node:assert/strict";
import { checkData } from "./data-check";
import { FINANCIALS_TAG } from "@/lib/financials/auto";
import { IPO_LIVE_TAG } from "@/lib/ipo-content/live-load";

const deps = (o: Partial<Parameters<typeof checkData>[0]> = {}) => {
  const expired: string[] = [];
  return {
    expired,
    run: () =>
      checkData({
        figures: { shown: async () => "a", stored: async () => "a" },
        ipos: { shown: async () => "x", stored: async () => "x" },
        firstRun: async () => false,
        expire: (tag) => void expired.push(tag),
        ...o,
      }),
  };
};

test("nothing changed: no page is expired", async () => {
  const d = deps();
  assert.deepEqual(await d.run(), { figures: "same", ipos: "same" });
  assert.deepEqual(d.expired, []);
});

test("figures written since the site last read them expire the company table, and only it", async () => {
  const d = deps({ figures: { shown: async () => "a", stored: async () => "b" } });
  assert.deepEqual(await d.run(), { figures: "expired", ipos: "same" });
  assert.deepEqual(d.expired, [FINANCIALS_TAG]);
});

test("IPO facts written since expire the IPO facts, and only them", async () => {
  const d = deps({ ipos: { shown: async () => "x", stored: async () => "y" } });
  assert.deepEqual(await d.run(), { figures: "same", ipos: "expired" });
  assert.deepEqual(d.expired, [IPO_LIVE_TAG]);
});

test("a read that fails expires nothing, is reported, and doesn't stop the other check", async () => {
  const d = deps({
    figures: { shown: async () => "a", stored: async () => { throw new Error("pooler"); } },
    ipos: { shown: async () => "x", stored: async () => "y" },
  });
  assert.deepEqual(await d.run(), { figures: "unread", ipos: "expired" });
  assert.deepEqual(d.expired, [IPO_LIVE_TAG]);
});

test("the first check of a new release expires everything: its pages were built before it went live", async () => {
  const d = deps({ firstRun: async () => true });
  assert.deepEqual(await d.run(), { figures: "expired", ipos: "expired" });
  assert.deepEqual(d.expired, [FINANCIALS_TAG, IPO_LIVE_TAG]);
});

test("not knowing whether the release is new leaves the comparison to decide", async () => {
  const d = deps({ firstRun: async () => { throw new Error("cache"); } });
  assert.deepEqual(await d.run(), { figures: "same", ipos: "same" });
});
