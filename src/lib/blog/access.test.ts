import { test } from "node:test";
import assert from "node:assert/strict";
import { STAGING_USER } from "@/lib/staging-user";
import { canDelete, hiddenUserIds, isOwner } from "./access";

test("isOwner reads OWNER_EMAILS, case-insensitive and trimmed", () => {
  assert.equal(isOwner("A@x.com", { OWNER_EMAILS: " a@x.com ,b@y.com" }), true);
  assert.equal(isOwner("c@x.com", { OWNER_EMAILS: "a@x.com" }), false);
  assert.equal(isOwner("a@x.com", {}), false);
  assert.equal(isOwner(null, { OWNER_EMAILS: "a@x.com" }), false);
});

test("hiddenUserIds hides the staging tester unless staging skip-login is on", () => {
  assert.deepEqual(hiddenUserIds({ VERCEL_ENV: "production" }), [STAGING_USER.id]);
  assert.deepEqual(hiddenUserIds({ STAGING_SKIP_LOGIN: "1" }), []);
});

test("canDelete lets only the author delete", () => {
  assert.equal(canDelete({ userId: "u1" }, { id: "u1" }), true);
  assert.equal(canDelete({ userId: "u1" }, { id: "u2" }), false);
  assert.equal(canDelete({ userId: "u1" }, null), false);
});
