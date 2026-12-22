import { test } from "node:test";
import assert from "node:assert/strict";
import { numbersIn, problemsWith } from "./check";

const names = ["GE Vernova T&D India", "HBL Engineering", "Polycab India", "20 Microns", "Tata Steel", "Tata Motors"];
const facts = [
  "Data Center: 31 listed covered companies. Figures as of 21 Dec 2026.",
  "1. GE Vernova T&D India | ROCE 77.4% | P/E 73.3x | Market cap ₹1.23L Cr",
  "2. HBL Engineering | ROCE 59.3% | P/E 34.5x | Market cap ₹24,512 Cr",
  "3. Polycab India | ROCE 33.2% | P/E 35.1x | Market cap ₹1,12,040 Cr",
  "4. 20 Microns | ROCE 18.0% | Return 1Y −12.4%",
  "5. Tata Steel | ROCE 11.0%",
  "6. Tata Motors | ROCE 22.0%",
];
const ok = (a: string, question = "") => assert.deepEqual(problemsWith(a, { facts, names, question }), []);
const bad = (a: string, re: RegExp, question = "") => assert.match(problemsWith(a, { facts, names, question }).join("\n"), re);

test("figures the lookups gave pass, as written or rounded", () => {
  ok("GE Vernova T&D India is highest of the 31 covered companies, with a ROCE of 77.4%.");
  ok("HBL Engineering's ROCE is about 59%, on a P/E of 34.5.");
  ok("Two of the five: HBL Engineering at 34.5 and Polycab at 35.1.");
  ok("GE Vernova is worth ₹1.23 lakh crore and HBL Rs 24,512 crore, as of 21 Dec 2026.");
  ok("20 Microns fell 12.4% over the year.");
});

test("an invented, wrongly rounded or wrong-unit figure is refused", () => {
  bad("HBL Engineering's ROCE is 61%.", /61% .*not a figure/);
  bad("HBL Engineering's ROCE is 59.4%.", /59\.4%/);
  bad("Polycab India grew 35.1%.", /35\.1%/);
  bad("Polycab India earns ₹35 crore.", /35 in/);
});

test("another company's figure is refused", () => {
  bad("HBL Engineering's ROCE is 77.4%.", /for HBL Engineering/);
  bad("Tata Steel's ROCE is 22%.", /for Tata Steel/);
});

test("a figure pinned to a covered company nobody looked up is refused", () => {
  const given = { facts, names, question: "", covered: [...names, "Siemens Energy India"] };
  assert.match(problemsWith("Siemens Energy India's ROCE is 59.3%.", given).join(), /for Siemens Energy India/);
});

test("labels with a number in them are not figures", () => {
  ok("Over the 1-year period, and against its 52-week high, 5G demand helped.");
});

test("a number the reader typed may be repeated", () => {
  ok("Only HBL Engineering and Polycab India are below 40 times earnings.", "which are below 40 times earnings?");
  bad("Only HBL Engineering is below 40 times earnings.", /40/);
});

test("a company's or an index's own number is not a figure", () => {
  ok("20 Microns is not in the Nifty 50.");
});

test("advice and forecasts are refused; declining to advise is not", () => {
  bad("You should buy HBL Engineering.", /advice/);
  bad("Polycab India will rise from here.", /advice/);
  bad("It looks like a good time to buy.", /advice/);
  ok("I can't tell you whether to buy a stock. Polycab India's ROCE is 33.2%.");
  ok("NextResearch doesn't give a target price.");
});

test("an empty or very long answer is refused", () => {
  bad("  ", /empty/);
  bad("word ".repeat(300), /too long/);
});

test("money is read in crore however it is written", () => {
  assert.deepEqual(numbersIn("₹1.23L Cr, Rs 24,512 crore, ₹500").map((n) => [Math.round(n.value), n.unit]), [[123000, "money"], [24512, "money"], [500, "money"]]);
});

test("a filing's full rupee amount may be written in crore", () => {
  const given = { facts: ["Cummins India: The order demands Rs. 18,88,45,808 for GST."], names: ["Cummins India"], question: "" };
  assert.deepEqual(problemsWith("Cummins India got a tax demand of ₹18.9 crore.", given), []);
  assert.notDeepEqual(problemsWith("Cummins India got a tax demand of ₹189 crore.", given), []);
});
