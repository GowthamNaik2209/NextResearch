"use client";

import { useEffect, useState } from "react";
import { loadCounts, type CountsState } from "./counts-client";

export function HeartIcon({ filled, size = 14 }: { filled?: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="flex-none" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
      <path d="M12 21s-7.5-4.6-10.2-9.3C.1 8.9 1 5.3 4.3 4.1c2.3-.8 4.6.1 5.9 2 .5.7 1.4 1.9 1.8 2.5.4-.6 1.3-1.8 1.8-2.5 1.3-1.9 3.6-2.8 5.9-2 3.3 1.2 4.2 4.8 2.5 7.6C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

export function CommentIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="flex-none" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
      <path d="M4 5h16v11H9l-5 4z" />
    </svg>
  );
}

/**
 * ♥ and comment counts on a card. Every card on the page passes the same `slugs`, so the whole
 * index makes one /api/blog/counts request. Nothing shows while loading or if the API fails.
 */
export function PostStats({ slug, slugs }: { slug: string; slugs: string[] }) {
  const [state, setState] = useState<CountsState>(null);
  const key = slugs.join(",");
  useEffect(() => {
    let live = true;
    void loadCounts(key.split(",")).then((s) => {
      if (live) setState(s);
    });
    return () => {
      live = false;
    };
  }, [key]);

  const c = state && state !== "error" ? state.counts[slug] : null;
  // The row keeps its height while loading, so the card does not jump when the numbers arrive.
  if (!c) return <span aria-hidden className="block h-4" />;
  return (
    <span className="flex h-4 items-center gap-3 font-mono text-xs text-ink-soft">
      <span className={"inline-flex items-center gap-1" + (c.liked ? " text-accent" : "")} title={`${c.likes} ${c.likes === 1 ? "like" : "likes"}`}>
        <HeartIcon filled={c.liked} size={13} />
        <span className="sr-only">Likes:</span>
        {c.likes}
      </span>
      <span className="inline-flex items-center gap-1" title={`${c.comments} ${c.comments === 1 ? "comment" : "comments"}`}>
        <CommentIcon size={13} />
        <span className="sr-only">Comments:</span>
        {c.comments}
      </span>
    </span>
  );
}
