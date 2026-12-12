"use client";

import { useState } from "react";
import Link from "next/link";
import { CommentBody } from "@/components/blog/CommentBody";
import { relativeTime } from "@/lib/blog/format";

type Row = { id: string; postSlug: string; postTitle: string; name: string; body: string; createdAt: string; status: string };
type Action = "approve" | "reject" | "hide";

const BTN = "tap-y rounded-md border border-btn px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-accent/10 hover:text-ink disabled:opacity-50";
const SESSION_ERROR = "Couldn't update — your session may have ended. Reload and try again.";

export function ModerationList({ held: initialHeld, recent: initialRecent }: { held: Row[]; recent: Row[] }) {
  const [held, setHeld] = useState(initialHeld);
  const [recent, setRecent] = useState(initialRecent);
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Fixed at load: times are relative to when the page opened.
  const [now] = useState(() => new Date());

  const act = async (row: Row, action: Action) => {
    if (busy) return;
    setBusy(row.id);
    setErrors((e) => ({ ...e, [row.id]: "" }));
    try {
      const res = await fetch("/api/blog/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, action }),
      });
      // 200 or 410 (comment gone) change the list. 404 means "not an owner / signed out", so the row stays.
      if (res.status === 200 || res.status === 410) {
        setHeld((l) => l.filter((r) => r.id !== row.id));
        if (action === "approve" && res.status === 200) setRecent((l) => [{ ...row, status: "live" }, ...l]);
        else setRecent((l) => l.filter((r) => r.id !== row.id));
      } else {
        setErrors((e) => ({ ...e, [row.id]: res.status === 404 ? SESSION_ERROR : "Couldn't update. Try again." }));
      }
    } catch {
      setErrors((e) => ({ ...e, [row.id]: "Couldn't update. Try again." }));
    } finally {
      setBusy(null);
    }
  };

  const item = (r: Row, actions: [Action, string][]) => (
    <li key={r.id} className="flex flex-col gap-2 py-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <Link href={`/blog/${r.postSlug}`} className="font-semibold text-accent hover:underline">
          {r.postTitle}
        </Link>
        <span aria-hidden className="text-ink-soft">
          ·
        </span>
        <span className="font-semibold text-ink">{r.name}</span>
        <span aria-hidden className="text-ink-soft">
          ·
        </span>
        <time dateTime={r.createdAt} className="text-ink-soft">
          {relativeTime(r.createdAt, now)}
        </time>
      </div>
      <CommentBody body={r.body} />
      <div className="flex gap-2">
        {actions.map(([a, label]) => (
          <button key={a} type="button" onClick={() => act(r, a)} disabled={busy === r.id} className={BTN}>
            {label}
          </button>
        ))}
      </div>
      {errors[r.id] && (
        <p role="alert" className="text-xs text-danger">
          {errors[r.id]}
        </p>
      )}
    </li>
  );

  return (
    <>
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-lg font-bold text-ink">Waiting for review ({held.length})</h2>
        {held.length === 0 ? (
          <p className="text-sm text-ink-soft">Nothing is waiting.</p>
        ) : (
          <ol className="flex flex-col divide-y divide-line border-y border-line">{held.map((r) => item(r, [["approve", "Approve"], ["reject", "Reject"]]))}</ol>
        )}
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-lg font-bold text-ink">Live, last 7 days ({recent.length})</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-ink-soft">No live comments in the last 7 days.</p>
        ) : (
          <ol className="flex flex-col divide-y divide-line border-y border-line">{recent.map((r) => item(r, [["hide", "Hide"]]))}</ol>
        )}
      </section>
    </>
  );
}
