import assert from "node:assert/strict";
import { test } from "node:test";
import { stagingSkipLogin } from "./staging-user";

const env = (e: Record<string, string>) => e as NodeJS.ProcessEnv;

test("stagingSkipLogin needs the flag", () => {
  assert.equal(stagingSkipLogin(env({})), false);
  assert.equal(stagingSkipLogin(env({ STAGING_SKIP_LOGIN: "0" })), false);
});

test("stagingSkipLogin works in local dev with just the flag", () => {
  assert.equal(stagingSkipLogin(env({ STAGING_SKIP_LOGIN: "1" })), true);
});

test("stagingSkipLogin is never on in production", () => {
  assert.equal(stagingSkipLogin(env({ STAGING_SKIP_LOGIN: "1", VERCEL_ENV: "production" })), false);
  assert.equal(
    stagingSkipLogin(env({ STAGING_SKIP_LOGIN: "1", VERCEL: "1", VERCEL_ENV: "production", VERCEL_GIT_COMMIT_REF: "staging" })),
    false,
  );
});

test("stagingSkipLogin on Vercel only applies to the staging branch", () => {
  const preview = { STAGING_SKIP_LOGIN: "1", VERCEL: "1", VERCEL_ENV: "preview" };
  assert.equal(stagingSkipLogin(env({ ...preview, VERCEL_GIT_COMMIT_REF: "staging" })), true);
  assert.equal(stagingSkipLogin(env({ ...preview, VERCEL_GIT_COMMIT_REF: "claude/some-pr" })), false);
  assert.equal(stagingSkipLogin(env(preview)), false);
});
