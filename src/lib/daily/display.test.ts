import { test } from "node:test";
import assert from "node:assert/strict";
import { displayLine, plainFiling } from "./display";

test("an NSE filing category in a story line reads in plain words", () => {
  assert.equal(displayLine("Olectra Greentech: Bagging/Receiving of orders/contracts (35% of FY26 revenue)"), "Olectra Greentech wins an order worth 35% of FY26 revenue");
  assert.equal(displayLine("L&T Technology Services: Credit Rating"), "L&T Technology Services reports a credit rating");
  assert.equal(displayLine("Alpha: Credit Rating- Revision"), "Alpha reports a revised credit rating");
  assert.equal(displayLine("After the bell: SBI Life Insurance, Change in Director(s)."), "After the bell: SBI Life Insurance reports a change of directors.");
  assert.equal(displayLine("In the news: PG Electroplast: Commencement of commercial production/operations."), "In the news: PG Electroplast starts commercial production.");
  assert.equal(displayLine("Alpha Tech: quarterly results filed"), "Alpha Tech files its quarterly results");
  // A size that is not one plain share stays in its brackets.
  assert.equal(plainFiling("Beta: Buyback (12% above the day's close · 3% of market value)"), "Beta reports on a share buyback (12% above the day's close · 3% of market value)");
});

test("lines that carry no filing category are left as they are", () => {
  for (const h of [
    "Sun Pharma completes $11.75 billion Organon acquisition, shifts focus to integration",
    "Affle 3i provides an update on the acquisition of Perion Network Ltd by its wholly owned subsidiary",
    "Dividend: what investors should know",
    "Gamma: Acquisition of land parcels cleared",
    "Delta: A subject NSE has not used before",
  ])
    assert.equal(displayLine(h), h);
});

test("a move that rounds to 0.0% is flat, never a lift or a drag", () => {
  assert.equal(
    displayLine("Autos drags the Nifty 0.0% to 25,660 as Maruti Suzuki India, Bajaj Auto and Eicher Motors fall 1–2%"),
    "The Nifty ends flat at 25,660 as Maruti Suzuki India, Bajaj Auto and Eicher Motors fall 1 to 2%",
  );
  assert.equal(displayLine("Capital markets lifts the Nifty 0.0% to 25,932 as BSE climbs 1%"), "The Nifty ends flat at 25,932 as BSE climbs 1%");
  assert.equal(displayLine("IT drags the Nifty 1.0% to 25,280 as TCS and Infosys fall 1–2%"), "IT drags the Nifty 1.0% to 25,280 as TCS and Infosys fall 1 to 2%");
});

test("ranges read 'to' and crore is Cr", () => {
  assert.equal(displayLine("Pharma climbs 0–5%"), "Pharma climbs 0 to 5%");
  assert.equal(displayLine("Buyback at ₹1,400, ₹200 cr"), "Buyback at ₹1,400, ₹200 Cr");
  assert.equal(displayLine("+₹684 cr"), "+₹684 Cr");
  assert.equal(displayLine("a credit line"), "a credit line");
});
