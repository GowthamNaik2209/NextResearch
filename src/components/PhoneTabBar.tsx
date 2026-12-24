"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { navHue } from "@/lib/section-colour";
import { useSession, type SessionUser } from "@/lib/auth-session";
import { phoneTabActive, phoneTabsFor, type PhoneTab } from "./NavPill";
import { subscribeWatchlist, watchlistSnapshot } from "./sector-explorer/WatchlistButton";

// Phones only (below md): the main places as a bottom tab bar, on every page with the site header.
// The 3D explorer is a full-screen canvas with its own bottom sheets, so it keeps its own header
// (and the full ☰ list) instead. The bar's height is --tabbar-h (globals.css), which the page's
// bottom padding and the fixed toasts read, so nothing sits under it.
export function PhoneTabBar({ daily, staging = null }: { daily: boolean; /** The staging preview's stand-in user (no login there), as the header gets it. */ staging?: SessionUser | null }) {
  const pathname = usePathname();
  if (/^\/sector\/[^/]+\/explore/.test(pathname)) return null;
  return (
    <nav
      aria-label="Main"
      className="phone-tabbar fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-panel/95 backdrop-blur md:hidden"
    >
      {phoneTabsFor(daily).map((t) => (
        <TabLink key={t.href} tab={t} active={phoneTabActive(t, pathname)} staging={staging} />
      ))}
    </nav>
  );
}

function TabLink({ tab, active, staging }: { tab: PhoneTab; active: boolean; staging: SessionUser | null }) {
  const count = useWatchCount(staging, tab.icon === "watchlist");
  return (
    <Link
      href={tab.href}
      data-hue={navHue(tab.href)}
      aria-current={active ? "page" : undefined}
      aria-label={count ? `${tab.label}, ${count} saved` : undefined}
      className={
        "relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] leading-none " +
        (active ? "font-semibold text-accent" : "font-medium text-ink-soft")
      }
    >
      <span className="text-accent">
        <Icon name={tab.icon} active={active} />
      </span>
      <span>{tab.label}</span>
      {count > 0 && (
        <span aria-hidden className="absolute left-1/2 top-1 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 font-mono text-[10px] font-bold leading-none text-bg">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

// The saved-stock count, from the hearts' shared list (the same one the desktop header reads), in
// the accent: a count, not an alert.
function useWatchCount(staging: SessionUser | null, wanted: boolean): number {
  const live = useSession(staging).status === "in" && wanted;
  const snap = useSyncExternalStore(live ? subscribeWatchlist : noop, live ? watchlistSnapshot : none, none);
  return snap ? snap.split(",").length : 0;
}
const noop = () => () => {};
const none = () => null;

const PATHS: Record<PhoneTab["icon"], string> = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  industries: "M3 21h18M5 21V10l5 3V8l5 3V4h4v17",
  baskets: "M3 9h18l-2 11H5zM8 9l4-6 4 6",
  watchlist: "M12 21s-7.5-4.6-10.2-9.3C.1 8.9 1 5.3 4.3 4.1c2.3-.8 4.6.1 5.9 2 .5.7 1.4 1.9 1.8 2.5.4-.6 1.3-1.8 1.8-2.5 1.3-1.9 3.6-2.8 5.9-2 3.3 1.2 4.2 4.8 2.5 7.6C19.5 16.4 12 21 12 21z",
  daily: "M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h3v10a2 2 0 0 1-2 2M8 9h5M8 13h5M8 17h3",
};

function Icon({ name, active }: { name: PhoneTab["icon"]; active: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill={active && name === "watchlist" ? "currentColor" : "none"}
      fillOpacity={active && name === "watchlist" ? 0.18 : undefined}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
