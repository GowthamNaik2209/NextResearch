"use client";

import { useRef, useSyncExternalStore } from "react";
import { WatchlistButton, isWatched, subscribeWatchlist } from "@/components/sector-explorer/WatchlistButton";

// The labelled watchlist control of a single stock's header (the pop-ups, the company page): the
// main action there, so a full button, not the heart. It follows the hearts' shared state and
// hands each press to a WatchlistButton kept out of sight, which saves or removes the stock, asks
// a signed-out visitor to sign up and shows the "Added" note, so that logic lives in one place.
export function SaveToWatchlist({
  ticker,
  name,
  short = false,
  className = "",
}: {
  ticker: string;
  name?: string;
  /** "Save" / "Saved", where the row has little room (the full-screen view's top row). */
  short?: boolean;
  className?: string;
}) {
  const saved = useSyncExternalStore(subscribeWatchlist, () => isWatched(ticker), () => null) === true;
  const heart = useRef<HTMLSpanElement>(null);
  return (
    <>
      <button
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${name ?? ticker} from your watchlist` : `Save ${name ?? ticker} to your watchlist`}
        onClick={() => heart.current?.querySelector("button")?.click()}
        className={"btn flex-none " + (saved ? "" : "btn-solid ") + className}
      >
        {saved ? (short ? "Saved" : "Saved to watchlist") : short ? "Save" : "Save to watchlist"}
        {saved && (
          <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
      </button>
      <span ref={heart} hidden>
        <WatchlistButton ticker={ticker} name={name} />
      </span>
    </>
  );
}
