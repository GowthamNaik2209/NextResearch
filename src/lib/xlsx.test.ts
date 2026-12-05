import { test } from "node:test";
import assert from "node:assert/strict";
import { buildXlsx, type Sheet } from "./xlsx";

// Reads back an uncompressed zip (what buildXlsx writes), as src/lib/baskets/workbook.test.ts does.
function sheetXml(sh: Sheet): string {
  const b = buildXlsx([sh]);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  for (let at = 0; v.getUint32(at, true) === 0x04034b50; ) {
    const size = v.getUint32(at + 18, true);
    const nameLen = v.getUint16(at + 26, true);
    const name = new TextDecoder().decode(b.subarray(at + 30, at + 30 + nameLen));
    if (name === "xl/worksheets/sheet1.xml") return new TextDecoder().decode(b.subarray(at + 30 + nameLen, at + 30 + nameLen + size));
    at += 30 + nameLen + size;
  }
  throw new Error("no sheet1.xml");
}

const rows = [["a"], ["b"], ["c"], ["d"], ["e"]];

test("freezeTop keeps the first row in view, as before", () => {
  assert.match(sheetXml({ name: "S", rows, freezeTop: true }), /<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"\/>/);
});

test("freezeRows keeps that many top rows in view", () => {
  assert.match(sheetXml({ name: "S", rows, freezeRows: 4 }), /<pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"\/>/);
  // freezeRows wins over freezeTop when both are given.
  assert.match(sheetXml({ name: "S", rows, freezeTop: true, freezeRows: 3 }), /ySplit="3" topLeftCell="A4"/);
});

test("no freeze, or freezeRows 0, writes no pane", () => {
  assert.doesNotMatch(sheetXml({ name: "S", rows }), /<pane/);
  assert.doesNotMatch(sheetXml({ name: "S", rows, freezeRows: 0 }), /<pane/);
});
