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

/** The header's right-hand group after search: the Watchlist link, Sign up free, account. */
export function HeaderAccount({ staging }: { staging: SessionUser | null }) {
  const s = useSession(staging);
  return (
    <>
      <WatchlistNavLink signedIn={s.status === "in"} />
      {/* Signed-out only, so it never shares the row with the landing-page name chip. The header's one
          solid button: "Sign up free", or "Sign up" where a narrow phone or an upright tablet has no room for the last word. In
          the cached HTML it is there for everyone; a session cookie hides it before the first paint. */}
      {s.status !== "in" && (
        <SignupLink
          from="header"
          className={
            "btn btn-solid tap-target min-h-9 whitespace-nowrap px-2.5 text-[13px] sm:min-h-10 sm:px-4 sm:text-[15px] md:max-lg:px-3 md:max-lg:text-sm" +
            (s.status === "unknown" ? ` ${HIDE_WHEN_HINTED_IN}` : "")
          }
        >
          <span>
            Sign up<span className="max-[419px]:hidden md:max-[899px]:hidden"> free</span>
          </span>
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
      className="flex h-9 w-9 flex-none items-center justify-center rounded-sm text-ink sm:h-10 sm:w-10"
    >
      <UserIcon />
    </span>
  );
}
