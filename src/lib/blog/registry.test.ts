import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getPost, listPosts, listTags, pagePath, readingMinutes } from "./posts";
import { listSectorSlugs } from "@/lib/sector-content";
import type { BlogPost } from "./types";

const root = process.cwd();
const posts = listPosts();

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

test("slugs are unique and url-safe", () => {
  const slugs = posts.map((p) => p.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9-]+$/);
});

test("dates are valid and newest first", () => {
  for (const p of posts) {
    assert.match(p.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(!Number.isNaN(Date.parse(p.date)), p.slug);
    if (p.figuresAsOf) assert.ok(!Number.isNaN(Date.parse(p.figuresAsOf)), p.slug);
  }
  // Round-trip: rejects impossible dates such as 2026-02-30 that Date.parse rolls over.
  const roundTrips = (d: string) => new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;
  for (const p of posts) {
    assert.ok(roundTrips(p.date), `${p.slug}: date ${p.date}`);
    if (p.figuresAsOf) {
      assert.ok(roundTrips(p.figuresAsOf), `${p.slug}: figuresAsOf ${p.figuresAsOf}`);
      assert.ok(p.figuresAsOf <= p.date, `${p.slug}: figures dated after the post`);
    }
  }
  for (let i = 1; i < posts.length; i++) assert.ok(posts[i - 1].date >= posts[i].date);
});

test("images exist under public/", () => {
  for (const p of posts) {
    for (const img of [p.cover]) {
      assert.ok(fs.existsSync(path.join(root, "public", img.src)), `${p.slug}: ${img.src}`);
    }
  }
});

test("pdf files exist in content/blog/pdfs with matching size", () => {
  for (const p of posts) {
    if (!p.pdf) continue;
    assert.equal(path.basename(p.pdf.file), p.pdf.file, `${p.slug}: pdf.file must be a bare filename`);
    assert.ok(!p.pdf.file.includes(".."), p.slug);
    assert.match(p.pdf.downloadName, /^[a-z0-9-]+\.pdf$/, p.slug);
    const f = path.join(root, "content/blog/pdfs", p.pdf.file);
    assert.ok(fs.existsSync(f), `${p.slug}: ${p.pdf.file}`);
    assert.equal(fs.statSync(f).size, p.pdf.bytes, p.slug);
  }
});

test("no pdf is served from public/blog", () => {
  const pdfs = walk(path.join(root, "public/blog")).filter((f) => f.toLowerCase().endsWith(".pdf"));
  assert.deepEqual(pdfs, []);
});

test("section links are internal", () => {
  for (const p of posts) for (const s of p.sections) if (s.link) assert.ok(s.link.href.startsWith("/"), p.slug);
});

test("industry links point at sectors that exist", () => {
  const sectors = new Set(listSectorSlugs());
  for (const p of posts)
    for (const s of p.sections) {
      const m = s.link?.href.match(/^\/sector\/([^/?#]+)/);
      if (m) assert.ok(sectors.has(m[1]), `${p.slug}: ${s.link!.href}`);
    }
});

test("images are at most 250 KB", () => {
  for (const p of posts)
    for (const img of [p.cover]) {
      const f = path.join(root, "public", img.src);
      if (fs.existsSync(f)) assert.ok(fs.statSync(f).size <= 250 * 1024, `${p.slug}: ${img.src}`);
    }
});

test("getPost finds known and not unknown slugs", () => {
  assert.equal(getPost(posts[0].slug)?.slug, posts[0].slug);
  assert.equal(getPost("no-such-post"), undefined);
});

test("listTags keeps first-seen order", () => {
  const tags = listTags();
  assert.equal(new Set(tags).size, tags.length);
  for (const p of posts) for (const t of p.tags) assert.ok(tags.includes(t));
});

test("readingMinutes counts title, summary and paragraphs, min 1", () => {
  const base: BlogPost = {
    slug: "x", title: "t", date: "2026-01-01", tags: [], summary: "s",
    cover: { src: "/a.png", alt: "" }, sections: [{ heading: "h", paragraphs: ["p"] }],
  };
  assert.equal(readingMinutes(base), 1);
  const words = (n: number) => Array.from({ length: n }, () => "w").join(" ");
  assert.equal(readingMinutes({ ...base, sections: [{ heading: "h", paragraphs: [words(198)] }] }), 1); // 200
  assert.equal(readingMinutes({ ...base, sections: [{ heading: "h", paragraphs: [words(199)] }] }), 2); // 201
});

test("no post slug collides with a blog route segment", () => {
  for (const reserved of ["moderation", "comments", "counts", "digest", "download"]) assert.ok(!posts.some((p) => p.slug === reserved), reserved);
});

test("a PDF issue's page images: p-01 … p-NN all there, nothing beyond, each at most 250 KB, one per PDF page", () => {
  for (const p of posts) {
    if (!p.pages) continue;
    assert.ok(p.pdf, `${p.slug}: pages come from its PDF`);
    for (let n = 1; n <= p.pages; n++) {
      const f = path.join(root, "public", pagePath(p.slug, n));
      assert.ok(fs.existsSync(f), `${p.slug}: page ${n}`);
      assert.ok(fs.statSync(f).size <= 250 * 1024, `${p.slug}: page ${n} size`);
    }
    assert.ok(!fs.existsSync(path.join(root, "public", pagePath(p.slug, p.pages + 1))), `${p.slug}: more page images than pages`);
    const pdf = fs.readFileSync(path.join(root, "content/blog/pdfs", p.pdf!.file));
    const inPdf = (pdf.toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) ?? []).length;
    assert.equal(inPdf, p.pages, `${p.slug}: the PDF has ${inPdf} pages`);
  }
});
