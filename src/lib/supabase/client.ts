import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export type BrowserSessionUser = { id: string; email: string; displayName: string | null };

/**
 * The signed-in user as the browser sees it: read from the session cookie the server set (no
 * request unless the access token has expired and needs a refresh). For display only (the header's
 * account chip); every server read still checks the session with Supabase. Loaded with import()
 * only when a session cookie exists, so signed-out visitors never download supabase-js.
 */
export async function readBrowserSessionUser(): Promise<BrowserSessionUser | null> {
  // Its own options (no timer refreshing tokens in the background, no reading ?code= from page
  // URLs - the server's /auth/callback does that), so it can't be the shared singleton.
  sessionReader ??= createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    isSingleton: false,
    auth: { autoRefreshToken: false, detectSessionInUrl: false },
  });
  const {
    data: { session },
    error,
  } = await sessionReader.auth.getSession();
  if (error) throw error;
  const user = session?.user;
  if (!user?.email) return null;
  return { id: user.id, email: user.email, displayName: (user.user_metadata?.display_name as string | undefined) ?? null };
}

let sessionReader: ReturnType<typeof createBrowserClient> | null = null;
