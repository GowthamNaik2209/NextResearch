// What each pick of a mix turned out to be, as the two tools' answers carry it, and the line shown under
// the picks for one that opened only in part, or not at all. Client-safe.
import type { ResolvedPick } from "./resolve";

/** problem: why none of it could be used. dropped: its stocks that are no longer covered. */
export type MixPick = { id: string; name: string; count: number; dropped: string[]; problem?: ResolvedPick["problem"] };

export const toMixPick = ({ id, name, tickers, dropped, problem }: ResolvedPick): MixPick => ({ id, name, count: tickers.length, dropped, ...(problem ? { problem } : {}) });

export function pickNote(p: MixPick): string | null {
  if (p.problem === "signin") return p.id === "watchlist" ? "Sign in to add your watchlist." : "A basket in this link opens only for its owner. Sign in if it is yours.";
  if (p.problem === "broad") return `${p.name} is too big to test, so it was left out.`;
  if (p.problem === "gone") return p.id.startsWith("basket:") ? "A basket in this link is no longer there, or isn’t shared with you." : `${p.name} isn’t covered, so it was left out.`;
  if (p.problem === "empty") return `${p.name} has no covered companies in it.`;
  return p.dropped.length ? `Left out of ${p.name}, no longer covered: ${p.dropped.join(", ")}.` : null;
}

/** Every line to show for a mix, each once. */
export const pickNotes = (picks: MixPick[]) => [...new Set(picks.flatMap((p) => pickNote(p) ?? []))];
