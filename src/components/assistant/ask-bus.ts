"use client";

// How the search box hands a question to the answer panel, wherever each is on the page.
const EVENT = "nr:ask";

export function askAssistant(question: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: question }));
}
export function onAsk(f: (question: string) => void): () => void {
  const on = (e: Event) => f(String((e as CustomEvent<string>).detail ?? ""));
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
