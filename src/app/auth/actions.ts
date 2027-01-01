"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";
import { setDisplayName } from "@/lib/blog/store";
import { safeNext } from "@/lib/safe-next";
import { SITE_URL } from "@/lib/site";
import { authErrorCode, cleanDisplayName, metadataDisplayName, resolveAuthOrigin } from "./helpers";

// The origin for the absolute redirect URLs Supabase needs (signUp's emailRedirectTo,
// signInWithOAuth's redirectTo); see resolveAuthOrigin for the order. NEXT_PUBLIC_* vars are
// inlined at build time, so one added in the Vercel dashboard needs a fresh deploy. In production
// a missing NEXT_PUBLIC_SITE_URL is logged as an error and the canonical SITE_URL is used, so the
// link never depends on the request's Host header there.
async function siteUrl() {
  const h = await headers();
  const { origin, missingInProduction } = resolveAuthOrigin({
    configured: process.env.NEXT_PUBLIC_SITE_URL,
    vercelEnv: process.env.VERCEL_ENV,
    canonical: SITE_URL,
    host: h.get("x-forwarded-host") ?? h.get("host"),
    proto: h.get("x-forwarded-proto"),
  });
  if (missingInProduction) {
    console.error(`auth: NEXT_PUBLIC_SITE_URL is not set in production; auth links use ${origin}. Set it in Vercel and redeploy.`);
  }
  return origin;
}

// refresh() below re-reads the reader's own view after the session changes. It leaves the site's cached
// pages alone: none holds anything about the reader, and expiring them (revalidatePath) would have
// every page rendered again for everyone.

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${authErrorCode(error, "login_failed")}&next=${encodeURIComponent(next)}`);
  }
  if (data.user?.email) await ensureProfile(data.user.id, data.user.email, metadataDisplayName(data.user.user_metadata?.display_name));

  refresh();
  redirect(next);
}

export async function signup(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  // Carried through the confirmation email too, so confirming lands back where they signed up
  // from (e.g. the stock they wanted to save) rather than on the home page.
  const next = safeNext(formData.get("next"));
  const nextQuery = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await siteUrl()}/auth/callback${nextQuery}` },
  });

  if (error) {
    redirect(`/signup?error=${authErrorCode(error, "signup_failed")}${next === "/" ? "" : `&next=${encodeURIComponent(next)}`}`);
  }

  if (data.user?.email && data.session) {
    // Supabase returns a session immediately when "Confirm email" is off in
    // the project's Auth settings. If it's on, data.session is undefined and
    // we fall through to the checkEmail branch below instead.
    await ensureProfile(data.user.id, data.user.email);
    refresh();
    redirect(next);
  }

  redirect("/signup?checkEmail=1");
}

export async function loginWithGoogle(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });

  if (error || !data.url) {
    if (error) console.error("auth: signInWithOAuth failed", error.message);
    redirect(`/login?error=google_failed&next=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  refresh();
  redirect("/");
}

// Stored in Supabase's user_metadata and mirrored to Profile.displayName (blog comments show it).
// Trimmed and capped at 60 characters here, whatever the form allows.
export async function updateDisplayName(formData: FormData) {
  const name = cleanDisplayName(formData.get("name"));
  if (!name) return;

  const supabase = await createClient();
  const { data } = await supabase.auth.updateUser({ data: { display_name: name } });
  // Blog comments show this name, read from our own Profile table.
  if (data.user) await setDisplayName(data.user.id, name);
  refresh();
}
