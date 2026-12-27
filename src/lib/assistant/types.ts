// Shapes shared by the server and the panel (no server imports).
import type { SavedBasket } from "../baskets/store";

/** A table drawn by our own code from a lookup's rows; the model only picks which one to show. */
export type AskTable = {
  title: string;
  /** Column heads, the first being the name column. */
  columns: string[];
  rows: { name: string; href: string | null; cells: string[] }[];
  /** "21 Dec 2026", or null where the rows carry their own dates. */
  asOf: string | null;
  note: string | null;
};
export type AskLink = { title: string; href: string };
export type AskReply = {
  answer: string;
  /** true: written by the AI and passed the checks. false: our own page text. */
  ai: boolean;
  table: AskTable | null;
  links: AskLink[];
  followups: string[];
  /** Why this is page text rather than an AI answer, in words for the reader. */
  note: string | null;
};
/** An earlier exchange in the open conversation, as the panel sends it back. */
export type AskTurn = { q: string; answer: string; table: AskTable | null };
/** One line of the streamed answer. */
export type AskEvent = { step: string } | { reply: AskReply; left: number } | { error: string };

export type ReadyQuestion = { id: string; q: string; a: string };
export type ReadyContext = { key: string; title: string; asOf: string | null; questions: ReadyQuestion[] };
export type AskStatus = { signedIn: boolean; ai: boolean };

/** A stock on the reader's watchlist, with its price and the time it was saved (no price: not recorded yet). */
export type Saved = { ticker: string; name: string; priceAtAdd?: number | null; addedAt?: string };
export type OwnBasket = Pick<SavedBasket, "id" | "name" | "weighting" | "weights"> & { items: Pick<SavedBasket["items"][number], "ticker" | "priceAtAdd" | "addedAt">[] };
/** What a signed-in reader has saved, newest first, each read only when a lookup asks for it; null when it can't be read. */
export type Own = { watchlist: () => Promise<Saved[] | null>; baskets: () => Promise<OwnBasket[] | null> };

/** The longest table an answer shows: a whole watchlist, up to this many. */
export const MAX_TABLE_ROWS = 30;
export const MAX_QUESTION_CHARS = 300;
export const DAILY_LIMIT = 20;
/** Across every reader. Sized when the model was Haiku 5.5 ($100 of API credits a month); Opus 5.5 costs 40 times as much a token, so this no longer bounds the month to that sum. */
export const SITE_DAILY_LIMIT = 1_000;
/** Exchanges sent back with a follow-up, newest kept. */
export const MAX_TURNS = 4;
