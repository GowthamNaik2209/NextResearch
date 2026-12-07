import { test } from "node:test";
import assert from "node:assert/strict";
import { indexMoveFrom, parseWindows, scenarioWindows, windowMoves, yahooFallbackFor } from "./episodes";
import { SCENARIOS } from "@/lib/sector-content/scenarios";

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

test("only the page's own scenario windows are read: any other, or too many, is refused", () => {
  const allowed = new Set(["2008-01-10:2009-03-09", "2013-05-22:2013-08-28"]);
  assert.deepEqual(parseWindows("2013-05-22:2013-08-28,2008-01-10:2009-03-09", allowed), {
    windows: [
      { from: "2013-05-22", to: "2013-08-28" },
      { from: "2008-01-10", to: "2009-03-09" },
    ],
  });
  // A repeat is read once.
  assert.deepEqual(parseWindows("2008-01-10:2009-03-09,2008-01-10:2009-03-09", allowed), { windows: [{ from: "2008-01-10", to: "2009-03-09" }] });
  assert.deepEqual(parseWindows("2008-01-10:2009-03-10", allowed), { error: "unknown window" });
  assert.deepEqual(parseWindows("2000-01-03:2026-12-01", allowed), { error: "unknown window" });
  assert.deepEqual(parseWindows("", allowed), { error: "no windows" });
  assert.deepEqual(parseWindows("a,b,c", allowed), { error: "too many windows" });
  assert.deepEqual(parseWindows("2008-01-10:2009-03-09", new Set()), { error: "too many windows" });
});

test("every scenario episode in the content is a well-formed window the route accepts", () => {
  let n = 0;
  for (const slug of Object.keys(SCENARIOS)) {
    const allowed = scenarioWindows(slug);
    for (const w of allowed) {
      const [from, to] = w.split(":");
      assert.match(from, /^\d{4}-\d{2}-\d{2}$/, `${slug} ${w}`);
      assert.match(to, /^\d{4}-\d{2}-\d{2}$/, `${slug} ${w}`);
      assert.ok(from < to, `${slug} ${w}`);
      n++;
    }
    // The explorer asks for every picked scenario's episode in one request: all of a page's fit.
    assert.ok(!("error" in parseWindows([...allowed].join(","), allowed)) || allowed.size === 0, slug);
  }
  assert.ok(scenarioWindows("nifty50").size > 10, "the index pages have their episodes");
  assert.ok(n > 0);
});
