// The signed-in reader's own watchlist, for questions about "my watchlist". The id comes from the session
// (api/assistant/ask), never from the browser's request or the model.
import { prisma } from "../prisma";
import type { ReadSaved } from "./lookups";

/** Reads the list the first time a lookup asks for it, and once per question; null when it can't be read. */
export function savedReader(userId: string): ReadSaved {
  let list: ReturnType<ReadSaved> | null = null;
  return () =>
    (list ??= prisma.watchlist
      .findMany({ where: { userId }, select: { company: { select: { ticker: true, name: true } } }, orderBy: { addedAt: "desc" } })
      .then((rows) => rows.map((r) => r.company))
      .catch((e) => {
        console.error("[ask] watchlist read failed", e instanceof Error ? e.message : e);
        return null;
      }));
}
