import { test } from "node:test";
import assert from "node:assert/strict";
import { batchKey, deliverBatch, outcomeOf, type OutMail } from "./mailer";

test("a refusal is retried, an unclear answer is not", () => {
  assert.equal(outcomeOf(400), "refused");
  assert.equal(outcomeOf(422), "refused");
  assert.equal(outcomeOf(429), "refused"); // rate limited: nothing was sent
  assert.equal(outcomeOf(409), "unknown"); // idempotency clash: an earlier request with this key exists
  assert.equal(outcomeOf(500), "unknown");
  assert.equal(outcomeOf(503), "unknown");
});

test("a batch's idempotency key follows its exact request body", () => {
  assert.equal(batchKey("brief", "[1]"), batchKey("brief", "[1]"));
  assert.notEqual(batchKey("brief", "[1]"), batchKey("brief", "[2]")); // a rebuilt, changed body gets a new key
  assert.notEqual(batchKey("brief", "[1]"), batchKey("signal-alerts", "[1]"));
  assert.ok(batchKey("x".repeat(300), "[1]").length <= 256);
});

const mail: OutMail = { to: "a@b.in", subject: "s", html: "<p>h</p>", text: "t", unsubscribe: "https://x/u" };

/** Runs deliverBatch against a fake Resend that answers with `replies` in turn; returns the outcome and the requests. */
async function withFakeResend(replies: (number | "timeout")[], run: () => Promise<unknown>) {
  const calls: { key: string | null; body: string }[] = [];
  const real = globalThis.fetch;
  const realTimeout = globalThis.setTimeout;
  process.env.BRIEF_FROM = "NextResearch <brief@example.in>";
  process.env.RESEND_API_KEY = "test";
  // Retry waits are skipped so the test runs instantly.
  globalThis.setTimeout = ((fn: () => void) => realTimeout(fn, 0)) as typeof setTimeout;
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    calls.push({ key: new Headers(init.headers).get("Idempotency-Key"), body: String(init.body) });
    const r = replies.shift() ?? 200;
    if (r === "timeout") throw new DOMException("timed out", "TimeoutError");
    return new Response("{}", { status: r });
  }) as typeof fetch;
  try {
    return { outcome: await run(), calls };
  } finally {
    globalThis.fetch = real;
    globalThis.setTimeout = realTimeout;
  }
}

test("an unclear answer is retried with the identical body and key", async () => {
  const { outcome, calls } = await withFakeResend(["timeout", 503, 200], () => deliverBatch([mail], { purpose: "brief/2026-12-07", retryUntil: Date.now() + 600_000 }));
  assert.equal(outcome, "sent");
  assert.equal(calls.length, 3);
  assert.ok(calls[0].key?.startsWith("brief/2026-12-07/"));
  assert.ok(calls.every((c) => c.key === calls[0].key && c.body === calls[0].body));
});

test("a refusal is not retried, and no retry starts past retryUntil", async () => {
  const refused = await withFakeResend([422], () => deliverBatch([mail], { purpose: "p", retryUntil: Date.now() + 600_000 }));
  assert.equal(refused.outcome, "refused");
  assert.equal(refused.calls.length, 1);
  const late = await withFakeResend([503, 200], () => deliverBatch([mail], { purpose: "p", retryUntil: Date.now() + 1_000 }));
  assert.equal(late.outcome, "unknown");
  assert.equal(late.calls.length, 1);
});

test("one-off sends carry no key and are not retried", async () => {
  const { outcome, calls } = await withFakeResend([503, 200], () => deliverBatch([mail]));
  assert.equal(outcome, "unknown");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].key, null);
});
