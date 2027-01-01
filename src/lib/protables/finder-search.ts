// The Pro tables page's search, kept apart from finder.ts so the browser doesn't load the sector content.
import { fits } from "@/lib/mix/search";

export type FinderItem = { slug: string; name: string; count: number; /** Other words people use for it. */ also?: string };
export type FinderGroup = { label: string; items: FinderItem[] };

/** Where an industry's Pro table opens: the industry page with the table over it. Closing it there goes back to the page the reader came from. */
export const proTableHref = (slug: string) => `/sector/${slug}?view=pro&sector=${slug}`;

/** Where an industry's pools open, the same way. */
export const poolsHref = (slug: string) => `/sector/${slug}?view=pools&sector=${slug}`;

/** The groups with only the entries that match the search, words in any order; groups left empty are dropped. */
export function filterGroups(groups: FinderGroup[], q: string): FinderGroup[] {
  if (!q.trim()) return groups;
  const fit = fits(q);
  return groups.map((g) => ({ ...g, items: g.items.filter(fit) })).filter((g) => g.items.length > 0);
}
