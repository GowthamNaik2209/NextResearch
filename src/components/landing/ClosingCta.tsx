"use client";

import Link from "next/link";
import { SignupLink } from "@/components/SignupLink";
import { useSession, type SessionUser } from "@/lib/auth-session";
import { HIDE_WHEN_HINTED_IN } from "@/lib/auth-hint";

// Sign-up pitch at the foot of the landing page - only for visitors without an account. The session
// is read in the browser (the landing page is cached, the same for everyone); with a session cookie
// the pre-paint hint hides it until the session is confirmed, so a signed-in visitor never sees it.
// `staging`: staging's skip-login test user (always signed in there).
export function ClosingCta({ staging = null }: { staging?: SessionUser | null }) {
  const s = useSession(staging);
  if (s.status === "in") return null;
  return (
    <section className={"mx-auto max-w-page px-5 py-20" + (s.status === "unknown" ? ` ${HIDE_WHEN_HINTED_IN}` : "")}>
      <div className="rounded-3xl bg-accent px-8 py-12 text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight text-bg">Build your basket around a theme, not a tip.</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-bg/80">Create an account to keep your own baskets, with past performance against the Nifty 50, and a watchlist of the companies you follow.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <SignupLink from="landing_closing" className="rounded-lg bg-bg px-6 py-2.5 text-sm font-semibold text-ink hover:opacity-90">Create an account</SignupLink>
          <Link href="#themes" className="rounded-lg border border-bg/40 px-6 py-2.5 text-sm font-semibold text-bg hover:bg-bg/10">Keep browsing</Link>
        </div>
      </div>
    </section>
  );
}
