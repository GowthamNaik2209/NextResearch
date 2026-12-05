import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PREF, readPrefBody } from "./state";

const chips = (n: number) => Array.from({ length: n }, () => ({ id: "pe", on: true }));

test("a good body passes", () => {
  const p = readPrefBody({ pref: { chips: [{ id: "mcap", on: true }, { id: "pe", on: false }], sort: { id: "mcap", desc: true } } });
  assert.ok(p);
  assert.deepEqual(p.chips, [{ id: "mcap", on: true }, { id: "pe", on: false }]);
});

test("120 chips pass the size check, 121 do not", () => {
  assert.ok(readPrefBody({ pref: { chips: chips(120), sort: { id: "mcap", desc: true } } }));
  assert.equal(readPrefBody({ pref: { chips: chips(121), sort: { id: "mcap", desc: true } } }), null);
});

test("a non-boolean on, a missing pref, a string body or a bad chip are rejected", () => {
  assert.equal(readPrefBody({ pref: { chips: [{ id: "pe", on: "yes" }], sort: { id: "mcap", desc: true } } }), null);
  assert.equal(readPrefBody({ pref: { chips: [{ id: 5, on: true }], sort: { id: "mcap", desc: true } } }), null);
  assert.equal(readPrefBody({}), null);
  assert.equal(readPrefBody("pref"), null);
  assert.equal(readPrefBody(null), null);
  assert.equal(readPrefBody({ pref: { chips: "x" } }), null);
});

test("an old metric id is cleaned by parsePref, not rejected", () => {
  const p = readPrefBody({ pref: { chips: [{ id: "gone", on: true }], sort: { id: "mcap", desc: true } } });
  assert.deepEqual(p, DEFAULT_PREF);
});
