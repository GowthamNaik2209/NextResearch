// Reading what the panel sends with a typed question. Everything here comes from a browser, so each part is
// checked and cut to size before it reaches the model.
import { MAX_QUESTION_CHARS, MAX_TABLE_ROWS, MAX_TURNS, type AskTable, type AskTurn } from "./types";

const str = (v: unknown, max: number): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

function table(v: unknown): AskTable | null {
  const t = v as Partial<AskTable> | null;
  if (!t || !Array.isArray(t.columns) || !Array.isArray(t.rows)) return null;
  const columns = t.columns.slice(0, 7).map((c) => str(c, 40));
  const rows = t.rows.slice(0, MAX_TABLE_ROWS).flatMap((r) => {
    const name = str(r?.name, 80);
    return name && Array.isArray(r.cells) ? [{ name, href: /^\/(?:(?:company|sector)\/[a-z0-9-]+|baskets\/[A-Za-z0-9_-]+)$/.test(str(r.href, 80)) ? str(r.href, 80) : null, cells: r.cells.slice(0, columns.length - 1).map((c) => str(c, 40)) }] : [];
  });
  return rows.length ? { title: str(t.title, 120), columns, rows, asOf: str(t.asOf, 20) || null, note: str(t.note, 300) || null } : null;
}

export type AskRequest = { question: string; page: string; turns: AskTurn[] };

/** The question, page and earlier turns, or what is wrong with them. */
export function readAskBody(raw: unknown): AskRequest | { error: string } {
  const b = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const question = typeof b.question === "string" ? b.question.replace(/\s+/g, " ").trim() : "";
  if (question.length < 3) return { error: "Type a question first." };
  if (question.length > MAX_QUESTION_CHARS) return { error: `Keep the question under ${MAX_QUESTION_CHARS} characters.` };
  const page = typeof b.page === "string" && /^[a-z]+(:[a-z0-9-]{1,80})?$/.test(b.page) ? b.page : "platform";
  const turns = (Array.isArray(b.turns) ? b.turns : []).slice(-MAX_TURNS).flatMap((t): AskTurn[] => {
    const q = str(t?.q, MAX_QUESTION_CHARS);
    return q ? [{ q, answer: str(t.answer, 1_200), table: table(t.table) }] : [];
  });
  return { question, page, turns };
}
