import { test } from "node:test";
import assert from "node:assert/strict";
import { readAskBody } from "./request";
import { MAX_QUESTION_CHARS, MAX_TURNS } from "./types";

test("an empty, tiny, over-long or wrong-typed question is refused in words", () => {
  for (const q of [undefined, "", "  a ", 7, "x".repeat(MAX_QUESTION_CHARS + 1)]) assert.ok("error" in readAskBody({ question: q }));
  for (const b of [null, "hi", []]) assert.ok("error" in readAskBody(b));
});

test("a good question comes through with a safe page and its last turns", () => {
  const turn = { q: "Before?", answer: "Yes.", table: { title: "T", columns: ["Company", "P/E"], rows: [{ name: "HBL", href: "javascript:alert(1)", cells: ["34.5x", "extra"] }], asOf: null, note: null } };
  const r = readAskBody({ question: "  Which is\n cheapest? ", page: "sector:../../etc", turns: [...Array(9).fill(turn), null, { q: 4 }] });
  assert.ok(!("error" in r));
  assert.equal(r.question, "Which is cheapest?");
  assert.equal(r.page, "platform");
  assert.ok(r.turns.length <= MAX_TURNS);
  const [t] = "error" in r ? [] : r.turns;
  assert.equal(t.table!.rows[0].href, null);
  assert.deepEqual(t.table!.rows[0].cells, ["34.5x"]);
});
