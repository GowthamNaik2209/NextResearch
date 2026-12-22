"use client";

import type { ReactNode } from "react";
import { HIDE_WHEN_HINTED_IN } from "@/lib/auth-hint";
import { useSession, type SessionUser } from "@/lib/auth-session";

// Wraps a sign-up line on a cached page (the same HTML for everyone): gone once the browser confirms a
// session, and hidden before the first paint when a session cookie exists, so a signed-in visitor
// never sees it. `staging`: staging's skip-login test user (always signed in there).
export function SignedOutOnly({ staging = null, className = "", children }: { staging?: SessionUser | null; className?: string; children: ReactNode }) {
  const s = useSession(staging);
  if (s.status === "in") return null;
  return <div className={className + (s.status === "unknown" ? ` ${HIDE_WHEN_HINTED_IN}` : "")}>{children}</div>;
}
