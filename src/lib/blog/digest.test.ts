import test from "node:test";
import assert from "node:assert/strict";
import { digestMail, digestSince } from "./digest";
import type { OwnerRow } from "./store";

const NOW = new Date("2026-12-12T15:30:00Z");
const row = (o: Partial<OwnerRow> = {}): OwnerRow => ({
  id: "c1",
  postSlug: "atlas-1",
  postTitle: "Atlas Issue 1",
  name: "Asha",
  body: "Nice read",
  createdAt: "2026-12-12T10:00:00.000Z",
  status: "live",
  ...o,
});

test("nothing new and nothing held: no mail", () => {
  assert.equal(digestMail({ live: [], held: [] }, "o@x.com", NOW), null);
});

test("one held and two live: subject counts and links", () => {
  const m = digestMail({ held: [row({ id: "h", status: "held" })], live: [row(), row({ id: "c2" })] }, "o@x.com", NOW)!;
  assert.equal(m.subject, "Blog: 1 held, 2 new comments");
  assert.equal(m.to, "o@x.com");
  assert.match(m.text, /\/blog\/moderation/);
  assert.match(m.html, /\/blog\/atlas-1/);
  assert.match(m.unsubscribe, /^mailto:/);
});

test("user text is escaped in html and cut to 200 characters", () => {
  const m = digestMail({ held: [], live: [row({ body: "<b>hi</b> " + "x".repeat(300), name: "<i>N</i>" })] }, "o@x.com", NOW)!;
  assert.ok(!m.html.includes("<b>hi"));
  assert.ok(m.html.includes("&lt;b&gt;hi&lt;/b&gt;"));
  assert.ok(!m.html.includes("<i>N"));
  assert.ok(!m.text.includes("x".repeat(201)));
});

test("window is the 24 hours before the run", () => {
  assert.equal(digestSince(NOW).toISOString(), "2026-12-11T15:30:00.000Z");
});
