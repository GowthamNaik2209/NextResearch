// Sends the brief through Resend's HTTP API (no SDK: one POST per batch of up to 100 emails).
// Needs RESEND_API_KEY and BRIEF_FROM ("NextResearch <brief@nextresearchapp.in>", the site's domain,
// verified in Resend); without them nothing is sent and the send route reports a dry run. The
// sending address has no inbox, so replies go to the contact address (CONTACT_EMAIL).
import { createHash } from "node:crypto";
import { CONTACT_EMAIL } from "@/lib/site";

export type OutMail = { to: string; subject: string; html: string; text: string; unsubscribe: string };

const RESEND_BATCH = "https://api.resend.com/emails/batch";
export const BATCH_MAX = 100;

export const mailerReady = () => Boolean(process.env.RESEND_API_KEY && process.env.BRIEF_FROM);

/**
 * What became of a batch. "sent": Resend took it. "refused": Resend answered with a refusal (4xx), so
 * nothing went out and it is safe to try again. "unknown": still no clear answer after the retries
 * (timeout, network error, 5xx); some or all of it may have gone out, so it must not be sent again.
 */
export type BatchOutcome = "sent" | "refused" | "unknown";

const ATTEMPT_TIMEOUT_MS = 30_000;
const RETRY_WAITS_MS = [2_000, 8_000];

/**
 * The batch's Idempotency-Key: the purpose plus a hash of the exact request body, so a retry of the
 * same request is dropped by Resend (within 24 hours) and a changed body never clashes with an old key.
 */
export function batchKey(purpose: string, body: string): string {
  return `${purpose}/${createHash("sha256").update(body).digest("hex").slice(0, 48)}`.slice(0, 256);
}

/** A non-2xx status as an outcome: 4xx is a refusal (nothing sent) except 409 (the same key still in flight). */
export function outcomeOf(status: number): BatchOutcome {
  return status >= 400 && status < 500 && status !== 409 ? "refused" : "unknown";
}

/** Resend's batch body for these emails. */
function requestBody(mails: OutMail[]): string {
  const from = process.env.BRIEF_FROM!;
  return JSON.stringify(
    mails.map((m) => ({
      from,
      to: [m.to],
      reply_to: CONTACT_EMAIL,
      subject: m.subject,
      html: m.html,
      text: m.text,
      // One-click unsubscribe (RFC 8058): Gmail and Yahoo require it from bulk senders.
      headers: { "List-Unsubscribe": `<${m.unsubscribe}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    })),
  );
}

async function attempt(body: string, count: number, key: string | undefined): Promise<BatchOutcome> {
  const headers: Record<string, string> = { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" };
  if (key) headers["Idempotency-Key"] = key;
  try {
    const res = await fetch(RESEND_BATCH, { method: "POST", headers, body, signal: AbortSignal.timeout(ATTEMPT_TIMEOUT_MS) });
    if (res.ok) return "sent";
    console.error(`[brief] Resend refused a batch of ${count}: ${res.status} ${(await res.text().catch(() => "")).slice(0, 300)}`);
    return outcomeOf(res.status);
  } catch (e) {
    // A timeout may come after Resend has taken the batch: treat it as possibly sent.
    console.error("[brief] Resend unreachable or slow; the batch may have gone out", e);
    return "unknown";
  }
}

/**
 * Sends up to BATCH_MAX emails in one call (Resend takes or refuses a batch whole). With `purpose`,
 * the request carries an Idempotency-Key, and an unclear answer is retried with the identical body and
 * key (Resend sends it at most once), as long as another attempt fits before `retryUntil`.
 */
export async function deliverBatch(mails: OutMail[], opts: { purpose?: string; retryUntil?: number } = {}): Promise<BatchOutcome> {
  if (!mails.length) return "sent";
  if (mails.length > BATCH_MAX) throw new Error(`deliverBatch: ${mails.length} emails, at most ${BATCH_MAX}`);
  const body = requestBody(mails);
  const key = opts.purpose ? batchKey(opts.purpose, body) : undefined;
  let outcome = await attempt(body, mails.length, key);
  for (const wait of key ? RETRY_WAITS_MS : []) {
    if (outcome !== "unknown" || Date.now() + wait + ATTEMPT_TIMEOUT_MS > (opts.retryUntil ?? 0)) break;
    await new Promise((r) => setTimeout(r, wait));
    outcome = await attempt(body, mails.length, key);
  }
  return outcome;
}

/** deliverBatch for the one-off test sends: true only when Resend took the batch. */
export async function sendBatch(mails: OutMail[]): Promise<boolean> {
  return (await deliverBatch(mails)) === "sent";
}
