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

const bulk = (clientName: string, side: "BUY" | "SELL", quantity: number) => ({ ...row(clientName, side, quantity), kind: "BULK" as const });

test("moves between two desks of one bank, or a fund's two accounts under one name, don't show", () => {
  const none = (seller: string, buyer: string) => assert.deepEqual(institutionalDeals([row(seller, "SELL"), row(buyer, "BUY")]), []);
  none("GOLDMAN SACHS (SINGAPORE) PTE - ODI", "GOLDMAN SACHS BANK EUROPE SE - ODI");
  none("SBI MUTUAL FUND", "SBI MUTUAL FUND");
  const sbi = (sold: number, bought: number, buyer = "SBI MUTUAL FUND") => institutionalDeals([bulk("SBI MUTUAL FUND", "SELL", sold), bulk(buyer, "BUY", bought)]).length;
  assert.equal(sbi(8_298_434, 8_298_710), 0); // Star Health, 24 Sep 2026: a few shares apart
  assert.equal(sbi(1_000_000, 1_020_000), 2); // too far apart to be one move
  assert.equal(sbi(8_298_434, 8_298_710, "HDFC MUTUAL FUND"), 2); // two funds
});

test("every row of one list is its own trade, however alike two rows look", () => {
  const count = (rows: Parameters<typeof institutionalDeals>[0]) => institutionalDeals(rows).length;
  // Real rows: Meesho, 3 Sep 2026. The block list's buys equal its sells only with all of these counted:
  // the orders were split between two sellers.
  assert.equal(count([
    row("FRANKLIN TEMPLETON MUTUAL FUND", "BUY", 4_832_713),
    row("FRANKLIN INDIA FLEXI CAP FUND", "BUY", 4_832_714),
    row("HDFC STANDARD LIFE INSURANCE", "BUY", 6_000_000),
    row("HDFC STANDARD LIFE INSURANCE CO LTD", "BUY", 6_000_000),
    row("CANARA ROBECO MUTUAL FUND", "BUY", 760_000),
    row("CANARA ROBECO MUTUAL FUND.", "BUY", 760_000),
  ]), 6);
  // Real rows: Lenskart, 3 Jun 2026: three purchases that happen to add up (also balanced).
  assert.equal(count([450_000, 375_000, 75_000].map((q) => row("CANARA ROBECO MUTUAL FUND", "BUY", q))), 3);
  // Real rows: Sai Life, 26 Aug 2025: one seller, three sales of one size.
  assert.equal(count([870.5, 871.01, 871.18].map((price) => ({ ...bulk("TPG ASIA VII SF PTE LTD", "SELL", 10_235_611), price }))), 3);
});

test("a block deal printed again in the bulk list shows once", () => {
  const kinds = (rows: Parameters<typeof institutionalDeals>[0]) => institutionalDeals(rows).map((d) => [d.kind, d.quantity]);
  // Real rows: Acutaas, 19 May 2025: two equal purchases, both in both lists.
  assert.deepEqual(kinds(["BLOCK", "BULK"].flatMap((kind) => ["KOTAK MAHINDRA MUTUAL FUND", "KOTAK MAHINDRA MUTUAL FUND."].map((n) => ({ ...row(n, "BUY", 1_348_921), kind: kind as "BLOCK" | "BULK" })))), [["BLOCK", 1_348_921], ["BLOCK", 1_348_921]]);
  // Under another spelling (Agarwal's Eye, 2 Sep 2025; RBL Bank, 6 Nov 2025).
  assert.deepEqual(kinds([bulk("GOLDMAN SACHS BANK EUROPE SE - ODI", "BUY", 1_653_725), row("GOLDMAN SACHS BANK EUROPE SE- ODI", "BUY", 1_653_725)]), [["BLOCK", 1_653_725]]);
  assert.deepEqual(kinds([bulk("SOCIETE GENERALE", "BUY", 3_161_221), row("SOCIETE GENERALE ODI", "BUY", 3_161_221)]), [["BLOCK", 3_161_221]]);
  // Added up (Alivus, 6 Nov 2026).
  assert.deepEqual(kinds([bulk("BANDHAN MUTUAL FUND", "BUY", 855_971), ...[600_000, 200_000, 38_148, 17_823].map((q) => row("BANDHAN MUTUAL FUND", "BUY", q))].map((r) => ({ ...r, price: 1370 }))).map(([k]) => k), ["BLOCK", "BLOCK", "BLOCK", "BLOCK"]);
  // Only the larger part of it (Ambuja, 23 Aug 2024).
  assert.deepEqual(kinds([bulk("GQG PARTNERS EMERGING MARKETS EQUITY FUND", "BUY", 17_073_577), row("GQG PARTNERS EMERGING MARKETS EQUITY FUND", "BUY", 26_840_000)]), [["BLOCK", 26_840_000]]);
  // Under another of a foreign house's funds (Welspun Living, 23 Sep 2026).
  assert.deepEqual(kinds([bulk("FIDELITY SECURITIES FUND BLUE CHIP GROWTH FUND", "BUY", 12_987_628), row("FIDELITY INVESTMENT TRUST INTL SMALL CAP FUND", "BUY", 22_241_742)]), [["BLOCK", 22_241_742]]);
  assert.deepEqual(kinds([row("ADITYA BIRLA SUN LIFE MUTUAL FUND", "BUY", 3_000_000), bulk("BIRLA SUN LIFE EQUITY SAVINGS FUND", "BUY", 2_000_000)]), [["BLOCK", 3_000_000]]);
  assert.deepEqual(kinds([row("AXIS MUTUAL FUND", "BUY", 3_000_000), bulk("AXIS ASSET MANAGEMENT COMPANY LIMITED A/C AXIS SMALL CAP FUND", "BUY", 2_000_000)]), [["BLOCK", 3_000_000]]);
  // Both sides at once, the seller's fund run under another bank's name (GMR Airports, 3 Jun 2026).
  assert.deepEqual(institutionalDeals([
    row("FIDELITY INVESTMENT TRUST FIDELITY INTERNATIONAL SMALL CAP FUND", "BUY", 195_000_000),
    row("GQG PARTNERS EMERGING MARKETS EQUITY FUND", "SELL", 195_000_000),
    bulk("FMRC FIDELITY ADVISOR INTERNATIONAL CAPITAL APPRECIATION FUND", "BUY", 149_250_100),
    bulk("GOLDMAN SACHS TRUST II-GOLDMAN SACHS GQG PARTNERS INTL OPPORTUNITIES FUND", "SELL", 162_745_207),
  ]).map((d) => [d.kind, d.side]), [["BLOCK", "BUY"], ["BLOCK", "SELL"]]);
  // Scheme by scheme, also under a house's short or old name (MedPlus, 18 Nov 2024).
  assert.deepEqual(kinds([row("FRANKLIN TEMPLETON MUTUAL FUND", "BUY", 1_607_867), bulk("FRANKLIN TEMPLETON MF FLEXI CAP FUND", "BUY", 829_917), bulk("FRANKLIN TEMPLETON MF INDIA SMALLER COMPANIES FUND", "BUY", 777_950)]), [["BLOCK", 1_607_867]]);
  assert.deepEqual(kinds([row("BANDHAN MUTUAL FUND", "BUY", 3_000_000), bulk("IDFC MUTUAL FUND A/C IDFC EQUITY FUND", "BUY", 2_000_000)]), [["BLOCK", 3_000_000]]);
  assert.deepEqual(kinds([row("NIPPON INDIA MUTUAL FUND", "BUY", 3_000_000), bulk("RELIANCE CAPITAL TRUSTEE CO LTD AC RELIANCE INDEX FUND", "BUY", 2_000_000)]), [["BLOCK", 3_000_000]]);
});

test("a bulk deal beyond the day's block deal stays", () => {
  const n = (rows: Parameters<typeof institutionalDeals>[0]) => institutionalDeals(rows).length;
  // Real rows: Sudarshan Chemical, 16 Apr 2026: one block deal in both lists and one more bulk deal.
  assert.equal(n([row("NIPPON INDIA MUTUAL FUND", "BUY", 786_119), bulk("NIPPON INDIA MUTUAL FUND", "BUY", 786_119), bulk("NIPPON INDIA MUTUAL FUND", "BUY", 596_057)]), 2);
  const block = row("AXIS MUTUAL FUND", "BUY");
  assert.equal(n([block, { ...bulk("AXIS MUTUAL FUND", "BUY", 900_000), price: 531 }]), 2); // at another price
  assert.equal(n([block, bulk("AXIS MUTUAL FUND", "BUY", 1_100_000)]), 2); // larger
  assert.equal(n([block, bulk("AXIS SMALL CAP FUND", "SELL", 900_000)]), 2); // the other way
  assert.equal(n([block, bulk("DSP ELSS TAX SAVER FUND", "BUY", 900_000)]), 2); // another house
  assert.equal(n([block, bulk("AXIS MAX LIFE INSURANCE LIMITED", "BUY", 900_000)]), 2); // the insurer, not the fund
  assert.equal(n([block, bulk("DSP MUTUAL FUND", "BUY", 1_000_000)]), 2); // the same size by chance
});
