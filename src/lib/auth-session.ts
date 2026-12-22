"use client";

import { useSyncExternalStore } from "react";
import type { BrowserSessionUser } from "@/lib/supabase/client";
import { SESSION_COOKIE } from "@/lib/auth-hint";

// Who is signed in, as the header, footer and explorer bar show it. Read in the browser, not on the
// server: a server read (cookies()) would make every page render per request, and the content pages
// are cached as 15-minute static pages. Server code that acts for the user (watchlist, baskets,
// signals) still checks the session itself with getCurrentUser().
//
// "unknown" is the server HTML and the first client render: the account slot shows a neutral
// stand-in and, before the first paint, AUTH_HINT_SCRIPT has already hidden "Sign up" / "Log in"
// when a session cookie exists, so a signed-in visitor never sees a signed-out flash.

export type SessionUser = BrowserSessionUser;
export type Session = { status: "unknown" } | { status: "out"; /** Only shown as signed out: there is a cookie, but it could not be read just now. */ unread?: boolean } | { status: "in"; user: SessionUser };

const UNKNOWN: Session = { status: "unknown" };
const OUT: Session = { status: "out" };

let session: Session = UNKNOWN;
let loading: Promise<void> | null = null;
let watchingVisibility = false;
const listeners = new Set<() => void>();

function set(next: Session) {
  const same =
    next.status === session.status &&
    (next.status !== "out" || session.status !== "out" || !next.unread === !session.unread) &&
    (next.status !== "in" ||
      (session.status === "in" && next.user.id === session.user.id && next.user.email === session.user.email && next.user.displayName === session.user.displayName));
  if (same) return;
  session = next;
  // Keeps the pre-paint hint in step for later loading screens rendered from the server.
  if (next.status === "in") document.documentElement.setAttribute("data-auth", "in");
  else if (next.status === "out") document.documentElement.removeAttribute("data-auth");
  for (const l of listeners) l();
}

/**
 * Reads the session again: at once when there's no session cookie (signed out), otherwise from the
 * cookie through supabase-js (loaded on demand). Cheap, so every account slot calls it on mount -
 * a sign-in or sign-out ends in a navigation, which mounts the header again.
 */
export function refreshSession(): Promise<void> {
  if (!SESSION_COOKIE.test(document.cookie)) {
    set(OUT);
    return Promise.resolve();
  }
  // A cookie appeared after a signed-out read (just signed in): the stand-in, not "Sign up".
  if (session.status === "out") set(UNKNOWN);
  loading ??= import("@/lib/supabase/client")
    .then((m) => m.readBrowserSessionUser())
    .then((user) => set(user ? { status: "in", user } : OUT))
    // Unreadable (supabase-js failed to load, or a refresh failed): show what the server shows
    // when Supabase can't confirm a session - signed out. The next mount tries again.
    .catch(() => set({ status: "out", unread: true }))
    .finally(() => {
      loading = null;
    });
  return loading;
}

/** Log out was pressed: the menu turns to signed-out at once (the server clears the cookie). */
export function markSignedOut() {
  set(OUT);
}

/** The display name was just saved: show it at once, then re-read the refreshed cookie. */
export function patchDisplayName(displayName: string) {
  if (session.status === "in") set({ status: "in", user: { ...session.user, displayName } });
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  void refreshSession();
  // Signing out in another tab: re-read when this one is looked at again.
  if (!watchingVisibility) {
    watchingVisibility = true;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && listeners.size) void refreshSession();
    });
  }
  return () => {
    listeners.delete(onChange);
  };
}

const snapshot = () => session;
const serverSnapshot = () => UNKNOWN;

/**
 * The visitor's session for the account slot. `staging` is the shared test user on staging's
 * skip-login mode (src/lib/staging-user.ts), passed down from the server: there it is always
 * signed in, from the first HTML on, and no cookie is read.
 */
export function useSession(staging: SessionUser | null = null): Session {
  const s = useSyncExternalStore(staging ? noopSubscribe : subscribe, snapshot, serverSnapshot);
  return staging ? { status: "in", user: staging } : s;
}

const noopSubscribe = () => () => {};
