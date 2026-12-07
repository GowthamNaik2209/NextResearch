import assert from "node:assert/strict";
import test from "node:test";
import { parsePublishHook } from "./publish-hook";

const now = new Date("2026-12-08T10:00:00Z");
const q = (s: string) => new URLSearchParams(s);

test("publishInMinutes: absent means the normal path", () => {
  assert.deepEqual(parsePublishHook(q(""), "production", now), { ok: true, publishAt: undefined });
  assert.deepEqual(parsePublishHook(q(""), undefined, now), { ok: true, publishAt: undefined });
});

test("publishInMinutes: publishAt is now plus n minutes, on preview and development only", () => {
  assert.deepEqual(parsePublishHook(q("publishInMinutes=5"), "preview", now), { ok: true, publishAt: new Date("2026-12-08T10:05:00Z") });
  assert.deepEqual(parsePublishHook(q("publishInMinutes=120"), "development", now), { ok: true, publishAt: new Date("2026-12-08T12:00:00Z") });
});

test("publishInMinutes: an allow-list, so production, an unset VERCEL_ENV and anything else are refused", () => {
  for (const env of ["production", undefined, "", "staging", "Preview"]) {
    const r = parsePublishHook(q("publishInMinutes=5"), env, now);
    assert.equal(r.ok, false, String(env));
  }
});

test("publishInMinutes: only whole numbers from 1 to 120", () => {
  for (const bad of ["0", "121", "-3", "1.5", "abc", "", "1e2", " 5"]) {
    assert.equal(parsePublishHook(q(`publishInMinutes=${encodeURIComponent(bad)}`), "preview", now).ok, false, bad);
  }
});
