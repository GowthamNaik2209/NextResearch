// Shared by the root layout (server) and the account slot (src/lib/auth-session.ts): no React here.

// The Supabase session cookie (`sb-<project>-auth-token`, split into `.0`, `.1`… when long). Not
// httpOnly (@supabase/ssr's default), so the page can see that one exists.
export const SESSION_COOKIE = /(?:^|;\s*)sb-[^=;]*-auth-token(?:\.\d+)?=/;

/**
 * Runs in <head> before the first paint: marks <html data-auth="in"> when a session cookie exists,
 * so the cached, signed-out-looking HTML hides "Sign up" / "Log in" for a signed-in visitor until the
 * account slot has read the session.
 */
export const AUTH_HINT_SCRIPT = `try{if(${SESSION_COOKIE}.test(document.cookie))document.documentElement.setAttribute("data-auth","in")}catch(e){}`;

/** Hides a signed-out-only element (Sign up, Log in) while <html data-auth="in">. */
export const HIDE_WHEN_HINTED_IN = "[[data-auth=in]_&]:hidden";
