"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { track } from "@/lib/analytics";
import { DISPLAY_NAME_MAX } from "@/app/auth/helpers";
import { COMMENT_MAX } from "@/lib/blog/comment-rules";
import { loginHref } from "@/lib/blog/links";
import { relativeTime } from "@/lib/blog/format";
import { CommentBody } from "./CommentBody";
import { announceCommentChange } from "./counts-client";

type CommentView = { id: string; body: string; createdAt: string; name: string; mine: boolean; held: boolean };
type Loaded = { comments: CommentView[]; signedIn: boolean; needsName: boolean; owner: boolean };
type State = Loaded | "error" | null;

const NOTE = "Discuss the ideas. No buy/sell tips; those are held for review.";
const RATE_LIMITED = "You've posted a lot in the last hour. Try again later.";
const UNAVAILABLE = "Comments are unavailable right now.";
// A draft kept when the session ran out at Post, restored when they come back signed in.
const draftKey = (slug: string) => `nr-blog-draft:${slug}`;

const isComment = (v: unknown): v is CommentView => {
  const c = v as CommentView | null;
  return (
    !!c && typeof c.id === "string" && typeof c.body === "string" && typeof c.createdAt === "string" && typeof c.name === "string" && typeof c.mine === "boolean" && typeof c.held === "boolean"
  );
};

function parse(raw: unknown): State {
  const r = raw as Partial<Loaded> | null;
  if (!r || !Array.isArray(r.comments) || typeof r.signedIn !== "boolean") return "error";
  return { comments: r.comments.filter(isComment), signedIn: r.signedIn, needsName: r.needsName === true, owner: r.owner === true };
}

const SMALL_BTN = "tap-y rounded-md border border-btn px-2.5 py-1 text-xs font-semibold text-ink-soft transition hover:bg-accent/10 hover:text-ink disabled:opacity-50";

/**
 * The post's comments: oldest first, each with name, time and text; your own with Delete (and
 * "Waiting for review" while held); the owner sees Hide on live ones. Then the box: signed out, a
 * "Log in to comment" link. If the comments cannot load, one line says so and nothing else shows.
 */
export function Comments({ slug }: { slug: string }) {
  const [state, setState] = useState<State>(null);
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; text: string } | null>(null);
  // Read once on mount: the times are relative to when the list loaded, not re-rendered every minute.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/blog/${encodeURIComponent(slug)}/comments`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(parse)
      .catch(() => "error" as const)
      .then((s) => {
        if (!live) return;
        setNow(new Date());
        setState(s);
        if (!s || s === "error" || !s.signedIn) return;
        try {
          const draft = sessionStorage.getItem(draftKey(slug));
          sessionStorage.removeItem(draftKey(slug));
          if (draft) setBody(draft);
        } catch {}
      });
    return () => {
      live = false;
    };
  }, [slug]);

  if (state === null) return <p className="text-sm text-ink-soft">Loading comments…</p>;
  if (state === "error") return <p className="rounded-xl border border-line bg-panel p-4 text-sm text-ink-soft">{UNAVAILABLE}</p>;
  const loaded = state;

  const update = (patch: Partial<Loaded>) => setState((prev) => (prev && prev !== "error" ? { ...prev, ...patch } : prev));
  const remove = (c: CommentView) => {
    setState((prev) => (prev && prev !== "error" ? { ...prev, comments: prev.comments.filter((x) => x.id !== c.id) } : prev));
    if (!c.held) announceCommentChange(slug, -1);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text || posting) return;
    if (loaded.needsName && !name.trim()) {
      setError("Add your name to post.");
      return;
    }
    setPosting(true);
    setError(null);
    setExpired(false);
    try {
      const res = await fetch(`/api/blog/${encodeURIComponent(slug)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loaded.needsName ? { body: text, name: name.trim() } : { body: text }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (res.status === 201 && isComment(data)) {
        setState((prev) => (prev && prev !== "error" ? { ...prev, needsName: false, comments: [...prev.comments, data] } : prev));
        setBody("");
        setNow(new Date());
        if (!data.held) announceCommentChange(slug, 1);
        track("blog_comment", { post: slug, held: data.held });
        return;
      }
      const code = (data as { error?: unknown } | null)?.error;
      if (res.status === 401) {
        // Signed out since the page loaded: keep the box and the text, offer log in, and keep the draft for the way back.
        try {
          sessionStorage.setItem(draftKey(slug), body);
        } catch {}
        setExpired(true);
      } else if (res.status === 429) setError(RATE_LIMITED);
      else if (code === "name_required") {
        update({ needsName: true });
        setError("Add your name to post.");
      } else if (code === "invalid_comment") setError(`Write between 1 and ${COMMENT_MAX.toLocaleString("en-IN")} characters.`);
      else setError("Your comment could not be posted. Try again.");
    } catch {
      setError("Your comment could not be posted. Try again.");
    } finally {
      setPosting(false);
    }
  };

  const act = async (c: CommentView, kind: "delete" | "hide") => {
    if (busyId) return;
    if (kind === "delete" && !window.confirm("Delete your comment? This cannot be undone.")) return;
    setBusyId(c.id);
    setRowError(null);
    try {
      const res =
        kind === "delete"
          ? await fetch(`/api/blog/comments/${encodeURIComponent(c.id)}`, { method: "DELETE" })
          : await fetch("/api/blog/moderation", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: c.id, action: "hide" }),
            });
      // Delete: 404 = already gone (the route answers 401 when signed out). Hide: 410 = already gone; a 404
      // there means "not an owner / signed out", so the comment stays and the owner is told.
      if (res.ok || (kind === "delete" ? res.status === 404 : res.status === 410)) remove(c);
      else if (kind === "hide" && res.status === 404) setRowError({ id: c.id, text: "Couldn't hide — your session may have ended. Reload and try again." });
      else setRowError({ id: c.id, text: kind === "delete" ? "Could not delete. Try again." : "Could not hide. Try again." });
    } catch {
      setRowError({ id: c.id, text: kind === "delete" ? "Could not delete. Try again." : "Could not hide. Try again." });
    } finally {
      setBusyId(null);
    }
  };

  const length = body.length;
  return (
    <div className="flex flex-col gap-6">
      {loaded.comments.length === 0 ? (
        <p className="text-sm text-ink-soft">No comments yet. Start the discussion.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-line border-b border-line">
          {loaded.comments.map((c) => (
            <li key={c.id} className="flex flex-col gap-1.5 py-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="font-semibold text-ink">{c.name}</span>
                <span aria-hidden className="text-ink-soft">
                  ·
                </span>
                <time dateTime={c.createdAt} title={c.createdAt} className="text-ink-soft">
                  {now ? relativeTime(c.createdAt, now) : ""}
                </time>
                {c.held && <span className="rounded-full border border-line bg-panel-2 px-2 py-0.5 text-[11px] font-semibold text-amber-ink">Waiting for review</span>}
                <span className="ml-auto flex gap-2">
                  {loaded.owner && !c.held && (
                    <button type="button" onClick={() => act(c, "hide")} disabled={busyId === c.id} className={SMALL_BTN}>
                      Hide
                    </button>
                  )}
                  {c.mine && (
                    <button type="button" onClick={() => act(c, "delete")} disabled={busyId === c.id} className={SMALL_BTN}>
                      Delete
                    </button>
                  )}
                </span>
              </div>
              <CommentBody body={c.body} />
              {rowError?.id === c.id && (
                <p role="alert" className="text-xs text-danger">
                  {rowError.text}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      {!loaded.signedIn ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-line bg-panel p-4">
          <p className="text-sm text-ink-soft">{NOTE}</p>
          <Link href={loginHref(slug)} className="inline-flex min-h-10 items-center rounded-lg border border-btn bg-panel-2 px-4 py-2 text-sm font-semibold text-ink hover:bg-accent/10">
            Log in to comment
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-line bg-panel p-4">
          {loaded.needsName && (
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
              Your name (shown with your comment)
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={DISPLAY_NAME_MAX}
                autoComplete="name"
                className="rounded-lg border border-line bg-bg px-3 py-2 text-base font-normal text-ink outline-none focus:border-accent sm:text-sm"
              />
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
            <span className="sr-only">Your comment</span>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={COMMENT_MAX}
              rows={4}
              placeholder="Add to the discussion"
              className="min-h-28 resize-y rounded-lg border border-line bg-bg px-3 py-2 text-base font-normal leading-relaxed text-ink outline-none placeholder:text-ink-soft focus:border-accent sm:text-sm"
            />
          </label>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="max-w-md text-xs text-ink-soft">{NOTE}</p>
            <div className="ml-auto flex items-center gap-3">
              <span className={`font-mono text-xs ${length >= COMMENT_MAX ? "text-danger" : "text-ink-soft"}`}>
                {length}/{COMMENT_MAX}
              </span>
              <button
                type="submit"
                disabled={posting || !body.trim()}
                className="rounded-lg border border-btn bg-accent px-5 py-2 text-sm font-semibold text-bg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {posting ? "Posting…" : "Post"}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {expired && (
            <p role="alert" className="flex flex-wrap items-center gap-3 text-sm text-ink-soft">
              You were logged out, so it was not posted.
              <Link href={loginHref(slug)} className="inline-flex min-h-10 items-center rounded-lg border border-btn bg-panel-2 px-4 py-2 text-sm font-semibold text-ink hover:bg-accent/10">
                Log in to post your comment
              </Link>
            </p>
          )}
        </form>
      )}
    </div>
  );
}
