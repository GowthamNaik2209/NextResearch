// What a research deck holds, for pages that show its cover without loading the slides themselves
// (slides.tsx is the deck's own chunk). deck-outline.test.ts holds these to the real slide list.

/** The deck's slides in short, in slide order. */
const PARTS = ["Summary", "latest developments", "industry overview", "value chain", "growth drivers", "PESTLE", "key beneficiaries", "financial scorecard", "company developments", "risks and outlook"];

/** How many slides a research deck has. */
export const DECK_SLIDE_COUNT = PARTS.length;

/** The deck's contents in one line. */
export const DECK_CONTENTS = `${PARTS.join(", ")}.`;

export const DECK_PARTS: readonly string[] = PARTS;
