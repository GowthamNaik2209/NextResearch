import type { User } from "@supabase/supabase-js";

// Staging has no Supabase auth set up (only production does), so sign-in-only features
// (watchlist, baskets) can't be tested there. With STAGING_SKIP_LOGIN=1 every visitor is
// treated as this one shared test user instead. It is never on in production: Vercel sets
// VERCEL_ENV=production there, which wins over the flag even if it's copied across by mistake.
// On Vercel (VERCEL is set) it also needs the deployment to be built from the `staging` branch,
// so a PR preview never gets the bypass even when the flag is set for every Preview branch.
// Local dev (no VERCEL) only needs the flag.
// Staging and production share one database, so this user's watchlist and baskets are real
// rows - under its own fixed id, so they never mix with a real account's.
export function stagingSkipLogin(env: NodeJS.ProcessEnv = process.env) {
  if (env.STAGING_SKIP_LOGIN !== "1" || env.VERCEL_ENV === "production") return false;
  if (env.VERCEL) return env.VERCEL_GIT_COMMIT_REF === "staging";
  return true;
}

export const STAGING_USER = {
  id: "00000000-0000-4000-8000-00000000057a",
  email: "staging-tester@nextresearch.test",
  user_metadata: { display_name: "Staging tester" },
  app_metadata: {},
  aud: "authenticated",
  created_at: "2026-10-21T00:00:00.000Z",
} as User;

/**
 * The test user as the account slot shows it (header, footer, explorer bar), or null off staging's
 * skip-login mode. Read where the page renders (build or revalidation), so a staging deployment's
 * cached pages show the test user signed in without any cookie.
 */
export function stagingSessionUser(): { id: string; email: string; displayName: string | null } | null {
  if (!stagingSkipLogin()) return null;
  return { id: STAGING_USER.id, email: STAGING_USER.email!, displayName: (STAGING_USER.user_metadata.display_name as string | undefined) ?? null };
}
