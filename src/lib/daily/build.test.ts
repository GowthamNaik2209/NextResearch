import test from "node:test";
import assert from "node:assert/strict";
import type { StoredFiling, StoredHeadline } from "@/generated/prisma/client";
import type { DealView } from "@/lib/flows/query";
import {
  assembleEdition, buildGate, canWrite, checkCovers, closedPart, expectedQuarter, isMarketDay, keepFromNight, nightUrls, seenByFor, isPreviewDay, holidayListNote, lastEditionOf, mergeRetry, oneFeature, quietIndustries, usableStrip, withPreview, withSpotlight, writeGate,
  type CompanyFacts, type EditionInputs,
} from "./build";
import { buildCovers, editionDateFor, publishAtFor } from "./dates";
import { indexHeadline } from "./stories";
import type { Bar } from "./tape";
import type { PreviewPart, SpotlightPart, Story } from "./types";

const D = "2026-12-07";
const PREV = "2026-12-06";
const at = (hhmm: string, day = D) => new Date(`${day}T${hhmm}:00+05:30`);

const head = (o: Partial<StoredHeadline> = {}): StoredHeadline => ({
  url: "https://news/1", ticker: "AAA", sectorSlug: "itservices", headline: "AAA signs a cloud deal with a US bank", source: "Mint",
  publishedAt: at("10:00"), fetchedAt: at("18:00"), editionCovers: null, ...o,
});
const filing = (o: Partial<StoredFiling> = {}): StoredFiling => ({
  key: "https://nse/k1.pdf", ticker: "AAA", type: "orders", subject: "Bagging/Receiving of orders/contracts",
  summary: "AAA has received an order worth Rs 500 crore from a state utility", url: "https://nse/k1.pdf",
  filedAt: at("16:00"), valueCr: 500, editionCovers: null, ...o,
});

const co = (name: string, home: string, mcapCr: number, o: Partial<CompanyFacts> = {}): CompanyFacts => ({
  name, slug: name.toLowerCase(), home, revenueCr: 5000, netProfitCr: 600, mcapCr, fy: 2026, ...o,
});
const companies = new Map<string, CompanyFacts>([
  ["AAA", co("Alpha Tech", "itservices", 90_000)],
  ["BBB", co("Beta Bank", "banks", 200_000)],
  ["CCC", co("Gamma Pharma", "pharma", 40_000)],
]);
const modules = ["itservices", "banks", "pharma", "autos", "defenceproc"].map((slug) => ({ slug, name: slug }));

// Two sessions per stock: the Friday before and the covered Monday.
const twoBars = (fri: number, mon: number): Bar[] => [
  { day: "2026-12-04", close: fri, high: fri, low: fri, volume: 1000 },
  { day: D, close: mon, high: mon, low: mon, volume: 1000 },
];
const niftyBars: Bar[] = [
  { day: "2026-11-06", close: 25_400, high: null, low: null, volume: null },
  { day: "2026-12-04", close: 25_700, high: null, low: null, volume: null },
  { day: D, close: 25_921, high: null, low: null, volume: null },
];

// A closed day: no Nifty session for D in the price store, and NSE posted no bhavcopy or VIX close for it.
const closedDay: Partial<EditionInputs> = { nifty: niftyBars.filter((b) => b.day !== D), indices: [], breadth: null, vix: null, flows: null };

const inputs = (o: Partial<EditionInputs> = {}): EditionInputs => ({
  covers: D,
  nifty: niftyBars,
  indices: [
    { name: "Nifty 50", close: 25_921, change: 221, pct: 0.86 },
    { name: "Sensex", close: 85_100, change: 600, pct: 0.71 },
  ],
  flows: { day: D, fiiNetCr: -1200, diiNetCr: 2500, fiiMonthCr: -3000, diiMonthCr: 9000 },
  breadth: { up: 1506, down: 1424, flat: 80 },
  vix: { close: 11.2, prev: 11.5 },
  global: [{ key: "brent", label: "Brent crude", value: 63.1, change: 0.4, day: D, unit: "$/bbl" }],
  basket1D: { itservices: 2.5, banks: 0.27, pharma: -0.3, autos: 0.1, defenceproc: -0.37 },
  bars: new Map([["AAA", twoBars(100, 104)], ["BBB", twoBars(200, 201)], ["CCC", twoBars(50, 49)]]),
  headlines: [],
  filings: [],
  late: [],
  lateHeadlines: [],
  deals: [],
  results: [],
  ahead: [],
  companyDates: [],
  companies,
  modules,
  with1M: modules.map((m) => m.slug),
  fiiFutures: null,
  previousSpotlight: null,
  ...o,
});

test("every market source down: news only, market sections absent, each missing source noted", () => {
  const headlines = Array.from({ length: 20 }, (_, n) =>
    head({ url: `https://news/${n}`, ticker: `T${n}`, sectorSlug: modules[n % modules.length].slug, headline: `Company ${n} opens a new plant`, publishedAt: at(`1${n % 10}:0${n % 6}`) }),
  );
  const out = assembleEdition(
    inputs({ indices: null, flows: null, breadth: null, vix: null, global: null, basket1D: null, bars: null, deals: null, results: null, ahead: null, companyDates: null, headlines }),
  );
  assert.equal(out.marketDay, true, "the price store still has a Nifty bar for the day");
  assert.equal(out.data.market, undefined);
  assert.equal(out.data.global, undefined);
  assert.equal(out.data.results, undefined);
  assert.equal(out.data.tape, undefined);
  assert.equal(out.data.flows, undefined);
  assert.ok(out.data.stories && out.data.stories.length > 0);
  for (const section of ["market", "flows", "global", "results", "tape", "industries", "ahead"]) {
    assert.ok(out.notes.some((n) => n.startsWith(`${section}: `)), `a note for ${section}`);
  }
  assert.ok(out.notes.some((n) => /index closes/.test(n)));
  assert.ok(out.notes.some((n) => /VIX/.test(n)));
  assert.ok(out.notes.some((n) => /breadth/i.test(n)));
  assert.ok(out.notes.some((n) => /bulk and block deals/.test(n)));
  // A market day whose market part failed leads with the top story, not a "markets were closed" line.
  assert.equal(out.data.lead?.headline, out.data.stories![0].headline);
  assert.doesNotMatch(out.data.lead!.dek, /closed/);
  assert.equal(JSON.stringify(out.data).match(/NaN|undefined/), null);
});

test("a full market day has no notes and fills every market section", () => {
  const out = assembleEdition(inputs({ headlines: [head()] }));
  assert.deepEqual(out.notes, []);
  assert.equal(out.marketDay, true);
  assert.equal(out.spotlight, null);
  assert.equal(out.data.market?.nifty, 25_921);
  assert.equal(out.data.market?.vixPct?.toFixed(2), "-2.61");
  assert.deepEqual(out.data.market?.fii, { day: -1200, month: -3000 });
  assert.deepEqual(out.data.market?.niftyMonth.map((b) => b.day), ["2026-12-04", D], "a month back from the covered day");
  assert.ok(out.data.global && out.data.tape && out.data.flows && out.data.results && out.data.ahead);
  assert.match(out.data.lead!.headline, /^IT lifts the Nifty 0\.9% to 25,921 as Alpha Tech climbs 4%$/);
  assert.match(out.data.lead!.dek, /1,506 stocks rose and 1,424 fell/);
  assert.match(out.data.brief30![0], /^Nifty 25,921, \+0\.86%; Sensex \+0\.71%$/);
});

test("no Nifty bar for the day (weekday holiday): closed day, spotlight picked, market hidden", () => {
  const out = assembleEdition(inputs({ ...closedDay, headlines: [head()], previousSpotlight: "banks" }));
  assert.equal(out.marketDay, false);
  assert.equal(out.data.market, undefined);
  assert.equal(out.data.global, undefined);
  assert.equal(out.data.tape, undefined);
  assert.equal(out.data.flows, undefined);
  // Rotation by slug: autos, banks, defenceproc, itservices, pharma; the one after "banks".
  assert.equal(out.spotlight, "defenceproc");
  assert.deepEqual(out.notes, [], "closed-day market files are not missing sources");
  assert.equal(out.data.lead?.headline, "AAA signs a cloud deal with a US bank");
  // The closed-day line says markets were closed; the dek does not say it again.
  assert.doesNotMatch(out.data.lead!.dek, /closed/i);
  assert.equal(out.data.lead?.storyUrl, out.data.stories![0].url);
  assert.ok(out.data.industries!.every((b) => b.dayPct === null));
  // A module with no 1M basket return is skipped.
  const skip = assembleEdition(inputs({ ...closedDay, previousSpotlight: "banks", with1M: ["autos", "banks", "itservices", "pharma"] }));
  assert.equal(skip.spotlight, "itservices");
});

test("withSpotlight adds the section and its 30-second line", () => {
  const out = assembleEdition(inputs({ ...closedDay, headlines: [head()] }));
  const part: SpotlightPart = {
    slug: "autos", name: "Automobiles", asOf: "2026-12-04",
    returns: [{ period: "1M", basketPct: 4.2, niftyPct: 1.1 }], largest: [], highsThisWeek: [], headlines: [], filings: [],
  };
  const data = withSpotlight(out.data, part);
  assert.equal(data.spotlight?.slug, "autos");
  assert.ok(data.brief30!.some((l) => l.startsWith("Spotlight: Automobiles, +4.2% over a month")));
});

test("late filings sit in their own block and are not counted in the day's filings", () => {
  const late = [filing({ key: "late1", url: "https://nse/late1.pdf", filedAt: at("23:50", PREV) })];
  const today = [filing({ key: "day1", url: "https://nse/day1.pdf" })];
  const lateHeadlines = [head({ url: "https://news/late", ticker: "BBB", headline: "Beta Bank names a new chief", publishedAt: at("23:30", PREV) })];
  const out = assembleEdition(inputs({ filings: today, late, lateHeadlines }));
  assert.deepEqual(out.data.late?.filings.map((f) => [f.key, f.lateOn]), [["late1", PREV]]);
  assert.deepEqual(out.data.late?.headlines.map((h) => h.headline), ["Beta Bank names a new chief"]);
  assert.deepEqual(out.data.filings?.map((f) => f.key), ["day1"]);
  assert.ok(!out.data.afterBell?.some((f) => f.key === "late1"));
  // Late filings are cleaned up like any other: a repeat is dropped.
  const twice = assembleEdition(inputs({ late: [...late, filing({ key: "late2", url: "https://nse/late2.pdf", filedAt: at("23:55", PREV) })] }));
  assert.equal(twice.data.late?.filings.length, 1);
  // No late items, no late block.
  assert.equal(assembleEdition(inputs()).data.late, undefined);
});

test("industries: a bar for every live module, a block only with news or a material filing, quiet count", () => {
  const out = assembleEdition(
    inputs({
      headlines: [head()],
      filings: [
        filing({ key: "b1", ticker: "BBB", type: "deals", subject: "Acquisition", summary: "Beta Bank to acquire a stake in a fintech for Rs 300 crore" }),
        filing({ key: "c1", ticker: "CCC", type: "other", subject: "Disclosure of material issue", summary: "Gamma Pharma received a tax notice" }),
      ],
    }),
  );
  const inds = out.data.industries!;
  assert.deepEqual(inds.map((b) => b.sectorSlug).sort(), modules.map((m) => m.slug).sort());
  assert.deepEqual(inds.map((b) => b.dayPct), [2.5, 0.27, 0.1, -0.3, -0.37], "biggest move first");
  const blocks = inds.filter((b) => b.headlines.length || b.filings.length).map((b) => b.sectorSlug);
  assert.deepEqual(blocks.sort(), ["banks", "itservices"]);
  assert.equal(quietIndustries(inds), 3);
  const it = inds.find((b) => b.sectorSlug === "itservices")!;
  assert.equal(it.name, "IT Services & GCCs");
  assert.equal(it.line, "Alpha Tech +4.00%.");
  assert.equal(inds.find((b) => b.sectorSlug === "pharma")!.line, "");
});

test("after the bell: only filings after 3:30 pm IST on the day, newest first, each with its size line", () => {
  const out = assembleEdition(
    inputs({
      filings: [
        filing({ key: "a1529", url: "u1", filedAt: at("15:29"), summary: "AAA order one worth Rs 100 crore", valueCr: 100 }),
        filing({ key: "a1530", url: "u2", filedAt: at("15:30"), summary: "AAA order two worth Rs 200 crore", valueCr: 200 }),
        filing({ key: "a1605", url: "u3", filedAt: at("16:05"), summary: "AAA has received an order worth Rs 500 crore", valueCr: 500 }),
        filing({ key: "b2140", url: "u4", ticker: "BBB", filedAt: at("21:40"), summary: "Beta Bank has bagged an order from a state body", valueCr: null }),
        filing({ key: "next", url: "u5", filedAt: at("00:10", "2026-12-08"), summary: "AAA order after midnight" }),
      ],
    }),
  );
  assert.deepEqual(out.data.afterBell?.map((f) => f.key), ["b2140", "a1605"]);
  assert.deepEqual(out.data.afterBell?.map((f) => f.sizeLine), ["Value not stated", "10% of FY26 revenue"]);
  assert.equal(out.data.afterBell![1].sizePct, 10);
  assert.equal(out.data.afterBell![1].sizeBasis, "revenue");
  assert.ok(!out.data.filings!.some((f) => f.key === "next"), "nothing dated after the covered day");
  assert.equal(out.data.filings!.length, 4);
  assert.match(out.data.brief30!.join("\n"), /After the bell: Beta Bank/);
});

test("canWrite is false from 12:00:00 am on the edition date, so a build finishing at 12:03 am writes nothing", () => {
  const publishAt = publishAtFor("2026-12-08");
  assert.equal(canWrite(publishAt, new Date("2026-12-07T23:59:59.999+05:30")), true);
  assert.equal(canWrite(publishAt, new Date("2026-12-08T00:00:00.000+05:30")), false);
  assert.equal(canWrite(publishAt, new Date("2026-12-08T00:03:00+05:30")), false);
});

test("expectedQuarter: the latest quarter end strictly before the filing day", () => {
  assert.equal(expectedQuarter("2026-12-07"), "Sep 2026");
  assert.equal(expectedQuarter("2026-10-01"), "Sep 2026");
  assert.equal(expectedQuarter("2026-09-30"), "Jun 2026");
  assert.equal(expectedQuarter("2026-12-31"), "Sep 2026");
  assert.equal(expectedQuarter("2027-01-01"), "Dec 2026");
  assert.equal(expectedQuarter("2026-05-20"), "Mar 2026");
  assert.equal(expectedQuarter("2026-01-15"), "Dec 2025");
});

test("lead: index-only headline when no industry moved the Nifty's way; no stories, no lead on a closed day", () => {
  const out = assembleEdition(inputs({ basket1D: { itservices: -1, banks: -0.2, pharma: -0.3, autos: -0.1, defenceproc: -0.37 } }));
  assert.equal(out.data.lead?.headline, "The Nifty climbs 0.9% to 25,921");
  assert.equal(indexHeadline(-1.26, 25_100.4), "The Nifty falls 1.3% to 25,100");
  assert.equal(indexHeadline(0.04, 25_921.2), "The Nifty ends flat at 25,921");
  const closed = assembleEdition(inputs(closedDay));
  assert.equal(closed.data.lead, undefined);
});

test("slugs come from the company data, never from the ticker", () => {
  const out = assembleEdition(
    inputs({
      ahead: [
        { day: "2026-12-09", kind: "results", label: "Alpha Tech results", ticker: "AAA", slug: null },
        { day: "2026-12-10", kind: "dividend", label: "Zed ex-dividend", ticker: "ZZZ", slug: null },
        { day: "2026-12-11", kind: "ipo", label: "New Co IPO opens", ticker: null, slug: "new-co" },
      ],
      results: [{ ticker: "BBB", companyName: "Beta Bank", slug: "", quarter: "Sep 2026", revenue: null, revenueYoyPct: null, opMarginPct: null, opMarginYoyPts: null, netProfit: null, netProfitYoyPct: null, stockPct: null, volumeMultiple: null, lateOn: null, figuresReady: false }],
      headlines: [head({ ticker: "ZZZ", sectorSlug: "autos", headline: "Zed widens its dealer network" })],
    }),
  );
  assert.deepEqual(out.data.ahead?.map((a) => a.slug), ["alpha tech", null, "new-co"]);
  assert.equal(out.data.results?.reported[0].slug, "beta bank");
  const dated = assembleEdition(inputs({ companyDates: [{ day: "2026-12-20", kind: "results", label: "Alpha Tech results", ticker: "AAA", slug: null }] }));
  assert.deepEqual(dated.data.companyDates?.map((a) => a.slug), ["alpha tech"]);
  const none = assembleEdition(inputs({ companyDates: null }));
  assert.equal(none.data.companyDates, undefined);
  assert.ok(none.notes.some((n) => /company dates/.test(n)));
  assert.equal(out.data.results?.reportedCount, 1);
  const story = out.data.stories!.find((s) => s.ticker === "ZZZ")!;
  assert.equal(story.companySlug, null);
  assert.equal(story.companyName, null);
});

test("money flows: a same-day round trip is netted, a one-sided deal stays", () => {
  const deal = (o: Partial<DealView>): DealView => ({ day: new Date(`${D}T00:00:00Z`), kind: "BULK", ticker: "AAA", client: "Fund A", party: "FII", side: "BUY", quantity: 1, price: 1, valueCr: 50, ...o });
  const out = assembleEdition(
    inputs({
      deals: [
        deal({ side: "BUY", valueCr: 50 }),
        deal({ side: "SELL", valueCr: 49.5 }),
        deal({ ticker: "BBB", client: "Fund B", side: "SELL", valueCr: 120 }),
        deal({ ticker: "CCC", client: "Fund C", side: "BUY", valueCr: 80 }),
        deal({ ticker: "CCC", client: "Fund C", side: "SELL", valueCr: 30 }),
        deal({ day: new Date("2026-12-04T00:00:00Z"), ticker: "CCC", client: "Old", valueCr: 999 }),
      ],
      fiiFutures: { long: 30, short: 70 },
    }),
  );
  assert.deepEqual(out.data.flows?.deals, [
    { ticker: "BBB", side: "sell", client: "Fund B", valueCr: 120 },
    { ticker: "CCC", side: "buy", client: "Fund C", valueCr: 50 },
  ]);
  assert.equal(out.data.flows?.fiiFuturesLongPct, 30);
});

test("mergeRetry keeps what the first build had when the retry lost it, and its notes", () => {
  const first = assembleEdition(inputs({ headlines: [head()] }));
  const retry = assembleEdition(inputs({ headlines: [head(), head({ url: "https://news/2", ticker: "BBB", headline: "Beta Bank raises deposits" })], global: null, vix: null }));
  assert.ok(retry.notes.some((n) => n.startsWith("global: ")));
  const merged = mergeRetry(first, retry);
  assert.deepEqual(merged.data.global, first.data.global);
  assert.equal(merged.data.stories?.length, 2, "the retry's newer stories win");
  assert.equal(merged.data.market?.vix, null, "a present section is the retry's own");
  assert.ok(!merged.notes.some((n) => n.startsWith("global: ")));
  assert.ok(merged.notes.some((n) => /VIX/.test(n)));
  // A changed market-day call takes the retry whole.
  const closed = assembleEdition(inputs(closedDay));
  assert.equal(mergeRetry(first, closed).data.market, undefined);
});

test("buildGate: builds only from 6:00 pm IST to before 12:00:00 am on the edition date", () => {
  const publishAt = publishAtFor("2026-12-08");
  assert.equal(buildGate(publishAt, new Date("2026-12-07T17:59:59+05:30")), "outside-window");
  assert.equal(buildGate(publishAt, new Date("2026-12-07T18:00:00+05:30")), "ok");
  assert.equal(buildGate(publishAt, new Date("2026-12-07T23:15:00+05:30")), "ok");
  assert.equal(buildGate(publishAt, new Date("2026-12-07T23:59:59.999+05:30")), "ok");
  // A build that finishes at 12:03 am checks the gate again before writing: it writes nothing.
  assert.equal(buildGate(publishAt, new Date("2026-12-08T00:03:00+05:30")), "published-already");
  // A run that only starts at 12:03 am covers the new day, whose window has not opened: it reads and writes nothing.
  const late = new Date("2026-12-08T00:03:00+05:30");
  assert.equal(buildCovers(late), "2026-12-08");
  assert.equal(buildGate(publishAtFor(editionDateFor(buildCovers(late))), late), "outside-window");
});

test("checkCovers: the missed-build check looks at the day whose build window opened last", () => {
  assert.equal(checkCovers(new Date("2026-12-07T23:55:00+05:30")), D);
  assert.equal(checkCovers(new Date("2026-12-08T00:20:00+05:30")), D, "a check delayed past midnight still checks the 7th");
  assert.equal(checkCovers(new Date("2026-12-08T17:59:00+05:30")), D);
  assert.equal(checkCovers(new Date("2026-12-08T18:00:00+05:30")), "2026-12-08");
});

test("isMarketDay: the Nifty bar, or NSE's bhavcopy or VIX close for the day", () => {
  const stale = niftyBars.filter((b) => b.day !== D);
  assert.equal(isMarketDay(niftyBars, false, false, D), true);
  assert.equal(isMarketDay(stale, true, false, D), true, "a failed price top-up is not a holiday");
  assert.equal(isMarketDay(stale, false, true, D), true);
  assert.equal(isMarketDay(null, false, true, D), true);
  assert.equal(isMarketDay(stale, false, false, D), false);
  assert.equal(isMarketDay(null, false, false, D), false);
  // In the assembly: a stale store with NSE's files posted is a market day, no spotlight, the gap noted.
  const out = assembleEdition(inputs({ nifty: stale, indices: [], headlines: [head()] }));
  assert.equal(out.marketDay, true);
  assert.equal(out.spotlight, null);
  assert.ok(out.notes.some((n) => n.startsWith("market: ") && /Nifty 50/.test(n)));
  assert.doesNotMatch(out.data.lead!.dek, /closed/);
});

test("a global strip with no Yahoo value is a failed source: hidden, noted, and the first build's strip survives the retry", () => {
  const dead = [
    { key: "brent", label: "Brent crude", value: null, change: null, day: null, unit: "$/bbl" },
    { key: "repo", label: "RBI repo rate", value: 5.25, change: null, day: null, unit: "%" },
  ];
  assert.equal(usableStrip(dead), null);
  assert.equal(usableStrip(null), null);
  const ok = [{ ...dead[0], value: 63.1, change: 0.4, day: D }, dead[1]];
  assert.deepEqual(usableStrip(ok), ok);
  const first = assembleEdition(inputs());
  const retry = assembleEdition(inputs({ global: dead }));
  assert.equal(retry.data.global, undefined);
  assert.ok(retry.notes.some((n) => n.startsWith("global: ")));
  assert.deepEqual(mergeRetry(first, retry).data.global, first.data.global);
});

test("closedPart: the last close's Nifty and Sensex for the closed-day line", () => {
  const closes = [
    { name: "Sensex", close: 85_100.5, change: 600, pct: 0.71 },
    { name: "Nifty 50", close: 25_921.2, change: 221, pct: 0.86 },
  ];
  assert.deepEqual(closedPart("2026-12-04", closes, "2026-12-05"), { lastClose: "2026-12-04", lastEdition: "2026-12-05", nifty: 25_921.2, niftyPct: 0.86, sensex: 85_100.5, sensexPct: 0.71 });
  assert.deepEqual(closedPart("2026-12-04", [], null), { lastClose: "2026-12-04", lastEdition: null, nifty: null, niftyPct: null, sensex: null, sensexPct: null });
});

test("lastEditionOf: the last close's edition only when its row exists and is published", () => {
  const now = new Date("2026-12-07T17:45:00Z"); // 11:15 pm IST on Mon 7 Dec
  const row = (editionDate: string, publishAt: Date) => ({ editionDate: new Date(`${editionDate}T00:00:00Z`), publishAt });
  assert.equal(lastEditionOf(row("2026-12-05", publishAtFor("2026-12-05")), now), "2026-12-05");
  assert.equal(lastEditionOf(null, now), null, "never built (first night after release, or a missed build)");
  assert.equal(lastEditionOf(row("2026-12-05", new Date("2026-12-08T00:00:00Z")), now), null, "built but not yet published");
});

test("writeGate: the staging hook never rewrites a live edition; the cron path is unchanged", () => {
  const now = new Date("2026-12-08T10:00:00Z");
  const soon = new Date("2026-12-08T10:05:00Z");
  const future = new Date("2026-12-08T18:30:00Z");
  const past = new Date("2026-12-08T09:00:00Z");
  assert.equal(writeGate(now, soon, null, true), "ok");
  assert.equal(writeGate(now, soon, future, true), "ok");
  assert.equal(writeGate(now, soon, past, true), "published-already");
  assert.equal(writeGate(now, soon, now, true), "published-already");
  // Cron path: exactly buildGate on the stored row's publishAt, else the computed one.
  const pa = publishAtFor("2026-12-08");
  for (const t of ["2026-12-07T17:00:00+05:30", "2026-12-07T23:15:00+05:30", "2026-12-08T00:03:00+05:30"]) {
    const n = new Date(t);
    assert.equal(writeGate(n, pa, null, false), buildGate(pa, n));
    assert.equal(writeGate(n, pa, future, false), buildGate(future, n));
  }
});

test("a non-finite Nifty move never reaches the lead: the top story leads, and nothing prints NaN", () => {
  const out = assembleEdition(inputs({ headlines: [head()], indices: [{ name: "Nifty 50", close: 25_921, change: 221, pct: Infinity }] }));
  assert.equal(out.data.lead?.headline, "AAA signs a cloud deal with a US bank");
  assert.equal(JSON.stringify(out.data).match(/NaN/), null);
  const tiny = assembleEdition(inputs({ headlines: [head()], indices: [{ name: "Nifty 50", close: 25_921, change: 0, pct: 4e-7 }], basket1D: {} }));
  assert.equal(tiny.data.lead?.headline, "The Nifty ends flat at 25,921");
});

test("a closed day's lead story is said once: not In 30 seconds line 1, not repeated in its lines", () => {
  const headlines = ["AAA signs a cloud deal with a US bank", "Beta Bank opens 40 branches", "Gamma Pharma gets a USFDA nod"].map((h, n) =>
    head({ url: `https://news/${n}`, ticker: ["AAA", "BBB", "CCC"][n], headline: h, publishedAt: at(`1${n}:00`) }),
  );
  for (const out of [assembleEdition(inputs({ ...closedDay, headlines })), assembleEdition(inputs({ indices: null, headlines }))]) {
    const lead = out.data.lead!;
    assert.equal(lead.storyUrl, out.data.stories![0].url);
    assert.notEqual(out.data.brief30![0], `In the news: ${lead.headline}`);
    assert.ok(!out.data.brief30!.some((l) => l.includes(lead.headline)), "the lead is not an In 30 seconds line");
  }
});

test("isPreviewDay: a closed day whose edition comes out on a trading morning previews it; a closed day before another keeps the spotlight", () => {
  assert.equal(isPreviewDay("2026-12-06", false), true, "Sunday: Monday's edition previews Monday");
  assert.equal(isPreviewDay("2026-12-05", false), false, "Saturday: Sunday's edition is a spotlight");
  assert.equal(isPreviewDay("2026-11-24", false), true, "a Tuesday holiday: Wednesday's edition previews Wednesday");
  assert.equal(isPreviewDay("2026-12-25", false), false, "Christmas on a Friday: Saturday's edition is a spotlight");
  assert.equal(isPreviewDay("2026-12-24", false), false, "the day before an NSE holiday: that morning has no trading");
  assert.equal(isPreviewDay("2026-12-04", true), false, "a market day is never a preview");
  // A weekday whose market files all failed reads as closed but is no closed day: no preview (no stale weekend pieces).
  assert.equal(isPreviewDay("2026-12-08", false), false, "a Tuesday with every market source down");
  // assembleEdition carries the flag: Sunday 6 Dec is closed and Monday 7 Dec trades; Monday 7 Dec read as closed is not a preview.
  assert.equal(assembleEdition(inputs({ ...closedDay, covers: "2026-12-06", nifty: niftyBars.filter((b) => b.day < "2026-12-06") })).preview, true);
  assert.equal(assembleEdition(inputs({ ...closedDay })).preview, false);
  assert.equal(assembleEdition(inputs()).preview, false);
  // A year without its full NSE holiday list is flagged in the notes.
  assert.equal(holidayListNote("2026-12-07"), null);
  assert.equal(holidayListNote("2027-03-23"), null);
  assert.match(holidayListNote("2099-03-23")!, /^preview: NSE's 2099 holiday list is not in NSE_HOLIDAYS yet/);
});

const piece = (n: number): Story => ({
  headline: `Dalal Street week ahead: piece ${n}`, source: "Moneycontrol", url: `https://mc/${n}`, publishedAt: "2026-12-06T09:00:00.000Z",
  ticker: null, companyName: null, companySlug: null, sectorSlug: null, score: 0,
});
const preview: PreviewPart = { session: "2026-12-08", articles: [piece(1), piece(2)] };
const spot: SpotlightPart = { slug: "autos", name: "Automobiles", asOf: "2026-12-04", returns: [], largest: [], highsThisWeek: [], headlines: [], filings: [] };

test("withPreview adds What to expect and opens In 30 seconds with its first piece", () => {
  const out = assembleEdition(inputs({ ...closedDay, headlines: [head(), head({ url: "https://news/2", ticker: "BBB", headline: "Beta Bank raises deposit rates" })] }));
  const data = withPreview(out.data, preview);
  assert.equal(data.preview?.articles.length, 2);
  assert.equal(data.brief30![0], "What to expect: Dalal Street week ahead: piece 1 (Moneycontrol)");
  assert.ok(data.brief30!.length <= 5);
});

test("oneFeature: a preview with pieces wins over a spotlight; without pieces the spotlight stays", () => {
  const base = assembleEdition(inputs({ ...closedDay, headlines: [head()] })).data;
  const both = oneFeature({ ...withSpotlight(base, spot), preview }, false);
  assert.equal(both.spotlight, undefined);
  assert.equal(both.preview?.articles.length, 2);
  assert.ok(!both.brief30!.some((l) => l.startsWith("Spotlight:")));
  const empty = oneFeature({ ...withSpotlight(base, spot), preview: { session: "2026-12-08", articles: [] } }, false);
  assert.equal(empty.spotlight?.slug, "autos");
  // A retry that found no pieces keeps the first build's preview; the spotlight it ran is then dropped.
  const merged = mergeRetry({ data: withPreview(base, preview), notes: [], marketDay: false }, { data: withSpotlight(base, spot), notes: [], marketDay: false });
  const final = oneFeature(merged.data, false);
  assert.equal(final.preview?.articles.length, 2);
  assert.equal(final.spotlight, undefined);
});

test("a stored preview without an articles list is a malformed edition (the page reads articles.length)", async () => {
  const { isEditionData } = await import("./read");
  assert.equal(isEditionData({ preview: { session: "2026-12-07", articles: [] } }), true);
  assert.equal(isEditionData({ preview: {} }), false);
  assert.equal(isEditionData({ preview: [] }), false);
});

test("a filing stored before a filing rule was added is checked again, so it never reaches an edition", () => {
  const esop = "JSW Steel Limited intimates that shareholders approved amendments to the ESOP Plan 2021, granting stock options to employees and authorizing the Employees Welfare Trust for secondary market acquisition of equity shares.";
  const out = assembleEdition(
    inputs({
      filings: [
        filing({ key: "esop", url: "u-esop", type: "deals", subject: "Updates", filedAt: at("16:05"), summary: esop }),
        filing({ key: "ok", url: "u-ok", filedAt: at("16:10"), summary: "AAA has received an order worth Rs 500 crore", valueCr: 500 }),
      ],
    }),
  );
  assert.deepEqual(out.data.filings?.map((f) => f.key), ["ok"]);
  assert.ok(!out.data.stories?.some((s) => s.url === "u-esop"));
});

test("a rebuild keeps the night's week ahead, company dates and late arrivals; everything else is the new build's", () => {
  type E = import("./types").EditionData;
  const ahead = [{ day: "2026-12-15", kind: "market", label: "CPI", ticker: null, slug: null }] as NonNullable<E["ahead"]>;
  const prev = { ahead, companyDates: ahead, tape: { highs: [], lows: [], spikes: [], gainers: [], fallers: [] } } as unknown as E;
  const next = { ahead: [], stories: [], late: { filings: [], headlines: [] } } as unknown as E;
  const out = keepFromNight(prev, next);
  assert.equal(out.ahead, ahead);
  assert.equal(out.companyDates, ahead);
  assert.equal(out.tape, undefined, "a wrong section of the old build is not carried over");
  assert.equal(out.late, undefined, "the night had no late arrivals, so the rebuild has none");
  const late = { filings: [], headlines: [] } as unknown as NonNullable<E["late"]>;
  assert.equal(keepFromNight({ ...prev, late }, next).late, late);
  assert.equal(keepFromNight(null, next), next);
});

test("a rebuild reads what the night could: stored by the 11:40 pm retry, or shown by the night's edition", () => {
  assert.equal(seenByFor("2026-12-20").toISOString(), "2026-12-20T18:10:00.000Z");
  const data = { stories: [{ url: "a" }], industries: [{ headlines: [{ url: "b" }], filings: [{ url: "c" }] }], lead: { storyUrl: "a" }, late: { headlines: [{ url: "a" }] } };
  assert.deepEqual(nightUrls(data).sort(), ["a", "b", "c"]);
  assert.deepEqual(nightUrls(null), []);
});
