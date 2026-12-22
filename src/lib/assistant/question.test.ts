import { test } from "node:test";
import assert from "node:assert/strict";
import { looksLikeQuestion, noPanelOn, pageKeyFor } from "./question";

const none = { loaded: true, best: null };
test("questions are asked, names are searched", () => {
  for (const q of ["who gets paid for AI data centers", "is HAL expensive?", "compare HDFC Bank and ICICI Bank", "top 5 railway stocks by ROCE", "ai data centre companies with low debt"]) assert.ok(looksLikeQuestion(q, none), q);
  for (const [q, best] of [["best agrolife", 1], ["hdfc bank", 0], ["tata", 1], ["larsen and toubro", 1]] as const) assert.ok(!looksLikeQuestion(q, { loaded: true, best }), q);
  for (const q of ["ab", "zzzz", "hal?", "some name"]) assert.ok(!looksLikeQuestion(q, none), q);
});

test("a loose name match does not stop a question, and nothing is guessed before the names load", () => {
  assert.ok(looksLikeQuestion("which steel company is biggest", { loaded: true, best: 2 }));
  for (const q of ["bharat heavy electricals", "best agrolife ltd"]) assert.ok(!looksLikeQuestion(q, { loaded: false, best: null }), q);
  assert.ok(looksLikeQuestion("is HAL expensive?", { loaded: false, best: null }));
});

test("the 3D explorer and the sign-in pages have no panel", () => {
  for (const p of ["/login", "/signup", "/auth/confirm", "/sector/pharma/explore"]) assert.ok(noPanelOn(p), p);
  for (const p of ["/", "/sector/pharma", "/company/hal", "/loginfo"]) assert.ok(!noPanelOn(p), p);
});

test("each page is known by its key, pop-up decks first", () => {
  const key = (path: string, qs = "") => pageKeyFor(path, new URLSearchParams(qs));
  assert.equal(key("/"), "platform");
  assert.equal(key("/", "ipo=zepto"), "ipo:zepto");
  assert.equal(key("/sector/pharma"), "sector:pharma");
  assert.equal(key("/company/hal"), "company:hal");
  assert.equal(key("/baskets/industry/banks"), "sector:banks");
  assert.equal(key("/updates", "sector=pharma"), "sector:pharma");
  assert.equal(key("/docs", "report=datacenter"), "sector:datacenter");
});
