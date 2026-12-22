// Shapes shared by the server and the panel (no server imports).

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

/** A stock on the reader's watchlist. */
export type Saved = { ticker: string; name: string };

/** The longest table an answer shows: a whole watchlist, up to this many. */
export const MAX_TABLE_ROWS = 30;
export const MAX_QUESTION_CHARS = 300;
export const DAILY_LIMIT = 20;
/** Across every reader. At Haiku's cost a question this keeps a month inside the $100 of API credits. */
export const SITE_DAILY_LIMIT = 1_000;
/** Exchanges sent back with a follow-up, newest kept. */
export const MAX_TURNS = 4;
