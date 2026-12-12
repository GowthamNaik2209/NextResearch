import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTH_ERROR_MESSAGES, GENERIC_AUTH_ERROR, authErrorCode, authErrorMessage, cleanDisplayName, metadataDisplayName, resolveAuthOrigin } from "./helpers";

test("authErrorMessage shows only fixed messages", () => {
  assert.equal(authErrorMessage("invalid_credentials"), AUTH_ERROR_MESSAGES.invalid_credentials);
  assert.equal(authErrorMessage("auth_callback_failed"), AUTH_ERROR_MESSAGES.auth_callback_failed);
  for (const bad of ["Your account is locked. Call +91 99999 00000", "constructor", "__proto__", "toString", "", undefined, null, ["invalid_credentials"]]) {
    assert.equal(authErrorMessage(bad), GENERIC_AUTH_ERROR, String(bad));
  }
});

test("authErrorCode maps Supabase codes and falls back for the rest", () => {
  assert.equal(authErrorCode({ code: "invalid_credentials" }, "login_failed"), "invalid_credentials");
  assert.equal(authErrorCode({ code: "email_exists" }, "signup_failed"), "user_already_exists");
  assert.equal(authErrorCode({ code: "over_request_rate_limit" }, "login_failed"), "rate_limited");
  assert.equal(authErrorCode({ code: "something_new" }, "signup_failed"), "signup_failed");
  assert.equal(authErrorCode({ code: "constructor" }, "login_failed"), "login_failed");
  assert.equal(authErrorCode({}, "login_failed"), "login_failed");
  assert.equal(authErrorCode(null, "login_failed"), "login_failed");
  // every code it can return has a message
  for (const code of ["invalid_credentials", "email_exists", "over_email_send_rate_limit", "weak_password"]) {
    assert.ok(Object.hasOwn(AUTH_ERROR_MESSAGES, authErrorCode({ code }, "login_failed")));
  }
});

test("cleanDisplayName trims and caps at 60 characters", () => {
  assert.equal(cleanDisplayName("  Asha  "), "Asha");
  assert.equal(cleanDisplayName(null), "");
  assert.equal(cleanDisplayName("x".repeat(500)).length, 60);
  assert.equal(cleanDisplayName(`${"a".repeat(59)} b`), "a".repeat(59));
  // whole code points: an emoji at the cut is not split in half
  const emoji = "😀".repeat(70);
  assert.equal(Array.from(cleanDisplayName(emoji)).length, 60);
  assert.ok(!/[\uD800-\uDBFF]$/.test(cleanDisplayName(emoji)));
});

test("resolveAuthOrigin prefers the configured URL", () => {
  const r = resolveAuthOrigin({ configured: "https://example.com/", vercelEnv: "production", canonical: "https://canon.app", host: "evil.com", proto: "https" });
  assert.deepEqual(r, { origin: "https://example.com", missingInProduction: false });
});

test("resolveAuthOrigin never uses the Host header in production", () => {
  const r = resolveAuthOrigin({ configured: undefined, vercelEnv: "production", canonical: "https://canon.app", host: "evil.com", proto: "https" });
  assert.deepEqual(r, { origin: "https://canon.app", missingInProduction: true });
});

test("resolveAuthOrigin uses the request host on previews and local dev", () => {
  assert.equal(resolveAuthOrigin({ configured: undefined, vercelEnv: "preview", canonical: "https://canon.app", host: "pr-1.vercel.app", proto: null }).origin, "https://pr-1.vercel.app");
  assert.equal(resolveAuthOrigin({ configured: undefined, vercelEnv: undefined, canonical: "x", host: "localhost:3000", proto: "http" }).origin, "http://localhost:3000");
  assert.equal(resolveAuthOrigin({ configured: undefined, vercelEnv: undefined, canonical: "x", host: null, proto: null }).origin, "http://localhost:3000");
});

test("metadataDisplayName accepts only a clean string", () => {
  assert.equal(metadataDisplayName("  Asha "), "Asha");
  assert.equal(metadataDisplayName("x".repeat(500))?.length, 60);
  for (const bad of ["", "   ", 42, { a: 1 }, ["x"], true, null, undefined]) assert.equal(metadataDisplayName(bad), null, String(bad));
});
