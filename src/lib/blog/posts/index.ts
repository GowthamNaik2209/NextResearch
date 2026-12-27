import type { BlogPost } from "../types";
import { atlasVol1Issue1 } from "./atlas-vol-1-issue-1";
import { atlasVol1Issue2 } from "./atlas-vol-1-issue-2";
import { atlasVol1Issue3 } from "./atlas-vol-1-issue-3";
import { atlasVol1Issue4 } from "./atlas-vol-1-issue-4";
import { atlasVol1Issue5 } from "./atlas-vol-1-issue-5";

export type { BlogPost, BlogSection } from "../types";

const POSTS: BlogPost[] = [atlasVol1Issue1, atlasVol1Issue2, atlasVol1Issue3, atlasVol1Issue4, atlasVol1Issue5];

/** All posts, newest first (ties keep registry order). */
export function listPosts(): BlogPost[] {
  return POSTS.map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.date < b.p.date ? 1 : a.p.date > b.p.date ? -1 : a.i - b.i))
    .map((x) => x.p);
}

export function getPost(slug: string): BlogPost | undefined {
  return POSTS.find((p) => p.slug === slug);
}

/** Tags that have posts, in first-seen order (newest post first). */
export function listTags(): string[] {
  const seen = new Set<string>();
  for (const p of listPosts()) for (const t of p.tags) seen.add(t);
  return [...seen];
}

/** Words across title, summary and every paragraph, / 200, rounded up, min 1. */
export function readingMinutes(post: BlogPost): number {
  const text = [post.title, post.summary, ...post.sections.flatMap((s) => s.paragraphs)].join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export { pagePath } from "./paths";

/** The length line under a title: "28 pages" for a PDF issue, "4 min read" for a written post. */
export const postLength = (post: BlogPost) => (post.pages ? `${post.pages} pages` : `${readingMinutes(post)} min read`);
