import assert from "node:assert/strict";
import { test } from "node:test";
import { DECK_CONTENTS, DECK_PARTS, DECK_SLIDE_COUNT } from "./deck-outline";
import { SLIDES } from "./slides";

test("the cover's slide count is the deck's", () => {
  assert.equal(DECK_SLIDE_COUNT, SLIDES.length);
});

test("the cover's contents line names every slide, in order", () => {
  assert.equal(DECK_PARTS.length, SLIDES.length);
  // Each part is the slide's title in short: its first word appears in that slide's title or blurb.
  SLIDES.forEach((s, i) => {
    const word = DECK_PARTS[i].split(" ")[0].toLowerCase();
    assert.ok(`${s.title} ${s.blurb}`.toLowerCase().includes(word), `${DECK_PARTS[i]} vs ${s.title}`);
  });
  assert.ok(DECK_CONTENTS.startsWith("Summary, ") && DECK_CONTENTS.endsWith("risks and outlook."));
});
