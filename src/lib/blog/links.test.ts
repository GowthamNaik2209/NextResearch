import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "@/lib/safe-next";
import { loginHref } from "./links";

test("loginHref sends people back to the post, or to its download", () => {
  assert.equal(loginHref("atlas-vol-1-issue-2", { download: true }), "/login?next=%2Fblog%2Fatlas-vol-1-issue-2%3Fdownload%3D1");
  assert.equal(loginHref("atlas-vol-1-issue-2"), "/login?next=%2Fblog%2Fatlas-vol-1-issue-2");
});

test("the next param survives safeNext unchanged", () => {
  const href = loginHref("atlas-vol-1-issue-2", { download: true });
  const next = decodeURIComponent(href.split("next=")[1]);
  assert.equal(safeNext(next), "/blog/atlas-vol-1-issue-2?download=1");
});
