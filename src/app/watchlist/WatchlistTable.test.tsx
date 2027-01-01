import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { WatchlistTable, type WatchRow } from "./WatchlistTable";

const ROW: WatchRow = { ticker: "BEL", name: "Bharat Electronics", where: null, opens: false, close: 400, closeDay: "2026-12-31", day1: 1, since: 2, capCr: 290000, pe: 50, pos: 0.5, low: 300, high: 500, addedDay: "2026-12-01", addedAt: 1, priceAtAdd: 392 };

// The hidden labels (sr-only) are positioned, so a scrolling box that isn't itself positioned lets them
// out: the page then scrolled sideways into blank space on phones (owner, 1 Jan 2027).
test("the table's scrolling box holds its hidden labels", () => {
  const html = renderToStaticMarkup(<WatchlistTable rows={[ROW]} asOf="31 Dec 2026" />);
  assert.match(html, /sr-only/);
  const box = html.match(/class="([^"]*\boverflow-x-auto\b[^"]*)"/);
  assert.ok(box && /(^| )relative( |$)/.test(box[1]), "the scrolling box is relative");
});
