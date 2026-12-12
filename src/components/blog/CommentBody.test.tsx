// A comment is plain text: markup a reader types shows as the characters they typed, never as HTML.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { CommentBody } from "./CommentBody";

test("tags in a comment are escaped, not rendered", () => {
  const html = renderToStaticMarkup(<CommentBody body={"<script>alert(1)</script>\n<b>x</b>"} />);
  assert.ok(html.includes("&lt;script&gt;"), html);
  assert.ok(html.includes("&lt;b&gt;"), html);
  assert.ok(!html.includes("<script>"), html);
  assert.ok(!html.includes("<b>"), html);
});

test("line breaks are kept (pre-wrap), and links are not made clickable", () => {
  const html = renderToStaticMarkup(<CommentBody body={"one\n\ntwo https://example.com"} />);
  assert.ok(html.includes("white-space:pre-wrap") || html.includes("whitespace-pre-wrap"), html);
  assert.ok(html.includes("one\n\ntwo"), html);
  assert.ok(!html.includes("<a"), html);
});
