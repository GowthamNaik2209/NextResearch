import assert from "node:assert/strict";
import { test } from "node:test";
import { newUnsubscribeToken } from "./token";

test("newUnsubscribeToken is 32 url-safe characters (24 random bytes)", () => {
  const t = newUnsubscribeToken();
  assert.match(t, /^[A-Za-z0-9_-]{32}$/);
  assert.equal(Buffer.from(t, "base64url").length, 24);
});

test("newUnsubscribeToken doesn't repeat", () => {
  const seen = new Set(Array.from({ length: 1000 }, newUnsubscribeToken));
  assert.equal(seen.size, 1000);
});
