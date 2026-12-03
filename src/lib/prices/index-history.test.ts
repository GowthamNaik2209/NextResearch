import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNseHistory, parseNseDate, rowsToImport } from "./index-history";

const CSV = `﻿"Date ","Open ","High ","Low ","Close "
"15-Jan-2019","12,000.50","12,100.00","11,900.00","12,050.25"
"14-Jan-2019","11,000.00","11,100.00","10,900.00","11,050.00"
"11-Jan-2019","10,000.00","10,100.00","9,900.00","10,050.00"
"01-Jan-1999","1.00","1.00","1.00","1.00"
"05-Mar-2010","-","-","-","-"
`;

test("NSE dates read as UTC calendar days", () => {
  assert.equal(parseNseDate("14-Jan-2019"), "2019-01-14");
  assert.equal(parseNseDate("01-Dec-2000"), "2000-12-01");
  assert.equal(parseNseDate("nonsense"), null);
});

test("the NSE CSV parser reads quoted, comma-grouped figures and skips dashes", () => {
  const rows = parseNseHistory(CSV);
  assert.equal(rows.length, 4);
  assert.deepEqual(rows[1], { t: "2019-01-14", o: 11000, h: 11100, l: 10900, c: 11050 });
  assert.equal(rows[0].c, 12050.25);
});

test("only days before KEEP_BEFORE and after 2000 are imported", () => {
  const picked = rowsToImport(parseNseHistory(CSV), "2019-01-14");
  assert.deepEqual(picked.map((r) => r.t), ["2019-01-11"]);
});

test("close-only rows are kept with null open, high and low", () => {
  const rows = parseNseHistory('Date,Open,High,Low,Close\n"10-Jan-2010","-","-","-","5,000.50"\n"11-Jan-2010","-","-","-","-"\n');
  assert.deepEqual(rows, [{ t: "2010-01-10", o: null, h: null, l: null, c: 5000.5 }]);
});
