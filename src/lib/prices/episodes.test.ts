import { test } from "node:test";
import assert from "node:assert/strict";
import { indexMoveFrom, windowMoves, yahooFallbackFor } from "./episodes";

const at = (key: string, day: string, close: number) => ({ key, day: new Date(`${day}T00:00:00Z`), close });

test("an episode's move is close to close inside the window, only for stocks trading through it", () => {
  const w = { from: "2020-02-20", to: "2020-03-23" };
  const m = windowMoves(
    [at("A", "2020-02-20", 100), at("LATE", "2020-03-10", 50), at("TMPV", "2020-02-20", 10)],
    [at("A", "2020-03-23", 70), at("LATE", "2020-03-23", 40), at("TMPV", "2020-03-23", 5)],
    w,
  );
  assert.equal(m.get("A")!.toFixed(1), "-30.0");
  assert.ok(!m.has("LATE"), "listed after the window opened");
  assert.ok(!m.has("TMPV"), "before its history cut (the Oct 2025 demerger)");
});

test("a stock whose first close is 30 days after the window opens is left out as not listed then", () => {
  const w = { from: "2020-02-20", to: "2020-03-23" };
  const m = windowMoves([at("NEW", "2020-03-21", 50), at("OK", "2020-02-21", 50)], [at("NEW", "2020-03-23", 60), at("OK", "2020-03-23", 60)], w);
  assert.ok(!m.has("NEW"));
  assert.ok(m.has("OK"));
});

test("an index missing from the store: its move from Yahoo's daily closes, read the same way", () => {
  const pts = [
    { t: "2013-05-21", c: 90 },
    { t: "2013-05-22", c: 100 },
    { t: "2013-06-14", c: 95 },
    { t: "2013-08-28", c: 88 },
    { t: "2013-08-29", c: 91 },
  ];
  assert.equal(indexMoveFrom(pts, "^CRSLDX", { from: "2013-05-22", to: "2013-08-28" })!.toFixed(1), "-12.0");
  // Before the index's history (Midcap 150 on Yahoo starts in Jan 2019): none, as from the store.
  assert.equal(indexMoveFrom([{ t: "2019-01-14", c: 6256 }, { t: "2019-02-01", c: 6100 }], "NIFTYMIDCAP150.NS", { from: "2013-05-22", to: "2013-08-28" }), null);
  assert.equal(indexMoveFrom([{ t: "2013-07-01", c: 100 }, { t: "2013-08-28", c: 90 }], "X", { from: "2013-05-22", to: "2013-08-28" }), null, "starts weeks into the window");
});

test("the Yahoo fallback is for the broad indices; the Nifty 50 reads its store only", () => {
  assert.equal(yahooFallbackFor("^NSEI"), false);
  for (const s of ["^CRSLDX", "NIFTYMIDCAP150.NS", "NIFTYSMLCAP250.NS"]) assert.equal(yahooFallbackFor(s), true);
});
