"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SignupLink } from "@/components/SignupLink";
import { track } from "@/lib/analytics";
import { useSession } from "@/lib/auth-session";
import { MAX_QUESTION_CHARS, MAX_TURNS, type AskEvent, type AskReply, type AskTable, type AskTurn, type ReadyContext } from "@/lib/assistant/types";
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
      className={(over ? "z-[210]" : "z-[85]") + " fixed inset-x-0 top-0 flex h-dvh flex-col bg-bg md:left-auto md:right-0 md:w-[420px] md:border-l md:border-ink [&[hidden]]:hidden"}
    >
      <div className="flex items-center justify-between gap-3 border-b border-ink px-4 py-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-ink">
            <SparkIcon size={16} className="flex-none text-accent" />
            NextResearch Intel Beta
          </h2>
          {ctx && <p className="truncate text-[13px] text-ink-soft">{ctx.key === "platform" ? "Any covered company, industry or IPO" : over ? `About ${ctx.title}` : `You're on ${ctx.title}`}</p>}
        </div>
        <button type="button" onClick={onClose} className="btn btn-sm flex-none">
          Close
        </button>
      </div>

      <div ref={log} className="relative flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 py-4">
        {turns.map((t) => (
          <section key={t.id} data-turn aria-label={t.q} className="flex flex-col gap-2.5">
            {/* The question, as a heading line with a gold rule down its left; the answer follows as plain text. */}
            <p className="border-l-2 border-gold pl-3 text-[15px] font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{t.q}</p>
            <div aria-live="polite" className="flex flex-col gap-2.5">
              {t.reply ? (
                <Reply reply={t.reply} onLink={follow} />
              ) : t.signIn ? (
                <Note>
                  <p>A free account lets you ask your own questions. This one is kept and asked once you&rsquo;re in.</p>
                  <p className="mt-2.5 flex flex-wrap gap-2">
                    <SignupLink from="ask" href={`/signup?next=${encodeURIComponent(here)}`} className="btn btn-solid btn-sm">
                      Sign up free
                    </SignupLink>
                    <Link href={`/login?next=${encodeURIComponent(here)}`} className="btn btn-sm">
                      Log in
                    </Link>
                  </p>
                </Note>
              ) : t.error ? (
                <Note>{t.error}</Note>
              ) : (
                <p className="flex items-center gap-2 text-sm text-ink-soft">
                  <span aria-hidden className="h-2 w-2 animate-pulse bg-gold motion-reduce:animate-none" />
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
            className="h-11 min-w-0 flex-1 rounded-sm border border-line bg-bg px-3 text-base text-ink outline-none placeholder:text-ink-soft focus:border-accent sm:text-[15px]"
          />
          <button type="submit" disabled={busy || draft.trim().length < 3} className="btn btn-solid h-11">
            Ask
          </button>
        </form>
        <p className="mt-2 text-[13px] leading-snug text-ink-soft">
          Beta Stage, written from NextResearch Data, not investment advice.
          {left != null && left <= 5 && ` ${left} left today.`}
        </p>
      </div>
    </div>
  );
}

const Note = ({ children }: { children: ReactNode }) => <div className="border border-line bg-panel px-3 py-2.5 text-sm leading-relaxed text-ink">{children}</div>;

function Reply({ reply, onLink }: { reply: AskReply; onLink: () => void }) {
  return (
    <>
      {reply.note && <Note>{reply.note}</Note>}
      {reply.answer && <p className="text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]">{reply.answer}</p>}
      {reply.table && <Rows table={reply.table} onLink={onLink} />}
      {reply.links.length > 0 && (
        <p className="flex flex-wrap gap-2">
          {reply.links.map((l) => (
            <Link key={l.href} href={l.href} onClick={onLink} className="btn btn-sm">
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
    <figure className="border-t border-ink pt-2">
      <figcaption className="pb-1 text-[13px] font-semibold text-ink">{t.title}</figcaption>
      <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={t.title}>
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-ink text-ink-soft">
              {t.columns.map((c, i) => (
                <th key={c} scope="col" className={i ? "min-w-[4.5rem] py-1.5 pl-3 text-right align-bottom font-semibold" : "sticky left-0 bg-bg py-1.5 pr-2 align-bottom font-semibold"}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r) => (
              <tr key={r.name} className="border-b border-line">
                <th scope="row" className="sticky left-0 max-w-[11rem] bg-bg py-2 pr-2 font-medium text-ink">
                  {r.href ? (
                    <Link href={r.href} onClick={onLink} className="underline decoration-line decoration-1 underline-offset-4 hover:text-accent hover:decoration-accent">
                      {r.name}
                    </Link>
                  ) : (
                    r.name
                  )}
                </th>
                {r.cells.map((c, i) => (
                  <td key={i} className="num whitespace-nowrap py-2 pl-3 text-right text-ink">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(t.asOf || t.note) && <p className="pt-1.5 text-[13px] text-ink-soft">{[t.asOf && `As of ${t.asOf}.`, t.note].filter(Boolean).join(" ")}</p>}
    </figure>
  );
}

// Ready-made and follow-up questions: a ruled list of outlined buttons, one question a row.
function Chips({ label, items }: { label: string; items: { key: string; q: string; onClick: () => void }[] }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-semibold text-ink-soft">{label}</p>
      <div className="flex flex-col items-start gap-2">
        {items.map((x) => (
          <button key={x.key} type="button" onClick={x.onClick} className="btn btn-sm h-auto justify-start py-2 text-left leading-snug">
            {x.q}
          </button>
        ))}
      </div>
    </div>
  );
}
