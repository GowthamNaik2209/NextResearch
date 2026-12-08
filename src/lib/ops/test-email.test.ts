import { test } from "node:test";
import assert from "node:assert/strict";
import { isTestEmail } from "./test-email";

test("test addresses: the staging tester and example domains, not real ones", () => {
  for (const e of ["staging-tester@nextresearch.test", "a@example.com", "B@Example.org", "x@example.net", "q@test.com", " a@example.com "]) assert.equal(isTestEmail(e), true, e);
  for (const e of ["someone@gmail.com", "a@example.co.in", "a@nextresearch.in", "test.com@gmail.com", "a@mytest.com"]) assert.equal(isTestEmail(e), false, e);
});
