// The featured note is the blog's newest post, said in the post's own words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { listPosts, postLength } from "@/lib/blog/posts";
import type { BlogPost } from "@/lib/blog/types";
import { featuredNote, sentences } from "./note";

const POST: BlogPost = {
  slug: "a-post",
  title: "A title",
  date: "2026-12-21",
  tags: ["Atlas"],
  kicker: "Atlas · Vol 9",
  summary: "The summary.",
  cover: { src: "/x.webp", alt: "x" },
  figuresAsOf: "2026-12-18",
  sections: [{ heading: "Opening", paragraphs: ["One at 25.47 billion. Two here. Three is left out.", "The key sentence. And more."] }],
};
const at = (day: string) => Date.parse(`${day}T06:30:00Z`);

test("sentences split at a full stop before a capital, not inside a number", () => {
  assert.deepEqual(sentences("UPI handled 25.47 billion payments. Up 23% on a year. ₹27 of every ₹100?"), ["UPI handled 25.47 billion payments.", "Up 23% on a year.", "₹27 of every ₹100?"]);
});

test("the note carries the post's title, date, link and opening lines, with one marked sentence", () => {
  const n = featuredNote(POST, "24 pages", at("2026-12-27"))!;
  assert.equal(n.title, "A title");
  assert.equal(n.kicker, "Atlas · Vol 9");
  assert.equal(n.href, "/blog/a-post");
  assert.deepEqual(n.meta, ["21 Dec 2026", "24 pages", "Figures as of 18 Dec 2026"]);
  assert.deepEqual(n.lines, [{ text: "One at 25.47 billion." }, { text: "Two here." }, { text: "The key sentence.", marked: true }]);
});

test("it is this week's note for seven days, then the latest note", () => {
  assert.equal(featuredNote(POST, null, at("2026-12-21"))!.label, "This week’s note");
  assert.equal(featuredNote(POST, null, at("2026-12-28"))!.label, "This week’s note");
  assert.equal(featuredNote(POST, null, at("2026-12-29"))!.label, "Latest note");
  // The day turns at midnight in India (18:30 UTC).
  assert.equal(featuredNote(POST, null, Date.UTC(2026, 11, 28, 18, 29))!.label, "This week’s note");
  assert.equal(featuredNote(POST, null, Date.UTC(2026, 11, 28, 18, 30))!.label, "Latest note");
});

test("a post with no opening section shows its summary, unmarked; no post, no note", () => {
  const n = featuredNote({ ...POST, sections: [], kicker: undefined, figuresAsOf: undefined }, null, at("2026-12-22"))!;
  assert.deepEqual(n.lines, [{ text: "The summary." }]);
  assert.equal(n.kicker, null);
  assert.deepEqual(n.meta, ["21 Dec 2026"]);
  assert.equal(featuredNote(undefined, null), null);
});

test("the newest real post makes a note that links to a page that exists", () => {
  const post = listPosts()[0];
  const n = featuredNote(post, postLength(post))!;
  assert.equal(n.href, `/blog/${post.slug}`);
  assert.ok(existsSync(join(process.cwd(), "src/app/blog/[slug]/page.tsx")));
  assert.ok(n.lines.length >= 1 && n.lines.filter((l) => l.marked).length <= 1);
  for (const l of n.lines) assert.ok(post.summary.includes(l.text) || post.sections.some((s) => s.paragraphs.some((p) => p.includes(l.text))), `not the post's words: ${l.text}`);
});
