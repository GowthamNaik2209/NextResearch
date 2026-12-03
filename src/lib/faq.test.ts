import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { listJoin, mappedIn } from "./faq";
import { buildSearchIndex, searchWhere } from "@/lib/sector-content/stats";

test("mappedIn: themes, then indices named as indices", () => {
  assert.equal(mappedIn(["Banks"], []), "Mapped in 1 theme: Banks.");
  assert.equal(mappedIn(["Banks", "Insurance"], ["Nifty 50", "Nifty 500"]), "Mapped in 2 themes: Banks and Insurance; in the Nifty 50 and Nifty 500 indices.");
  assert.equal(mappedIn([], ["Nifty 500", "Nifty Midcap 150"]), "In the Nifty 500 and Nifty Midcap 150 indices.");
  assert.equal(mappedIn([], ["Nifty 500"]), "In the Nifty 500 index.");
});

test("searchWhere: an index is never counted as a theme", () => {
  assert.equal(searchWhere("Cells", ["EV"], []), "Cells · EV");
  assert.equal(searchWhere("Capital Goods", [], ["Nifty 500"]), "Capital Goods · Nifty 500");
  assert.equal(searchWhere("Capital Goods", [], ["Nifty 500", "Nifty Midcap 150"]), "Capital Goods · Nifty 500, Nifty Midcap 150");
  assert.equal(searchWhere("Lenders", ["Banks"], ["Nifty 50", "Nifty 500"]), "Banks · Nifty 50, Nifty 500");
  assert.equal(searchWhere("Lenders", ["Banks", "Insurance"], ["Nifty 50"]), "2 themes: Banks, Insurance · Nifty 50");
});

test("search: index-only companies (IGL, AIA Engineering) read as index members, not themes", () => {
  const rows = buildSearchIndex().filter((e) => e.kind === "company");
  for (const t of ["IGL", "AIAENG"]) {
    const r = rows.find((e) => e.sub.startsWith(`NSE: ${t} ·`));
    assert.ok(r, t);
    assert.doesNotMatch(r.sub, /themes?:/, r.sub);
    assert.match(r.sub, /Nifty 500/, r.sub);
  }
});

test("llms.txt names the indices as a list: commas, then a final and", () => {
  assert.equal(listJoin(["Nifty 50", "Nifty 500", "Nifty Midcap 150", "Nifty Smallcap 250"]), "Nifty 50, Nifty 500, Nifty Midcap 150 and Nifty Smallcap 250");
  // The route can't be called here (its figures come through Next's cache), so check it joins with listJoin.
  const route = readFileSync(join(__dirname, "../app/llms.txt/route.ts"), "utf8");
  assert.match(route, /plus the \$\{listJoin\(indices\.map\(\(s\) => s\.name\)\)\}/);
});
