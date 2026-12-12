import { STAGING_USER, stagingSkipLogin } from "@/lib/staging-user";

// Any env-like bag, so tests can pass just the keys they need.
type Env = Record<string, string | undefined>;

/** Owner = an email in OWNER_EMAILS (comma-separated, case-insensitive, trimmed). */
export function isOwner(email: string | null | undefined, env: Env = process.env): boolean {
  if (!email) return false;
  const owners = (env.OWNER_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return owners.includes(email.trim().toLowerCase());
}

/** Users left out of every blog count and list: the shared staging tester, except on staging itself. */
export function hiddenUserIds(env: Env = process.env): string[] {
  return stagingSkipLogin(env as NodeJS.ProcessEnv) ? [] : [STAGING_USER.id];
}

/** Only a comment's author may delete it (the owner deletes through moderation instead). */
export function canDelete(comment: { userId: string }, viewer: { id: string } | null): boolean {
  return !!viewer && viewer.id === comment.userId;
}
