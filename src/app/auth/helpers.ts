// Pure helpers for the auth server actions and pages (kept out of actions.ts, which as a
// "use server" module may only export async actions).

/**
 * The only texts /login?error= and /signup?error= can show. The query carries a code, never a
 * message, so a crafted link can't put its own words (a phishing line) on the sign-in page; an
 * unknown code shows the generic line.
 */
export const AUTH_ERROR_MESSAGES = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: "Confirm your email first: open the link we sent you, then log in.",
  user_already_exists: "An account with this email already exists. Log in instead.",
  weak_password: "Choose a stronger password (at least 6 characters).",
  email_address_invalid: "Enter a valid email address.",
  rate_limited: "Too many attempts. Wait a minute and try again.",
  google_failed: "Google sign-in didn't work. Please try again.",
  auth_callback_failed: "That sign-in link didn't work. It may have expired or been opened in a different browser. Please log in again.",
  login_failed: "Couldn't log you in. Please try again.",
  signup_failed: "Couldn't create your account. Please try again.",
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERROR_MESSAGES;

export const GENERIC_AUTH_ERROR = "Something went wrong. Please try again.";

// Supabase AuthError codes that have their own line; every other code falls back to the
// action's generic code.
const SUPABASE_CODE_MAP: Record<string, AuthErrorCode> = {
  invalid_credentials: "invalid_credentials",
  email_not_confirmed: "email_not_confirmed",
  user_already_exists: "user_already_exists",
  email_exists: "user_already_exists",
  weak_password: "weak_password",
  email_address_invalid: "email_address_invalid",
  over_request_rate_limit: "rate_limited",
  over_email_send_rate_limit: "rate_limited",
};

/** The error code to put in the redirect for a Supabase auth error. */
export function authErrorCode(error: { code?: string | null } | null | undefined, fallback: AuthErrorCode): AuthErrorCode {
  const code = error?.code;
  return code && Object.hasOwn(SUPABASE_CODE_MAP, code) ? SUPABASE_CODE_MAP[code] : fallback;
}

/** The fixed message for an ?error= code; anything else gets the generic line. */
export function authErrorMessage(code: unknown): string {
  if (typeof code !== "string" || !Object.hasOwn(AUTH_ERROR_MESSAGES, code)) return GENERIC_AUTH_ERROR;
  return AUTH_ERROR_MESSAGES[code as AuthErrorCode];
}

export const DISPLAY_NAME_MAX = 60;

/** A display name as stored: trimmed and at most 60 characters (whole code points). */
export function cleanDisplayName(raw: unknown): string {
  const name = String(raw ?? "").trim();
  return Array.from(name).slice(0, DISPLAY_NAME_MAX).join("").trim();
}

/**
 * The name to copy from Supabase user_metadata into Profile.displayName: only a string counts
 * (users can write their own metadata), cleaned like any display name; empty or anything else is null.
 */
export function metadataDisplayName(raw: unknown): string | null {
  return typeof raw === "string" ? cleanDisplayName(raw) || null : null;
}

/**
 * The origin for the absolute links Supabase sends people to (OAuth redirectTo, the
 * confirmation email's emailRedirectTo). NEXT_PUBLIC_SITE_URL wins when set. In production it
 * must be set: without it the canonical site URL is used (and the caller logs it loudly), never
 * the request's Host header. Previews and local dev without it use the request's host, so their
 * links come back to the same deployment; localhost when there's no request host either.
 */
export function resolveAuthOrigin(opts: {
  configured: string | undefined;
  vercelEnv: string | undefined;
  canonical: string;
  host: string | null;
  proto: string | null;
}): { origin: string; missingInProduction: boolean } {
  if (opts.configured) return { origin: opts.configured.replace(/\/$/, ""), missingInProduction: false };
  if (opts.vercelEnv === "production") return { origin: opts.canonical, missingInProduction: true };
  if (opts.host) return { origin: `${opts.proto ?? "https"}://${opts.host}`, missingInProduction: false };
  return { origin: "http://localhost:3000", missingInProduction: false };
}
