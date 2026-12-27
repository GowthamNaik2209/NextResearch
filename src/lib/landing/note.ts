// The landing page's featured note: the blog's newest post, in its own words. Nothing here is written
// for the home page: the label, headline, date and text all come from the post, so the block changes
// when a post is published. Pure (tested in note.test.ts).
import { fmtDay } from "@/lib/format";
import { istIsoDate } from "@/lib/ist";
import type { BlogPost } from "@/lib/blog/types";

export type FeaturedNote = {
  /** "This week's note" while the post is at most a week old, "Latest note" after that. */
  label: string;
  /** The post's own kicker ("Atlas · Vol 1, Issue 4"), when it has one. */
  kicker: string | null;
  title: string;
  /** "21 Dec 2026", then what the post itself states: its length and the date of its figures. */
  meta: string[];
  /** The opening lines, in order. At most one is `marked`: the sentence that says what the post gives the reader. */
  lines: { text: string; marked?: boolean }[];
  href: string;
};

const DAY_MS = 86_400_000;
/** A post's sentences. A full stop inside a number ("25.47 billion") does not end one. */
export const sentences = (text: string): string[] => text.split(/(?<=[.!?])\s+(?=[A-Z₹“"])/).filter(Boolean);

/**
 * `length` is the post's own length line ("24 pages", "4 min read"). The text is the first two
 * sentences of the post's opening paragraph and the first sentence of its second, which is the marked
 * one; a post with no opening section shows its summary instead.
 */
export function featuredNote(post: BlogPost | undefined, length: string | null, now = Date.now()): FeaturedNote | null {
  if (!post) return null;
  const ageDays = (Date.parse(istIsoDate(now)) - Date.parse(post.date)) / DAY_MS;
  const [first, second] = post.sections[0]?.paragraphs ?? [];
  const lines: FeaturedNote["lines"] = first ? sentences(first).slice(0, 2).map((text) => ({ text })) : [{ text: post.summary }];
  const key = first && second ? sentences(second)[0] : undefined;
  if (key) lines.push({ text: key, marked: true });
  return {
    label: ageDays >= 0 && ageDays <= 7 ? "This week’s note" : "Latest note",
    kicker: post.kicker ?? null,
    title: post.title,
    meta: [fmtDay(post.date), ...(length ? [length] : []), ...(post.figuresAsOf ? [`Figures as of ${fmtDay(post.figuresAsOf)}`] : [])],
    lines,
    href: `/blog/${post.slug}`,
  };
}
