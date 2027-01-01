"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout, updateDisplayName } from "@/app/auth/actions";
import { forgetFollows } from "@/components/FollowIndustryButton";
import { forgetReader } from "@/lib/on-sign-out";
import { ThemeToggle } from "./ThemeToggle";
import { ACCOUNT_MENU_EVENT, ShortcutLink, useShortcutHint, withHint } from "./KeyboardShortcuts";
import { fetchAccess } from "@/lib/plan-client";
import { limitsOn, planLine, type Access } from "@/lib/plans";
import { markSignedOut, patchDisplayName, refreshSession } from "@/lib/auth-session";

type Props = {
  email: string | null;
  displayName: string | null;
};

export function UserMenu({ email, displayName }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [access, setAccess] = useState<Access | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // The name sits beside the avatar only on the landing page, and not on phones; everywhere else
  // the account button is the bare avatar (the name is still in the dropdown).
  const showName = usePathname() === "/";
  const hint = useShortcutHint("P");

  // ⌥P / Alt+P (KeyboardShortcuts) toggles the dropdown.
  useEffect(() => {
    const toggle = () => {
      setOpen((v) => !v);
      setEditing(false);
    };
    window.addEventListener(ACCOUNT_MENU_EVENT, toggle);
    return () => window.removeEventListener(ACCOUNT_MENU_EVENT, toggle);
  }, []);

  // Once the plan limits are on, the menu names the account's own plan, read each time it opens.
  useEffect(() => {
    if (!open || !email || !limitsOn()) return;
    let on = true;
    void fetchAccess().then((a) => on && setAccess(a));
    return () => {
      on = false;
    };
  }, [open, email]);

  // Close on an outside click/tap, Escape, or page scroll (the dropdown hangs off a sticky
  // header, so scrolling the page under it left it floating over unrelated content).
  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      setEditing(false);
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    // Typing in the name field can scroll the page on phones (keyboard opening); keep it open then.
    const onScroll = () => {
      const el = document.activeElement;
      if (!(el instanceof HTMLInputElement && rootRef.current?.contains(el))) close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [open]);

  if (!email) {
    return (
      <div className="relative" ref={rootRef}>
        <button type="button" onClick={() => setOpen((v) => !v)} className={ICON_BUTTON} aria-haspopup="true" aria-expanded={open} aria-label="Account" title={withHint("Account", hint)}>
          <UserIcon />
        </button>

        {open && (
          <div className={PANEL}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-ink">Appearance</span>
              <ThemeToggle />
            </div>
            <ShortcutLink href="/#how" shortcut="/" label="What you can do here" onClick={() => setOpen(false)} className={ITEM} />
            <Link href="/blog" onClick={() => setOpen(false)} className={ITEM}>
              Blog
            </Link>
            <Link href="/pricing" onClick={() => setOpen(false)} className={ITEM}>
              Pricing
            </Link>
            <Link href="/login" onClick={() => setOpen(false)} className="btn btn-solid btn-sm w-full">
              Log in
            </Link>
          </div>
        )}
      </div>
    );
  }

  const label = displayName || email.split("@")[0];

  return (
    <div className="relative" ref={rootRef}>
      {/* The name sits beside the avatar on the landing page from sm up, shorter at md where the section tabs
          share the row. Phones and every other page get the bare avatar: a phone header has no room for the name. */}
      {showName && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="hidden h-10 items-center gap-2 rounded-sm border border-btn py-1 pl-1 pr-3 text-sm font-medium text-ink hover:bg-accent/10 sm:flex"
          aria-haspopup="true"
          aria-expanded={open}
          aria-label={`Account: ${label}`}
          title={withHint(label, hint)}
        >
          <Avatar />
          <span className="max-w-[120px] truncate md:max-xl:max-w-[64px] md:max-[51.25rem]:hidden">{label}</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={ICON_BUTTON + (showName ? " sm:hidden" : "")}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Account: ${label}`}
        title={withHint(label, hint)}
      >
        <Avatar />
      </button>

      {open && (
        <div className={PANEL}>
          {editing ? (
            <form action={saveName} onSubmit={() => setEditing(false)} className="flex flex-col gap-2">
              <input
                name="name"
                autoComplete="name"
                aria-label="Display name"
                maxLength={60}
                defaultValue={label}
                autoFocus
                className="min-h-10 rounded-sm border border-line bg-bg px-2.5 text-base text-ink outline-none focus:border-accent sm:text-sm"
              />
              <div className="flex gap-2">
                <button type="submit" className="btn btn-solid btn-sm flex-1">
                  Save
                </button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-sm flex-1">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="border-b border-line pb-2">
                <div className="truncate text-[15px] font-semibold text-ink">{label}</div>
                <div className="truncate text-[13px] text-ink-soft">{email}</div>
                <Link href="/pricing" onClick={() => setOpen(false)} className="tap-y mt-1 inline-block text-[13px] font-semibold text-ink underline decoration-1 underline-offset-4 hover:text-accent">
                  {planLine(access)}
                </Link>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-ink">Appearance</span>
                <ThemeToggle />
              </div>
              <button type="button" onClick={() => setEditing(true)} className={ITEM}>
                Edit name
              </button>
              <Link href="/watchlist" onClick={() => setOpen(false)} className={ITEM}>
                My watchlist
              </Link>
              <Link href="/baskets" onClick={() => setOpen(false)} className={ITEM}>
                My baskets
              </Link>
              <ShortcutLink href="/#how" shortcut="/" label="What you can do here" onClick={() => setOpen(false)} className={ITEM} />
              <Link href="/blog" onClick={() => setOpen(false)} className={ITEM}>
                Blog
              </Link>
              <Link href="/companies" onClick={() => setOpen(false)} className={ITEM}>
                All companies
              </Link>
              <form action={logout} onSubmit={signOut}>
                <button type="submit" className={ITEM + " hover:border-danger hover:text-danger"}>
                  Log out
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// The account button: a squared icon button, the same box as search and the phone menu beside it.
const ICON_BUTTON = "tap-target flex h-9 w-9 flex-none items-center justify-center rounded-sm text-ink hover:bg-accent/10 sm:h-10 sm:w-10";
// The dropdown: a ruled white box under the button, its rows a stack of outlined buttons.
const PANEL = "absolute right-0 top-full z-50 mt-2 flex w-60 flex-col gap-2 border border-btn bg-bg p-3";
const ITEM = "btn btn-sm w-full justify-start";

/** A signed-in account: the person mark on a filled square. */
function Avatar() {
  return (
    <span className="flex h-7 w-7 flex-none items-center justify-center rounded-sm bg-accent text-bg">
      <UserIcon small />
    </span>
  );
}

// The account slot reads the session in the browser (src/lib/auth-session.ts), so a saved name or
// a log out has to reach it from here: the server's refresh no longer re-renders it.
async function saveName(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (name) patchDisplayName(name);
  await updateDisplayName(formData);
  await refreshSession();
}

function signOut() {
  forgetFollows();
  forgetReader();
  // After the submit has dispatched the action: this swaps the menu (and its form) for the
  // signed-out one. The server clears the cookie and sends the visitor home.
  window.setTimeout(markSignedOut, 0);
}

export function UserIcon({ small }: { small?: boolean }) {
  const size = small ? 14 : 16;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
    </svg>
  );
}
