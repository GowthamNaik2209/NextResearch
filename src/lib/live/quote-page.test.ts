import assert from "node:assert/strict";
import { test } from "node:test";
import { isQuotePage } from "./quote-page";
import { isQuotePage as shownQuotePage } from "@/lib/news-display";
import { parseGoogleNewsRss } from "./news";

// Pages seen in stored headlines, Dec 2026: broker quote pages, data profiles, option chains, fund plans and
// machine-written price notes. Each says where a price is, not what happened.
const PAGES = [
  "ICICI Bank Share Price - Live NSE: ICICIBANK Stock Price & Chart",
  "Wipro Share Price",
  "Force Motors Ltd – Share Price, Fundamentals & Ratios",
  "ICICI Bank Limited (IBN) Stock Price and Data",
  "MAHINDRA & MAHINDRA LTD Option Chain - Live MAHINDRA & MAHINDRA LTD Option Chain Data, OI & Price",
  "HDFCBANK Option Chain: Live NSE Option Chain Data, OI & Price",
  "HDFC Bank Corporate Actions: Latest Updates & Details",
  "Canara Robeco Value Fund Regular IDCW Payout",
  "Aditya Birla Sun Life CRISIL IBX SDL Jun 2032 Index Fund -Regular Plan-Growth",
  "Price to earnings ratio of Property Share Investment Trust – BSE:PSTITANIA",
  "P/E at 36.62 vs Industry's 39.32: What the Data Shows for Bharti Airtel Ltd",
  "Force Motors Share Price Fall Streak, Valuation View",
  "MTAR Technologies Ltd. Share Price Rise Streak and Analysis",
  "Supreme Industries Ltd. 52 Week Low Streak and Valuation",
  "Sundaram Finance Share Price: Why It Is Falling, Data Check",
  "Trident Ltd Share Price Update With Fundamental Analysis",
  "Larsen & Toubro Share Price: price action near yearly high",
  "BHEL Share Price Rises 2.68% Today: Key Analysis",
  "Swiggy Ltd Surges 5.75% to Day's High of Rs 201.85 — Outperforms Sector by 4.67 Percentage Points",
  "9,014 Call Contracts Traded on SRF Ltd. as Stock Gains 4.68% Amid Strong Options Flow",
  "Rs 180 and Rs 190 Puts Draw Over 4,600 Contracts on Swiggy Ltd as Stock Climbs Above Rs 196",
  "Sagility Ltd Sees Sharp Open Interest Surge Amid Mixed Price Action",
];
const STORIES = [
  "LG Electronics India share price falls 8% to mark biggest fall on record; Here's why",
  "HDFC Bank Stock Price Slips as Senior Executive Rakesh Singh Resigns After 15 Years Amid Leadership Changes",
  "Max Healthcare Share Price Live Updates: stock rises after Q2",
  "Tata Motors share price: stock jumps 5% after Q2 results",
  "Adani Enterprises shares fall 4.5% after about Rs 11,000-crore block deals; 3.5% equity changes hands",
  "Dr Reddy's shares fall 4% after USFDA setback; here's why Nomura retains its 'Buy' call",
  "Bank of Maharashtra shares plunge 11.5%, suffer biggest single-day fall in two-and-a-half years",
  "Kalpataru Projects Boasts ₹71,846 Cr Orders and an Almost Debt-Free Status",
];

test("quote, data and fund pages are not stories; price news is", () => {
  for (const h of PAGES) assert.ok(isQuotePage(h), h);
  for (const h of STORIES) assert.ok(!isQuotePage(h), h);
});

test("the fetch and the page drop the same quote pages", () => {
  for (const h of [...PAGES, ...STORIES]) assert.equal(shownQuotePage(h), isQuotePage(h), h);
  const xml = `<rss><channel>${PAGES.concat(STORIES)
    .map((t, i) => `<item><title>${t.replace(/&/g, "&amp;")} - Upstox</title><link>https://x/${i}</link><pubDate>Fri, 18 Dec 2026 10:00:00 GMT</pubDate><source url="https://upstox.com">Upstox</source></item>`)
    .join("")}</channel></rss>`;
  const kept = parseGoogleNewsRss(xml, Date.parse("2026-12-18T12:00:00Z")).map((h) => h.headline);
  for (const h of PAGES) assert.ok(!kept.includes(h), h);
});

test("a UK regulatory notice is not an Indian namesake's news", () => {
  const xml = `<rss><channel><item><title>REG - NCC Group PLC - Director/PDMR Shareholding - TradingView</title><link>https://x/1</link><pubDate>Fri, 18 Dec 2026 10:00:00 GMT</pubDate><source url="https://tradingview.com">TradingView</source></item></channel></rss>`;
  assert.deepEqual(parseGoogleNewsRss(xml, Date.parse("2026-12-18T12:00:00Z")), []);
});
