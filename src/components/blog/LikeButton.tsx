"use client";

import { useEffect, useState } from "react";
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
 * heart goes to log in and back. A tap fills the heart at once and puts it back if the save fails.
 * If the counts cannot load, neither shows.
 */
export function LikeButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>(null);
  const [pending, setPending] = useState(false);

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

  const toggle = async () => {
    if (pending) return;
    const before = counts;
    const on = !before.liked;
    setPending(true);
    setState({ signedIn, counts: { ...before, liked: on, likes: Math.max(0, before.likes + (on ? 1 : -1)) } });
    try {
      const res = await fetch(`/api/blog/${encodeURIComponent(slug)}/like`, { method: "POST" });
      if (res.status === 401) {
        setState({ signedIn: false, counts: { ...before, liked: false } });
        router.push(loginHref(slug));
        return;
      }
      const data = res.ok ? ((await res.json()) as { liked?: unknown; likes?: unknown }) : null;
      if (!data || typeof data.liked !== "boolean" || typeof data.likes !== "number") throw new Error("like failed");
      setState({ signedIn, counts: { ...before, liked: data.liked, likes: data.likes } });
      track("blog_like", { post: slug, on: data.liked });
    } catch {
      setState({ signedIn, counts: before });
    } finally {
      setPending(false);
    }
  };

  const likeLabel = `${counts.likes} ${counts.likes === 1 ? "like" : "likes"}`;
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
          aria-label={counts.liked ? `Unlike this post (${likeLabel})` : `Like this post (${likeLabel})`}
          className={`${PILL} ${counts.liked ? "bg-accent/10 text-accent" : "bg-panel text-ink hover:bg-accent/10"}`}
        >
          {heart}
        </button>
      ) : (
        <Link href={loginHref(slug)} aria-label={`Log in to like this post (${likeLabel})`} className={`${PILL} bg-panel text-ink hover:bg-accent/10`}>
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
