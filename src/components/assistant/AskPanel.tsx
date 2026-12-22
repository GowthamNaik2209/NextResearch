"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SignupLink } from "@/components/SignupLink";
import { track } from "@/lib/analytics";
import { useSession } from "@/lib/auth-session";
import { MAX_QUESTION_CHARS, MAX_TURNS, type AskEvent, type AskReply, type AskStatus, type AskTable, type AskTurn, type ReadyContext } from "@/lib/assistant/types";
import { dropKeptQuestion, keepQuestion, keptQuestion } from "./ask-bus";
import { SparkIcon } from "./SparkIcon";

// The answer panel: the page's ready-made questions (our own text, open to everyone), then typed questions
// answered by the AI for signed-in readers. A side panel from tablet width up, the whole screen on phones.
// The conversation lives here only: it goes when the tab does.

type Turn = { id: number; q: string; /** The page it was asked about. */ page: string; step: string | null; reply: AskReply | null; error?: string; signIn?: boolean };
const PHONE = "(max-width: 767px)";
const TROUBLE = "Couldn't reach NextResearch. Check your connection and try again.";

export function AskPanel({ open, over, pageKey, sent, onTaken, pinned, onUse, onClose }: { open: boolean; /** Above a stock pop-up, which keeps the keyboard to itself unless told otherwise. */ over: boolean; pageKey: string; sent: { q: string } | null; onTaken: () => void; pinned: boolean; onUse: () => void; onClose: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [ready, setReady] = useState<{ page: string; ctx: ReadyContext } | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const nextId = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // An answer can hold the reader's own watchlist or baskets: it goes when they log out or someone else logs in.
  const session = useSession();
  const reader = session.status === "in" ? session.user.id : session.status === "out" && !session.unread ? null : undefined;
  const [talkOf, setTalkOf] = useState<string | null>(null);
  if (reader !== undefined && reader !== talkOf) {
    setTalkOf(reader);
    // Signing up or in with a question waiting keeps the conversation.
    if (talkOf) {
      setTurns([]);
      setDraft("");
      setLeft(null);
    }
  }
  const busy = turns.some((t) => !t.reply && !t.error && !t.signIn);

  // The questions for the page the reader is on, again when they move to another with the panel open.
  useEffect(() => {
    if (!open || ready?.page === pageKey) return;
    let gone = false;
    fetch(`/api/assistant?page=${encodeURIComponent(pageKey)}`)
      .then((r) => (r.ok ? (r.json() as Promise<ReadyContext>) : Promise.reject()))
      .then((ctx) => !gone && setReady({ page: pageKey, ctx }))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [open, pageKey, ready]);

  // The newest exchange from its question down, not the end of a long answer.
  useEffect(() => {
    const last = log.current?.querySelector<HTMLElement>("[data-turn]:last-of-type");
    if (open && last && log.current) log.current.scrollTo({ top: Math.max(0, last.offsetTop - 12), behavior: "smooth" });
  }, [turns, open]);

  // Escape closes. On phones the panel is the whole screen: the page behind stays still, and the panel
  // shrinks with the keyboard so the question box is never under it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onClose();
    };
    document.addEventListener("keydown", onKey);
    const phone = window.matchMedia(PHONE).matches;
    const html = document.documentElement;
    const view = window.visualViewport;
    const el = box.current;
    const fit = () => {
      if (!el || !view) return;
      el.style.height = `${view.height}px`;
      el.style.top = `${view.offsetTop}px`;
    };
    if (phone) {
      html.style.overflow = "hidden";
      fit();
      view?.addEventListener("resize", fit);
      view?.addEventListener("scroll", fit);
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      if (!phone) return;
      html.style.overflow = "";
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      if (el) el.style.height = el.style.top = "";
    };
  }, [open, onClose]);

  // Over a pop-up: Tab stays in the panel and Escape closes the panel alone. Heard first (capture), as the
  // pop-up underneath listens for both.
  useEffect(() => {
    if (!open || !over) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "Tab") return;
      e.stopImmediatePropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        return onClose();
      }
      const items = [...(box.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,[tabindex="0"]') ?? [])].filter((el) => el.getClientRects().length > 0);
      if (!items.length) return;
      const at = items.indexOf(document.activeElement as HTMLElement);
      const edge = e.shiftKey ? 0 : items.length - 1;
      if (at === -1 || at === edge) {
        e.preventDefault();
        items[e.shiftKey ? items.length - 1 : 0].focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, over, onClose]);

  // Opened on purpose: the keyboard goes to the question box (on phones only when tapped, or the
  // keyboard would cover the answer).
  useEffect(() => {
    if (open && pinned && !window.matchMedia(PHONE).matches) input.current?.focus({ preventScroll: true });
  }, [open, pinned, over]);

  const change = (id: number, patch: Partial<Turn>) => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const ask = async (text: string, kind: "typed" | "followup") => {
    const q = text.replace(/\s+/g, " ").trim().slice(0, MAX_QUESTION_CHARS);
    if (q.length < 3) return;
    // One at a time: a question sent from the search box meanwhile waits in the panel's own box.
    if (busy) return setDraft(q);
    onUse();
    setDraft("");
    track("ask_question", { kind, page: pageKey });
    const id = nextId.current++;
    const before: AskTurn[] = turns.flatMap((t) => (t.reply?.answer ? [{ q: t.q, answer: t.reply.answer, table: t.reply.table }] : [])).slice(-MAX_TURNS);
    // A question that was waiting for an account is being asked now, or replaced.
    setTurns((ts) => [...ts.filter((t) => !t.signIn), { id, q, page: pageKey, step: "Thinking", reply: null }]);
    try {
      const r = await fetch("/api/assistant/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: q, page: pageKey, turns: before }) });
      if (r.status === 401) {
        keepQuestion(q);
        return change(id, { signIn: true });
      }
      if (keptQuestion() === q) dropKeptQuestion();
      if (!r.ok || !r.body) {
        const e = (await r.json().catch(() => null)) as { error?: string } | null;
        return change(id, { error: e?.error ?? TROUBLE });
      }
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = "";
      let done = false;
      for (;;) {
        const { value, done: end } = await reader.read();
        rest += value ?? "";
        const lines = rest.split("\n");
        rest = lines.pop() ?? "";
        for (const l of lines.filter(Boolean)) {
          const e = JSON.parse(l) as AskEvent;
          if ("step" in e) change(id, { step: e.step });
          else if ("reply" in e) {
            done = true;
            setLeft(e.left);
            change(id, { reply: e.reply });
          } else {
            done = true;
            change(id, { error: e.error });
          }
        }
        if (end) break;
      }
      if (!done) change(id, { error: "The answer was cut off. Ask it again." });
    } catch {
      change(id, { error: TROUBLE });
    }
  };

  const askReady = (x: ReadyContext["questions"][number]) => {
    onUse();
    track("ask_question", { kind: "ready", page: pageKey });
    setTurns((ts) => [...ts, { id: nextId.current++, q: x.q, page: pageKey, step: null, reply: { answer: x.a, ai: false, table: null, links: [], followups: [], note: null } }]);
  };

  // A question sent from the search box, asked once.
  const handled = useRef<{ q: string } | null>(null);
  useEffect(() => {
    if (!sent || sent === handled.current) return;
    handled.current = sent;
    onTaken();
    void ask(sent.q, "typed");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per question sent, not per render
  }, [sent]);

  const [status, setStatus] = useState<AskStatus | null>(null);
  useEffect(() => {
    if (!open) return;
    let gone = false;
    fetch("/api/assistant/ask", { cache: "no-store" })
      .then((r) => r.json() as Promise<AskStatus>)
      .then((s) => !gone && setStatus(s))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [open]);

  const ctx = ready?.ctx ?? null;
  const asked = new Set(turns.map((t) => t.q));
  const waiting = ctx?.questions.filter((x) => !asked.has(x.q)) ?? [];
  const here = `${pathname}${params.size ? `?${params}` : ""}`;
  const last = turns.at(-1);
  // Follow-ups belong to the page they came from; on another one its own questions show instead.
  const next = last?.page === pageKey ? (last.reply?.followups ?? []) : [];
  // A link on a phone leads away from the full-screen panel; beside the page it can stay open.
  const follow = () => {
    if (window.matchMedia(PHONE).matches) onClose();
  };

  return (
    <div
      ref={box}
      role="dialog"
      aria-modal={over || undefined}
      aria-label="NextResearch Intel Beta"
      hidden={!open}
      className={(over ? "z-[210]" : "z-[85]") + " fixed inset-x-0 top-0 flex h-dvh flex-col bg-bg md:left-auto md:right-0 md:w-[420px] md:border-l md:border-line md:shadow-2xl [&[hidden]]:hidden"}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <SparkIcon size={18} className="flex-none text-accent" />
            NextResearch Intel Beta
          </h2>
          {ctx && <p className="truncate text-xs text-ink-soft">{ctx.key === "platform" ? "Any covered company, industry or IPO" : over ? `About ${ctx.title}` : `You're on ${ctx.title}`}</p>}
        </div>
        <button type="button" onClick={onClose} className="tap-target flex-none rounded-full border border-btn px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent/10">
          Close
        </button>
      </div>

      <div ref={log} className="relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-4">
        {turns.map((t) => (
          <section key={t.id} data-turn aria-label={t.q} className="flex flex-col gap-2.5">
            <p className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-accent/15 px-3 py-2 text-sm font-medium text-ink [overflow-wrap:anywhere]">{t.q}</p>
            <div aria-live="polite" className="flex flex-col gap-2.5">
              {t.reply ? (
                <Reply reply={t.reply} onLink={follow} />
              ) : t.signIn ? (
                <Note>
                  <p>A free account lets you ask your own questions. This one is kept and asked once you&rsquo;re in.</p>
                  <p className="mt-2.5 flex flex-wrap gap-2">
                    <SignupLink from="ask" href={`/signup?next=${encodeURIComponent(here)}`} className="rounded-lg border border-btn px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent/10">
                      Sign up free
                    </SignupLink>
                    <Link href={`/login?next=${encodeURIComponent(here)}`} className="rounded-lg border border-btn px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent/10">
                      Log in
                    </Link>
                  </p>
                </Note>
              ) : t.error ? (
                <Note>{t.error}</Note>
              ) : (
                <p className="flex items-center gap-2 text-sm text-ink-soft">
                  <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
                  {t.step}&hellip;
                </p>
              )}
            </div>
          </section>
        ))}
        {!busy && next.length > 0 && <Chips label="Ask next" items={next.map((q) => ({ key: q, q, onClick: () => void ask(q, "followup") }))} />}
        {!busy && waiting.length > 0 && !next.length && (
          <Chips label={ctx!.key === "platform" ? "Try one of these" : `About ${ctx!.title}`} items={waiting.map((x) => ({ key: x.id, q: x.q, onClick: () => askReady(x) }))} />
        )}
      </div>

      <div className="border-t border-line px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void ask(draft, "typed");
          }}
          className="flex items-center gap-2"
        >
          {/* 16px on phones so iOS Safari does not zoom the page on focus. */}
          <input
            ref={input}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              onUse();
            }}
            maxLength={MAX_QUESTION_CHARS}
            enterKeyHint="send"
            autoComplete="off"
            placeholder={turns.length ? "Ask a follow-up" : "Ask your own question"}
            aria-label="Your question"
            className="min-w-0 flex-1 rounded-xl border border-line bg-panel px-3 py-2.5 text-base text-ink outline-none placeholder:text-ink-soft focus:border-accent sm:text-sm"
          />
          <button type="submit" disabled={busy || draft.trim().length < 3} className="rounded-xl border border-btn px-4 py-2.5 text-sm font-semibold text-ink hover:bg-accent/10 disabled:opacity-50">
            Ask
          </button>
        </form>
        <p className="mt-2 text-[11px] leading-snug text-ink-soft">
          In testing: answers can be wrong or missing. AI-written from NextResearch data. Not investment advice. What you type, and your saved stocks or baskets once you ask about them, go to Anthropic, whose AI writes the answers.
          {left != null && left <= 5 && ` ${left} left today.`}
          {status && !status.signedIn && " A free account is needed to type your own."}
        </p>
      </div>
    </div>
  );
}

const Note = ({ children }: { children: ReactNode }) => <div className="rounded-xl border border-line bg-panel px-3 py-2.5 text-sm leading-relaxed text-ink">{children}</div>;

function Reply({ reply, onLink }: { reply: AskReply; onLink: () => void }) {
  return (
    <>
      {reply.note && <Note>{reply.note}</Note>}
      {reply.answer && <p className="text-sm leading-relaxed text-ink [overflow-wrap:anywhere]">{reply.answer}</p>}
      {reply.table && <Rows table={reply.table} onLink={onLink} />}
      {reply.links.length > 0 && (
        <p className="flex flex-wrap gap-2">
          {reply.links.map((l) => (
            <Link key={l.href} href={l.href} onClick={onLink} className="rounded-full border border-btn px-3 py-1 text-xs font-semibold text-ink hover:bg-accent/10">
              {l.title}
            </Link>
          ))}
        </p>
      )}
    </>
  );
}

/** The figures under an answer, drawn from the lookup's own rows. Names stay in view when the columns scroll. */
function Rows({ table: t, onLink }: { table: AskTable; onLink: () => void }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-panel">
      <figcaption className="px-3 pt-2.5 pb-1.5 text-xs font-semibold text-ink">{t.title}</figcaption>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={t.title}>
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="text-[11px] text-ink-soft">
              {t.columns.map((c, i) => (
                <th key={c} scope="col" className={i ? "min-w-[4.5rem] px-2.5 py-1.5 text-right align-bottom font-medium last:pr-3" : "sticky left-0 bg-panel px-3 py-1.5 align-bottom font-medium"}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r) => (
              <tr key={r.name} className="border-t border-line">
                <th scope="row" className="sticky left-0 max-w-[11rem] bg-panel px-3 py-2 font-medium text-ink">
                  {r.href ? (
                    <Link href={r.href} onClick={onLink} className="hover:text-accent hover:underline">
                      {r.name}
                    </Link>
                  ) : (
                    r.name
                  )}
                </th>
                {r.cells.map((c, i) => (
                  <td key={i} className="whitespace-nowrap px-2.5 py-2 text-right font-mono text-ink last:pr-3">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(t.asOf || t.note) && <p className="border-t border-line px-3 py-1.5 text-[11px] text-ink-soft">{[t.asOf && `As of ${t.asOf}.`, t.note].filter(Boolean).join(" ")}</p>}
    </figure>
  );
}

function Chips({ label, items }: { label: string; items: { key: string; q: string; onClick: () => void }[] }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-ink-soft">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((x) => (
          <button key={x.key} type="button" onClick={x.onClick} className="rounded-2xl border border-btn px-3 py-1.5 text-left text-[13px] font-medium text-ink hover:bg-accent/10">
            {x.q}
          </button>
        ))}
      </div>
    </div>
  );
}
