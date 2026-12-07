// The staging-only test hook on the build route: ?publishInMinutes=<n> sets the edition's publish instant to
// now + n minutes, so the midnight flip can be tested at any hour. An allow-list: it works only where
// VERCEL_ENV is "preview" or "development" (unset counts as refused). The cron path never passes it.
// The hook writes a real row to the shared database: RELEASE CHECK, its test rows are deleted before main.

const HOOK_ENVS = new Set(["preview", "development"]);

export type PublishHook = { ok: true; publishAt: Date | undefined } | { ok: false; error: string };

/** Parses ?publishInMinutes from the build route's URL; `env` is process.env.VERCEL_ENV. */
export function parsePublishHook(search: URLSearchParams, env: string | undefined, now: Date): PublishHook {
  const raw = search.get("publishInMinutes");
  if (raw === null) return { ok: true, publishAt: undefined };
  if (!HOOK_ENVS.has(env ?? "")) return { ok: false, error: "publishInMinutes is a staging-only test parameter: refused unless VERCEL_ENV is preview or development" };
  if (!/^\d+$/.test(raw)) return { ok: false, error: "publishInMinutes must be a whole number from 1 to 120" };
  const n = Number(raw);
  if (n < 1 || n > 120) return { ok: false, error: "publishInMinutes must be a whole number from 1 to 120" };
  return { ok: true, publishAt: new Date(now.getTime() + n * 60_000) };
}
