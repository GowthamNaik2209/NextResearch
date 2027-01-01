// The Pro tables page's search, kept apart from finder.ts so the browser doesn't load the sector content.
export type FinderItem = { slug: string; name: string; count: number; /** Other words people use for it. */ also?: string };
export type FinderGroup = { label: string; items: FinderItem[] };

/** Where an industry's Pro table opens: the industry page with the table over it. Closing it there goes back to the page the reader came from. */
export const proTableHref = (slug: string) => `/sector/${slug}?view=pro&sector=${slug}`;

const wordsOf = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Whether every word typed starts a word of the entry ("ai" finds "AI", not "Railways"), or sits in its name written as one word ("nifty50"). */
function matches(item: FinderItem, typed: string[]): boolean {
  const words = wordsOf(`${item.name} ${item.also ?? ""}`);
  const joined = wordsOf(item.name).join("");
  return typed.every((t) => words.some((w) => w.startsWith(t) || (t.length > 3 && t === `${w}s`)) || (t.length > 3 && joined.includes(t)));
}

/** The groups with only the entries that match the search, words in any order; groups left empty are dropped. */
export function filterGroups(groups: FinderGroup[], q: string): FinderGroup[] {
  if (!q.trim()) return groups;
  const typed = wordsOf(q);
  if (!typed.length) return [];
  return groups.map((g) => ({ ...g, items: g.items.filter((i) => matches(i, typed)) })).filter((g) => g.items.length > 0);
}
