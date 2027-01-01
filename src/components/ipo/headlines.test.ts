// An IPO's fresh issue with no rupee size yet (the offer document gives shares only) must never read as an
// offer for sale or "no fresh money"; and a real offer for sale must never read as fresh.
import assert from "node:assert/strict";
import { test } from "node:test";
import { listIpos, type IpoDeck } from "@/lib/ipo-content";
import { freshUnsized, issueSizeShort, issueTitle, proceedsTitle } from "./headlines";

const none = { totalCr: null, freshCr: null, ofsCr: null };

test("the card's issue size names the kind of issue", () => {
  assert.equal(issueSizeShort({ ...none, totalCr: 435, freshCr: 300, ofsCr: 135 }), "₹435 Cr");
  assert.equal(issueSizeShort({ ...none, freshCr: 800 }), "₹800 Cr +\u00a0OFS");
  assert.equal(issueSizeShort({ ...none, freshCr: 0, ofsCr: 500 }), "₹500 Cr OFS");
  assert.equal(issueSizeShort({ ...none, freshCr: 0 }), "OFS only");
  assert.equal(issueSizeShort({ ...none, ofsCr: 0 }), "Fresh only");
});

test("a total set before the split keeps an all-fresh issue fresh", () => {
  const d = (listIpos() as unknown as IpoDeck[]).find((x) => x.slug === "vardaan-biotech")!;
  const sized = { ...d, issue: { ...d.issue, totalCr: 120, freshCr: null, ofsCr: 0 } } as IpoDeck;
  assert.match(issueTitle(sized), /all-fresh/);
  assert.match(proceedsTitle(sized), /41% of it/);
});

test("every deck whose size text is a fresh issue alone reads as fresh, and no offer for sale does", () => {
  // The titles read only the deck's own text and issue figures, not its live peers.
  for (const d of listIpos() as unknown as IpoDeck[]) {
    const text = d.issue.size ?? "";
    if (freshUnsized(d.issue)) {
      assert.match(text, /^fresh issue/i, d.slug);
      assert.match(issueTitle(d), /all-fresh/, d.slug);
      assert.doesNotMatch(proceedsTitle(d), /no fresh money/i, d.slug);
    }
    if (issueSizeShort(d.issue) === "OFS only") assert.match(text, /offer for sale|OFS/i, d.slug);
  }
});
