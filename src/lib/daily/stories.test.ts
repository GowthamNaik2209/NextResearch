import assert from "node:assert/strict";
import { test } from "node:test";
import { NOISE_TITLE } from "@/lib/live/news";
import {
  brief30, fitHeadline, highInLastSessions, indexHeadline, largestBy, leadHeadline, monthMovePct, nextSpotlight,
  pickLeadIndustry, weekWindowIst, pickLeadNames, rankStories, spotlightOrder, spotlightReturns, storiesAfterLead, storyLead, type StoryCandidate,
} from "./stories";
import type { EditionData } from "./types";

const cand = (o: Partial<StoryCandidate>): StoryCandidate => ({
  kind: "headline", ticker: "AAA", industry: "autos", text: "A story", source: "Mint", url: "https://x/a", ts: 1,
  mcapCr: 50_000, sizePctOfRevenue: null, outlets: 1, movePct: null, ...o,
});

test("leadHeadline up and down", () => {
  const up = leadHeadline({ niftyPct: 0.865, niftyClose: 25921.2, industry: { slug: "itservices", ret: 2.5 }, names: [{ name: "TCS", pct: 4.66 }, { name: "Infosys", pct: 4.32 }, { name: "HCL Tech", pct: 5.09 }] });
  assert.equal(up, "IT lifts the Nifty 0.9% to 25,921 as TCS, Infosys and HCL Tech climb 4–5%");
  const down = leadHeadline({ niftyPct: -0.865, niftyClose: 25921.2, industry: { slug: "itservices", ret: -2.5 }, names: [{ name: "TCS", pct: -4.66 }, { name: "Infosys", pct: -4.32 }] });
  assert.equal(down, "IT drags the Nifty 0.9% to 25,921 as TCS and Infosys fall 4–5%");
});

test("lead picks follow the Nifty's direction", () => {
  assert.deepEqual(pickLeadIndustry([{ slug: "a", ret: 3 }, { slug: "b", ret: -4 }, { slug: "c", ret: 1 }], 0.5), { slug: "a", ret: 3 });
  assert.deepEqual(pickLeadIndustry([{ slug: "a", ret: 3 }, { slug: "b", ret: -4 }], -0.5), { slug: "b", ret: -4 });
  assert.equal(pickLeadIndustry([{ slug: "a", ret: 3 }], -1), null);
  const names = pickLeadNames([{ name: "S", mcapCr: 1, pct: 2 }, { name: "L", mcapCr: 9, pct: 1 }, { name: "X", mcapCr: 99, pct: -1 }, { name: "M", mcapCr: 5, pct: 3 }], 1, 2);
  assert.deepEqual(names.map((n) => n.name), ["L", "M"]);
});

test("rankStories: one per company, two per industry, noise dropped, material filing first", () => {
  const out = rankStories([
    cand({ ticker: "A", text: "A one", url: "u1", outlets: 3 }),
    cand({ ticker: "A", text: "A two", url: "u2", outlets: 2 }),
    cand({ ticker: "B", text: "B one", url: "u3" }),
    cand({ ticker: "C", text: "C one", url: "u4" }),
    cand({ ticker: "D", industry: "banks", text: "Citi downgrades D, cuts target to ₹1,500", url: "u5", outlets: 9 }),
    cand({ ticker: "E", industry: "pharma", kind: "filing", text: "E wins order", url: "u6", mcapCr: 1000, sizePctOfRevenue: 12 }),
  ]);
  assert.equal(out[0].ticker, "E");
  assert.equal(out.filter((s) => s.ticker === "A").length, 1);
  assert.equal(out.filter((s) => s.sectorSlug === "autos").length, 2);
  assert.ok(!out.some((s) => s.ticker === "D"));
  assert.equal(rankStories([cand({ ticker: "Z", industry: "z1" }), cand({ ticker: "Y", industry: "z2" })], 1).length, 1);
});

test("NOISE_TITLE drops broker stock calls (target prices, buy/sell/hold ratings)", () => {
  for (const h of [
    "Citi downgrades Infosys, cuts target to ₹1,500",
    "Jefferies upgrades HDFC Bank to buy, target ₹2,100",
    "Nomura downgrades Tata Motors to reduce",
    "Morgan Stanley upgrades Titan to overweight",
    "CLSA retains buy rating on ITC",
    "Nomura downgrades Tata Motors, target cut to Rs 600",
    "Kotak upgrades Zomato to 'buy' from 'add'",
    "Motilal Oswal sets target of ₹1,850 on Trent",
    "Jefferies target price raised to Rs. 2,450.50",
  ]) assert.ok(NOISE_TITLE.test(h), h);
  assert.ok(!NOISE_TITLE.test("Infosys wins a large deal"));
});

test("NOISE_TITLE keeps credit-rating news and policy targets", () => {
  for (const h of [
    "ICRA upgrades Tata Power's rating to AA+",
    "ICRA upgrades Tata Steel's credit rating to AA+",
    "CRISIL upgrades Bajaj Finance to AAA",
    "CARE Ratings downgrades Vodafone Idea bonds rating",
    "India Ratings downgrades Vedanta's bank loans to A",
    "Moody's downgrades Vedanta outlook",
    "Moody's upgrades India's sovereign rating outlook to positive",
    "Fitch upgrades Adani Ports rating",
    "S&P upgrades India to BBB",
    "Government upgrades solar capacity target",
    "Government raises renewable energy target to 500 GW",
    "Reliance upgrades its Jamnagar refinery to add 2 million tonnes",
    "Power Grid upgrades lines to reduce transmission losses",
    "Government raises capex target to ₹11 lakh crore",
    "Centre sets disinvestment target of ₹47,000 crore for FY27",
    "DIPAM misses divestment target of Rs 51,000 crore",
    "Tata Motors sets revenue target of ₹1 lakh crore by FY30",
    "Adani Green sets target of Rs 2 trillion investment",
    "Sebi puts on hold rating agency rules",
  ]) assert.ok(!NOISE_TITLE.test(h), h);
});

test("fitHeadline", () => {
  const h100 = "word ".repeat(19).trim() + " abcd";
  assert.equal(h100.length, 99);
  assert.equal(fitHeadline("x".repeat(100)), "x".repeat(100));
  const long = "alpha beta gamma delta ".repeat(7).trim();
  const cut = fitHeadline(long);
  assert.ok(long.length > 130 && cut.length <= 110 && !cut.includes("…"));
  assert.ok(long.startsWith(cut) && long[cut.length] === " ");
});

const base: EditionData = {
  market: { nifty: 25921.2, niftyPct: 0.87, sensex: 85000, sensexPct: 0.8, vix: 12, vixPct: 1, breadth: null, fii: { day: -500, month: -3000 }, dii: { day: 900, month: 4000 }, niftyMonth: [] },
  stories: [
    { headline: "S1", source: "Mint", url: "u", publishedAt: "", ticker: null, companyName: null, companySlug: null, sectorSlug: null, score: 1 },
    { headline: "S2", source: "Mint", url: "u", publishedAt: "", ticker: null, companyName: null, companySlug: null, sectorSlug: null, score: 1 },
    { headline: "S3", source: "Mint", url: "u", publishedAt: "", ticker: null, companyName: null, companySlug: null, sectorSlug: null, score: 1 },
  ],
};

test("brief30 gives five lines; closed day has no market or flows line but a spotlight line", () => {
  const open = brief30(base, true);
  assert.equal(open.length, 5);
  assert.ok(open[0].startsWith("Nifty 25,921"));
  assert.ok(open.some((l) => l.startsWith("FII")));
  const closed = brief30({
    stories: base.stories,
    spotlight: { slug: "autos", name: "Automobiles", asOf: "2026-12-05", returns: [{ period: "1M", basketPct: 4.2, niftyPct: 1.1 }], largest: [], highsThisWeek: [], headlines: [], filings: [] },
  }, false, "Alert line");
  assert.equal(closed.length, 5);
  assert.ok(!closed.some((l) => /^(Nifty|FII)/.test(l)));
  assert.equal(closed.filter((l) => l.startsWith("Spotlight:")).length, 1);
  assert.equal(closed[4], "Alert line");
  assert.equal(brief30({}, true).length, 0);
});

test("brief30: market day with failed market part has no market line; closed day without spotlight has no filler", () => {
  const failed = brief30({ stories: base.stories }, true);
  assert.ok(failed.length >= 3 && failed.every((l) => !/^Nifty|^Market/.test(l)));
  const noSpot = brief30({ stories: base.stories }, false);
  assert.ok(noSpot.every((l) => !/pot ?light/i.test(l) && !/^No /.test(l)));
  assert.deepEqual(noSpot, ["In the news: S1", "In the news: S2", "In the news: S3"]);
});

test("rankStories never guesses a company slug", () => {
  const [a, b] = rankStories([cand({ ticker: "A", industry: "x", text: "Story A" }), cand({ ticker: "B", industry: "y", text: "Story B", companySlug: "b-co", companyName: "B Co", outlets: 0 })]);
  const by = Object.fromEntries([a, b].map((s) => [s.ticker, s]));
  assert.equal(by.A.companySlug, null);
  assert.equal(by.B.companySlug, "b-co");
  assert.equal(by.B.companyName, "B Co");
});

test("storyLead: the top story as the lead, marked by its url; the dek never says markets were closed", () => {
  const l = storyLead(base.stories![0]);
  assert.equal(l.headline, "S1");
  assert.equal(l.storyUrl, "u");
  assert.match(l.dek, /Mint/);
  assert.doesNotMatch(l.dek, /closed/i);
});

const own = (h: string) => ({ ...base.stories![0], headline: h, url: `https://x/${h}` });

test("a story that leads is not repeated: not in the top stories, not in In 30 seconds", () => {
  const stories = ["S1", "S2", "S3", "S4"].map(own);
  const data: EditionData = { stories, lead: storyLead(stories[0]) };
  assert.deepEqual(storiesAfterLead(data).map((s) => s.headline), ["S2", "S3", "S4"]);
  const closed = brief30(data, false);
  assert.equal(closed[0], "In the news: S2", "a different first line from the lead");
  assert.ok(!closed.some((l) => l.includes("S1")), "the lead is not an In 30 seconds line");
  const degraded = brief30(data, true);
  assert.ok(!degraded.some((l) => l.includes("S1")));
  // A market lead is not a story: every story stays.
  const market: EditionData = { stories, lead: { headline: "IT lifts the Nifty", dek: "" } };
  assert.equal(storiesAfterLead(market).length, 4);
  assert.equal(brief30(market, false)[0], "In the news: S1");
});

test("nextSpotlight rotates, wraps and skips", () => {
  const o = ["autos", "banks", "itservices"];
  assert.equal(nextSpotlight(o, "banks", () => true), "itservices");
  assert.equal(nextSpotlight(o, "itservices", () => true), "autos");
  assert.equal(nextSpotlight(o, "autos", (s) => s !== "banks"), "itservices");
  assert.equal(nextSpotlight(o, null, () => true), "autos");
  assert.deepEqual(spotlightOrder(["b", "a", "b"]), ["a", "b"]);
});

test("spotlight helpers", () => {
  assert.deepEqual(largestBy([{ mcapCr: 1 }, { mcapCr: null }, { mcapCr: 9 }], 2), [{ mcapCr: 9 }, { mcapCr: 1 }]);
  const bars = [{ day: "2026-11-05", close: 100 }, { day: "2026-12-04", close: 110 }];
  assert.equal(monthMovePct(bars, "2026-12-05")?.toFixed(1), "10.0");
  assert.equal(monthMovePct([{ day: "2026-12-04", close: 110 }], "2026-12-05"), null);
  const r = spotlightReturns({ "1M": { autos: { ret: 5, vs: 2 } } }, "autos");
  assert.deepEqual(r[1], { period: "1M", basketPct: 5, niftyPct: 3 });
  assert.deepEqual(r[0], { period: "1W", basketPct: null, niftyPct: null });
  const hist = Array.from({ length: 205 }, (_, i) => ({ day: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), close: 100, high: 100, low: 99, volume: 1 }));
  const asOf = hist[204].day;
  assert.equal(highInLastSessions(hist, asOf), false);
  assert.equal(highInLastSessions([...hist.slice(0, 203), { ...hist[203], close: 120, high: 120 }, hist[204]], asOf), true);
});

test("weekWindowIst covers the seven IST days ending on D", () => {
  const { from, to } = weekWindowIst("2026-12-06");
  const inside = (iso: string) => Date.parse(iso) >= from.getTime() && Date.parse(iso) < to.getTime();
  assert.ok(inside("2026-12-06T23:59:00+05:30"));
  assert.ok(!inside("2026-12-07T00:10:00+05:30"));
  assert.ok(inside("2026-11-30T00:00:00+05:30"));
  assert.ok(!inside("2026-11-29T23:59:00+05:30"));
});

test("rankStories can lift the per-industry cap", () => {
  const cs = ["A", "B", "C", "D"].map((t) => cand({ ticker: t, url: t, text: `Story ${t}` }));
  assert.equal(rankStories(cs, 5).length, 2);
  assert.equal(rankStories(cs, 5, 5).length, 4);
});

test("lead headlines: a tiny Nifty move is flat or 0.0%, never NaN", () => {
  assert.equal(indexHeadline(5e-7, 25921.2), "The Nifty ends flat at 25,921");
  assert.equal(indexHeadline(-3e-7, 25921.2), "The Nifty ends flat at 25,921");
  const lead = leadHeadline({ niftyPct: 5e-7, niftyClose: 25921.2, industry: { slug: "itservices", ret: 0.1 }, names: [] });
  assert.equal(lead, "IT lifts the Nifty 0.0% to 25,921");
  assert.doesNotMatch(indexHeadline(Infinity, 25921.2), /NaN/);
  assert.doesNotMatch(indexHeadline(0.5, NaN), /NaN/);
});

test("brief30: tiny and non-finite figures never print NaN", () => {
  const lines = brief30({
    market: { ...base.market!, niftyPct: 5e-7, sensexPct: Infinity },
    afterBell: [{ key: "k", ticker: "T", companyName: "T Co", slug: "", sectorSlug: null, type: "orders", subject: "Order", summary: "", url: "u", filedAt: "", valueCr: 1, sizePct: Infinity, sizeBasis: "revenue", premiumPct: null, relatedParty: false, sizeLine: null, lateOn: null }],
    spotlight: { slug: "autos", name: "Automobiles", asOf: "2026-12-05", returns: [{ period: "1M", basketPct: -2e-7, niftyPct: NaN }], largest: [], highsThisWeek: [], headlines: [], filings: [] },
  }, true);
  assert.doesNotMatch(lines.join("\n"), /NaN|Infinity/);
  assert.equal(lines[0], "Nifty 25,921, 0.00%; Sensex not available");
  const closed = brief30({ spotlight: { slug: "autos", name: "Automobiles", asOf: "2026-12-05", returns: [{ period: "1M", basketPct: -2e-7, niftyPct: NaN }], largest: [], highsThisWeek: [], headlines: [], filings: [] } }, false);
  assert.doesNotMatch(closed.join("\n"), /NaN|Infinity/);
});

test("In 30 seconds does not repeat the after-the-bell filing as an In the news line", () => {
  const stories = ["S1", "S2", "S3", "S4"].map(own);
  const after = { key: "k", ticker: "AFFLE", companyName: "Affle 3i", slug: "", sectorSlug: null, type: "deals", subject: "General Updates",
    summary: "Affle 3i Limited provides an update on the Perion deal. More.", url: stories[1].url, filedAt: "2026-12-20T14:26:00.000Z", valueCr: null,
    sizePct: null, sizeBasis: null, premiumPct: null, relatedParty: false, sizeLine: "Value not stated", lateOn: null };
  const data: EditionData = { stories, lead: storyLead(stories[0]), afterBell: [after] };
  for (const marketDay of [false, true]) {
    const lines = brief30(data, marketDay);
    assert.equal(lines.filter((l) => l.includes("S2")).length, 0, "the after-bell filing is not also In the news");
    assert.ok(lines.includes("After the bell: Affle 3i provides an update on the Perion deal"), lines.join(" | "));
  }
});

test("fitHeadline does not end on a dangling word", () => {
  const t = "Zen Technologies announced Board approval for the acquisition of majority stakes in Dashagriv Aerospace and Traana Technologies";
  assert.equal(fitHeadline(t), "Zen Technologies announced Board approval for the acquisition of majority stakes in Dashagriv Aerospace");
});

test("In 30 seconds: the after-the-bell line is never the lead's company, and no In the news line repeats its company", () => {
  const s = (headline: string, ticker: string) => ({ ...own(headline), ticker });
  const filing = (ticker: string, companyName: string, subject: string, url: string) => ({
    key: url, ticker, companyName, slug: "", sectorSlug: null, type: "ratings", subject, summary: "", url, filedAt: "2026-12-13T14:00:00.000Z",
    valueCr: null, sizePct: null, sizeBasis: null, premiumPct: null, relatedParty: false, sizeLine: null, lateOn: null,
  });
  // The lead is L&T Tech's filing; Affle's news story and Affle's filing are the same company.
  const lead = s("LTTS: Credit Rating", "LTTS");
  const stories = [lead, s("Affle 3i updates on Perion", "AFFLE"), s("Prime Focus: Change in Director(s)", "PFOCUS"), s("Hero story", "HEROMOTOCO")];
  const data: EditionData = {
    stories, lead: storyLead(lead),
    afterBell: [filing("LTTS", "L&T Technology Services", "Credit Rating", lead.url), filing("AFFLE", "Affle 3i", "Acquisition", "https://x/affle-filing")],
  };
  const lines = brief30(data, false);
  assert.ok(!lines.some((l) => l.includes("L&T Technology Services")), lines.join(" | "));
  assert.ok(lines.includes("After the bell: Affle 3i, Acquisition"), lines.join(" | "));
  assert.ok(!lines.some((l) => l.startsWith("In the news: Affle")), lines.join(" | "));
});

test("a story from a company with no industry carries no industry, not the ranking's placeholder key", () => {
  const [s] = rankStories([cand({ ticker: "PFOCUS", industry: "?PFOCUS" })]);
  assert.equal(s.sectorSlug, null);
});

test("one article tagged to two companies is one story", () => {
  const text = "Adani Power, HAL, Vedanta among 10 best all-round wealth creators in 5 years";
  const out = rankStories([cand({ ticker: "ADANIPOWER", industry: "energy", text, url: "u1" }), cand({ ticker: "HAL", industry: "aerospace", text, url: "u2" }), cand({ ticker: "X", industry: "banks", text: "Other" })]);
  assert.deepEqual(out.map((s) => s.headline).sort(), ["Other", text].sort());
});
