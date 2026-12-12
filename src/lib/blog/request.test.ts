import { test } from "node:test";
import assert from "node:assert/strict";
import { listPosts } from "./posts";
import { parseSlugs } from "./request";

test("parseSlugs keeps registry slugs, dedupes, drops unknown", () => {
  const [a, b] = listPosts().map((p) => p.slug);
  assert.deepEqual(parseSlugs(`${a}, ${b},${a},nope,,`), [a, b]);
});

test("parseSlugs handles null and empty", () => {
  assert.deepEqual(parseSlugs(null), []);
  assert.deepEqual(parseSlugs(""), []);
});

test("parseSlugs caps at 50 candidates", () => {
  const slug = listPosts()[0].slug;
  assert.deepEqual(parseSlugs(Array(80).fill(slug).join(",")), [slug]);
});
