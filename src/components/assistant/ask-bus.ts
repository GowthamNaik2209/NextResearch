"use client";

// How the search box and the stock pop-up open the answer panel, wherever each is on the page.
const EVENT = "nr:ask";
type Ask = { question: string; /** The page key to answer about ("company:hal") when it isn't the page under the panel. */ about: string | null };

export function askAssistant(question: string) {
  window.dispatchEvent(new CustomEvent<Ask>(EVENT, { detail: { question, about: null } }));
}
/** Opens the panel on one company, over the pop-up that asked. */
export function openAssistantOn(about: string) {
  window.dispatchEvent(new CustomEvent<Ask>(EVENT, { detail: { question: "", about } }));
}
const DONE = "nr:ask-pop-up-gone";
/** The pop-up under the panel has closed: the panel goes back to being about the page. */
export const popUpGone = () => void window.dispatchEvent(new Event(DONE));
export function onPopUpGone(f: () => void): () => void {
  window.addEventListener(DONE, f);
  return () => window.removeEventListener(DONE, f);
}
export function onAsk(f: (ask: Ask) => void): () => void {
  const on = (e: Event) => f((e as CustomEvent<Ask>).detail);
  window.addEventListener(EVENT, on);
  return () => window.removeEventListener(EVENT, on);
}

// A question typed while signed out, kept in this browser until the reader is signed in (the confirmation
// email may open a new tab), and forgotten after an hour.
const KEY = "nr-ask-pending";
const KEEP_MS = 60 * 60_000;
export function keepQuestion(question: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ question, at: Date.now() }));
  } catch {}
}
export function keptQuestion(): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as { question?: unknown; at?: unknown } | null;
    if (v && typeof v.question === "string" && typeof v.at === "number" && Date.now() - v.at < KEEP_MS) return v.question;
    localStorage.removeItem(KEY);
  } catch {}
  return null;
}
export function dropKeptQuestion() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
