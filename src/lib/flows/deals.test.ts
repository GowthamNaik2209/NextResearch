import { test } from "node:test";
import assert from "node:assert/strict";
import { institutionalDeals } from "./query";

const row = (clientName: string, side: "BUY" | "SELL", quantity = 1_000_000, symbol = "SBIN") =>
  ({ day: new Date("2022-10-03"), kind: "BLOCK" as const, symbol, clientName, side, quantity: BigInt(quantity), price: 530 });

test("a fund house moving shares between its own accounts is not a deal", () => {
  assert.deepEqual(
    institutionalDeals([row("ISHARES CORE EMERGING MARKETS MAURITIUS CO", "SELL"), row("ISHARES CORE MSCI EMERGING MARKETS ETF", "BUY")]),
    [],
  );
});

test("the same fund house's other trades that day stay", () => {
  const left = institutionalDeals([
    row("ISHARES CORE EMERGING MARKETS MAURITIUS CO", "SELL"),
    row("ISHARES CORE MSCI EMERGING MARKETS ETF", "BUY"),
    row("ISHARES CORE MSCI EMERGING MARKETS ETF", "BUY", 400_000), // another size: a real purchase
    row("ISHARES MSCI INDIA ETF", "BUY", 1_000_000, "ITC"), // another stock
  ]);
  assert.deepEqual(left.map((d) => [d.ticker, d.quantity]), [["SBIN", 400_000], ["ITC", 1_000_000]]);
});

test("two different funds trading with each other both show", () => {
  const both = institutionalDeals([row("GQG PARTNERS EMERGING MARKETS EQUITY FUND", "SELL"), row("SBI MUTUAL FUND", "BUY")]);
  assert.deepEqual(both.map((d) => [d.party, d.side]), [["FII", "SELL"], ["DII", "BUY"]]);
});
