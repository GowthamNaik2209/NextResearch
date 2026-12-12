"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { track } from "@/lib/analytics";
import { loginHref } from "@/lib/blog/links";
import { loadCounts, onCommentChange, type PostCounts } from "./counts-client";
import { CommentIcon, HeartIcon } from "./PostStats";

type State = { counts: PostCounts; signedIn: boolean } | "error" | null;

const PILL = "tap-target inline-flex h-9 items-center gap-2 rounded-full border border-btn px-4 font-mono text-sm font-semibold transition";

/**
 * ♥ with the post's like count, and the comment count (a jump to the comments). Signed out, the
 * heart goes to log in and back. A tap fills the heart at once; taps made while a save is still on
 * its way are not dropped: the last state asked for is saved once the first save is back. A failed
 * save puts the heart back to what the server last said. If the counts cannot load, neither shows.
 */
export function LikeButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>(null);
  const [pending, setPending] = useState(false);
  // The liked state the reader last asked for while a save runs, and the counts before the first tap.
  const want = useRef<boolean | null>(null);
  const base = useRef<PostCounts | null>(null);

  useEffect(() => {
    let live = true;
    void loadCounts([slug]).then((s) => {
      if (!live) return;
      const counts = s !== "error" ? s.counts[slug] : undefined;
      setState(s !== "error" && counts ? { counts, signedIn: s.signedIn } : "error");
    });
    const off = onCommentChange(slug, (delta) =>
      setState((prev) => (prev && prev !== "error" ? { ...prev, counts: { ...prev.counts, comments: Math.max(0, prev.counts.comments + delta) } } : prev)),
    );
    return () => {
      live = false;
      off();
    };
  }, [slug]);

  if (state === "error") return null;
  if (!state) return <div aria-hidden className="h-9" />;
  const { counts, signedIn } = state;

  // Each POST flips the like on the server, so send one until the server agrees with the last tap.
  const sync = async () => {
    setPending(true);
    let server: { liked: boolean; likes: number } | null = null;
    try {
      for (let i = 0; i < 4 && want.current !== null && server?.liked !== want.current; i++) {
        const res = await fetch(`/api/blog/${encodeURIComponent(slug)}/like`, { method: "POST" });
        if (res.status === 401) {
          setState((prev) => (prev && prev !== "error" ? { signedIn: false, counts: { ...prev.counts, liked: false, likes: base.current?.likes ?? prev.counts.likes } } : prev));
          router.push(loginHref(slug));
          return;
        }
        const data = res.ok ? ((await res.json()) as { liked?: unknown; likes?: unknown }) : null;
        if (!data || typeof data.liked !== "boolean" || typeof data.likes !== "number") throw new Error("like failed");
        server = { liked: data.liked, likes: data.likes };
        track("blog_like", { post: slug, on: data.liked });
      }
      const got = server;
      if (got) setState((prev) => (prev && prev !== "error" ? { ...prev, counts: { ...prev.counts, liked: got.liked, likes: got.likes } } : prev));
    } catch {
      const back = server ?? (base.current ? { liked: base.current.liked, likes: base.current.likes } : null);
      if (back) setState((prev) => (prev && prev !== "error" ? { ...prev, counts: { ...prev.counts, ...back } } : prev));
    } finally {
      want.current = null;
      base.current = null;
      setPending(false);
    }
  };

  const toggle = () => {
    const on = !counts.liked;
    if (want.current === null) base.current = counts;
    const running = want.current !== null;
    want.current = on;
    setState({ signedIn, counts: { ...counts, liked: on, likes: Math.max(0, counts.likes + (on ? 1 : -1)) } });
    if (!running) void sync();
  };

  const heart = (
    <>
      <HeartIcon filled={counts.liked} size={16} />
      <span>{counts.likes}</span>
    </>
  );
  return (
    <div className="flex items-center gap-3">
      {signedIn ? (
        <button
          type="button"
          onClick={toggle}
          aria-pressed={counts.liked}
          aria-busy={pending || undefined}
          aria-label="Like this post"
          className={`${PILL} ${counts.liked ? "bg-accent/10 text-accent" : "bg-panel text-ink hover:bg-accent/10"}`}
        >
          {heart}
        </button>
      ) : (
        <Link href={loginHref(slug)} aria-label="Like this post (log in)" className={`${PILL} bg-panel text-ink hover:bg-accent/10`}>
          {heart}
        </Link>
      )}
      <a href="#comments" aria-label={`${counts.comments} ${counts.comments === 1 ? "comment" : "comments"}: go to the comments`} className={`${PILL} bg-panel text-ink hover:bg-accent/10`}>
        <CommentIcon size={16} />
        <span>{counts.comments}</span>
      </a>
    </div>
  );
}
