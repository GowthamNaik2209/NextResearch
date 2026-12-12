// foldSameStory and groupByIndustry: the repeat-folding and industry grouping behind "After the bell".
// The headlines are real ones from the 13 Dec 2026 edition's late arrivals.
import { test } from "node:test";
import assert from "node:assert/strict";
import { foldSameStory, groupByIndustry } from "./clean";

type H = { headline: string; source: string; ticker: string | null; companyName: string | null; publishedAt: string; url: string };
let n = 0;
const h = (ticker: string | null, companyName: string | null, headline: string, source = "Outlet"): H => ({
  headline, source, ticker, companyName, url: `https://x.test/${++n}`, publishedAt: new Date(Date.UTC(2026, 11, 12, 18, 0) - n * 60_000).toISOString(),
});

const SUN = "Sun Pharmaceutical Industries";
const ENTERO = "Entero Healthcare Solutions";

test("one story from many outlets folds into one link that counts the other sources", () => {
  const rows = [
    h("SUNPHARMA", SUN, "Sun Pharma completes $11.75-bn Organon acquisition, creates a top 25 global pharma entity", "The Hindu"),
    h("SUNPHARMA", SUN, "Sun Pharma completes $11.75-bn Organon acquisition, creates a top 25 global pharma entity", "moneycontrol.com"),
    h("SUNPHARMA", SUN, "Sun Pharma completes $11.75 bn Organon buyout; focus shifts to integration", "Business Standard"),
    h("SUNPHARMA", SUN, "Sun Pharma Completes $11.75 Billion Organon Acquisition", "Multibagg AI"),
    h("SUNPHARMA", SUN, "Sun Pharma Completes Acquisition of Organon, Creating a Top 25 Global Pharmaceutical Company", "PR Newswire"),
  ];
  const out = foldSameStory(rows);
  assert.equal(out.length, 1);
  assert.equal(out[0].also.length, 4);
});

test("reworded headlines on the same deal fold; a different story on the same company stays apart", () => {
  const rows = [
    h("ENTERO", ENTERO, "Entero Healthcare Solutions approves Rs 20 crore strategic investment in GenWorks Health", "Business Upturn"),
    h("ENTERO", ENTERO, "Entero to invest ₹20 crore in GenWorks with call option", "Multibagg AI"),
    h("ENTERO", ENTERO, "Entero invests Rs 20 crore for Wipro GE distribution access", "Sahi"),
    h("ENTERO", ENTERO, "Entero Healthcare Announces Proposed ₹20 Crore GenWorks Investment", "TipRanks"),
    h("BEML", "BEML", "BEML to electrify 100-tonne dumper, says govt discussing EV share for mining fleets"),
    h("BEML", "BEML", "BEML to dispatch first bullet train prototype in February: CMD"),
    h("SOUTHBANK", "The South Indian Bank", "The South Indian Bank announces changes in senior management roles"),
    h("SOUTHBANK", "The South Indian Bank", "South Indian Bank appoints Sibi P M as Chief Risk Officer from Dec 30"),
  ];
  const out = foldSameStory(rows);
  const entero = out.filter((o) => o.story.ticker === "ENTERO");
  assert.equal(entero.length, 1, "the four GenWorks headlines are one story");
  assert.equal(entero[0].also.length, 3);
  assert.equal(out.filter((o) => o.story.ticker === "BEML").length, 2, "two different BEML stories");
  assert.equal(out.filter((o) => o.story.ticker === "SOUTHBANK").length, 2, "a reshuffle and one appointment are different news");
});

test("headlines on different companies never fold, even with shared words; the same title on any company does", () => {
  const a = h("BHEL", "Bharat Heavy Electricals", "BHEL bags largest-ever export order for gas turbine generator packages");
  const b = h("SIEMENS", "Siemens", "Siemens bags largest-ever export order for gas turbine generator packages");
  assert.equal(foldSameStory([a, b]).length, 2);
  const c = h("KO1", null, "Coca-Cola, Costco, Colgate-Palmolive, and Procter & Gamble Are Up Over 23% in 2026", "Yahoo Finance");
  const d = h(null, null, "Coca-Cola, Costco, Colgate-Palmolive, and Procter & Gamble Are Up Over 23% in 2026", "aol.com");
  assert.equal(foldSameStory([c, d]).length, 1);
});

test("the kept link is the first to report it; the other outlets are named once, newest first; the list is newest first", () => {
  const at = (r: H, hhmm: string) => ({ ...r, publishedAt: `2026-12-12T${hhmm}:00+05:30` });
  const early = at(h("SUNPHARMA", SUN, "Sun Pharma completes Organon acquisition deal", "Early Outlet"), "18:00");
  const mid = at(h("SUNPHARMA", SUN, "Sun Pharma completes Organon acquisition", "Mid Outlet"), "19:00");
  const late = at(h("SUNPHARMA", SUN, "Sun Pharma completes the Organon acquisition", "Late Outlet"), "21:00");
  const lateAgain = at(h("SUNPHARMA", SUN, "Sun Pharma completes Organon acquisition today", "Late Outlet"), "20:00");
  const other = at(h("BEML", "BEML", "BEML to dispatch first bullet train prototype in February: CMD"), "18:30");
  const out = foldSameStory([late, mid, other, lateAgain, early]);
  assert.deepEqual(out.map((o) => o.story.source), ["Outlet", "Early Outlet"], "BEML (18:30) above Sun (kept at 18:00)");
  assert.deepEqual(out[1].also, ["Late Outlet", "Mid Outlet"]);
});

test("groupByIndustry: followed industries first, then most items, then by name; no industry last", () => {
  const items = [
    { s: "banks" }, { s: "pharma" }, { s: "banks" }, { s: null }, { s: "autos" }, { s: "pharma" }, { s: "banks" }, { s: "metals" },
  ];
  const groups = groupByIndustry(items, (i) => i.s, new Set(["metals"]), (slug) => slug);
  assert.deepEqual(groups.map((g) => [g.slug, g.items.length]), [["metals", 1], ["banks", 3], ["pharma", 2], ["autos", 1], [null, 1]]);
});
