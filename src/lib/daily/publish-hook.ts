// The staging-only test hook on the build route: ?publishInMinutes=<n> sets the edition's publish instant to
// now + n minutes, so the midnight flip can be tested at any hour. Refused on production; the cron path
// never passes it.

export type PublishHook = { ok: true; publishAt: Date | undefined } | { ok: false; error: string };

/** Parses ?publishInMinutes from the build route's URL; `env` is process.env.VERCEL_ENV. */
export function parsePublishHook(search: URLSearchParams, env: string | undefined, now: Date): PublishHook {
  const raw = search.get("publishInMinutes");
  if (raw === null) return { ok: true, publishAt: undefined };
  if (env === "production") return { ok: false, error: "publishInMinutes is a staging-only test parameter and is refused in production" };
  if (!/^\d+$/.test(raw)) return { ok: false, error: "publishInMinutes must be a whole number from 1 to 120" };
  const n = Number(raw);
  if (n < 1 || n > 120) return { ok: false, error: "publishInMinutes must be a whole number from 1 to 120" };
  return { ok: true, publishAt: new Date(now.getTime() + n * 60_000) };
}
