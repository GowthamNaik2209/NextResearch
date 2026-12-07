import test from "node:test";
import assert from "node:assert/strict";
import { filingKey, pickLate, toStoredRow } from "./filings-store";
import type { Filing } from "@/lib/filings/classify";

const f: Filing = { ticker: "ABC", company: "ABC Ltd", type: "orders", subject: "Bagging/Receiving of orders/contracts", summary: "Order worth Rs. 250 crore", url: "https://nsearchives.nseindia.com/x.pdf", ts: Date.UTC(2026, 11, 7, 18, 20) };

test("filingKey is the filing URL", () => assert.equal(filingKey(f), f.url));

test("toStoredRow maps a filing and sizes it", () => {
  const r = toStoredRow(f);
  assert.equal(r.key, f.url);
  assert.equal(r.filedAt.getTime(), f.ts);
  assert.equal(r.valueCr, 250);
  assert.ok(!("editionCovers" in r));
});

const at = (iso: string) => new Date(iso);
test("pickLate: unmarked filings of the day, by IST day", () => {
  const late = pickLate(
    [
      { key: "late", filedAt: at("2026-12-07T18:20:00Z"), editionCovers: null }, // 23:50 IST 7 Dec
      { key: "done", filedAt: at("2026-12-07T10:00:00Z"), editionCovers: at("2026-12-07T00:00:00Z") },
      { key: "next", filedAt: at("2026-12-07T18:40:00Z"), editionCovers: null }, // 00:10 IST 8 Dec
      { key: "morning", filedAt: at("2026-12-06T18:31:00Z"), editionCovers: null }, // 00:01 IST 7 Dec
      { key: "prev", filedAt: at("2026-12-06T18:29:00Z"), editionCovers: null }, // 23:59 IST 6 Dec
    ],
    "2026-12-07"
  );
  assert.deepEqual(late, ["late", "morning"]);
});
