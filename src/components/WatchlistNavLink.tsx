"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { ShortcutLink } from "./KeyboardShortcuts";
import { subscribeWatchlist, watchlistSnapshot } from "./sector-explorer/WatchlistButton";

// The header's watchlist link: the word, as a text tab like the sections beside it (gold underline on
// the watchlist page), and for a signed-in user a count of saved stocks (from the hearts' shared list,
// so it moves with every tap on the page) with a short pulse when it grows, so a save points the eye
// at where the list lives. The count is in the accent (green on white, gold on dark): red read as an
// alert. Signed out it is the plain word, with no request for a list it can't read.
// Not on phones: the bottom tab bar has the Watchlist tab with the same count (PhoneTabBar).
export function WatchlistNavLink({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname();
  const snap = useSyncExternalStore(signedIn ? subscribeWatchlist : noop, signedIn ? watchlistSnapshot : none, none);
  const count = snap == null ? null : snap === "" ? 0 : snap.split(",").length;
  const prev = useRef(count);
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (count != null && prev.current != null && count > prev.current) setPulse(true);
    prev.current = count;
  }, [count]);

  return (
    <ShortcutLink
      href="/watchlist"
      shortcut="W"
      label="Watchlist"
      aria-label={count ? `Watchlist, ${count} saved` : "Watchlist"}
      aria-current={pathname === "/watchlist" ? "page" : undefined}
      className="tab gap-1.5 text-[13px] font-semibold text-ink hover:text-accent max-md:hidden lg:text-sm"
    >
      Watchlist
      {!!count && (
        <span
          className={"num flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[13px] font-semibold leading-none text-bg" + (pulse ? " watch-nav-pulse" : "")}
          onAnimationEnd={() => setPulse(false)}
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </ShortcutLink>
  );
}

const noop = () => () => {};
const none = () => null;
