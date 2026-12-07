import { test } from "node:test";
import assert from "node:assert/strict";
import { dealRows, officialByTradeDate } from "./refresh";
import type { Deal } from "./types";

const day = (s: string) => new Date(`${s}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

test("official figures merge by trade date: NSDL's reporting days shift back one, SEBI's stay", () => {
  const rows = officialByTradeDate({
    fpi: [
      { reportDay: day("2026-10-28"), buyCr: 0, sellCr: 0, netCr: 4197.9 },
      { reportDay: day("2026-10-29"), buyCr: 0, sellCr: 0, netCr: 1113 },
      { reportDay: day("2026-10-30"), buyCr: 0, sellCr: 0, netCr: -812.73 },
    ],
    dii: [{ reportDay: day("2026-10-30"), buyCr: 0, sellCr: 0, netCr: 1902.2 }],
    mf: [{ day: day("2026-10-23"), buyCr: 0, sellCr: 0, netCr: 2802.33 }],
  });
  assert.deepEqual(
    rows.map((r) => [iso(r.day), r.fpiNsdlNetCr, r.diiNsdlNetCr, r.mfSebiNetCr]),
    [
      ["2026-10-23", undefined, undefined, 2802.33],
      ["2026-10-27", 4197.9, undefined, undefined],
      ["2026-10-28", 1113, undefined, undefined],
      ["2026-10-29", -812.73, 1902.2, undefined],
    ],
  );
});

test("deal rows: one day and kind, each trade once (NSE listing a trade twice), quantities whole", () => {
  const day = new Date("2026-11-26T00:00:00Z");
  const deal = (over: Partial<Deal>): Deal => ({ day, kind: "BLOCK", symbol: "SCHAEFFLER", securityName: "Schaeffler India", clientName: "TATA MUTUAL FUND", side: "BUY", quantity: 45500, price: 3493, ...over });
  const rows = dealRows(day, "BLOCK", [
    deal({}),
    deal({}), // the same trade listed again
    deal({ quantity: 36300 }), // another trade by the same client: kept
    deal({ securityName: "SCHAEFFLER INDIA LTD" }), // only the name's spelling differs: the same trade
    deal({ kind: "BULK" }), // the other kind
    deal({ day: new Date("2026-11-25T00:00:00Z") }), // another day
    deal({ clientName: "UTI MUTUAL FUND", quantity: 15581.4 }),
  ]);
  assert.deepEqual(
    rows.map((r) => [r.clientName, r.quantity, r.kind, r.day.toISOString().slice(0, 10)]),
    [
      ["TATA MUTUAL FUND", BigInt(45500), "BLOCK", "2026-11-26"],
      ["TATA MUTUAL FUND", BigInt(36300), "BLOCK", "2026-11-26"],
      ["UTI MUTUAL FUND", BigInt(15581), "BLOCK", "2026-11-26"],
    ],
  );
});
