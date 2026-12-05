import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PREF, type ProPref } from "./state";
import { READ_FAILED, planAccountSync } from "./pref-sync";

const set = (ids: string[], sort = { id: "mcap", desc: true }): ProPref => ({ chips: ids.map((id) => ({ id, on: true })), sort });
const browser = set(["mcap", "pe"]);
const account = set(["mcap", "roce", "rsi14"]);
const NOTHING = { sync: false, show: null, put: null };

test("a failed account read: keep the browser copy, no upload, no later saves this page", () => {
  assert.deepEqual(planAccountSync(READ_FAILED, browser, null), NOTHING);
  assert.deepEqual(planAccountSync(READ_FAILED, null, null), NOTHING);
  // Even a set changed on this page before the answer is not saved over the account.
  assert.deepEqual(planAccountSync(READ_FAILED, browser, set(["pe"])), NOTHING);
});

test("no answer (network error, 500) or signed out: nothing synced", () => {
  assert.deepEqual(planAccountSync(null, browser, null), NOTHING);
  assert.deepEqual(planAccountSync({ signedIn: false, pref: null }, browser, null), NOTHING);
  assert.deepEqual(planAccountSync({ pref: account }, browser, null), NOTHING);
});

test("signed in with a saved set: the account's set wins and nothing is uploaded", () => {
  const p = planAccountSync({ signedIn: true, pref: account }, browser, null);
  assert.equal(p.sync, true);
  assert.equal(p.put, null);
  assert.deepEqual(p.show, account);
});

test("signed in with none saved: the browser's set is shown and uploaded", () => {
  assert.deepEqual(planAccountSync({ signedIn: true, pref: null }, browser, null), { sync: true, show: browser, put: browser });
});

test("signed in, none saved, no browser set: the default set, nothing uploaded", () => {
  assert.deepEqual(planAccountSync({ signedIn: true, pref: null }, null, null), { sync: true, show: DEFAULT_PREF, put: null });
});

test("a set changed on this page before a good answer is the newer one: saved, not replaced", () => {
  const changed = set(["pe"]);
  assert.deepEqual(planAccountSync({ signedIn: true, pref: account }, browser, changed), { sync: true, show: null, put: changed });
});

test("the failed-read answer is told apart from 'none saved'", () => {
  assert.equal(READ_FAILED.signedIn, true);
  assert.equal(READ_FAILED.pref, null);
  assert.equal(READ_FAILED.error, true);
});
