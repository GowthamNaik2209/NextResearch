import assert from "node:assert/strict";
import { test } from "node:test";
import { isStaleHeadline } from "./stale";

const at = (d: string) => Date.parse(`${d}T12:00:00+05:30`);

test("results for a quarter whose season is long over are old news, whatever date the feed gives", () => {
  for (const [h, d] of [
    ["Havells India Q2FY27 Results: Net profit up 11.1% YoY to ₹353 crore", "2026-12-19"],
    ["ICICI Bank profit rises 15.9% to ₹14,805 crore in Q1FY27", "2026-12-19"],
    ["IDFC First Bank Q4 FY26: Net Profit ₹319 Cr, Normalized PAT ₹746 Cr", "2026-12-19"],
    ["Netweb Technologies Q1 FY27: PAT Surges 179.94%, AI Segment Drives Record Revenue", "2026-12-19"],
    ["Cipla vs Natco Pharma Share: P/E, ROE, Q2 FY27 Profit and Valuation", "2026-12-15"],
    ["Bank of Baroda Q1FY27 profit falls 72% on $600M NMC settlement", "2026-12-08"],
    ["EPL Limited H1 FY27 profit falls 54% despite growth", "2026-12-18"],
  ] as const)
    assert.ok(isStaleHeadline(h, at(d), "X"), h);
});

test("a quarter in or near its results season is news", () => {
  for (const [h, d] of [
    ["Havells India Q2FY27 Results: Net profit up 11.1% YoY to ₹353 crore", "2026-10-20"],
    ["Late filer posts Q2 FY27 results", "2026-11-25"],
    ["IndusInd Bank Trading Window Closure Q3 FY27", "2026-12-14"],
    ["Steel stocks rise on Q3 margin hopes", "2026-12-18"],
    ["Coforge targets Q4 FY27 margin of 14%", "2026-12-18"],
    ["Belrise Industries Fined for Q2 FY27 Results Delay", "2026-12-19"],
  ] as const)
    assert.ok(!isStaleHeadline(h, at(d), "X"), h);
});

test("a company whose year does not end in March keeps its own quarter names", () => {
  assert.ok(!isStaleHeadline("ABB India Trading Window Closure Q4 FY2026 Results", at("2026-12-14"), "ABB"));
  assert.ok(isStaleHeadline("ABB India Trading Window Closure Q4 FY2026 Results", at("2026-12-14"), "TCS"));
});

test("an event dated months before the story's date is an old story", () => {
  for (const [h, d] of [
    ["HAL recommends ₹10 dividend per share ahead of Aug 28 AGM", "2026-12-20"],
    ["Azad Engineering sets Sept 29 AGM to approve CEO pay hike", "2026-12-19"],
    ["Mahindra & Mahindra hosting analyst meet on 30 Jul 2026 at 5:30 PM IST", "2026-12-15"],
    ["Coforge board meeting on July 27 to consider results", "2026-12-14"],
    ["Suzlon Energy to attend investor conferences from Aug 19 to Sep 1", "2026-12-19"],
    ["Afcons Infrastructure Dividend 2026: ₹2.00, Record Date 23 Jul", "2026-12-18"],
    ["KEC International schedules 21st AGM on Aug 21, e-voting starts Aug 18", "2026-12-12"],
  ] as const)
    assert.ok(isStaleHeadline(h, at(d), "X"), h);
});

test("dates near the story, ahead of it, or looked back on are fine", () => {
  for (const [h, d] of [
    ["EPL Limited Sets January 18, 2027 Scheme Meeting for Indovida Merger", "2026-12-18"],
    ["EPL Limited Schedules Unsecured Creditor Vote on January 18", "2026-12-18"],
    ["Bandhan Bank's Credit Head Resigns; Last Working Day March 10, 2027", "2026-12-11"],
    ["Intellect Design Arena Reports Limited Cybersecurity Breach on December 8, 2026", "2026-12-09"],
    ["Top gainers and losers, Dec 18: BSE shares rally 9%", "2026-12-18"],
    ["Tata Steel's open offer for 26% in APL Apollo Tubes to open on Jan 15", "2026-12-08"],
    ["HDFC Bank Latest Results: Board to review third quarter earnings on Jan 16", "2026-12-21"],
    ["Stock up 40% since Aug 28 low as orders pile up", "2026-12-18"],
    ["Ujjivan Small Finance Bank Share Price Rises on December 15", "2026-12-15"],
    ["Mahindra names flagship electric SUV Beacon, to unveil on January 11", "2026-12-18"],
    ["Aditya Birla fund holds SDL Jun 2032 papers", "2026-12-18"],
    ["Ather 450 deliveries begin in May", "2026-12-18"],
  ] as const)
    assert.ok(!isStaleHeadline(h, at(d), "X"), h);
});
