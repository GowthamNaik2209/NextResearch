"use client";

import Link from "next/link";
import { useSession, type SessionUser } from "@/lib/auth-session";
import { HIDE_WHEN_HINTED_IN } from "@/lib/auth-hint";
import { UserIcon, UserMenu } from "./UserMenu";
import { WatchlistNavLink } from "./WatchlistNavLink";
import { SignupLink } from "./SignupLink";

// The signed-in parts of the header, footer and explorer bar, filled in the browser (see
// src/lib/auth-session.ts) so the pages around them can be cached. `staging` is the skip-login test
// user, from the server (src/lib/staging-user.ts); null everywhere else.

/** The account button: a neutral stand-in until the session is read, then the account menu. */
export function AccountMenu({ staging }: { staging: SessionUser | null }) {
  const s = useSession(staging);
  if (s.status === "unknown") return <AccountPlaceholder />;
  const user = s.status === "in" ? s.user : null;
  return <UserMenu key={`${user?.id ?? "anon"}-${user?.displayName}`} email={user?.email ?? null} displayName={user?.displayName ?? null} />;
}

/** The header's right-hand group after the theme toggle: watchlist heart, Sign up, account. */
export function HeaderAccount({ staging }: { staging: SessionUser | null }) {
  const s = useSession(staging);
  return (
    <>
      <WatchlistNavLink signedIn={s.status === "in"} />
      {/* Signed-out only, so it never shares the row with the landing-page name chip. All widths
          see the same "Sign up" label everywhere (it fits beside the logo and icons at 375px). In
          the cached HTML it is there for everyone; a session cookie hides it before the first paint. */}
      {s.status !== "in" && (
        <SignupLink
          from="header"
          className={
            "tap-target whitespace-nowrap rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-bg hover:opacity-90 sm:px-3.5 sm:py-2 sm:text-sm" +
            (s.status === "unknown" ? ` ${HIDE_WHEN_HINTED_IN}` : "")
          }
        >
          Sign up
        </SignupLink>
      )}
      <AccountMenu staging={staging} />
    </>
  );
}

/** The footer's "Log in", for signed-out visitors only. */
export function FooterLoginLink({ staging, className }: { staging: SessionUser | null; className: string }) {
  const s = useSession(staging);
  // Signed in, the footer's Watchlist and Baskets links are the account's pages; "Log in" was a dead end.
  if (s.status === "in") return null;
  return (
    <Link href="/login" className={className + (s.status === "unknown" ? ` ${HIDE_WHEN_HINTED_IN}` : "")}>
      Log in
    </Link>
  );
}

// Same box as the account button (signed out it looks identical, so nothing moves when it swaps in),
// but inert: until the session is read a tap can't know whether to offer Log in or the account.
function AccountPlaceholder() {
  return (
    <span
      aria-hidden
      className="flex h-8 w-8 items-center justify-center rounded-full border border-btn bg-panel-2 text-ink-soft sm:h-9 sm:w-9"
    >
      <UserIcon />
    </span>
  );
}
