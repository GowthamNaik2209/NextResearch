import assert from "node:assert/strict";
import { before, afterEach, test } from "node:test";
import { NOISE_TITLE, cleanSource, isStoryHeadline, feedCompanies, formatNewsDate, getCompanyNews, getLatestNews, isAbout, isCompanyHeadline, isListHeadline, liveForCompany, parseGoogleNewsRss } from "./news";
import { newsAgeLabel } from "./news-date";
import { listCompanyMetrics } from "@/lib/sector-content/insights";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";

// Company figures come from the database (DATABASE_URL), as in the app.
before(installFinancialsFromDatabase);

const NOW = Date.parse("2026-10-13T12:00:00Z");
const item = (title: string, source: string, pub: string, link = "https://news.google.com/rss/articles/X") =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${pub}</pubDate><source url="https://x.test">${source}</source></item>`;
const rss = (...items: string[]) => `<?xml version="1.0"?><rss><channel>${items.join("")}</channel></rss>`;

test("parseGoogleNewsRss strips the ' - Source' suffix, decodes entities and sorts newest first", () => {
  const xml = rss(
    item("Old story - Mint", "Mint", "Mon, 05 Oct 2026 10:00:00 GMT"),
    item("Voltas &amp; Blue Star: Q2 &#39;beat&#39; - Business Standard", "Business Standard", "Mon, 12 Oct 2026 09:00:00 GMT"),
  );
  const [first, second] = parseGoogleNewsRss(xml, NOW);
  assert.equal(first.headline, "Voltas & Blue Star: Q2 'beat'");
  assert.equal(first.source, "Business Standard");
  assert.equal(second.headline, "Old story");
});

test("parseGoogleNewsRss drops price-prediction spam, future-dated and malformed items", () => {
  const xml = rss(
    item("VOLTAS Forecast — Price Target — Prediction for 2027 - TradingView", "TradingView", "Mon, 12 Oct 2026 09:00:00 GMT"),
    item("Stocks to Watch for October 14: Tata Elxsi, BEL, Adani - Mint", "Mint", "Mon, 12 Oct 2026 09:30:00 GMT"),
    item("Sumeet Bagadia's top 3 stocks to buy: HDFC Life, CG Power - Livemint", "Livemint", "Mon, 12 Oct 2026 09:40:00 GMT"),
    item("From the future - Mint", "Mint", "Mon, 01 Jan 2029 09:00:00 GMT"),
    item("No date - Mint", "Mint", "not a date"),
    "<item><title>No link</title></item>",
    item("Real news - Mint", "Mint", "Mon, 12 Oct 2026 08:00:00 GMT"),
  );
  assert.deepEqual(parseGoogleNewsRss(xml, NOW).map((h) => h.headline), ["Real news"]);
});

test("formatNewsDate is relative for today and absolute afterwards", () => {
  assert.equal(formatNewsDate(NOW - 20 * 60_000, NOW), "Just now");
  // (Not exactly 5h: NOW - 5h is 07:00:00 GMT, the date-only stamp tested below.)
  assert.equal(formatNewsDate(NOW - 5 * 3_600_000 - 60_000, NOW), "5h ago");
  assert.match(formatNewsDate(Date.parse("2026-10-02T00:00:00Z"), NOW), /^2 Oct 2026$/);
});

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("getCompanyNews returns live headlines tagged with the company and sector", async () => {
  globalThis.fetch = (async () => ({ ok: true, text: async () => rss(item("CG Power wins big order - Mint", "Mint", new Date().toUTCString())) }) as Response) as typeof fetch;
  const r = await getCompanyNews("CGPOWER");
  assert.equal(r.live, true);
  assert.equal(r.items[0].headline, "CG Power wins big order");
  assert.equal(r.items[0].ticker, "CGPOWER");
  assert.ok(r.items[0].sectorName);
});

test("the news query drops a bracketed part of the name, which no headline quotes", async () => {
  let url = "";
  globalThis.fetch = (async (u: string) => {
    url = decodeURIComponent(String(u));
    return { ok: true, text: async () => rss(item("Horizon Industrial Parks leases 1 msf - Mint", "Mint", new Date().toUTCString())) } as Response;
  }) as typeof fetch;
  await getCompanyNews("HORIZONIND");
  assert.ok(url.includes('"Horizon Industrial Parks" ('), url);
  assert.ok(!url.includes("Blackstone"), url);
});

test("news falls back to the curated seed set when the live feed is down", async () => {
  globalThis.fetch = (async () => ({ ok: false, text: async () => "" }) as Response) as typeof fetch;
  const company = await getCompanyNews("MOTHERSON");
  assert.equal(company.live, false);
  assert.ok(company.items.length > 0, "curated headlines exist for flagship names");
  const feed = await getLatestNews({ limit: 5 });
  assert.equal(feed.live, false);
  assert.ok(feed.items.length > 0);
});

test("a failed fetch falls back to curated news and is only remembered briefly", async () => {
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    return calls === 1 ? ({ ok: false, text: async () => "" } as Response) : ({ ok: true, text: async () => rss(item("Uno Minda wins order - Mint", "Mint", new Date().toUTCString())) } as Response);
  }) as typeof fetch;
  assert.equal((await getCompanyNews("UNOMINDA")).live, false);
  // Within the (short) failure window the fallback is served without hitting the upstream again.
  assert.equal((await getCompanyNews("UNOMINDA")).live, false);
  assert.equal(calls, 1, "the failure window prevents hammering the upstream");
});

test("isAbout keeps headlines about the company and drops market wraps that merely list it", () => {
  const cg = { name: "CG Power & Industrial Solutions", ticker: "CGPOWER" };
  assert.ok(isAbout("CG Power shares: Analyst says book profit on rallies", cg));
  assert.ok(isAbout("CGPOWER hits 52-week high", cg));
  assert.ok(!isAbout("Sensex Advances 0.85% Led by IT and Large Caps; Mixed Sector Performance", cg));
  const motherson = { name: "Samvardhana Motherson International", ticker: "MOTHERSON" };
  assert.ok(isAbout("Motherson arm gets nod to acquire 50.1% stake", motherson), "a single distinctive word is enough");
  const bf = { name: "Bharat Forge", ticker: "BHARATFORG" };
  assert.ok(!isAbout("Bharat Heavy Electricals bags order", bf), "'Bharat' alone does not identify Bharat Forge");
  assert.ok(isAbout("Bharat Forge shares gain 4% as Rs 2,000 crore QIP opens", bf));
});

test("isAbout does not credit a group's flagship with its siblings' news", () => {
  const mm = { name: "Mahindra & Mahindra", ticker: "M&M" };
  assert.ok(!isAbout("Mahindra Holidays accepts Rohit Malik resignation effective Oct 31", mm));
  assert.ok(!isAbout("Mahindra Lifespace Developers shares jump on new project launch", mm));
  assert.ok(!isAbout("Tech Mahindra Q2 results: net profit rises 12%", mm));
  assert.ok(!isAbout("Mahindra & Mahindra Financial Services disbursements grow 8%", mm));
  assert.ok(!isAbout("M&M Financial Services Q2 profit up", mm));
  assert.ok(isAbout("Mahindra & Mahindra Q2 results: profit beats estimates", mm));
  assert.ok(isAbout("M&M shares hit record high on strong SUV sales", mm));
  assert.ok(isAbout("Mahindra launches XUV 7XO at Rs 13.66 lakh", mm), "'Mahindra' alone still means M&M");
  assert.ok(isAbout("Tech Mahindra and M&M lead Nifty gainers", mm), "a sibling elsewhere in the headline does not hide M&M");
});

test("isAbout tells apart companies that share a group or a word in their names", () => {
  const motherson = { name: "Samvardhana Motherson International", ticker: "MOTHERSON" };
  assert.ok(!isAbout("Motherson Sumi Wiring India Q2 profit rises 10%", motherson));
  const msumi = { name: "Motherson Sumi Wiring India", ticker: "MSUMI" };
  assert.ok(isAbout("Motherson Sumi Wiring India Q2 profit rises 10%", msumi));

  const kirlosEng = { name: "Kirloskar Oil Engines", ticker: "KIRLOSENG" };
  assert.ok(!isAbout("Kirloskar Brothers bags Rs 300 crore pump order", kirlosEng));
  assert.ok(!isAbout("Kirloskar Ferrous shares rally", kirlosEng));
  assert.ok(isAbout("Kirloskar Oil Engines Q2 net profit up 18%", kirlosEng));

  const rk = { name: "Ramkrishna Forgings", ticker: "RKFORGE" };
  const sona = { name: "Sona BLW Precision Forgings", ticker: "SONACOMS" };
  assert.ok(isAbout("Ramkrishna Forgings wins export order", rk));
  assert.ok(!isAbout("Ramkrishna Forgings wins export order", sona), "a shared 'Forgings' is not enough");

  const tataPower = { name: "Tata Power", ticker: "TATAPOWER" };
  assert.ok(!isAbout("Tata Steel output rises 6% in Q2", tataPower));
  assert.ok(isAbout("Tata Power commissions 300 MW solar plant", tataPower));
  const tmpv = { name: "Tata Motors Passenger Vehicles", ticker: "TMPV" };
  assert.ok(isAbout("Tata Motors PV sales rise 12% in September", tmpv));
  assert.ok(!isAbout("Tata Motors Commercial Vehicles Q2 volumes dip", tmpv));

  const adaniEnt = { name: "Adani Enterprises", ticker: "ADANIENT" };
  assert.ok(!isAbout("Adani Ports cargo volumes hit record", adaniEnt));
  assert.ok(!isAbout("Adani Green Energy commissions Khavda capacity", adaniEnt));
  assert.ok(isAbout("Adani Enterprises QIP opens today", adaniEnt));

  const bajajAuto = { name: "Bajaj Auto", ticker: "BAJAJ-AUTO" };
  assert.ok(!isAbout("Bajaj Finance AUM grows 25%", bajajAuto));
  assert.ok(isAbout("Bajaj Auto sales up 8% in September", bajajAuto));

  const hal = { name: "Hindustan Aeronautics", ticker: "HAL" };
  assert.ok(!isAbout("Hindustan Unilever Q2 volume growth at 4%", hal));
  assert.ok(isAbout("HAL bags Rs 62,000 crore order for 97 Tejas jets", hal));

  const siemens = { name: "Siemens Ltd", ticker: "SIEMENS" };
  assert.ok(!isAbout("Siemens Energy India shares surge on debut", siemens));
  assert.ok(isAbout("Siemens shares fall after Q2 miss", siemens));
});

test("isAbout matches the short names and spellings headlines actually use", () => {
  const taril = { name: "Transformers & Rectifiers (India)", ticker: "TARIL" };
  assert.ok(isAbout("Transformers and Rectifiers share price jumps 14% after Q2 profit surges", taril));
  assert.ok(!isAbout("Power transformers demand to double by 2030", taril));
  const stl = { name: "Sterlite Technologies", ticker: "STLTECH" };
  assert.ok(isAbout("Sterlite Tech shares gain 5% as arm wins $1.2 billion supply agreement", stl));
  assert.ok(!isAbout("Sterlite Power wins transmission project", stl));
});

test("isAbout handles pharma names: short forms, group siblings and the Sun/SPARC overlap", () => {
  const sun = { name: "Sun Pharmaceutical Industries", ticker: "SUNPHARMA" };
  const sparc = { name: "SPARC (Sun Pharma Advanced Research Company)", ticker: "SPARC" };
  assert.ok(isAbout("Sun Pharma Q2 results: profit rises 12% on specialty sales", sun));
  assert.ok(!isAbout("Sun Pharma Q2 results: profit rises 12% on specialty sales", sparc), "Sun's news is not SPARC's");
  assert.ok(!isAbout("Sun Pharma Advanced Research shares surge on licensing deal", sun));
  assert.ok(isAbout("SPARC shares surge on licensing deal", sparc));
  const torrent = { name: "Torrent Pharmaceuticals", ticker: "TORNTPHARM" };
  assert.ok(isAbout("Torrent Pharma completes JB Chemicals merger", torrent));
  assert.ok(!isAbout("Torrent Power wins 1 GW pumped storage contract", torrent));
  const zydus = { name: "Zydus Lifesciences", ticker: "ZYDUSLIFE" };
  assert.ok(isAbout("Zydus gets USFDA nod for generic drug", zydus));
  assert.ok(!isAbout("Zydus Wellness Q2 volumes rise", zydus));
  const drl = { name: "Dr Reddy's Laboratories", ticker: "DRREDDY" };
  assert.ok(isAbout("Dr. Reddy's Q1 profit beats estimates", drl));
  assert.ok(isAbout("Dr Reddys launches semaglutide in Canada", drl));
  const aartiDrugs = { name: "Aarti Drugs", ticker: "AARTIDRUGS" };
  assert.ok(!isAbout("Aarti Industries shares fall 5%", aartiDrugs));
  assert.ok(!isAbout("Aarti Pharmalabs commissions new API block", aartiDrugs));
});

test("isAbout handles real estate names: REITs, short forms and look-alike words", () => {
  const lodha = { name: "Lodha Developers (Macrotech)", ticker: "LODHA" };
  assert.ok(isAbout("Lodha pre-sales rise 14% in Q2", lodha));
  assert.ok(isAbout("Macrotech Developers raises Rs 3,000 crore via QIP", lodha));
  const embassy = { name: "Embassy Office Parks REIT", ticker: "EMBASSY" };
  assert.ok(isAbout("Embassy REIT leases 1 msf in Bengaluru", embassy));
  assert.ok(!isAbout("US Embassy issues visa advisory", embassy));
  assert.ok(!isAbout("Embassy Developments shares jump 8%", embassy));
  const supreme = { name: "Supreme Industries", ticker: "SUPREMEIND" };
  assert.ok(!isAbout("Supreme Court reserves verdict on builder insolvency case", supreme));
  assert.ok(isAbout("Supreme Industries Q2 pipe volumes up 9%", supreme));
  const sbi = { name: "State Bank of India", ticker: "SBIN" };
  assert.ok(isAbout("SBI cuts home loan rates by 25 bps", sbi));
  assert.ok(!isAbout("SBI Life Q2 VNB margin expands", sbi));
  const finpipe = { name: "Finolex Industries", ticker: "FINPIPE" };
  assert.ok(!isAbout("Finolex Cables wins telecom order", finpipe));
  const mm = { name: "Mahindra & Mahindra", ticker: "M&M" };
  assert.ok(!isAbout("Mahindra Lifespace launches Rs 1,200 crore project in Pune", mm));
});

test("isAbout handles Nifty 50 names: banks and their group companies, the exchange, look-alikes", () => {
  const hdfc = { name: "HDFC Bank", ticker: "HDFCBANK" };
  assert.ok(isAbout("HDFC Bank Q2 profit rises 11%", hdfc));
  assert.ok(!isAbout("HDFC Life Q2 VNB margin expands", hdfc));
  assert.ok(!isAbout("HDFC AMC shares hit record high", hdfc));
  const kotak = { name: "Kotak Mahindra Bank", ticker: "KOTAKBANK" };
  assert.ok(isAbout("Kotak Bank shares jump after Q2 beat", kotak));
  const mm = { name: "Mahindra & Mahindra", ticker: "M&M" };
  assert.ok(!isAbout("Kotak Mahindra Bank shares jump after Q2 beat", mm), "Kotak Mahindra Bank is not M&M");
  const ril = { name: "Reliance Industries", ticker: "RELIANCE" };
  assert.ok(isAbout("Reliance shares rise as Jio tariff hike kicks in", ril));
  assert.ok(isAbout("RIL Q2 results: profit beats estimates", ril));
  assert.ok(!isAbout("Reliance Power shares hit upper circuit", ril));
  assert.ok(!isAbout("Reliance Infrastructure wins arbitration award", ril));
  const bse = { name: "BSE", ticker: "BSE" };
  assert.ok(isAbout("BSE shares surge 8% on record F&O volumes", bse));
  assert.ok(!isAbout("Sensex jumps 600 points as banks rally", bse));
  assert.ok(!isAbout("BSE Sensex ends higher led by IT stocks", bse));
  const indigo = { name: "InterGlobe Aviation (IndiGo)", ticker: "INDIGO" };
  assert.ok(isAbout("IndiGo adds 10 new international routes", indigo));
  assert.ok(!isAbout("Indigo Paints Q2 revenue up 7%", indigo));
  const eternal = { name: "Eternal (Zomato)", ticker: "ETERNAL" };
  assert.ok(isAbout("Zomato parent Eternal's Q2 profit jumps", eternal));
  assert.ok(isAbout("Blinkit adds 300 dark stores in Q2", eternal));
  const hul = { name: "Hindustan Unilever", ticker: "HINDUNILVR" };
  assert.ok(isAbout("HUL Q2 volume growth at 4%", hul));
  assert.ok(!isAbout("Unilever plc names new CEO", hul));
  const itc = { name: "ITC", ticker: "ITC" };
  assert.ok(isAbout("ITC Q2 cigarette volumes grow 6%", itc));
  assert.ok(!isAbout("ITC Hotels Q2 RevPAR rises 12%", itc));
  const bajfin = { name: "Bajaj Finance", ticker: "BAJFINANCE" };
  assert.ok(isAbout("Bajaj Finance AUM grows 25%", bajfin));
  assert.ok(!isAbout("Bajaj Housing Finance Q2 profit up 20%", bajfin));
});

test("isAbout handles the solar and energy listings: look-alike names and parent companies", () => {
  const juniper = { name: "Juniper Green Energy", ticker: "JNPR" };
  assert.ok(isAbout("Juniper Green Energy shares rise after 300 MW hybrid order", juniper));
  assert.ok(!isAbout("Juniper Networks unveils AI-native routers", juniper));
  const ntpcGreen = { name: "NTPC Green Energy", ticker: "NTPCGREEN" };
  const ntpc = { name: "NTPC", ticker: "NTPC" };
  assert.ok(isAbout("NTPC Green Q2 profit jumps 40%", ntpcGreen));
  assert.ok(!isAbout("NTPC Green Q2 profit jumps 40%", ntpc), "NTPC Green's news is not NTPC's");
  const waareeRtl = { name: "Waaree Renewable Technologies", ticker: "WAAREERTL" };
  const waaree = { name: "Waaree Energies", ticker: "WAAREEENER" };
  assert.ok(isAbout("Waaree Renewable Technologies bags ₹800 crore EPC order", waareeRtl));
  assert.ok(!isAbout("Waaree Renewable Technologies bags ₹800 crore EPC order", waaree));
  assert.ok(isAbout("Waaree RTL wins five-year O&M order for 360 MWp solar project", waareeRtl));
  assert.ok(!isAbout("Waaree RTL wins five-year O&M order for 360 MWp solar project", waaree), "Waaree RTL is not Waaree Energies");
  const emmvee = { name: "Emmvee Photovoltaic Power", ticker: "EMMVEE" };
  assert.ok(isAbout("Emmvee shares surge on TOPCon cell expansion", emmvee));
  assert.ok(!isAbout("India's photovoltaic imports fall 20% in Q2", emmvee), "'photovoltaic' alone is not Emmvee");
  const cleanmax = { name: "Clean Max Enviro Energy Solutions", ticker: "CLEANMAX" };
  assert.ok(isAbout("CleanMax signs 150 MW PPA with data centre operator", cleanmax));
  const utl = { name: "Fujiyama Power Systems (UTL Solar)", ticker: "UTLSOLAR" };
  assert.ok(isAbout("Fujiyama Power Q2 results: profit doubles", utl));
  assert.ok(isAbout("UTL Solar launches new hybrid inverter range", utl));
  const jio = { name: "Jio Platforms", ticker: "JPL" };
  assert.ok(isAbout("Jio Platforms shares extend gains after listing", jio));
  assert.ok(isAbout("Jio adds 3 million subscribers in September", jio));
  assert.ok(!isAbout("Jio Financial Services Q2 profit rises", jio));
  assert.ok(!isAbout("Streaming platforms see record IPL viewership", jio), "'platforms' alone is not Jio");
  const zetwerk = { name: "Zetwerk Manufacturing Businesses", ticker: "ZETWERK" };
  assert.ok(isAbout("Zetwerk shares slip below listing price", zetwerk));
  assert.ok(isAbout("Zetwerk wins ₹900 crore solar structures order", zetwerk));
  assert.ok(!isAbout("Manufacturing businesses lead India's PMI rebound", zetwerk), "'manufacturing businesses' alone is not Zetwerk");
  const parasHc = { name: "Paras Healthcare", ticker: "PARASHLTH" };
  const parasDef = { name: "Paras Defence and Space Technologies", ticker: "PARAS" };
  assert.ok(isAbout("Paras Healthcare shares rise 6% after listing", parasHc));
  assert.ok(isAbout("Paras Hospitals opens 300-bed hospital in Kanpur", parasHc));
  assert.ok(!isAbout("Paras Healthcare shares rise 6% after listing", parasDef), "Paras Healthcare is not Paras Defence");
  assert.ok(isAbout("Paras Defence bags ₹120 crore drone order", parasDef));
  assert.ok(!isAbout("Paras Defence bags ₹120 crore drone order", parasHc), "Paras Defence is not Paras Healthcare");
  const horizon = { name: "Horizon Industrial Parks (Blackstone)", ticker: "HORIZONIND" };
  assert.ok(isAbout("Horizon Industrial Parks leases 1 msf to 3PL firm", horizon));
  assert.ok(!isAbout("A new horizon for India's warehousing market", horizon));
});

test("cleanSource shows a bare domain when Google gives a URL as the publisher", () => {
  assert.equal(cleanSource("https://www.siam.in/"), "siam.in");
  assert.equal(cleanSource("www.nseindia.com"), "nseindia.com");
  assert.equal(cleanSource("Business Standard"), "Business Standard");
  assert.equal(cleanSource("Moneycontrol.com"), "moneycontrol.com");
  const xml = rss(`<item><title>SIAM data: PV sales up 4% - https://www.siam.in/</title><link>https://x.test/a</link><pubDate>Mon, 12 Oct 2026 09:00:00 GMT</pubDate><source url="https://www.siam.in/">https://www.siam.in/</source></item>`);
  const [h] = parseGoogleNewsRss(xml, NOW);
  assert.equal(h.source, "siam.in");
  assert.equal(h.headline, "SIAM data: PV sales up 4%");
});

test("quote/profile pages and multi-company round-ups are dropped as noise", () => {
  const pub = "Mon, 12 Oct 2026 09:00:00 GMT";
  const xml = rss(
    item("Tata Motors Limited (TMCV.NS) Stock Price, News, Quote & History - Yahoo Finance", "Yahoo Finance", pub),
    item("NHPC Share Price Live Today - Economic Times", "Economic Times", pub),
    item("Q2 results today: DLF, Tata Elxsi, Indus Towers and more - Mint", "Mint", pub),
    item("Stocks in news: Lodha, Embassy REIT, Havells - Moneycontrol", "Moneycontrol", pub),
    item("DLF share price jumps 5% after strong Q2 bookings - Mint", "Mint", pub),
  );
  assert.deepEqual(parseGoogleNewsRss(xml, NOW).map((h) => h.headline), ["DLF share price jumps 5% after strong Q2 bookings"]);
  assert.ok(!isListHeadline("Lodha Q2: pre-sales up 14%, collections rise, debt falls"), "a story with commas is not a list");
  assert.ok(!isListHeadline("Voltas, Blue Star, Havells shares rally as heatwave lifts AC demand"));
  assert.ok(isListHeadline("Q2 results: DLF, Havells, KEI Industries, Polycab"));
  assert.ok(isListHeadline("Q2 results, October 16: DLF, PNB, LTM, Bajaj Housing Finance, Federal Bank, Urban Company, others to post earnings"));
  assert.ok(isListHeadline("Stocks Under F&O Ban: Ambuja Cements, and Others"));
  const spam = rss(item("Bagmane Prime Office REIT Dividend 2026: ₹1.50 & History - INDmoney", "INDmoney", pub), item("DLF Ltd. is Rated Sell by MarketsMOJO - MarketsMojo", "MarketsMojo", pub));
  assert.deepEqual(parseGoogleNewsRss(spam, NOW), []);
});

test("Tata Motors commercial-vehicle news is not credited to TMPV", () => {
  const tmpv = { name: "Tata Motors Passenger Vehicles", ticker: "TMPV" };
  assert.ok(!isAbout("Tata Motors Limited (TMCV.NS) shares rise on truck demand", tmpv));
  assert.ok(!isAbout("Tata Motors commercial vehicle sales rise 9% in September", tmpv));
  assert.ok(!isAbout("TMCV Q2 results: profit up 12%", tmpv));
  assert.ok(isAbout("Tata Motors PV sales rise 12% in September", tmpv));
  assert.ok(isAbout("TMPV launches Sierra EV", tmpv));
});

test("a sector feed is led by the sector's own players (developers/REITs for real estate)", () => {
  const re = listCompanyMetrics().filter((c) => c.sectorSlug === "realestate");
  const picked = feedCompanies("realestate", re, 12).map((c) => c.ticker);
  assert.equal(picked.length, 12);
  const lead = picked.slice(0, 9);
  for (const t of ["DLF", "LODHA", "PHOENIXLTD", "PRESTIGE", "OBEROIRLTY"]) assert.ok(lead.includes(t), `${t} leads the feed`);
  for (const t of ["ULTRACEMCO", "ASIANPAINT", "HAVELLS", "JSWSTEEL", "AMBUJACEM"]) assert.ok(!lead.includes(t), `${t} is not in the core slots`);
  // Sectors without owner/operator data still get their biggest central names.
  const pharma = listCompanyMetrics().filter((c) => c.sectorSlug === "pharma");
  assert.equal(feedCompanies("pharma", pharma, 5).length, 5);
});

test("stamps without a real time (Google's 07:00 GMT, curated midnights) show the date, never 'Just now'", () => {
  const googleDateOnly = Date.parse("2026-10-13T07:00:00Z");
  assert.equal(formatNewsDate(googleDateOnly, googleDateOnly + 20 * 60_000), "13 Oct 2026");
  assert.equal(formatNewsDate(Date.parse("2026-10-13T00:00:00Z"), NOW), "13 Oct 2026");
  assert.equal(newsAgeLabel("Just now", googleDateOnly, googleDateOnly + 60_000), "13 Oct 2026");
  assert.equal(formatNewsDate(Date.parse("2026-10-13T07:00:12Z"), NOW), "4h ago", "a real 07:00:12 stamp stays relative");
});

test("headline ages are recomputed on the viewer's clock, curated month-only dates are kept", () => {
  const ts = NOW - 30 * 60_000;
  assert.equal(newsAgeLabel("3h ago", ts, NOW), "Just now", "a stale cached label is replaced");
  assert.equal(newsAgeLabel("Just now", NOW - 5 * 3_600_000 - 60_000, NOW), "5h ago");
  assert.equal(newsAgeLabel("Mar 2026", Date.parse("2026-03-01"), NOW), "Mar 2026");
  assert.equal(newsAgeLabel("5h ago", NOW - 30 * 3_600_000, NOW), formatNewsDate(NOW - 30 * 3_600_000, NOW));
});

test("one story from several outlets counts once; Iveco/target-price items are not TMPV or company news", async () => {
  const { sameStory, isAbout: about, parseGoogleNewsRss: parse } = await import("./news");
  const t = Date.parse("2026-10-15T10:00:00Z");
  assert.ok(sameStory({ ticker: "DLF", headline: "DLF Q2 profit rises 15% on strong bookings", ts: t }, { ticker: "DLF", headline: "DLF Q2 Results: net profit up 15% YoY", ts: t + 3_600_000 }));
  assert.ok(!sameStory({ ticker: "DLF", headline: "DLF Q2 profit rises 15%", ts: t }, { ticker: "OBEROIRLTY", headline: "Oberoi Realty Q2 profit rises", ts: t }));
  assert.ok(!sameStory({ ticker: "DLF", headline: "DLF launches luxury project in Gurugram", ts: t }, { ticker: "DLF", headline: "DLF Q2 profit rises 15%", ts: t }));
  const tmpv = { name: "Tata Motors Passenger Vehicles", ticker: "TMPV" };
  assert.ok(!about("Iveco Group shareholders approve Tata Motors' takeover proposals", tmpv));
  const rss = `<rss><channel><item><title>Asian Paints target price raised by brokerage - X</title><link>https://x</link><pubDate>Wed, 14 Oct 2026 10:00:00 GMT</pubDate><source>X</source></item><item><title>Tata Motors stock rises 3.08 percent at a 36.64 price-to-earnings ratio - Y</title><link>https://y</link><pubDate>Wed, 14 Oct 2026 10:00:00 GMT</pubDate><source>Y</source></item></channel></rss>`;
  assert.equal(parse(rss, Date.parse("2026-10-16T00:00:00Z")).length, 0);
});

// The four policies added Oct 2026 brought names that are also ordinary words or share a
// family name with companies we don't cover.
test("isAbout handles the Oct 2026 policy companies' look-alikes", () => {
  const cases: [string, string, string, boolean][] = [
    ["Coal India Q2 profit rises 12%", "Coal India", "COALINDIA", true],
    ["20 Microns bids for rare-earth magnet scheme", "20 Microns", "20MICRONS", true],
    ["GMDC shares jump on rare earth plan", "Gujarat Mineral Development Corporation (GMDC)", "GMDCLTD", true],
    ["Gujarat Mineral Development Corporation Q2 results", "Gujarat Mineral Development Corporation (GMDC)", "GMDCLTD", true],
    ["Midwest Ltd shares surge after listing", "Midwest Ltd", "MIDWESTLTD", true],
    ["Midwest Energy wins solar contract", "Midwest Ltd", "MIDWESTLTD", false],
    ["Bajaj Auto October sales up 8%", "Bajaj Auto", "BAJAJ-AUTO", true],
    ["Bajaj Finance Q2 results beat estimates", "Bajaj Auto", "BAJAJ-AUTO", false],
    ["Bajaj Auto Credit raises Rs 500 crore", "Bajaj Auto", "BAJAJ-AUTO", false],
    ["TVS Motor launches new electric scooter", "TVS Motor", "TVSMOTOR", true],
    ["TVS Srichakra Q2 profit falls", "TVS Motor", "TVSMOTOR", false],
    ["TVS Supply Chain shares slide", "TVS Motor", "TVSMOTOR", false],
    ["Ola Electric shares hit record low", "Ola Electric", "OLAELEC", true],
    ["Ola cab fares rise in Bengaluru", "Ola Electric", "OLAELEC", false],
    ["Krutrim cuts jobs as Ola's AI unit shrinks", "Ola Electric", "OLAELEC", false],
    ["Amber Enterprises gets ECMS nod for PCB plant", "Amber Enterprises India", "AMBER", true],
    ["IMD issues amber alert for Mumbai", "Amber Enterprises India", "AMBER", false],
    ["Hindalco Q2 profit beats estimates", "Hindalco Industries", "HINDALCO", true],
    ["Jyoti CNC Automation order book swells", "Jyoti CNC Automation", "JYOTICNC", true],
    ["Jyoti Structures wins Rs 300 crore order", "Jyoti CNC Automation", "JYOTICNC", false],
    ["PCBL Chemical Q2 results", "PCBL Chemical", "PCBL", true],
    ["Acutaas Chemicals shares rally", "Acutaas Chemicals", "ACUTAAS", true],
    ["BPL Ltd shares surge 10%", "BPL", "BPL", true],
    ["BPL card holders to get free rations", "BPL", "BPL", false],
    ["Ashok Leyland bags army truck order", "Ashok Leyland", "ASHOKLEY", true],
    ["Hinduja Leyland Finance raises Rs 500 crore", "Ashok Leyland", "ASHOKLEY", false],
    ["PG Electroplast shares jump on MPMS nod", "PG Electroplast", "PGEL", true],
    ["Archean Chemical arm SiCSem breaks ground", "Archean Chemical Industries", "ACI", true],
    ["ACI Worldwide results beat estimates", "Archean Chemical Industries", "ACI", false],
    ["Minda Corp shares rise on ECMS approval", "Minda Corporation", "MINDACORP", true],
    ["Spark Minda gets camera module approval", "Minda Corporation", "MINDACORP", true],
    ["Uno Minda Q2 profit rises", "Minda Corporation", "MINDACORP", false],
    ["Kalyani Strategic Systems bags artillery order", "Bharat Forge (Kalyani Strategic Systems)", "BHARATFORG", true],
    ["Kalyani Steels Q2 results", "Bharat Forge (Kalyani Strategic Systems)", "BHARATFORG", false],
    ["Cyient DLM Q2 profit rises", "Cyient Ltd", "CYIENT", false],
    ["ASM International orders surge", "ASM Technologies", "ASMTEC", false],
    ["CG Semi starts pilot line at Sanand", "CG Power & Industrial Solutions", "CGPOWER", true],
    ["Kaynes Semicon ships first chips", "Kaynes Technology", "KAYNES", true],
    ["US Midwest farmers brace for drought", "Midwest Ltd", "MIDWESTLTD", false],
    ["NMDC Steel posts Q2 loss", "NMDC", "NMDC", false],
    ["NMDC raises iron ore prices", "NMDC", "NMDC", true],
    ["TVS Holdings Q2 results", "TVS Motor", "TVSMOTOR", false],
    ["Coal India arm BCCL IPO opens", "Coal India", "COALINDIA", true],
    ["Ola Cabs to cut drivers' commission", "Ola Electric", "OLAELEC", false],
  ];
  for (const [h, name, ticker, want] of cases) assert.equal(isAbout(h, { name, ticker }), want, `${ticker}: ${h}`);
});

test("headlines about a namesake, a sister listing or many stocks at once are left out (Oct 2026 QA)", () => {
  assert.equal(isAbout("CPM Pushes TVK Govt To Release Muslim Prisoners, Free Pricol Life Convicts", { name: "Pricol Ltd", ticker: "PRICOLLTD" }), false);
  assert.equal(isAbout("Pricol Q2 profit rises 18% on two-wheeler demand", { name: "Pricol Ltd", ticker: "PRICOLLTD" }), true);
  assert.equal(isAbout("French billionaire Xavier Niel gets CCI approval to acquire 16.2% stake in Vodafone", { name: "Vodafone Idea Ltd", ticker: "IDEA" }), false);
  assert.equal(isAbout("NTPC Green Energy discloses Q2FY27 results", { name: "NTPC Ltd", ticker: "NTPC" }), false);
  assert.equal(isListHeadline("Rs 235 Dividend, 1 Bonus Issue, 2 Stock Split: 34 stocks to trade ex-date this week"), true);
  assert.equal(isListHeadline("TCS, Trent, Bharti Airtel, BSE: 8 NIFTY50 stocks that delivered more than 10% returns in October"), true);
  const rss = `<rss><channel><item><title>Pricol Dividend History: Last ₹2.00, Yield &amp; Record Dates - Site</title><link>https://example.com/a</link><pubDate>Fri, 30 Oct 2026 10:00:00 GMT</pubDate><source>Site</source></item></channel></rss>`;
  assert.deepEqual(parseGoogleNewsRss(rss, Date.parse("2026-10-31T00:00:00Z")), []);
});

test("a company named after an everyday word needs its business around the word (Skipper, Supreme, Eternal)", () => {
  const skipper = { name: "Skipper", ticker: "SKIPPER" };
  // About the company.
  for (const h of [
    "Skipper Limited Reports Record Q2 Revenue of ₹1,384 Crore",
    "Skipper Share Price Falls 5.13%: Price, Valuation",
    "SKIPPER.NS Q2 2026 Earnings: Revenue Up 20.33% YoY, EPS at ₹18.88 - Earnings Surprise Report",
    "Skipper bags ₹740 crore transmission tower orders",
  ])
    assert.equal(isAbout(h, skipper), true, h);
  // Team captains (Oct 2026, from the stock pop-up).
  for (const h of [
    "Discipline will be key to winning Skipper Cup final - Durutalo",
    "Skipper Shubman Gill reaches New Zealand ahead of five-match ODI series",
    "England skipper shares GRUESOME images of split ear injury after plastic surgery",
    "Tilak Varma Relishes Vice-Captaincy, Actively Shares Insights with Skipper Shreyas Iyer",
    "All Blacks skipper Ardie Savea shares pressure playbook with Kiwis ahead of World Cup",
    '"Those were useful runs": Skipper Iyer hails Prince Yadav\'s cameo with bat after 14-run win over WI',
  ])
    assert.equal(isAbout(h, skipper), false, h);
  const supreme = { name: "Supreme Industries", ticker: "SUPREMEIND" };
  assert.equal(isAbout("Supreme Court stays NCLT order in insolvency case", supreme), false);
  assert.equal(isAbout("Supreme Industries Q2 profit rises 12% on pipes volume", supreme), true);
  const eternal = { name: "Eternal", ticker: "ETERNAL" };
  assert.equal(isAbout("An eternal love story returns to theatres this Diwali", eternal), false);
  assert.equal(isAbout("Eternal shares jump 6% after Blinkit orders surge", eternal), true);
  assert.equal(isAbout("Zomato parent posts record quarter", eternal), true);
  assert.equal(isAbout("Eternal vs Swiggy: How India's two quick commerce and food delivery giants fared in Q2FY27", eternal), true);
});

test("other companies with an everyday word in their name need it in context too (Oct 2026)", () => {
  const mankind = { name: "Mankind Pharma", ticker: "MANKIND" };
  assert.equal(isAbout("Mankind Pharma Q2 profit rises 12%", mankind), true);
  assert.equal(isAbout("A giant leap for mankind: NASA marks moon landing anniversary", mankind), false);
  const prince = { name: "Prince Pipes and Fittings", ticker: "PRINCEPIPE" };
  assert.equal(isAbout("Prince Harry to attend Invictus Games opening", prince), false);
  assert.equal(isAbout("Prince Pipes Q2 results: revenue up 9%", prince), true);
  const jupiter = { name: "Jupiter Wagons Ltd", ticker: "JWL" };
  assert.equal(isAbout("NASA probe sends new images of Jupiter's moons", jupiter), false);
  assert.equal(isAbout("Jupiter Wagons bags ₹950 crore order from Indian Railways", jupiter), true);
});

// The Nov 2026 sectors and policies (hospitals, capital markets, transmission, consumer internet,
// PLI-ACC, green hydrogen) and the extended critical-minerals policy. [headline, name, ticker, about?]
// Every wrong case is reported at once, not just the first.
const check = (cases: [string, string, string, boolean][]) => {
  const wrong = cases.filter(([h, name, ticker, want]) => isAbout(h, { name, ticker }) !== want).map(([h, , ticker, want]) => `${ticker} ${want ? "should" : "should not"} match: ${h}`);
  assert.deepEqual(wrong, []);
};

test("isAbout handles hospital and health-insurance names: people, rivers, highways and everyday words", () => {
  check([
    ["Apollo Hospitals Q2 profit rises 25%; HealthCo demerger on track", "Apollo Hospitals Enterprise", "APOLLOHOSP", true],
    ["Apollo Tyres Q2 profit falls", "Apollo Hospitals Enterprise", "APOLLOHOSP", false],
    ["Enterprise AI spending to double", "Apollo Hospitals Enterprise", "APOLLOHOSP", false],
    ["Narayana Health to buy UK hospital chain", "Narayana Hrudayalaya (Narayana Health)", "NH", true],
    ["Narayana Hrudayalaya Q2 profit rises 20%", "Narayana Hrudayalaya (Narayana Health)", "NH", true],
    ["Narayana Murthy says 70-hour week is needed", "Narayana Hrudayalaya (Narayana Health)", "NH", false],
    ["NHAI awards NH-48 widening contract", "Narayana Hrudayalaya (Narayana Health)", "NH", false],
    ["KIMS Hospitals Q2 profit rises", "Krishna Institute of Medical Sciences (KIMS Hospitals)", "KIMS", true],
    ["Krishna river water dispute flares", "Krishna Institute of Medical Sciences (KIMS Hospitals)", "KIMS", false],
    ["Medical college seats rise 10%", "Krishna Institute of Medical Sciences (KIMS Hospitals)", "KIMS", false],
    ["Medanta parent Global Health Q2 profit up", "Global Health (Medanta)", "MEDANTA", true],
    ["Global Health Q2 profit rises 20%", "Global Health (Medanta)", "MEDANTA", true],
    ["Global health leaders meet in Geneva", "Global Health (Medanta)", "MEDANTA", false],
    ["Rainbow Children's Medicare shares jump 5%", "Rainbow Children's Medicare", "RAINBOW", true],
    ["Rainbow Q2 profit rises 15%", "Rainbow Children's Medicare", "RAINBOW", true],
    ["A rainbow over Mumbai", "Rainbow Children's Medicare", "RAINBOW", false],
    ["US Medicare cuts payments", "Rainbow Children's Medicare", "RAINBOW", false],
    ["Children's hospital opens in Delhi", "Yatharth Hospital & Trauma Care Services", "YATHARTH", false],
    ["Yatharth Hospital Q2 profit rises", "Yatharth Hospital & Trauma Care Services", "YATHARTH", true],
    ["Jupiter Life Line Q2 profit up", "Jupiter Life Line Hospitals", "JLHL", true],
    ["Jupiter Life Line Q2 profit up", "Jupiter Wagons Ltd", "JWL", false],
    ["Jupiter Wagons bags ₹500 crore order", "Jupiter Life Line Hospitals", "JLHL", false],
    ["Jupiter Wagons bags ₹500 crore order", "Jupiter Wagons Ltd", "JWL", true],
    ["Dr Agarwal's Health Care Q2 profit rises", "Dr Agarwal's Health Care", "AGARWALEYE", true],
    ["Anil Agarwal's Vedanta to list aluminium unit", "Dr Agarwal's Health Care", "AGARWALEYE", false],
    ["Dr Agarwal's Eye Hospital Q2 profit rises", "Dr Agarwal's Health Care", "AGARWALEYE", false],
    ["Dr Agarwal, AIIMS cardiologist, explains heart risk", "Dr Agarwal's Health Care", "AGARWALEYE", false],
    ["Manipal Hospitals files for IPO", "Manipal Health Enterprises (Manipal Hospitals)", "MANIPALHOS", true],
    ["Manipal Academy tops university ranking", "Manipal Health Enterprises (Manipal Hospitals)", "MANIPALHOS", false],
    ["CARE Hospitals opens 500-bed unit in Hyderabad", "Aster DM Quality Care", "ASTERDM", true],
    ["Quality Power Q2 profit rises", "Aster DM Quality Care", "ASTERDM", false],
    ["Quality Power Q2 profit rises", "Quality Power Electrical Equipments", "QPOWER", true],
    ["Metropolis of Mumbai gets new metro line", "Metropolis Healthcare", "METROPOLIS", false],
    ["Metropolis Q2 profit rises", "Metropolis Healthcare", "METROPOLIS", true],
    ["Vijaya Diagnostic Q2 profit rises", "Vijaya Diagnostic Centre", "VIJAYA", true],
    ["Techno Electric bags data centre order", "Vijaya Diagnostic Centre", "VIJAYA", false],
    ["Pregnancy test: what hCG levels mean", "HealthCare Global Enterprises (HCG)", "HCG", false],
    ["HCG Q2 profit rises", "HealthCare Global Enterprises (HCG)", "HCG", true],
    ["ICICI Lombard Q2 net profit rises", "ICICI Lombard General Insurance", "ICICIGI", true],
    ["General insurance premiums grow 8%", "ICICI Lombard General Insurance", "ICICIGI", false],
    ["New India Assurance Q2 profit rises", "New India Assurance", "NIACL", true],
    ["Prime Minister's vision of a New India", "New India Assurance", "NIACL", false],
    ["Star Health Q2 profit falls", "Star Health and Allied Insurance", "STARHEALTH", true],
    ["Insurance penetration stays low", "Star Health and Allied Insurance", "STARHEALTH", false],
    ["Medi Assist bags insurer mandate", "Medi Assist Healthcare Services", "MEDIASSIST", true],
    ["AI to assist doctors in diagnosis", "Medi Assist Healthcare Services", "MEDIASSIST", false],
    ["Policybazaar parent PB Fintech Q2 profit triples", "PB Fintech (Policybazaar)", "POLICYBZR", true],
    ["Fintech funding falls 30%", "PB Fintech (Policybazaar)", "POLICYBZR", false],
  ]);
});

test("isAbout handles capital-market names: AMCs vs their group, exchanges in market wraps, quoted brokers and raters", () => {
  check([
    // The AMCs now covered; their life-insurance and banking siblings are not them.
    ["SBI Mutual Fund launches its second SIF", "SBI Funds Management (SBI Mutual Fund)", "SBIFUNDS", true],
    ["SBI Mutual Fund launches its second SIF", "State Bank of India", "SBIN", false],
    ["SBI cuts home loan rates", "SBI Funds Management (SBI Mutual Fund)", "SBIFUNDS", false],
    ["HDFC AMC shares hit record high", "HDFC Asset Management", "HDFCAMC", true],
    ["HDFC AMC shares hit record high", "HDFC Bank", "HDFCBANK", false],
    ["ICICI Prudential AMC shares surge on listing", "ICICI Prudential Asset Management", "ICICIAMC", true],
    ["ICICI Prudential Mutual Fund launches new fund", "ICICI Prudential Asset Management", "ICICIAMC", true],
    ["ICICI Prudential Life Q2 profit rises 12%", "ICICI Prudential Asset Management", "ICICIAMC", false],
    ["Prudential plc Q3 results", "ICICI Prudential Asset Management", "ICICIAMC", false],
    ["Asset management firms see record inflows", "HDFC Asset Management", "HDFCAMC", false],
    ["Nippon India Mutual Fund launches new fund", "Nippon Life India Asset Management", "NAM-INDIA", true],
    ["Nippon Steel to buy US Steel", "Nippon Life India Asset Management", "NAM-INDIA", false],
    ["Canara Robeco AMC shares list at premium", "Canara Robeco Asset Management", "CRAMC", true],
    ["Canara Bank Q2 profit rises", "Canara Robeco Asset Management", "CRAMC", false],
    ["Aditya Birla Sun Life AMC Q2 profit rises", "Aditya Birla Sun Life AMC", "ABSLAMC", true],
    ["Aditya Birla Capital Q2 profit rises", "Aditya Birla Sun Life AMC", "ABSLAMC", false],
    ["Aditya Birla Group to invest Rs 10,000 crore in Odisha", "Aditya Birla Sun Life AMC", "ABSLAMC", false],
    ["UTI AMC Q2 profit rises", "UTI Asset Management", "UTIAMC", true],
    ["Aditya Birla Capital Q2 profit rises", "5paisa Capital", "5PAISA", false],
    ["Capital expenditure rises in FY27", "IIFL Capital Services", "IIFLCAPS", false],
    ["PTC India Financial Services Q2 profit rises", "Jio Financial Services", "JIOFIN", false],
    ["Financial results season begins", "JM Financial", "JMFINANCIL", false],
    ["Prudent fiscal policy needed, says RBI", "Prudent Corporate Advisory Services", "PRUDENT", false],
    ["Prudent Corporate Q2 profit rises", "Prudent Corporate Advisory Services", "PRUDENT", true],
    ["Anand Rathi Wealth Q2 profit up 30%", "Anand Rathi Wealth", "ANANDRATHI", true],
    ["Anand Rathi Share and Stock Brokers IPO opens", "Anand Rathi Wealth", "ANANDRATHI", false],
    // The exchanges: their own news, not every market wrap that names them.
    ["NSE Q2 results: profit rises as options volumes recover", "National Stock Exchange of India (NSE)", "NSE", true],
    ["NSE IPO: SEBI clears draft papers", "National Stock Exchange of India (NSE)", "NSE", true],
    ["SEBI fines NSE over co-location lapse", "National Stock Exchange of India (NSE)", "NSE", true],
    ["Sensex, Nifty close higher on NSE as banks rally", "National Stock Exchange of India (NSE)", "NSE", false],
    ["Sensex, Nifty end higher; NSE advance-decline ratio positive", "National Stock Exchange of India (NSE)", "NSE", false],
    ["Vedanta Aluminium Metal shares debut on NSE after demerger", "National Stock Exchange of India (NSE)", "NSE", false],
    ["NSE: TCS shares rise 2%", "National Stock Exchange of India (NSE)", "NSE", false],
    ["TCS shares rise 2% on NSE, BSE", "BSE", "BSE", false],
    ["TCS shares rise 2% on NSE, BSE", "National Stock Exchange of India (NSE)", "NSE", false],
    ["MCX Q2 profit doubles", "Multi Commodity Exchange of India (MCX)", "MCX", true],
    ["MCX gold rises Rs 500 on firm global cues", "Multi Commodity Exchange of India (MCX)", "MCX", false],
    ["Gold prices on MCX hit record", "Multi Commodity Exchange of India (MCX)", "MCX", false],
    ["Commodity markets rally", "Multi Commodity Exchange of India (MCX)", "MCX", false],
    ["CDSL Q2 profit falls", "Central Depository Services (CDSL)", "CDSL", true],
    ["Central bank holds rates", "Central Depository Services (CDSL)", "CDSL", false],
    ["Securities market regulator tightens F&O rules", "National Securities Depository (NSDL)", "NSDL", false],
    ["CAMS Q2 profit rises 15%", "Computer Age Management Services (CAMS)", "CAMS", true],
    ["Speed cams and dash cams flood market", "Computer Age Management Services (CAMS)", "CAMS", false],
    // Research desks and rating agencies quoted on other companies.
    ["Motilal Oswal Q2 profit jumps 40%", "Motilal Oswal Financial Services", "MOTILALOFS", true],
    ["Motilal Oswal sees 25% upside in Dixon Technologies", "Motilal Oswal Financial Services", "MOTILALOFS", false],
    ["Buy Dixon, says Motilal Oswal", "Motilal Oswal Financial Services", "MOTILALOFS", false],
    ["Motilal Oswal's Siddhartha Khemka says markets to stay volatile", "Motilal Oswal Financial Services", "MOTILALOFS", false],
    ["Nuvama Wealth Q2 profit rises 30%", "Nuvama Wealth Management", "NUVAMA", true],
    ["Nuvama initiates coverage on Bajaj Finance with a buy", "Nuvama Wealth Management", "NUVAMA", false],
    ["Wealth management firms see inflows", "Nuvama Wealth Management", "NUVAMA", false],
    ["JM Financial Q2 profit doubles", "JM Financial", "JMFINANCIL", true],
    ["JM Financial recommends buy on Tata Power", "JM Financial", "JMFINANCIL", false],
    ["Anand Rathi's Jigar Patel recommends buy on SBI", "Anand Rathi Wealth", "ANANDRATHI", false],
    ["CRISIL Q3 results: net profit rises 14%", "CRISIL", "CRISIL", true],
    ["CRISIL sees GDP growth at 6.5% in FY27", "CRISIL", "CRISIL", false],
    ["FY27 GDP growth seen at 6.5%: CRISIL", "CRISIL", "CRISIL", false],
    ["ICRA shares rise after Q2 profit jumps", "ICRA", "ICRA", true],
    ["ICRA expects steel demand to grow 8% in FY27", "ICRA", "ICRA", false],
    ["CARE Ratings Q2 profit up 20%", "CARE Ratings", "CARERATING", true],
    ["CareEdge downgrades Vodafone Idea debt", "CARE Ratings", "CARERATING", false],
    ["CARE Hospitals opens 500-bed unit in Hyderabad", "CARE Ratings", "CARERATING", false],
    ["Credit ratings of PSU banks upgraded", "CARE Ratings", "CARERATING", false],
  ]);
});

test("isAbout handles transmission names: metal prices, foreign parents, InvITs and look-alike words", () => {
  check([
    ["Copper hits record high; Hindustan Copper shares surge", "Hindustan Copper", "HINDCOPPER", true],
    ["Copper prices hit record high as China demand surges", "Hindustan Copper", "HINDCOPPER", false],
    ["Aluminium prices rise on LME", "National Aluminium Company (NALCO)", "NATIONALUM", false],
    ["Aluminium prices rise on LME", "Vedanta Aluminium Metal", "VAML", false],
    ["NALCO-led KABIL gets Argentina nod for lithium drilling", "National Aluminium Company (NALCO)", "NATIONALUM", true],
    ["National Aluminium Q2 profit doubles", "National Aluminium Company (NALCO)", "NATIONALUM", true],
    ["GE Vernova T&D India bags 6 GW HVDC order from POWERGRID", "GE Vernova T&D India", "GVT&D", true],
    ["GE Vernova T&D shares surge on order win", "GE Vernova T&D India", "GVT&D", true],
    ["GE Vernova raises 2026 outlook on gas turbine demand", "GE Vernova T&D India", "GVT&D", false],
    ["GE Vernova Q3 profit beats estimates", "GE Vernova T&D India", "GVT&D", false],
    ["Hitachi Energy India shares hit record high", "Hitachi Energy India", "POWERINDIA", true],
    ["Hitachi Energy bags Rs 2,000 crore order from POWERGRID", "Hitachi Energy India", "POWERINDIA", true],
    ["Hitachi Energy to invest $1 billion in Sweden plant", "Hitachi Energy India", "POWERINDIA", false],
    ["Hitachi Q2 profit rises in Tokyo", "Hitachi Energy India", "POWERINDIA", false],
    ["Siemens shares fall after Q2 miss", "Siemens Energy India", "ENRIN", false],
    ["Siemens Energy India Q2 profit rises", "Siemens Energy India", "ENRIN", true],
    ["PowerGrid InvIT declares Rs 3 per unit distribution", "PowerGrid Infrastructure Investment Trust", "PGINVIT", true],
    ["PowerGrid InvIT declares Rs 3 per unit distribution", "Power Grid Corporation of India", "POWERGRID", false],
    ["Power Grid Q2 profit rises", "PowerGrid Infrastructure Investment Trust", "PGINVIT", false],
    ["POWERGRID bags transmission project", "PowerGrid Infrastructure Investment Trust", "PGINVIT", false],
    ["Power Grid Q2 profit rises", "Power Grid Corporation of India", "POWERGRID", true],
    ["Atlanta Electricals bags transformer order", "Atlanta Electricals", "ATLANTAELE", true],
    ["Atlanta Fed's Bostic says rates on hold", "Atlanta Electricals", "ATLANTAELE", false],
    ["Diamond Power Infrastructure wins cable order", "Diamond Power Infrastructure", "DIACABS", true],
    ["Diamond exports fall 20% in Q2", "Diamond Power Infrastructure", "DIACABS", false],
    ["Mangal Electrical shares list at premium", "Mangal Electrical Industries", "MEIL", true],
    ["Mangal Pandey biopic announced", "Mangal Electrical Industries", "MEIL", false],
    ["MEIL bags Rs 5,000 crore irrigation order", "Mangal Electrical Industries", "MEIL", false],
    ["PTC India Q2 profit rises", "PTC India", "PTC", true],
    ["PTC Industries wins BrahMos order", "PTC India", "PTC", false],
    ["PTC India Financial Services Q2 profit rises", "PTC India", "PTC", false],
    ["REC Q2 profit rises 10%", "REC", "RECLTD", true],
    ["REC trade volumes on IEX rise 30%", "REC", "RECLTD", false],
    // "Rec" as a word (recreation, a recommendation) is not the acronym the company goes by.
    ["Forest Rec parkrun Event number 612", "REC", "RECLTD", false],
    ["Elbit Systems Q3 results. Highlights: Rec", "REC", "RECLTD", false],
    ["Rec Ltd shares rise after Q2 results", "REC", "RECLTD", true],
    ["Rural Electrification Corp raises bonds", "REC", "RECLTD", true],
    ["Adani Transmission bags Rs 2,000 crore order", "Adani Energy Solutions", "ADANIENSOL", true],
    ["Adani Green Energy commissions Khavda capacity", "Adani Energy Solutions", "ADANIENSOL", false],
    ["Techno Electric bags data centre order", "Techno Electric & Engineering", "TECHNOE", true],
    ["Universal Music signs deal", "Universal Cables", "UNIVCABLES", false],
    ["Lighting demand rises during Diwali", "Transrail Lighting", "TRANSRAILL", false],
    ["L&T bags mega order from Saudi", "Larsen & Toubro", "LT", true],
    ["L&T Finance Q2 profit rises", "Larsen & Toubro", "LT", false],
  ]);
});

test("isAbout handles consumer-internet names: pilgrimages, routes and shared words", () => {
  check([
    ["Yatra Online Q2 profit rises", "Yatra Online", "YATRA", true],
    ["Amarnath Yatra 2026: registration opens for pilgrims", "Yatra Online", "YATRA", false],
    ["Bharat Jodo Yatra enters Maharashtra", "Yatra Online", "YATRA", false],
    ["Rath Yatra: Puri gears up, crores of devotees expected", "Yatra Online", "YATRA", false],
    ["Online sales boom", "Yatra Online", "YATRA", false],
    ["Route Mobile bags WhatsApp deal", "Route Mobile", "ROUTE", true],
    ["Airline adds Delhi-Goa route", "Route Mobile", "ROUTE", false],
    ["Mobile phone exports hit record", "Route Mobile", "ROUTE", false],
    ["Paytm parent One 97 Communications Q2 profit rises 10x", "One 97 Communications (Paytm)", "PAYTM", true],
    ["Paytm parent One 97 Communications Q2 profit rises 10x", "One MobiKwik Systems", "MOBIKWIK", false],
    ["MobiKwik shares jump", "One MobiKwik Systems", "MOBIKWIK", true],
    ["Blue Dart Q2 profit falls", "Blue Dart Express", "BLUEDART", true],
    ["Coromandel Express derails in Odisha", "Blue Dart Express", "BLUEDART", false],
    ["Swiggy Instamart to move to inventory model, shares slide", "Swiggy", "SWIGGY", true],
    ["Avenue Supermarts Q2 profit up", "Avenue Supermarts (DMart)", "DMART", true],
    ["DMart Q2 revenue rises 15%", "Avenue Supermarts (DMart)", "DMART", true],
    ["Fifth Avenue store opens", "Avenue Supermarts (DMart)", "DMART", false],
    ["Nykaa Q2 profit doubles", "FSN E-Commerce Ventures (Nykaa)", "NYKAA", true],
    ["Quick commerce ventures raise funds", "FSN E-Commerce Ventures (Nykaa)", "NYKAA", false],
    ["Travel demand surges during Diwali", "RateGain Travel Technologies", "RATEGAIN", false],
    ["EaseMyTrip shares fall", "Easy Trip Planners (EaseMyTrip)", "EASEMYTRIP", true],
    ["Info Edge Q2 profit rises", "Info Edge (India)", "NAUKRI", true],
  ]);
});

test("isAbout handles battery and hydrogen names: foreign namesakes, oil companies and word tickers", () => {
  check([
    ["Hyundai Motor India launches Creta EV", "Hyundai Motor India", "HYUNDAI", true],
    ["Hyundai Motor Company Q3 profit falls on US tariffs", "Hyundai Motor India", "HYUNDAI", false],
    ["Hyundai Mobis to build battery plant", "Hyundai Motor India", "HYUNDAI", false],
    ["Kia and Hyundai sales in Korea fall", "Hyundai Motor India", "HYUNDAI", false],
    ["Neogen Chemicals Q2 profit rises", "Neogen Chemicals", "NEOGEN", true],
    ["Neogen Corporation recalls food-safety test kits", "Neogen Chemicals", "NEOGEN", false],
    ["Exide Energy commissions 6 GWh lithium-ion cell plant", "Exide Industries", "EXIDEIND", true],
    ["Exide Life merged with HDFC Life", "Exide Industries", "EXIDEIND", false],
    ["Amara Raja to bid for 10 GWh grid-storage PLI tender", "Amara Raja Energy & Mobility", "ARE&M", true],
    ["These are M&M's best SUVs", "Amara Raja Energy & Mobility", "ARE&M", false],
    ["Rajesh Exports Q2 profit falls", "Rajesh Exports", "RAJESHEXPO", true],
    ["Exports rise 10% in October", "Rajesh Exports", "RAJESHEXPO", false],
    ["Rajesh Gopinathan joins board", "Rajesh Exports", "RAJESHEXPO", false],
    ["Chemical exports rise 5%", "PCBL Chemical", "PCBL", false],
    ["Speciality chemical demand recovers", "Himadri Speciality Chemical", "HSCL", false],
    ["Packaging costs rise", "TCPL Packaging", "TCPLPACK", false],
    ["IOCL awards Panipat green hydrogen plant to L&T Energy GreenTech", "Indian Oil Corporation", "IOC", true],
    ["IOCL awards Panipat green hydrogen plant to L&T Energy GreenTech", "Larsen & Toubro", "LT", true],
    ["IOCL awards Panipat green hydrogen plant to L&T Energy GreenTech", "Olectra Greentech", "OLECTRA", false],
    ["IOC president Kirsty Coventry visits India", "Indian Oil Corporation", "IOC", false],
    ["Indian Oil Adani Ventures commissions plant", "Indian Oil Corporation", "IOC", false],
    ["Indian Oil, Oil India sign pact for green hydrogen", "Oil India", "OIL", true],
    ["Oil prices rise on Middle East tensions", "Oil India", "OIL", false],
    ["HPCL Q2 profit rises", "Hindustan Petroleum", "HINDPETRO", true],
    ["HPCL-Mittal Energy commissions polypropylene unit", "Hindustan Petroleum", "HINDPETRO", false],
    ["Petroleum ministry raises LPG prices", "Bharat Petroleum", "BPCL", false],
    ["Hindustan Petroleum Q2 profit rises", "Bharat Petroleum", "BPCL", false],
    ["Bharat Petroleum Resources finds gas in Mozambique", "Bharat Petroleum", "BPCL", false],
    ["SAIL Q2 profit rises 20%", "Steel Authority of India (SAIL)", "SAIL", true],
    ["India's first hydrogen ship sets sail from Kochi", "Steel Authority of India (SAIL)", "SAIL", false],
    ["Paradeep Phosphates shares rise 5%", "Paradeep Phosphates", "PARADEEP", true],
    ["Paradeep port handles record cargo", "Paradeep Phosphates", "PARADEEP", false],
    ["Coromandel International Q2 profit rises", "Coromandel International", "COROMANDEL", true],
    ["Coromandel Express derails in Odisha", "Coromandel International", "COROMANDEL", false],
    ["Narmada dam water level rises", "Gujarat Narmada Valley Fertilizers & Chemicals", "GNFC", false],
    ["Silicon Valley startups raise funds", "Gujarat Narmada Valley Fertilizers & Chemicals", "GNFC", false],
    ["GNFC Q2 profit rises", "Gujarat Narmada Valley Fertilizers & Chemicals", "GNFC", true],
    ["Advait Energy bags green hydrogen order", "Advait Energy Transitions", "ADVAIT", true],
    ["Advait Kumar wins award", "Advait Energy Transitions", "ADVAIT", false],
    ["Ion Exchange bags Rs 300 crore order", "Ion Exchange (India)", "IONEXCHANG", true],
    ["Ion exchange resins demand grows", "Ion Exchange (India)", "IONEXCHANG", false],
    ["Inox India shares jump 6% on LNG order", "Inox India (INOXCVA)", "INOXINDIA", true],
    ["Inox Wind bags 200 MW order from Hero Future", "Inox India (INOXCVA)", "INOXINDIA", false],
  ]);
});

test("isAbout tells the Vedanta companies and the metal miners apart", () => {
  check([
    ["Vedanta Q2 profit rises 30%", "Vedanta", "VEDL", true],
    ["Vedanta Aluminium Metal shares debut on NSE after demerger", "Vedanta", "VEDL", false],
    ["Vedanta Aluminium Metal shares debut on NSE after demerger", "Vedanta Aluminium Metal", "VAML", true],
    ["Vedanta Resources bonds rally", "Vedanta", "VEDL", false],
    ["Vedanta Power IPO plan", "Vedanta", "VEDL", false],
    ["Hindustan Zinc wins tungsten block in critical mineral auction", "Hindustan Zinc", "HINDZINC", true],
    ["Hindustan Zinc wins tungsten block in critical mineral auction", "Vedanta", "VEDL", false],
    ["Hindustan Zinc wins tungsten block in critical mineral auction", "Gujarat Mineral Development Corporation (GMDC)", "GMDCLTD", false],
    ["Copper hits record high; Hindustan Copper shares surge", "Hindalco Industries", "HINDALCO", false],
    ["Zinc prices rise", "Hindustan Zinc", "HINDZINC", false],
    ["Gujarat Mineral Development Corporation Q2 results", "Gujarat Mineral Development Corporation (GMDC)", "GMDCLTD", true],
    ["Secures ultra-mega order for a strategic offshore development project", "Gujarat Mineral Development Corporation (GMDC)", "GMDCLTD", false],
    ["Oil India Q2 profit rises", "Oil India", "OIL", true],
  ]);
});

// Banks and lenders (Nov 2026): one group name, many listed companies; "Bank of India" inside other banks' names.
test("isAbout tells the banks and lenders apart from their group siblings and look-alike names", () => {
  const HB = "HDFC Bank", IB = "ICICI Bank", SB = "State Bank of India", BF = "Bajaj Finance", BFS = "Bajaj Finserv";
  check([
    // HDFC Bank / HDFC Life / HDFC AMC / HDFC ERGO.
    ["HDFC Bank Q2 profit rises 11%", HB, "HDFCBANK", true],
    ["HDFC Life Q2 VNB margin expands", HB, "HDFCBANK", false],
    ["HDFC ERGO hikes health premiums", HB, "HDFCBANK", false],
    ["HDFC Credila raises Rs 1,000 crore", HB, "HDFCBANK", false],
    ["HDFC Life Q2 VNB margin expands", "HDFC Life Insurance", "HDFCLIFE", true],
    ["HDFC Bank Q2 profit rises 11%", "HDFC Life Insurance", "HDFCLIFE", false],
    ["HDFC AMC shares hit record high", "HDFC Life Insurance", "HDFCLIFE", false],
    ["HDFC ERGO hikes health premiums", "HDFC Life Insurance", "HDFCLIFE", false],
    // ICICI Bank / ICICI Lombard / ICICI Life (ex ICICI Prudential Life) / ICICI Securities.
    ["ICICI Bank Q2 profit rises 15%", IB, "ICICIBANK", true],
    ["ICICI Lombard Q2 net profit rises", IB, "ICICIBANK", false],
    ["ICICI Prudential Life Q2 VNB rises", IB, "ICICIBANK", false],
    ["ICICI Securities delisting approved", IB, "ICICIBANK", false],
    ["ICICI Prudential Life Q2 VNB rises", "ICICI Life Insurance", "ICICILIFE", true],
    ["ICICI Pru Life shares jump 5%", "ICICI Life Insurance", "ICICILIFE", true],
    ["ICICI Life Q2 profit rises", "ICICI Life Insurance", "ICICILIFE", true],
    ["ICICI Prudential Mutual Fund launches new fund", "ICICI Life Insurance", "ICICILIFE", false],
    ["ICICI Lombard Q2 net profit rises", "ICICI Life Insurance", "ICICILIFE", false],
    ["ICICI Bank Q2 profit rises 15%", "ICICI Lombard General Insurance", "ICICIGI", false],
    // SBI / SBI Life / SBI Card / SBI Funds.
    ["SBI cuts home loan rates by 25 bps", SB, "SBIN", true],
    ["State Bank of India Q2 profit rises 10%", SB, "SBIN", true],
    ["SBI Card Q2 profit falls 20%", SB, "SBIN", false],
    ["SBI Cards Q2 spends rise", SB, "SBIN", false],
    ["SBI Life Q2 VNB margin expands", SB, "SBIN", false],
    ["SBI General Insurance premiums grow", SB, "SBIN", false],
    ["SBI Card Q2 profit falls 20%", "SBI Cards and Payment Services", "SBICARD", true],
    ["SBI cuts home loan rates by 25 bps", "SBI Cards and Payment Services", "SBICARD", false],
    ["SBI Life Q2 VNB margin expands", "SBI Life Insurance", "SBILIFE", true],
    ["SBI Card Q2 profit falls 20%", "SBI Life Insurance", "SBILIFE", false],
    ["SBI Mutual Fund launches its second SIF", "SBI Life Insurance", "SBILIFE", false],
    // Bajaj Finance / Finserv / Auto / Holdings / Housing; Bajaj General and Life are Finserv's insurers.
    ["Bajaj Finance AUM grows 25%", BF, "BAJFINANCE", true],
    ["Bajaj Finserv Q2 profit rises", BF, "BAJFINANCE", false],
    ["Bajaj Auto sales up 8% in September", BF, "BAJFINANCE", false],
    ["Bajaj Holdings Q2 profit rises", BF, "BAJFINANCE", false],
    ["Bajaj General Insurance premiums rise 12%", BF, "BAJFINANCE", false],
    ["Bajaj Finserv Q2 profit rises", BFS, "BAJAJFINSV", true],
    ["Bajaj General Insurance premiums rise 12%", BFS, "BAJAJFINSV", true],
    ["Bajaj Life Q2 new business premium grows", BFS, "BAJAJFINSV", true],
    ["Bajaj Allianz Life renamed after Allianz exit", BFS, "BAJAJFINSV", true],
    ["Bajaj Finance AUM grows 25%", BFS, "BAJAJFINSV", false],
    ["Bajaj Auto sales up 8% in September", BFS, "BAJAJFINSV", false],
    ["Bajaj Holdings Q2 profit rises", "Bajaj Holdings & Investment", "BAJAJHLDNG", true],
    ["Bajaj Finance AUM grows 25%", "Bajaj Holdings & Investment", "BAJAJHLDNG", false],
    ["Bajaj Housing Finance Q2 profit up 20%", "Bajaj Housing Finance", "BAJAJHFL", true],
    ["Bajaj Housing Finance Q2 profit up 20%", "Bajaj Auto", "BAJAJ-AUTO", false],
    // Kotak.
    ["Kotak Mahindra Bank Q2 profit rises", "Kotak Mahindra Bank", "KOTAKBANK", true],
    ["Kotak Securities launches trading app", "Kotak Mahindra Bank", "KOTAKBANK", false],
    ["Kotak Mahindra Life Q2 premiums rise", "Kotak Mahindra Bank", "KOTAKBANK", false],
    ["Kotak Mahindra AMC launches new fund", "Kotak Mahindra Bank", "KOTAKBANK", false],
    // Aditya Birla Capital vs the Aditya Birla group and its AMC.
    ["Aditya Birla Capital Q2 profit rises", "Aditya Birla Capital", "ABCAPITAL", true],
    ["ABCL shares hit record high", "Aditya Birla Capital", "ABCAPITAL", true],
    ["Aditya Birla Sun Life Insurance Q2 premiums rise", "Aditya Birla Capital", "ABCAPITAL", true],
    ["Aditya Birla Group to invest Rs 10,000 crore in Odisha", "Aditya Birla Capital", "ABCAPITAL", false],
    ["Aditya Birla Fashion Q2 loss narrows", "Aditya Birla Capital", "ABCAPITAL", false],
    ["Aditya Birla Sun Life AMC Q2 profit rises", "Aditya Birla Capital", "ABCAPITAL", false],
    ["Aditya Birla Sun Life Insurance Q2 premiums rise", "Aditya Birla Sun Life AMC", "ABSLAMC", false],
    // Tata Capital vs the Tata group.
    ["Tata Capital Q2 profit rises 20%", "Tata Capital", "TATACAP", true],
    ["Tata Motors PV sales rise 12% in September", "Tata Capital", "TATACAP", false],
    ["Tata AIA Life premiums rise", "Tata Capital", "TATACAP", false],
    ["Tata Capital Q2 profit rises 20%", "Tata Consultancy Services", "TCS", false],
    // Mahindra Finance vs M&M.
    ["Mahindra Finance disbursements grow 8%", "Mahindra & Mahindra Financial Services", "M&MFIN", true],
    ["M&M Financial Services Q2 profit up", "Mahindra & Mahindra Financial Services", "M&MFIN", true],
    ["Mahindra & Mahindra Financial Services Q2 profit up", "Mahindra & Mahindra Financial Services", "M&MFIN", true],
    ["Mahindra & Mahindra Q2 results: profit beats estimates", "Mahindra & Mahindra Financial Services", "M&MFIN", false],
    ["M&M shares hit record high on strong SUV sales", "Mahindra & Mahindra Financial Services", "M&MFIN", false],
    ["Mahindra launches XUV 7XO at Rs 13.66 lakh", "Mahindra & Mahindra Financial Services", "M&MFIN", false],
    ["Mahindra Finance disbursements grow 8%", "Mahindra & Mahindra", "M&M", false],
    ["Mahindra & Mahindra Financial Q2 profit up", "Mahindra & Mahindra", "M&M", false],
    // Shriram Finance vs the other Shrirams.
    ["Shriram Finance Q2 profit rises 15%", "Shriram Finance", "SHRIRAMFIN", true],
    ["Shriram Properties launches project in Chennai", "Shriram Finance", "SHRIRAMFIN", false],
    ["Shriram Pistons Q2 profit rises", "Shriram Finance", "SHRIRAMFIN", false],
    ["Shriram Life Insurance premiums grow", "Shriram Finance", "SHRIRAMFIN", false],
    // Muthoot Finance vs Muthoot Microfin, Fincorp, Capital.
    ["Muthoot Finance gold loan AUM crosses Rs 1 lakh crore", "Muthoot Finance", "MUTHOOTFIN", true],
    ["Muthoot Microfin Q2 loss widens", "Muthoot Finance", "MUTHOOTFIN", false],
    ["Muthoot Fincorp raises Rs 500 crore via NCDs", "Muthoot Finance", "MUTHOOTFIN", false],
    ["Muthoot Capital Services Q2 profit", "Muthoot Finance", "MUTHOOTFIN", false],
    ["Muthoot Microfin Q2 loss widens", "Muthoot Microfin", "MUTHOOTMF", true],
    ["Muthoot Finance gold loan AUM crosses Rs 1 lakh crore", "Muthoot Microfin", "MUTHOOTMF", false],
    ["Muthoot Fincorp raises Rs 500 crore via NCDs", "Muthoot Microfin", "MUTHOOTMF", false],
    // L&T Finance vs L&T.
    ["L&T Finance Q2 profit rises", "L&T Finance", "LTF", true],
    ["LTF shares jump on retail loan growth", "L&T Finance", "LTF", true],
    ["L&T bags mega order from Saudi", "L&T Finance", "LTF", false],
    ["L&T Technology Services wins $100 million deal", "L&T Finance", "LTF", false],
    // "Bank of India" inside other banks' names and the central bank's.
    ["Bank of India Q2 profit rises 8%", "Bank of India", "BANKINDIA", true],
    ["State Bank of India Q2 profit rises 10%", "Bank of India", "BANKINDIA", false],
    ["Reserve Bank of India holds repo rate", "Bank of India", "BANKINDIA", false],
    ["Central Bank of India Q2 profit doubles", "Bank of India", "BANKINDIA", false],
    ["Union Bank of India Q2 profit rises", "Bank of India", "BANKINDIA", false],
    ["Small Industries Development Bank of India raises bonds", "Bank of India", "BANKINDIA", false],
    ["Bank of Baroda Q2 profit rises", "Bank of India", "BANKINDIA", false],
    ["Bank of Maharashtra Q2 profit rises", "Bank of India", "BANKINDIA", false],
    ["Bank of Baroda Q2 profit rises", "Bank of Baroda", "BANKBARODA", true],
    ["Bank of Maharashtra Q2 profit rises", "Bank of Baroda", "BANKBARODA", false],
    ["Central Bank of India Q2 profit doubles", "Central Bank of India", "CENTRALBK", true],
    ["Central bank holds rates steady", "Central Bank of India", "CENTRALBK", false],
    ["Reserve Bank of India holds repo rate", "Central Bank of India", "CENTRALBK", false],
    ["Union Bank of India Q2 profit rises", "Union Bank of India", "UNIONBANK", true],
    ["Union Bank Q2 profit rises", "Union Bank of India", "UNIONBANK", true],
    ["Union Budget 2027: what banks want", "Union Bank of India", "UNIONBANK", false],
    // Indian Bank vs Indian Overseas Bank vs Indian Hotels.
    ["Indian Bank Q2 profit rises 20%", "Indian Bank", "INDIANB", true],
    ["Indian Overseas Bank Q2 profit rises", "Indian Bank", "INDIANB", false],
    ["Indian Hotels Q2 profit rises", "Indian Bank", "INDIANB", false],
    ["Indian banks' gross NPAs at multi-year low", "Indian Bank", "INDIANB", false],
    ["RBI fines an Indian bank for KYC lapses", "Indian Bank", "INDIANB", false],
    ["Indian Overseas Bank Q2 profit rises", "Indian Overseas Bank", "IOB", true],
    ["IOB shares rise 4%", "Indian Overseas Bank", "IOB", true],
    ["Indian Bank Q2 profit rises 20%", "Indian Overseas Bank", "IOB", false],
    // PNB vs PNB Housing / MetLife, Punjab & Sind Bank, the state.
    ["PNB Q2 profit doubles", "Punjab National Bank", "PNB", true],
    ["Punjab National Bank cuts lending rates", "Punjab National Bank", "PNB", true],
    ["PNB Housing Finance Q2 profit rises", "Punjab National Bank", "PNB", false],
    ["PNB MetLife premiums grow 15%", "Punjab National Bank", "PNB", false],
    ["Punjab & Sind Bank Q2 profit rises", "Punjab National Bank", "PNB", false],
    ["Punjab cabinet approves new industrial policy", "Punjab National Bank", "PNB", false],
    ["Punjab & Sind Bank Q2 profit rises", "Punjab & Sind Bank", "PSB", true],
    ["PSB merger plan back on the table", "Punjab & Sind Bank", "PSB", false],
    // Canara Bank vs its insurer, AMC and Can Fin Homes.
    ["Canara Bank Q2 profit rises", "Canara Bank", "CANBK", true],
    ["Canara HSBC Life shares list at premium", "Canara Bank", "CANBK", false],
    ["Canara Robeco AMC shares list at premium", "Canara Bank", "CANBK", false],
    ["Can Fin Homes Q2 profit rises", "Canara Bank", "CANBK", false],
    ["Canara HSBC Life shares list at premium", "Canara HSBC Life Insurance", "CANHLIFE", true],
    // Banks named after places and words.
    ["Federal Bank Q2 profit rises", "Federal Bank", "FEDERALBNK", true],
    ["US Federal Reserve holds rates", "Federal Bank", "FEDERALBNK", false],
    ["US federal bank regulators ease capital rules", "Federal Bank", "FEDERALBNK", false],
    ["Yes Bank Q2 profit doubles", "Yes Bank", "YESBANK", true],
    ["Yes, markets can rally further", "Yes Bank", "YESBANK", false],
    ["AU Small Finance Bank Q2 profit rises", "AU Small Finance Bank", "AUBANK", true],
    ["AU Bank shares jump 5%", "AU Small Finance Bank", "AUBANK", true],
    ["Small finance banks see deposit growth slow", "AU Small Finance Bank", "AUBANK", false],
    ["Karnataka Bank Q2 profit rises", "Karnataka Bank", "KTKBANK", true],
    ["Karnataka cabinet approves new IT policy", "Karnataka Bank", "KTKBANK", false],
    ["J&K Bank Q2 profit rises", "Jammu and Kashmir Bank", "J&KBANK", true],
    ["Jammu and Kashmir gets new rail tunnel", "Jammu and Kashmir Bank", "J&KBANK", false],
    ["South Indian Bank Q2 profit rises", "South Indian Bank", "SOUTHBANK", true],
    ["South Indian cuisine goes global", "South Indian Bank", "SOUTHBANK", false],
    ["City Union Bank Q2 profit rises", "City Union Bank", "CUB", true],
    ["Cub scouts camp in Delhi", "City Union Bank", "CUB", false],
    ["Tamilnad Mercantile Bank Q2 profit rises", "Tamilnad Mercantile Bank", "TMB", true],
    ["Bandhan Bank Q2 profit rises", "Bandhan Bank", "BANDHANBNK", true],
    ["Raksha Bandhan sales surge 20%", "Bandhan Bank", "BANDHANBNK", false],
    ["Bandhan Mutual Fund launches new fund", "Bandhan Bank", "BANDHANBNK", false],
    ["IndusInd Bank Q2 profit falls", "IndusInd Bank", "INDUSINDBK", true],
    ["IndusInd International Holdings completes Reliance Capital takeover", "IndusInd Bank", "INDUSINDBK", false],
    ["IDBI Bank stake sale gets CCEA nod", "IDBI Bank", "IDBI", true],
    ["IDBI Capital Markets appoints new CEO", "IDBI Bank", "IDBI", false],
    // Chola, IIFL, Sundaram, Poonawalla.
    ["Cholamandalam Investment Q2 profit rises", "Cholamandalam Investment and Finance", "CHOLAFIN", true],
    ["Chola Finance AUM grows 25%", "Cholamandalam Investment and Finance", "CHOLAFIN", true],
    ["Cholamandalam Financial Holdings Q2 profit rises", "Cholamandalam Investment and Finance", "CHOLAFIN", false],
    ["Chola MS General Insurance premiums rise", "Cholamandalam Investment and Finance", "CHOLAFIN", false],
    ["Cholamandalam Financial Holdings Q2 profit rises", "Cholamandalam Financial Holdings", "CHOLAHLDNG", true],
    ["Cholamandalam Investment Q2 profit rises", "Cholamandalam Financial Holdings", "CHOLAHLDNG", false],
    ["IIFL Finance gold loan AUM rises", "IIFL Finance", "IIFL", true],
    ["IIFL Securities Q2 profit rises", "IIFL Finance", "IIFL", false],
    ["IIFL Capital sees 20% upside in Tata Power", "IIFL Finance", "IIFL", false],
    ["IIFL Wealth AUM crosses Rs 5 lakh crore", "IIFL Finance", "IIFL", false],
    ["Sundaram Finance Q2 profit rises", "Sundaram Finance", "SUNDARMFIN", true],
    ["Sundaram Fasteners bags EV order", "Sundaram Finance", "SUNDARMFIN", false],
    ["Poonawalla Fincorp AUM grows 40%", "Poonawalla Fincorp", "POONAWALLA", true],
    ["Adar Poonawalla's Serum Institute to make new vaccine", "Poonawalla Fincorp", "POONAWALLA", false],
    // Names that are everyday words.
    ["Five-Star Business Finance Q2 profit rises", "Five-Star Business Finance", "FIVESTAR", true],
    ["Five-star hotels see record room rates", "Five-Star Business Finance", "FIVESTAR", false],
    ["Home First Finance Q2 profit rises", "Home First Finance Company India", "HOMEFIRST", true],
    ["Buy a home first, then invest", "Home First Finance Company India", "HOMEFIRST", false],
    ["Fusion Finance Q2 loss narrows", "Fusion Finance", "FUSION", true],
    ["Nuclear fusion startup raises $1 billion", "Fusion Finance", "FUSION", false],
    ["Satin Creditcare Q2 profit rises", "Satin Creditcare Network", "SATIN", true],
    ["Satin dresses trend this wedding season", "Satin Creditcare Network", "SATIN", false],
    ["Aadhar Housing Finance Q2 profit rises", "Aadhar Housing Finance", "AADHARHFC", true],
    ["Aadhar card update deadline extended", "Aadhar Housing Finance", "AADHARHFC", false],
    ["Oracle Financial Services Q2 profit rises", "Oracle Financial Services Software", "OFSS", true],
    ["Oracle shares jump on cloud deals", "Oracle Financial Services Software", "OFSS", false],
    ["Nucleus Software Q2 profit rises", "Nucleus Software Exports", "NUCLEUS", true],
    ["The nucleus of India's growth story", "Nucleus Software Exports", "NUCLEUS", false],
    ["Intellect Design Arena bags banking deal", "Intellect Design Arena", "INTELLECT", true],
    ["CreditAccess Grameen Q2 profit falls", "CreditAccess Grameen", "CREDITACC", true],
    ["Grameen Bank founder honoured", "CreditAccess Grameen", "CREDITACC", false],
    // New names and old names.
    ["Jio Financial Services Q2 profit rises", "Jio Financial Services", "JIOFIN", true],
    ["Jio adds 3 million subscribers in September", "Jio Financial Services", "JIOFIN", false],
    ["Kissht shares list at premium", "OnEMI Technology Solutions (Kissht)", "KISSHT", true],
    ["Indiabulls Housing Finance renamed Sammaan Capital", "Sammaan Capital", "SAMMAANCAP", true],
    ["Piramal Finance Q2 AUM grows", "Piramal Finance", "PIRAMALFIN", true],
    ["Piramal Pharma Q2 profit rises", "Piramal Finance", "PIRAMALFIN", false],
    ["HDB Financial Services Q2 profit rises", "HDB Financial Services", "HDBFS", true],
    // REC Ltd vs Recursion Pharmaceuticals' drug codes (a live false positive on REC's news).
    ["Recursion Pharmaceuticals' REC-617 shows early efficacy", "REC", "RECLTD", false],
    ["Recursion shares jump after REC-4881 data", "REC", "RECLTD", false],
    ["REC Q2 profit rises 10%", "REC", "RECLTD", true],
  ]);
});

test("isAbout tells the insurers apart: LIC's stakes, GIC Singapore, Max names, Star and Care look-alikes", () => {
  check([
    ["LIC Q2 profit rises 30%", "Life Insurance Corporation of India", "LICI", true],
    ["LIC Housing Finance Q2 profit rises", "Life Insurance Corporation of India", "LICI", false],
    ["LIC raises stake in Tata Steel to 8%", "Life Insurance Corporation of India", "LICI", false],
    ["LIC Mutual Fund launches new fund", "Life Insurance Corporation of India", "LICI", false],
    ["LIC Housing Finance Q2 profit rises", "LIC Housing Finance", "LICHSGFIN", true],
    ["LIC Q2 profit rises 30%", "LIC Housing Finance", "LICHSGFIN", false],
    ["New India Co-operative Bank fraud: RBI acts", "New India Assurance", "NIACL", false],
    ["GIC Re Q2 profit rises", "General Insurance Corporation of India (GIC Re)", "GICRE", true],
    ["GIC Singapore buys stake in Mumbai mall", "General Insurance Corporation of India (GIC Re)", "GICRE", false],
    ["GIC Housing Finance Q2 profit rises", "General Insurance Corporation of India (GIC Re)", "GICRE", false],
    ["Star Union Dai-ichi Life premiums grow", "Star Health and Allied Insurance", "STARHEALTH", false],
    ["Star Cement Q2 profit rises", "Star Health and Allied Insurance", "STARHEALTH", false],
    ["Axis Max Life Q2 VNB rises", "Max Financial Services (Axis Max Life)", "MFSL", true],
    ["Max Financial Services Q2 profit rises", "Max Financial Services (Axis Max Life)", "MFSL", true],
    ["Max Healthcare Q2 profit rises", "Max Financial Services (Axis Max Life)", "MFSL", false],
    ["Max Estates launches project in Gurugram", "Max Financial Services (Axis Max Life)", "MFSL", false],
    ["Niva Bupa Q2 profit rises", "Max Financial Services (Axis Max Life)", "MFSL", false],
    ["Axis Max Life Q2 VNB rises", "Axis Bank", "AXISBANK", false],
    ["Axis Max Life Q2 VNB rises", "Max Healthcare Institute", "MAXHEALTH", false],
    ["Niva Bupa Q2 profit rises", "Niva Bupa Health Insurance", "NIVABUPA", true],
    ["Max Bupa claims ratio improves", "Niva Bupa Health Insurance", "NIVABUPA", true],
    ["Go Digit Q2 profit doubles", "Go Digit General Insurance", "GODIGIT", true],
    ["Digital payments rise 30% in October", "Go Digit General Insurance", "GODIGIT", false],
    ["Care Health Insurance premiums grow 20%", "Religare Enterprises", "RELIGARE", true],
    ["CARE Ratings Q2 profit up 20%", "Religare Enterprises", "RELIGARE", false],
    ["Care Health Insurance premiums grow 20%", "CARE Ratings", "CARERATING", false],
  ]);
});

test("isAbout tells the hotel and travel names apart from parents, namesakes and everyday words", () => {
  const ihcl = "Indian Hotels Company (IHCL)";
  check([
    ["Indian Hotels Q2 profit rises", ihcl, "INDHOTEL", true],
    ["IHCL opens 10 new Taj properties", ihcl, "INDHOTEL", true],
    ["Indian Bank Q2 profit rises 20%", ihcl, "INDHOTEL", false],
    ["Taj Mahal visitors rise during Diwali", ihcl, "INDHOTEL", false],
    ["Indian hotels industry sees record occupancy", ihcl, "INDHOTEL", false],
    ["ITC Hotels Q2 RevPAR rises 12%", "ITC Hotels", "ITCHOTELS", true],
    ["ITC Q2 cigarette volumes grow 6%", "ITC Hotels", "ITCHOTELS", false],
    ["ITC Hotels Q2 RevPAR rises 12%", "ITC", "ITC", false],
    ["Juniper Hotels Q2 profit rises", "Juniper Hotels", "JUNIPER", true],
    ["Juniper Green Energy shares rise after 300 MW order", "Juniper Hotels", "JUNIPER", false],
    ["Juniper Networks unveils AI-native routers", "Juniper Hotels", "JUNIPER", false],
    ["Juniper Hotels Q2 profit rises", "Juniper Green Energy", "JNPR", false],
    ["EIH Q2 profit rises", "EIH (Oberoi Hotels)", "EIHOTEL", true],
    ["Oberoi Hotels opens new resort in Goa", "EIH (Oberoi Hotels)", "EIHOTEL", true],
    ["EIH Associated Hotels Q2 profit rises", "EIH (Oberoi Hotels)", "EIHOTEL", false],
    ["Oberoi Realty Q2 bookings rise", "EIH (Oberoi Hotels)", "EIHOTEL", false],
    ["EIH Associated Hotels Q2 profit rises", "EIH Associated Hotels", "EIHAHOTELS", true],
    ["EIH Q2 profit rises", "EIH Associated Hotels", "EIHAHOTELS", false],
    ["Oberoi Hotels opens new resort in Goa", "Oberoi Realty", "OBEROIRLTY", false],
    ["Thomas Cook India Q2 profit rises", "Thomas Cook (India)", "THOMASCOOK", true],
    ["Thomas Cook shares jump 6% on strong bookings", "Thomas Cook (India)", "THOMASCOOK", true],
    ["SOTC launches Europe tour packages", "Thomas Cook (India)", "THOMASCOOK", true],
    ["Thomas Cook collapse: UK holidaymakers stranded", "Thomas Cook (India)", "THOMASCOOK", false],
    ["Thomas Cook Group brand bought by Fosun", "Thomas Cook (India)", "THOMASCOOK", false],
    ["Sterling and Wilson bags solar EPC order", "Thomas Cook (India)", "THOMASCOOK", false],
    ["IndiGo adds 10 new international routes", "InterGlobe Aviation (IndiGo)", "INDIGO", true],
    ["InterGlobe Aviation Q2 profit rises", "InterGlobe Aviation (IndiGo)", "INDIGO", true],
    ["InterGlobe Hotels merger cleared by CCI", "InterGlobe Aviation (IndiGo)", "INDIGO", false],
    ["The Leela Q2 revenue rises 15%", "Leela Palaces Hotels & Resorts (formerly Schloss Bangalore)", "THELEELA", true],
    ["Schloss Bangalore IPO opens", "Leela Palaces Hotels & Resorts (formerly Schloss Bangalore)", "THELEELA", true],
    ["Leela Samson performs in Chennai", "Leela Palaces Hotels & Resorts (formerly Schloss Bangalore)", "THELEELA", false],
    ["BLS International bags visa outsourcing contract", "BLS International Services", "BLS", true],
    ["BLS jobs report shows payrolls rose", "BLS International Services", "BLS", false],
    ["BLS E-Services Q2 profit rises", "BLS International Services", "BLS", false],
    ["Chalet Hotels Q2 profit rises", "Chalet Hotels", "CHALET", true],
    ["Ski chalet prices rise in the Alps", "Chalet Hotels", "CHALET", false],
    ["Mahindra Holidays Q2 profit rises", "Mahindra Holidays & Resorts India", "MHRIL", true],
    ["Club Mahindra adds 5 resorts", "Mahindra Holidays & Resorts India", "MHRIL", true],
    ["Mahindra launches XUV 7XO at Rs 13.66 lakh", "Mahindra Holidays & Resorts India", "MHRIL", false],
    ["Club Mahindra adds 5 resorts", "Mahindra & Mahindra", "M&M", false],
    ["Travel Food Services shares list at premium", "Travel Food Services", "TRAVELFOOD", true],
    ["Travel food trends for the festive season", "Travel Food Services", "TRAVELFOOD", false],
    ["Brigade Hotel Ventures IPO opens", "Brigade Hotel Ventures", "BRIGHOTEL", true],
    ["Brigade Enterprises launches project in Bengaluru", "Brigade Hotel Ventures", "BRIGHOTEL", false],
    ["Brigade Hotel Ventures IPO opens", "Brigade Enterprises", "BRIGADE", false],
    ["Adani Airport Holdings plans IPO", "Adani Enterprises", "ADANIENT", true],
    ["Adani Airport Holdings plans IPO", "Adani Ports and Special Economic Zone", "ADANIPORTS", false],
    ["GMR Airports traffic rises 10%", "GMR Airports", "GMRAIRPORT", true],
    ["GMR Power and Urban Infra Q2 profit", "GMR Airports", "GMRAIRPORT", false],
    ["Park Hotels Q2 profit rises", "Apeejay Surrendra Park Hotels", "PARKHOTELS", true],
    ["Park Hotels & Resorts cuts outlook", "Apeejay Surrendra Park Hotels", "PARKHOTELS", false],
    ["Royal Orchid Hotels Q2 profit rises", "Royal Orchid Hotels", "ROHLTD", true],
    ["Orchid Pharma Q2 profit rises", "Royal Orchid Hotels", "ROHLTD", false],
    ["TBO Tek Q2 profit rises", "TBO Tek", "TBOTEK", true],
    ["Lemon Tree Hotels Q2 profit rises", "Lemon Tree Hotels", "LEMONTREE", true],
    ["Wonderla Holidays Q2 footfalls rise", "Wonderla Holidays", "WONDERLA", true],
    ["Mahindra Holidays Q2 profit rises", "Wonderla Holidays", "WONDERLA", false],
    ["SAMHI Hotels Q2 profit rises", "SAMHI Hotels", "SAMHI", true],
    ["Ventive Hospitality Q2 revenue rises", "Ventive Hospitality", "VENTIVE", true],
  ]);
});

test("isAbout tells the IT services, GCC and flexible-office names apart (Wave 2)", () => {
  const TCS = "Tata Consultancy Services", LTTS = "L&T Technology Services", P = "Persistent Systems", MMI = "C. E. Info Systems (MapmyIndia)";
  check([
    // The Tata group: TCS, Tata Technologies, Tata Elxsi and Tata Motors.
    ["TCS Q2 profit rises 8%", TCS, "TCS", true],
    ["Tata Elxsi Q2 profit falls 10%", TCS, "TCS", false],
    ["Tata Elxsi Q2 profit falls 10%", "Tata Elxsi", "TATAELXSI", true],
    ["Tata Technologies Q2 profit rises", "Tata Elxsi", "TATAELXSI", false],
    ["Tata Tech shares jump 5%", "Tata Technologies", "TATATECH", true],
    ["Tata Consultancy Services wins UK pension deal", "Tata Technologies", "TATATECH", false],
    // L&T, LTIMindtree (now LTM) and L&T Technology Services.
    ["LTIMindtree wins $200 million deal", "LTM", "LTM", true],
    ["LTI Mindtree shares rise 4%", "LTM", "LTM", true],
    ["LTM Q2 profit rises 10%", "LTM", "LTM", true],
    ["L&T bags mega order from NHAI", "LTM", "LTM", false],
    ["Buyout firm pays 18x LTM EBITDA for software maker", "LTM", "LTM", false],
    ["L&T Technology Services Q2 profit rises", LTTS, "LTTS", true],
    ["LTTS wins engineering deal from European carmaker", LTTS, "LTTS", true],
    ["L&T bags mega order from NHAI", LTTS, "LTTS", false],
    ["L&T Finance Q2 profit rises", LTTS, "LTTS", false],
    ["L&T Technology Services Q2 profit rises", "Larsen & Toubro", "LT", false],
    ["LTIMindtree wins $200 million deal", "Larsen & Toubro", "LT", false],
    // Wipro and the unlisted Wipro Enterprises (consumer care).
    ["Wipro Q2 profit rises 6%", "Wipro", "WIPRO", true],
    ["Wipro Consumer Care acquires soap brand", "Wipro", "WIPRO", false],
    ["Wipro Enterprises to invest Rs 500 crore", "Wipro", "WIPRO", false],
    // Mahindra: Tech Mahindra is covered now.
    ["Tech Mahindra Q2 profit rises 20%", "Tech Mahindra", "TECHM", true],
    ["Mahindra Logistics Q2 loss narrows", "Tech Mahindra", "TECHM", false],
    ["Tech Mahindra Q2 profit rises 20%", "Mahindra & Mahindra", "M&M", false],
    // Persistent and Happiest Minds as everyday words; Fractal, LatentView and "analytics".
    ["Persistent Systems Q2 profit rises 20%", P, "PERSISTENT", true],
    ["Persistent shares jump 6% after Q2 beat", P, "PERSISTENT", true],
    ["Persistent inflation worries weigh on stocks", P, "PERSISTENT", false],
    ["Persistent FII selling drags Sensex lower", P, "PERSISTENT", false],
    ["Happiest Minds Q2 revenue rises 9%", "Happiest Minds Technologies", "HAPPSTMNDS", true],
    ["Finland named world's happiest country again", "Happiest Minds Technologies", "HAPPSTMNDS", false],
    ["Fractal Analytics IPO subscribed 3 times", "Fractal Analytics", "FRACTAL", true],
    ["Fractal patterns found in river networks", "Fractal Analytics", "FRACTAL", false],
    ["Analytics firms see AI demand surge", "Fractal Analytics", "FRACTAL", false],
    ["LatentView Analytics Q2 profit rises", "Latent View Analytics", "LATENTVIEW", true],
    ["Analytics firms see AI demand surge", "Latent View Analytics", "LATENTVIEW", false],
    ["Sonata Software Q2 profit falls", "Sonata Software", "SONATSOFTW", true],
    ["Titan launches new Sonata watches for festive season", "Sonata Software", "SONATSOFTW", false],
    // Short tickers that are other things: aircraft recorders, broadband, forensic labs, a hospital.
    ["Black Box Q2 profit rises 30%", "Black Box", "BBOX", true],
    ["Air India crash: black box recovered from wreckage", "Black Box", "BBOX", false],
    ["Allied Digital bags Rs 100 crore smart-city order", "Allied Digital Services", "ADSL", true],
    ["ADSL broadband subscribers decline again", "Allied Digital Services", "ADSL", false],
    ["Firstsource Q2 profit rises 25%", "Firstsource Solutions", "FSL", true],
    ["FSL report confirms poisoning in murder case", "Firstsource Solutions", "FSL", false],
    ["IKS Q2 revenue rises 25%", "Inventurus Knowledge Solutions", "IKS", true],
    ["UGC pushes Indian Knowledge Systems (IKS) courses", "Inventurus Knowledge Solutions", "IKS", false],
    ["MapmyIndia Q2 profit rises", MMI, "MAPMYINDIA", true],
    ["C E Info Systems shares jump 8%", MMI, "MAPMYINDIA", true],
    // Hinduja, NIIT, Quess and Bosch group names.
    ["Hinduja Global Solutions Q2 loss widens", "Hinduja Global Solutions", "HGS", true],
    ["Hinduja brothers settle family dispute", "Hinduja Global Solutions", "HGS", false],
    ["Ashok Leyland Q2 profit rises", "Hinduja Global Solutions", "HGS", false],
    ["NIIT Learning Systems Q2 profit rises", "NIIT Learning Systems", "NIITMTS", true],
    ["NIIT Learning Systems Q2 profit rises", "NIIT", "NIITLTD", false],
    ["NIIT Q2 loss narrows", "NIIT", "NIITLTD", true],
    ["NIIT Q2 loss narrows", "NIIT Learning Systems", "NIITMTS", false],
    ["Machine learning jobs rise 30%", "NIIT Learning Systems", "NIITMTS", false],
    ["NIIT University holds convocation", "NIIT", "NIITLTD", false],
    ["Quess Corp Q2 profit rises", "Quess Corp", "QUESS", true],
    ["Digitide Q2 profit rises", "Digitide Solutions", "DIGITIDE", true],
    ["Digitide Q2 profit rises", "Quess Corp", "QUESS", false],
    ["Bosch Global Software Technologies hires 2,000 engineers", "Bosch", "BOSCHLTD", false],
    ["Coworking demand hits record in Bengaluru", "Smartworks Coworking Spaces", "SMARTWORKS", false],
    ["Smartworks Q2 revenue rises 30%", "Smartworks Coworking Spaces", "SMARTWORKS", true],
    ["WeWork India Q2 revenue rises", "WeWork India Management", "WEWORK", true],
    ["WeWork emerges from US bankruptcy", "WeWork India Management", "WEWORK", false],
    ["KPIT Q2 profit rises 15%", "KPIT Technologies", "KPITTECH", true],
    ["Cyient DLM Q2 profit rises", "Cyient", "CYIENT", false],
  ]);
});

test("isAbout tells the vehicle, parts and tyre makers apart (Wave 2)", () => {
  const CV = "Tata Motors (commercial vehicles)", PV = "Tata Motors Passenger Vehicles";
  check([
    // TMCV took the "Tata Motors Ltd" name; TMPV is the car and JLR company.
    ["Tata Motors Ltd shares rise 3% on truck demand", CV, "TMCV", true],
    ["Tata Motors Limited Q2 profit rises", CV, "TMCV", true],
    ["Tata Motors Limited Q2 profit rises", PV, "TMPV", false],
    ["Tata Motors CV sales rise 9% in October", CV, "TMCV", true],
    ["Tata Motors CV sales rise 9% in October", PV, "TMPV", false],
    ["Tata Motors completes Iveco acquisition", CV, "TMCV", true],
    ["Iveco Q3 revenue rises in Europe", CV, "TMCV", true],
    ["Tata Motors launches new Prima truck range", CV, "TMCV", true],
    ["Tata Motors launches new Prima truck range", PV, "TMPV", false],
    ["Tata Motors PV sales rise 12% in October", PV, "TMPV", true],
    ["Tata Motors PV sales rise 12% in October", CV, "TMCV", false],
    ["Tata Motors Passenger Vehicles Q2 loss widens on JLR", PV, "TMPV", true],
    ["Tata Motors Passenger Vehicles Q2 loss widens on JLR", CV, "TMCV", false],
    ["JLR sales fall after cyber attack", PV, "TMPV", true],
    ["JLR sales fall after cyber attack", CV, "TMCV", false],
    ["Tata Motors launches Sierra EV", PV, "TMPV", true],
    ["Tata Motors launches Sierra EV", CV, "TMCV", false],
    ["TMPV Q2 results: loss narrows", CV, "TMCV", false],
    // Hero, Bajaj and TVS group names.
    ["Hero MotoCorp Q2 profit rises 41%", "Hero MotoCorp", "HEROMOTOCO", true],
    ["Hero Vida sales double in October", "Hero MotoCorp", "HEROMOTOCO", true],
    ["Hero Motors IPO opens for subscription", "Hero MotoCorp", "HEROMOTOCO", false],
    ["Hero FinCorp IPO gets SEBI nod", "Hero MotoCorp", "HEROMOTOCO", false],
    ["Bajaj Auto exports rise 41%", "Bajaj Auto", "BAJAJ-AUTO", true],
    ["Chetak e-scooter sales rise 20%", "Bajaj Auto", "BAJAJ-AUTO", true],
    ["Bajaj Finance Q2 AUM grows 25%", "Bajaj Auto", "BAJAJ-AUTO", false],
    ["Bajaj Electricals Q2 profit falls", "Bajaj Auto", "BAJAJ-AUTO", false],
    ["Bajaj Auto exports rise 41%", "Bajaj Finance", "BAJFINANCE", false],
    ["TVS Motor sales rise 12% in October", "TVS Motor", "TVSMOTOR", true],
    ["TVS Srichakra Q2 profit falls", "TVS Srichakra", "TVSSRICHAK", true],
    ["TVS Srichakra Q2 profit falls", "TVS Motor", "TVSMOTOR", false],
    ["TVS Supply Chain Q2 loss narrows", "TVS Srichakra", "TVSSRICHAK", false],
    ["Norton antivirus maker raises prices", "TVS Motor", "TVSMOTOR", false],
    // Mahindra: M&M, SML Mahindra, Mahindra CIE.
    ["SML Mahindra Q2 profit rises", "SML Mahindra", "SMLMAH", true],
    ["SML Isuzu renamed SML Mahindra", "SML Mahindra", "SMLMAH", true],
    ["SML Mahindra Q2 profit rises", "Mahindra & Mahindra", "M&M", false],
    ["Mahindra & Mahindra Q2 profit rises", "SML Mahindra", "SMLMAH", false],
    ["Mahindra CIE Q2 profit rises", "CIE Automotive India", "CIEINDIA", true],
    ["Mahindra CIE Q2 profit rises", "Mahindra & Mahindra", "M&M", false],
    // Escorts Kubota: the word, Fortis Escorts and Kubota Corp in Japan.
    ["Escorts Kubota Q2 profit rises", "Escorts Kubota", "ESCORTS", true],
    ["Escorts Q2 profit rises 10%", "Escorts Kubota", "ESCORTS", true],
    ["Farmtrac tractor sales rise", "Escorts Kubota", "ESCORTS", true],
    ["Police escorts convoy through Delhi", "Escorts Kubota", "ESCORTS", false],
    ["Fortis Escorts Heart Institute performs rare surgery", "Escorts Kubota", "ESCORTS", false],
    ["Kubota Corp Q3 profit falls in Japan", "Escorts Kubota", "ESCORTS", false],
    ["Tractor sales rise 20% in October", "VST Tillers Tractors", "VSTTILLERS", false],
    // Atul Auto vs Atul (chemicals) vs people named Atul.
    ["Atul Auto Q2 profit rises", "Atul Auto", "ATULAUTO", true],
    ["Atul Auto Q2 profit rises", "Atul", "ATUL", false],
    ["Atul Q2 profit rises 30%", "Atul", "ATUL", true],
    ["Atul Q2 profit rises 30%", "Atul Auto", "ATULAUTO", false],
    ["Actor Atul Kulkarni joins new film", "Atul", "ATUL", false],
    // Rane (Madras): Rane Holdings, Maharashtra politicians and Delhi's RML hospital.
    ["Rane (Madras) Q2 profit rises", "Rane (Madras)", "RML", true],
    ["Rane Madras shares jump 7%", "Rane (Madras)", "RML", true],
    ["Nitesh Rane slams opposition over remarks", "Rane (Madras)", "RML", false],
    ["Rane Holdings Q2 profit rises", "Rane (Madras)", "RML", false],
    ["RML hospital doctors go on strike", "Rane (Madras)", "RML", false],
    // Names that are first names or everyday words.
    ["Gabriel India Q2 profit rises", "Gabriel India", "GABRIEL", true],
    ["Gabriel Boric meets Modi in Delhi", "Gabriel India", "GABRIEL", false],
    ["Wheels India Q2 profit rises", "Wheels India", "WHEELS", true],
    ["Wheels India Q2 profit rises", "Steel Strips Wheels", "SSWL", false],
    ["Steel Strips Wheels Q2 profit rises", "Steel Strips Wheels", "SSWL", true],
    ["Steel Strips Wheels Q2 profit rises", "Wheels India", "WHEELS", false],
    ["New wheels: five cars launching this month", "Wheels India", "WHEELS", false],
    ["New wheels: five cars launching this month", "Steel Strips Wheels", "SSWL", false],
    ["Landmark Cars Q2 profit rises", "Landmark Cars", "LANDMARK", true],
    ["Landmark Group opens new Lifestyle store", "Landmark Cars", "LANDMARK", false],
    ["Landmark deal lifts shares of Indian IT firms", "Landmark Cars", "LANDMARK", false],
    ["Popular Vehicles Q2 profit falls", "Popular Vehicles and Services", "PVSL", true],
    ["Popular SUVs see waiting periods rise", "Popular Vehicles and Services", "PVSL", false],
    ["Force Motors Q2 profit rises", "Force Motors", "FORCEMOT", true],
    ["Air force inducts new jets", "Force Motors", "FORCEMOT", false],
    ["MRF Q2 profit rises 12%", "MRF", "MRF", true],
    ["Pune civic body sets up material recovery facility (MRF)", "MRF", "MRF", false],
    ["ZF CV Q2 profit rises", "ZF Commercial Vehicle Control Systems India", "ZFCVINDIA", true],
    ["Commercial vehicle sales rise 10% in October", "ZF Commercial Vehicle Control Systems India", "ZFCVINDIA", false],
    ["Automotive sales rise 10% in October", "ASK Automotive", "ASKAUTOLTD", false],
    ["Balkrishna Industries Q2 profit rises", "Balkrishna Industries", "BALKRISIND", true],
    ["BKT shares jump 5% on export demand", "Balkrishna Industries", "BALKRISIND", true],
    ["Acharya Balkrishna says Patanjali to raise stake", "Balkrishna Industries", "BALKRISIND", false],
    // Lumax, Minda, Sona and Federal-Mogul look-alikes.
    ["Lumax Industries Q2 profit rises", "Lumax Industries", "LUMAXIND", true],
    ["Lumax Auto Technologies Q2 profit rises", "Lumax Industries", "LUMAXIND", false],
    ["Lumax Auto Technologies Q2 profit rises", "Lumax Auto Technologies", "LUMAXTECH", true],
    ["Lumax Industries Q2 profit rises", "Lumax Auto Technologies", "LUMAXTECH", false],
    ["UNO Minda Q2 profit rises", "UNO Minda", "UNOMINDA", true],
    ["Spark Minda Q2 profit rises", "UNO Minda", "UNOMINDA", false],
    ["Sona Koyo plant expands steering output", "JTEKT India", "JTEKTINDIA", true],
    ["Sona BLW Q2 profit rises", "JTEKT India", "JTEKTINDIA", false],
    ["Sona Koyo plant expands steering output", "Sona BLW Precision Forgings", "SONACOMS", false],
    ["Federal-Mogul Goetze Q2 profit rises", "Federal-Mogul Goetze (India)", "FMGOETZE", true],
    ["Federal Bank Q2 profit rises", "Federal-Mogul Goetze (India)", "FMGOETZE", false],
    ["Shriram Pistons Q2 profit rises", "SPR Auto Technologies", "SHRIPISTON", true],
    ["Shriram Finance Q2 profit rises", "SPR Auto Technologies", "SHRIPISTON", false],
    ["Ashok Leyland Q2 profit rises", "Ashok Leyland", "ASHOKLEY", true],
    ["Hinduja Leyland Finance IPO opens", "Ashok Leyland", "ASHOKLEY", false],
    // Apollo Tyres vs the other Apollos; Indian listings vs their foreign parents.
    ["Apollo Tyres Q2 profit falls", "Apollo Tyres", "APOLLOTYRE", true],
    ["Apollo Hospitals Q2 profit rises", "Apollo Tyres", "APOLLOTYRE", false],
    ["Apollo Micro Systems bags defence order", "Apollo Tyres", "APOLLOTYRE", false],
    ["Bosch Ltd Q2 profit rises 20%", "Bosch", "BOSCHLTD", true],
    ["Bosch to cut 13,000 jobs in Germany", "Bosch", "BOSCHLTD", false],
    ["Goodyear India Q2 profit falls", "Goodyear India", "GOODYEAR", true],
    ["Goodyear to sell Dunlop brand in US", "Goodyear India", "GOODYEAR", false],
    ["Tenneco Clean Air India shares list at premium", "Tenneco Clean Air India", "TENNIND", true],
    ["Tenneco names new CEO in Michigan", "Tenneco Clean Air India", "TENNIND", false],
    ["Schaeffler India Q3 profit rises", "Schaeffler India", "SCHAEFFLER", true],
    ["Schaeffler to cut 4,700 jobs in Germany", "Schaeffler India", "SCHAEFFLER", false],
    ["Timken India Q2 profit rises", "Timken India", "TIMKEN", true],
    ["Timken raises US outlook", "Timken India", "TIMKEN", false],
    ["SKF India Q2 profit rises", "SKF India", "SKFINDIA", true],
    ["SKF India Industrial shares list", "SKF India", "SKFINDIA", false],
    ["Castrol India Q3 profit rises", "Castrol India", "CASTROLIND", true],
    ["BP agrees to sell Castrol to Stonepeak", "Castrol India", "CASTROLIND", false],
    ["Gulf Oil Lubricants Q2 profit rises", "Gulf Oil Lubricants India", "GULFOILLUB", true],
    ["Gulf oil producers cut output", "Gulf Oil Lubricants India", "GULFOILLUB", false],
    ["Gulf Oil Corporation renamed GOCL", "Gulf Oil Lubricants India", "GULFOILLUB", false],
    ["Maruti Suzuki sales rise 8%", "Maruti Suzuki India", "MARUTI", true],
    ["Suzuki Motor Corp Q2 profit falls in Japan", "Maruti Suzuki India", "MARUTI", false],
    ["Suzuki Motorcycle India sales rise", "Maruti Suzuki India", "MARUTI", false],
    // Ola Electric vs Ola the ride-hailing app (ANI Technologies) and Krutrim.
    ["Ola Electric Q2 loss narrows", "Ola Electric", "OLAELEC", true],
    ["Ola shares slide 5% after sales drop", "Ola Electric", "OLAELEC", true],
    ["Ola Cabs drivers go on strike", "Ola Electric", "OLAELEC", false],
    ["Krutrim launches new AI model", "Ola Electric", "OLAELEC", false],
    ["Ather Energy Q2 loss narrows", "Ather Energy", "ATHERENERG", true],
    ["Amaron battery maker Amara Raja Q2 profit rises", "Amara Raja Energy & Mobility", "ARE&M", true],
  ]);
});

test("isAbout tells the chemical, fertiliser and crop-protection names apart (Wave 2)", () => {
  const GNFC = "Gujarat Narmada Valley Fertilizers & Chemicals", GSFC = "Gujarat State Fertilizers & Chemicals", FACT = "Fertilisers and Chemicals Travancore";
  check([
    // Group names: Aarti, Deepak, Godrej, Jubilant, Tata.
    ["Aarti Industries Q2 profit rises", "Aarti Industries", "AARTIIND", true],
    ["Aarti Drugs Q2 profit rises", "Aarti Industries", "AARTIIND", false],
    ["Aarti Pharmalabs Q2 profit rises", "Aarti Industries", "AARTIIND", false],
    ["Aarti Surfactants Q2 profit rises", "Aarti Industries", "AARTIIND", false],
    ["Deepak Nitrite Q2 profit falls", "Deepak Nitrite", "DEEPAKNTR", true],
    ["Deepak Phenolics plant restarts", "Deepak Nitrite", "DEEPAKNTR", true],
    ["Deepak Fertilisers Q2 profit rises", "Deepak Nitrite", "DEEPAKNTR", false],
    ["Deepak Fertilisers Q2 profit rises", "Deepak Fertilisers & Petrochemicals", "DEEPAKFERT", true],
    ["Deepak Nitrite Q2 profit falls", "Deepak Fertilisers & Petrochemicals", "DEEPAKFERT", false],
    ["Cricketer Deepak Chahar ruled out of series", "Deepak Fertilisers & Petrochemicals", "DEEPAKFERT", false],
    ["Petrochemicals demand rises in Asia", "Deepak Fertilisers & Petrochemicals", "DEEPAKFERT", false],
    ["Godrej Agrovet Q2 profit rises", "Godrej Agrovet", "GODREJAGRO", true],
    ["Godrej Industries Q2 profit rises", "Godrej Agrovet", "GODREJAGRO", false],
    ["Godrej Agrovet Q2 profit rises", "Godrej Industries", "GODREJIND", false],
    ["Godrej Consumer Products Q2 profit rises", "Godrej Industries", "GODREJIND", false],
    ["Godrej Properties launches project in Pune", "Godrej Industries", "GODREJIND", false],
    ["Jubilant Ingrevia Q2 profit rises", "Jubilant Ingrevia", "JUBLINGREA", true],
    ["Jubilant FoodWorks Q2 profit rises", "Jubilant Ingrevia", "JUBLINGREA", false],
    ["Jubilant Pharmova Q2 profit rises", "Jubilant Ingrevia", "JUBLINGREA", false],
    ["Jubilant fans celebrate World Cup win", "Jubilant Ingrevia", "JUBLINGREA", false],
    ["Tata Chemicals Q2 profit falls", "Tata Chemicals", "TATACHEM", true],
    ["Rallis India Q2 profit rises", "Tata Chemicals", "TATACHEM", false],
    ["Rallis India Q2 profit rises", "Rallis India", "RALLIS", true],
    ["Tata Chemicals Q2 profit falls", "Rallis India", "RALLIS", false],
    // The Gujarat state companies; Gujarat Fluorochemicals vs GFL Ltd.
    ["GNFC Q2 profit rises", GNFC, "GNFC", true],
    ["Gujarat: Narmada dam water level rises", GNFC, "GNFC", false],
    ["GSFC Q2 profit rises", GSFC, "GSFC", true],
    ["Gujarat State Petronet Q2 profit rises", GSFC, "GSFC", false],
    ["Gujarat State Election Commission announces polls", GSFC, "GSFC", false],
    ["Gujarat Alkalies Q2 loss narrows", "Gujarat Alkalies and Chemicals", "GUJALKALI", true],
    ["Gujarat Fluorochemicals Q2 profit rises", "Gujarat Alkalies and Chemicals", "GUJALKALI", false],
    ["Gujarat Fluorochemicals Q2 profit rises", "Gujarat Fluorochemicals", "FLUOROCHEM", true],
    ["GFCL EV Products raises funds", "Gujarat Fluorochemicals", "FLUOROCHEM", true],
    ["GFL Ltd shares surge 10%", "Gujarat Fluorochemicals", "FLUOROCHEM", false],
    ["GFL Environmental Q3 revenue rises", "Gujarat Fluorochemicals", "FLUOROCHEM", false],
    // Indian listings vs their foreign parents.
    ["Sumitomo Chemical India Q2 profit rises", "Sumitomo Chemical India", "SUMICHEM", true],
    ["Sumitomo Mitsui raises Yes Bank stake", "Sumitomo Chemical India", "SUMICHEM", false],
    ["Sumitomo Chemical cuts forecast in Japan", "Sumitomo Chemical India", "SUMICHEM", false],
    ["Bayer CropScience Q2 profit rises", "Bayer CropScience", "BAYERCROP", true],
    ["Bayer settles Roundup lawsuits in US", "Bayer CropScience", "BAYERCROP", false],
    // Word tickers: CLEAN, ATUL (above), FACT, ARIES, RCF, NFL.
    ["Clean Science Q2 profit rises", "Clean Science and Technology", "CLEAN", true],
    ["Clean energy stocks rally", "Clean Science and Technology", "CLEAN", false],
    ["Science and technology budget raised", "Clean Science and Technology", "CLEAN", false],
    ["FACT Q2 profit rises", FACT, "FACT", true],
    ["Fertilisers and Chemicals Travancore shares jump", FACT, "FACT", true],
    ["Fact check: viral video of fertiliser shortage is fake", FACT, "FACT", false],
    ["In fact, stocks rose on Monday", FACT, "FACT", false],
    ["Travancore Devaswom Board revenue rises", FACT, "FACT", false],
    ["Aries Agro Q2 profit rises", "Aries Agro", "ARIES", true],
    ["Aries horoscope today: luck with stocks", "Aries Agro", "ARIES", false],
    ["RCF Q2 profit rises", "Rashtriya Chemicals and Fertilizers", "RCF", true],
    ["Rashtriya Swayamsevak Sangh marks centenary", "Rashtriya Chemicals and Fertilizers", "RCF", false],
    ["RCF Kapurthala rolls out 1,000th coach", "Rashtriya Chemicals and Fertilizers", "RCF", false],
    ["National Fertilizers Q2 profit rises", "National Fertilizers", "NFL", true],
    ["NFL Q2 profit rises", "National Fertilizers", "NFL", true],
    ["NFL playoffs: Chiefs beat Bills", "National Fertilizers", "NFL", false],
    // Rivers, people, phones and phrases.
    ["Kaveri Seed Q2 profit rises", "Kaveri Seed Company", "KSCL", true],
    ["Kaveri water dispute: Karnataka moves court", "Kaveri Seed Company", "KSCL", false],
    ["Chambal Fertilisers Q2 profit rises", "Chambal Fertilisers & Chemicals", "CHAMBLFERT", true],
    ["Chambal river flood alert issued", "Chambal Fertilisers & Chemicals", "CHAMBLFERT", false],
    ["Galaxy Surfactants Q2 profit rises", "Galaxy Surfactants", "GALAXYSURF", true],
    ["Samsung Galaxy S26 launched in India", "Galaxy Surfactants", "GALAXYSURF", false],
    ["Aarti Surfactants Q2 profit rises", "Galaxy Surfactants", "GALAXYSURF", false],
    ["Balaji Amines Q2 profit rises", "Balaji Amines", "BALAMINES", true],
    ["Alkyl Amines Q2 profit rises", "Balaji Amines", "BALAMINES", false],
    ["Balaji Telefilms Q2 loss widens", "Balaji Amines", "BALAMINES", false],
    ["Alkyl Amines Q2 profit rises", "Alkyl Amines Chemicals", "ALKYLAMINE", true],
    ["Balaji Amines Q2 profit rises", "Alkyl Amines Chemicals", "ALKYLAMINE", false],
    ["Anupam Rasayan Q2 profit rises", "Anupam Rasayan India", "ANURAS", true],
    ["Anupam Kher's new film opens", "Anupam Rasayan India", "ANURAS", false],
    ["Bharat Rasayan Q2 profit rises", "Anupam Rasayan India", "ANURAS", false],
    ["Bharat Rasayan Q2 profit rises", "Bharat Rasayan", "BHARATRAS", true],
    ["Anupam Rasayan Q2 profit rises", "Bharat Rasayan", "BHARATRAS", false],
    ["Tatva Chintan Q2 profit rises", "Tatva Chintan Pharma Chem", "TATVA", true],
    ["Congress holds chintan shivir in Udaipur", "Tatva Chintan Pharma Chem", "TATVA", false],
    ["Sudarshan Chemical Q2 profit rises", "Sudarshan Chemical Industries", "SUDARSCHEM", true],
    ["Mission Sudarshan Chakra air-defence shield takes shape", "Sudarshan Chemical Industries", "SUDARSCHEM", false],
    ["S H Kelkar Q2 profit rises", "S H Kelkar and Company", "SHK", true],
    ["Vijay Kelkar panel suggests GST changes", "S H Kelkar and Company", "SHK", false],
    ["S H Raza painting sold for Rs 50 crore", "S H Kelkar and Company", "SHK", false],
    ["Laxmi Organic Q2 profit rises", "Laxmi Organic Industries", "LXCHEM", true],
    ["Organic farming push gets Rs 500 crore", "Laxmi Organic Industries", "LXCHEM", false],
    ["Fine Organic Q2 profit rises", "Laxmi Organic Industries", "LXCHEM", false],
    ["Fine Organic Q2 profit rises", "Fine Organic Industries", "FINEORG", true],
    ["Insecticides (India) Q2 profit rises", "Insecticides India", "INSECTICID", true],
    ["Insecticides India shares jump 6%", "Insecticides India", "INSECTICID", true],
    ["Govt bans three insecticides", "Insecticides India", "INSECTICID", false],
    ["Dhanuka Agritech Q2 profit rises", "Dhanuka Agritech", "DHANUKA", true],
    ["Agritech startups raise Rs 500 crore", "Dhanuka Agritech", "DHANUKA", false],
    ["Stallion India Fluorochemicals shares rise", "Stallion India Fluorochemicals", "STALLION", true],
    ["Stallion wins Melbourne Cup", "Stallion India Fluorochemicals", "STALLION", false],
    ["Aether Industries Q2 profit rises", "Aether Industries", "AETHER", true],
    // Aegis, Great Eastern, Gulf Oil / GOCL, DCM Shriram, GHCL, Sanmar.
    ["Aegis Logistics Q2 profit rises", "Aegis Logistics", "AEGISLOG", true],
    ["Aegis Vopak Terminals Q2 profit rises", "Aegis Logistics", "AEGISLOG", false],
    ["Aegis Vopak Terminals Q2 profit rises", "Aegis Vopak Terminals", "AEGISVOPAK", true],
    ["Logistics costs fall to 8% of GDP", "Aegis Logistics", "AEGISLOG", false],
    ["Great Eastern Shipping Q2 profit rises", "Great Eastern Shipping", "GESHIP", true],
    ["Great Eastern Life Singapore names new CEO", "Great Eastern Shipping", "GESHIP", false],
    ["Shipping rates surge on Red Sea disruptions", "Great Eastern Shipping", "GESHIP", false],
    ["GOCL Corporation Q2 profit rises", "GOCL Corporation", "GOCLCORP", true],
    ["IDL Explosives bags mining order", "GOCL Corporation", "GOCLCORP", true],
    ["Gulf Oil Lubricants Q2 profit rises", "GOCL Corporation", "GOCLCORP", false],
    ["DCM Shriram Q2 profit rises", "DCM Shriram", "DCMSHRIRAM", true],
    ["DCM Shriram Industries Q2 profit rises", "DCM Shriram", "DCMSHRIRAM", false],
    ["DCM Shriram Fine Chemicals Q2FY27 Results: Consolidated net loss widens to ₹7.65 lakh", "DCM Shriram", "DCMSHRIRAM", false],
    ["Shriram Finance Q2 profit rises", "DCM Shriram", "DCMSHRIRAM", false],
    ["GHCL Q2 profit rises", "GHCL", "GHCL", true],
    ["GHCL Textiles Q2 profit rises", "GHCL", "GHCL", false],
    ["Chemplast Sanmar Q2 loss narrows", "Chemplast Sanmar", "CHEMPLASTS", true],
    ["Sanmar Group sells Egypt unit", "Chemplast Sanmar", "CHEMPLASTS", false],
    ["Supreme Petrochem Q2 profit rises", "Supreme Petrochem", "SPLPETRO", true],
    ["Supreme Industries Q2 profit rises", "Supreme Petrochem", "SPLPETRO", false],
    ["Supreme Petrochem Q2 profit rises", "Supreme Industries", "SUPREMEIND", false],
    // Brands and short names.
    ["Fevicol maker Pidilite Q2 profit rises", "Pidilite Industries", "PIDILITIND", true],
    ["Fevicol ad goes viral", "Pidilite Industries", "PIDILITIND", true],
    ["Advanta Enterprises files for IPO", "UPL", "UPL", true],
    ["PI Industries Q2 profit rises", "PI Industries", "PIIND", true],
    ["Navin Fluorine Q2 profit rises", "Navin Fluorine International", "NAVINFLUOR", true],
    ["Thirumalai Chemicals Q2 profit rises", "Thirumalai Chemicals", "TIRUMALCHM", true],
    ["IG Petrochemicals Q2 profit rises", "IG Petrochemicals", "IGPL", true],
    ["NACL Industries Q2 profit rises", "NACL Industries", "NACLIND", true],
    ["PCBL Q2 profit rises", "PCBL Chemical", "PCBL", true],
  ]);
});

test("isAbout tells the FMCG, retail and consumer-brand names apart from group siblings, look-alikes and everyday words (Wave 3)", () => {
  check([
    // Look-alike pairs (each with a true and a false case): Patanjali Foods vs Patanjali Ayurved, Emami vs Emami
    // Paper/Realty, DCM Shriram vs DCM Shriram Fine Chemicals, Zydus Wellness vs Zydus Lifesciences, Godrej, Tata, Bajaj,
    // PVR INOX vs INOX Wind/Green, Jubilant, Arvind, Welspun, Aditya Birla, Trident, Vardhman, Raymond, United.
    // Word-like tickers: CUPID, FLAIR, AGI, EPL, CCL, DOMS, TI, SYMPHONY, ETHOSLTD, REDTAPE, TRENT, CAMPUS, RBA, SAPPHIRE.
    ["Patanjali Foods Q2 profit rises", "Patanjali Foods", "PATANJALI", true],
    ["Ruchi Soya maker Patanjali Foods shares jump", "Patanjali Foods", "PATANJALI", true],
    ["Patanjali Ayurved launches new range", "Patanjali Foods", "PATANJALI", false],
    ["Britannia Industries Q2 profit rises", "Britannia Industries", "BRITANNIA", true],
    ["Britannia shares jump after volume growth", "Britannia Industries", "BRITANNIA", true],
    ["Emami Q2 profit rises", "Emami", "EMAMILTD", true],
    ["Emami Paper Mills Q2 profit rises", "Emami", "EMAMILTD", false],
    ["Emami Realty bags project", "Emami", "EMAMILTD", false],
    ["Marico Q2 profit rises", "Marico", "MARICO", true],
    ["Saffola maker Marico shares jump", "Marico", "MARICO", true],
    ["DCM Shriram Fine Chemicals Q2 profit rises", "DCM Shriram", "DCMSHRIRAM", false],
    ["DCM Shriram Q2 profit rises", "DCM Shriram", "DCMSHRIRAM", true],
    ["Godfrey Phillips India Q2 profit rises", "Godfrey Phillips India", "GODFRYPHLP", true],
    ["Phillips 66 Q3 earnings beat", "Godfrey Phillips India", "GODFRYPHLP", false],
    ["Philip Morris International cuts outlook", "Godfrey Phillips India", "GODFRYPHLP", false],
    ["Zydus Wellness Q2 profit rises", "Zydus Wellness", "ZYDUSWELL", true],
    ["Zydus Lifesciences Q2 profit rises", "Zydus Wellness", "ZYDUSWELL", false],
    ["Zydus Wellness Q2 profit rises", "Zydus Lifesciences", "ZYDUSLIFE", false],
    ["Godrej Consumer Products Q2 profit rises", "Godrej Consumer Products", "GODREJCP", true],
    ["Godrej Properties launches project", "Godrej Consumer Products", "GODREJCP", false],
    ["Godrej Agrovet Q2 profit rises", "Godrej Consumer Products", "GODREJCP", false],
    ["Tata Consumer Products Q2 profit rises", "Tata Consumer Products", "TATACONSUM", true],
    ["Tata Chemicals Q2 profit rises", "Tata Consumer Products", "TATACONSUM", false],
    ["Tata Salt maker Tata Consumer shares jump", "Tata Consumer Products", "TATACONSUM", true],
    ["Nestle India Q2 profit rises", "Nestle India", "NESTLEIND", true],
    ["Nestle SA names new CEO", "Nestle India", "NESTLEIND", false],
    ["Colgate-Palmolive (India) Q2 profit rises", "Colgate-Palmolive (India)", "COLPAL", true],
    ["Colgate-Palmolive Co lifts outlook", "Colgate-Palmolive (India)", "COLPAL", false],
    ["P&G Hygiene and Health Care Q2 profit rises", "Procter & Gamble Hygiene and Health Care", "PGHH", true],
    ["Procter & Gamble Q1 earnings beat estimates", "Procter & Gamble Hygiene and Health Care", "PGHH", false],
    ["Gillette India Q2 profit rises", "Gillette India", "GILLETTE", true],
    ["Patriots play at Gillette Stadium", "Gillette India", "GILLETTE", false],
    ["Mamaearth parent Honasa Consumer shares jump", "Honasa Consumer", "HONASA", true],
    ["Cupid Ltd Q2 profit rises", "Cupid", "CUPID", true],
    ["Cupid shares jump after Q2 results", "Cupid", "CUPID", true],
    ["Cupid's arrow hits Valentine's Day sales", "Cupid", "CUPID", false],
    ["Flair Writing Industries Q2 profit rises", "Flair Writing Industries", "FLAIR", true],
    ["A flair for design wins award", "Flair Writing Industries", "FLAIR", false],
    ["Writing skills in focus as students return", "Flair Writing Industries", "FLAIR", false],
    ["DOMS Industries Q2 profit rises", "DOMS Industries", "DOMS", true],
    ["DOMS shares jump after Q2 results", "DOMS Industries", "DOMS", true],
    ["EPL Ltd Q2 profit rises", "EPL", "EPL", true],
    ["Essel Propack maker EPL shares jump", "EPL", "EPL", true],
    ["EPL: Arsenal beat Chelsea to go top", "EPL", "EPL", false],
    ["EPL title race heats up as Liverpool win", "EPL", "EPL", false],
    ["AGI Greenpac Q2 profit rises", "AGI Greenpac", "AGI", true],
    ["AGI by 2030, says OpenAI chief", "AGI Greenpac", "AGI", false],
    ["CCL Products (India) Q2 profit rises", "CCL Products (India)", "CCL", true],
    ["Carnival Corp (CCL) Q4 earnings beat", "CCL Products (India)", "CCL", false],
    ["CCL Industries Q3 profit rises", "CCL Products (India)", "CCL", false],
    ["Tilaknagar Industries Q2 profit rises", "Tilaknagar Industries", "TI", true],
    ["Imperial Blue maker Tilaknagar shares jump", "Tilaknagar Industries", "TI", true],
    ["Texas Instruments (TI) Q3 earnings beat", "Tilaknagar Industries", "TI", false],
    ["Symphony Q2 profit rises", "Symphony", "SYMPHONY", true],
    ["Symphony shares jump after Q2 results", "Symphony", "SYMPHONY", true],
    ["London Symphony Orchestra announces tour", "Symphony", "SYMPHONY", false],
    ["Ethos Ltd Q2 profit rises", "Ethos", "ETHOSLTD", true],
    ["Ethos shares jump after Q2 results", "Ethos", "ETHOSLTD", true],
    ["Company ethos shapes hiring", "Ethos", "ETHOSLTD", false],
    ["Redtape shares jump after Q2 results", "Redtape", "REDTAPE", true],
    ["Govt cuts red tape for exporters", "Redtape", "REDTAPE", false],
    ["Trent Ltd Q2 profit rises", "Trent", "TRENT", true],
    ["Zudio owner Trent shares jump", "Trent", "TRENT", true],
    ["Trent Alexander-Arnold scores in cup win", "Trent", "TRENT", false],
    ["Trent river floods in Nottingham", "Trent", "TRENT", false],
    ["Bajaj Consumer Care Q2 profit rises", "Bajaj Consumer Care", "BAJAJCON", true],
    ["Bajaj Auto Q2 profit rises", "Bajaj Consumer Care", "BAJAJCON", false],
    ["Bajaj Electricals Q2 profit rises", "Bajaj Electricals", "BAJAJELEC", true],
    ["Bajaj Finance Q2 profit rises", "Bajaj Electricals", "BAJAJELEC", false],
    ["Bajaj Auto Q2 profit rises", "Bajaj Electricals", "BAJAJELEC", false],
    ["Bajaj Consumer Care Q2 profit rises", "Bajaj Electricals", "BAJAJELEC", false],
    ["Bajaj Hindusthan Sugar Q2 loss narrows", "Bajaj Hindusthan Sugar", "BAJAJHIND", true],
    ["Bajaj Finance Q2 profit rises", "Bajaj Hindusthan Sugar", "BAJAJHIND", false],
    ["PVR INOX Q2 loss narrows", "PVR INOX", "PVRINOX", true],
    ["PVR shares jump on box office rise", "PVR INOX", "PVRINOX", true],
    ["INOX Wind bags order", "PVR INOX", "PVRINOX", false],
    ["INOX Green Energy Q2 profit rises", "PVR INOX", "PVRINOX", false],
    ["PVR INOX Q2 loss narrows", "INOX India", "INOXINDIA", false],
    ["Jubilant FoodWorks Q2 profit rises", "Jubilant FoodWorks", "JUBLFOOD", true],
    ["Domino's India operator Jubilant shares jump", "Jubilant FoodWorks", "JUBLFOOD", true],
    ["Jubilant Pharmova Q2 profit rises", "Jubilant FoodWorks", "JUBLFOOD", false],
    ["Jubilant Ingrevia Q2 profit rises", "Jubilant FoodWorks", "JUBLFOOD", false],
    ["Arvind Fashions Q2 profit rises", "Arvind Fashions", "ARVINDFASN", true],
    ["Arvind Ltd Q2 profit rises", "Arvind Fashions", "ARVINDFASN", false],
    ["Arvind Ltd Q2 profit rises", "Arvind", "ARVIND", true],
    ["Arvind Fashions Q2 profit rises", "Arvind", "ARVIND", false],
    ["Arvind SmartSpaces Q2 profit rises", "Arvind", "ARVIND", false],
    ["Arvind Kejriwal addresses rally", "Arvind", "ARVIND", false],
    ["Welspun Living Q2 profit rises", "Welspun Living", "WELSPUNLIV", true],
    ["Welspun India shares jump after Q2 results", "Welspun Living", "WELSPUNLIV", true],
    ["Welspun Corp Q2 profit rises", "Welspun Living", "WELSPUNLIV", false],
    ["Welspun Enterprises bags order", "Welspun Living", "WELSPUNLIV", false],
    ["Aditya Birla Lifestyle Brands Q2 profit rises", "Aditya Birla Lifestyle Brands", "ABLBL", true],
    ["Louis Philippe maker ABLBL shares jump", "Aditya Birla Lifestyle Brands", "ABLBL", true],
    ["Aditya Birla Group plans new investment", "Aditya Birla Lifestyle Brands", "ABLBL", false],
    ["Aditya Birla Capital Q2 profit rises", "Aditya Birla Lifestyle Brands", "ABLBL", false],
    ["Aditya Birla Fashion and Retail Q2 loss narrows", "Aditya Birla Fashion and Retail", "ABFRL", true],
    ["Pantaloons owner ABFRL shares jump", "Aditya Birla Fashion and Retail", "ABFRL", true],
    ["Aditya Birla Group plans new investment", "Aditya Birla Fashion and Retail", "ABFRL", false],
    ["Retail sales rise 8% in October", "Aditya Birla Fashion and Retail", "ABFRL", false],
    ["Trident Ltd Q2 profit rises", "Trident", "TRIDENT", true],
    ["Trident shares jump after Q2 results", "Trident", "TRIDENT", true],
    ["Trident Hotel Nariman Point gets new GM", "Trident", "TRIDENT", false],
    ["Trident missile test succeeds", "Trident", "TRIDENT", false],
    ["Vardhman Textiles Q2 profit rises", "Vardhman Textiles", "VTL", true],
    ["Vardhman Special Steels Q2 profit rises", "Vardhman Textiles", "VTL", false],
    ["K.P.R. Mill Q2 profit rises", "K.P.R. Mill", "KPRMILL", true],
    ["KPR Mill shares jump after Q2 results", "K.P.R. Mill", "KPRMILL", true],
    ["K P Sharma Oli meets Modi", "K.P.R. Mill", "KPRMILL", false],
    ["P N Gadgil Jewellers Q2 profit rises", "P N Gadgil Jewellers", "PNGJL", true],
    ["PNG Jewellers shares jump", "P N Gadgil Jewellers", "PNGJL", true],
    ["P N Rao named chairman", "P N Gadgil Jewellers", "PNGJL", false],
    ["PNG price cut in Mumbai", "P N Gadgil Jewellers", "PNGJL", false],
    ["Kalyan Jewellers India Q2 profit rises", "Kalyan Jewellers India", "KALYANKJIL", true],
    ["Kalyan Dombivli civic body issues notice", "Kalyan Jewellers India", "KALYANKJIL", false],
    ["Kalyani Steels Q2 profit rises", "Kalyan Jewellers India", "KALYANKJIL", false],
    ["Titan shares jump on Tanishq sales", "Titan", "TITAN", true],
    ["Vishal Mega Mart Q2 profit rises", "Vishal Mega Mart", "VMM", true],
    ["Vishal Sikka joins board", "Vishal Mega Mart", "VMM", false],
    ["V-Mart Retail Q2 profit rises", "V-Mart Retail", "VMART", true],
    ["Vishal Mega Mart Q2 profit rises", "V-Mart Retail", "VMART", false],
    ["Shoppers Stop Q2 loss narrows", "Shoppers Stop", "SHOPERSTOP", true],
    ["Festive shoppers throng markets", "Shoppers Stop", "SHOPERSTOP", false],
    ["Metro Brands Q2 profit rises", "Metro Brands", "METROBRAND", true],
    ["Delhi Metro adds new line", "Metro Brands", "METROBRAND", false],
    ["Campus Activewear Q2 profit rises", "Campus Activewear", "CAMPUS", true],
    ["Campus shares jump after Q2 results", "Campus Activewear", "CAMPUS", true],
    ["Campus placements hit record", "Campus Activewear", "CAMPUS", false],
    ["Crompton Greaves Consumer Electricals Q2 profit rises", "Crompton Greaves Consumer Electricals", "CROMPTON", true],
    ["Crompton Q2 profit rises", "Crompton Greaves Consumer Electricals", "CROMPTON", true],
    ["CG Power Q2 profit rises", "Crompton Greaves Consumer Electricals", "CROMPTON", false],
    ["Orient Electric Q2 profit rises", "Orient Electric", "ORIENTELEC", true],
    ["Orient Cement Q2 profit rises", "Orient Electric", "ORIENTELEC", false],
    ["LG Electronics India Q2 profit rises", "LG Electronics India", "LGEINDIA", true],
    ["LG Electronics Q3 profit slumps in Korea", "LG Electronics India", "LGEINDIA", false],
    ["LG Energy Solution wins order", "LG Electronics India", "LGEINDIA", false],
    ["Whirlpool of India Q2 profit rises", "Whirlpool of India", "WHIRLPOOL", true],
    ["Whirlpool Corp Q3 profit slumps", "Whirlpool of India", "WHIRLPOOL", false],
    ["Whirlpool Corp to sell stake in India unit", "Whirlpool of India", "WHIRLPOOL", true],
    ["Hawkins Cookers Q2 profit rises", "Hawkins Cookers", "HAWKINCOOK", true],
    ["Hawkins shares jump after Q2 results", "Hawkins Cookers", "HAWKINCOOK", true],
    ["Hawkins, Indiana is the setting of Stranger Things", "Hawkins Cookers", "HAWKINCOOK", false],
    ["TTK Prestige Q2 profit rises", "TTK Prestige", "TTKPRESTIG", true],
    ["Prestige Group launches project in Pune", "TTK Prestige", "TTKPRESTIG", false],
    ["Sheela Foam Q2 profit rises", "Sheela Foam", "SFL", true],
    ["Sheela Dixit remembered", "Sheela Foam", "SFL", false],
    ["Huhtamaki India Q2 profit rises", "Huhtamaki India", "HUHTAMAKI", true],
    ["Huhtamaki Oyj cuts jobs in Finland", "Huhtamaki India", "HUHTAMAKI", false],
    ["Manorama Industries Q2 profit rises", "Manorama Industries", "MANORAMA", true],
    ["Malayala Manorama group launches app", "Manorama Industries", "MANORAMA", false],
    ["Heritage Foods Q2 profit rises", "Heritage Foods", "HERITGFOOD", true],
    ["Heritage Foundation releases report", "Heritage Foods", "HERITGFOOD", false],
    ["Parag Milk Foods Q2 profit rises", "Parag Milk Foods", "PARAGMILK", true],
    ["Parag Parikh Flexi Cap fund adds stocks", "Parag Milk Foods", "PARAGMILK", false],
    ["Balrampur Chini Mills Q2 profit rises", "Balrampur Chini Mills", "BALRAMCHIN", true],
    ["Balrampur district hospital gets new wing", "Balrampur Chini Mills", "BALRAMCHIN", false],
    ["Dhampur Sugar Mills Q2 profit rises", "Dhampur Sugar Mills", "DHAMPURSUG", true],
    ["Dhampur Bio Organics Q2 profit rises", "Dhampur Sugar Mills", "DHAMPURSUG", false],
    ["Gokul Agro Resources Q2 profit rises", "Gokul Agro Resources", "GOKULAGRO", true],
    ["Gokul Refoils Q2 profit rises", "Gokul Agro Resources", "GOKULAGRO", false],
    ["Natural resources stocks rally", "Gokul Agro Resources", "GOKULAGRO", false],
    ["Triveni Engineering & Industries Q2 profit rises", "Triveni Engineering & Industries", "TRIVENI", true],
    ["Triveni Turbine bags order", "Triveni Engineering & Industries", "TRIVENI", false],
    ["Avanti Feeds Q2 profit rises", "Avanti Feeds", "AVANTIFEED", true],
    ["Venky's (India) Q2 profit rises", "Venky's (India)", "VENKEYS", true],
    ["Venkys shares jump after Q2 results", "Venky's (India)", "VENKEYS", true],
    ["Kwality Wall's (India) lists on NSE", "Kwality Wall's (India)", "KWIL", true],
    ["Mrs. Bectors Food Specialities Q2 profit rises", "Mrs. Bectors Food Specialities", "BECTORFOOD", true],
    ["United Spirits Q2 profit rises", "United Spirits", "UNITDSPR", true],
    ["United Breweries Q2 profit rises", "United Spirits", "UNITDSPR", false],
    ["United Nations warns of famine", "United Spirits", "UNITDSPR", false],
    ["United Breweries Q2 profit rises", "United Breweries", "UBL", true],
    ["Kingfisher beer maker United Breweries shares jump", "United Breweries", "UBL", true],
    ["Kingfisher Airlines owner faces new case", "United Breweries", "UBL", false],
    ["United Bank Ltd Q3 profit rises", "United Breweries", "UBL", false],
    ["Radico Khaitan Q2 profit rises", "Radico Khaitan", "RADICO", true],
    ["Khaitan & Co advises on deal", "Radico Khaitan", "RADICO", false],
    ["Allied Blenders and Distillers Q2 profit rises", "Allied Blenders and Distillers", "ABDL", true],
    ["Blenders sales jump this festive season", "Allied Blenders and Distillers", "ABDL", false],
    ["Sula Vineyards Q2 profit rises", "Sula Vineyards", "SULA", true],
    ["Som Distilleries & Breweries Q2 profit rises", "Som Distilleries & Breweries", "SDBL", true],
    ["Globus Spirits Q2 profit rises", "Globus Spirits", "GLOBUSSPR", true],
    ["Devyani International Q2 profit rises", "Devyani International", "DEVYANI", true],
    ["KFC India operator Devyani shares jump", "Devyani International", "DEVYANI", true],
    ["Sapphire Foods India Q2 loss narrows", "Sapphire Foods India", "SAPPHIRE", true],
    ["Sapphire card offers new perks", "Sapphire Foods India", "SAPPHIRE", false],
    ["Westlife Foodworld Q2 loss narrows", "Westlife Foodworld", "WESTLIFE", true],
    ["Westlife announce reunion tour", "Westlife Foodworld", "WESTLIFE", false],
    ["Restaurant Brands Asia Q2 loss narrows", "Restaurant Brands Asia", "RBA", true],
    ["Burger King India shares jump after Q2 results", "Restaurant Brands Asia", "RBA", true],
    ["Restaurant Brands International Q3 earnings beat", "Restaurant Brands Asia", "RBA", false],
    ["RBA holds cash rate at 3.6%", "Restaurant Brands Asia", "RBA", false],
    ["Page Industries Q2 profit rises", "Page Industries", "PAGEIND", true],
    ["Bata India Q2 profit rises", "Bata India", "BATAINDIA", true],
    ["Relaxo Footwears Q2 profit rises", "Relaxo Footwears", "RELAXO", true],
    ["Thangamayil Jewellery Q2 profit rises", "Thangamayil Jewellery", "THANGAMAYL", true],
    ["Senco Gold Q2 profit rises", "Senco Gold", "SENCO", true],
    ["BlueStone Jewellery and Lifestyle Q2 loss narrows", "BlueStone Jewellery and Lifestyle", "BLUESTONE", true],
    ["Raymond Lifestyle Q2 profit rises", "Raymond Lifestyle", "RAYMONDLSL", true],
    ["Raymond Ltd Q2 profit rises", "Raymond Lifestyle", "RAYMONDLSL", false],
    ["Gokaldas Exports Q2 profit rises", "Gokaldas Exports", "GOKEX", true],
    ["Go Fashion (India) Q2 profit rises", "Go Fashion (India)", "GOCOLORS", true],
    ["Wakefit Innovations Q2 profit rises", "Wakefit Innovations", "WAKEFIT", true],
    ["Nilkamal Q2 profit rises", "Nilkamal", "NILKAMAL", true],
    ["Hindustan Unilever Q2 profit rises", "Hindustan Unilever", "HINDUNILVR", true],
    ["Hindustan Zinc Q2 profit rises", "Hindustan Unilever", "HINDUNILVR", false],
    ["Hindustan Foods Q2 profit rises", "Hindustan Foods", "HNDFDS", true],
    ["Hindustan Unilever Q2 profit rises", "Hindustan Foods", "HNDFDS", false],
    ["Dabur India Q2 profit rises", "Dabur India", "DABUR", true],
    ["Jyothy Labs Q2 profit rises", "Jyothy Labs", "JYOTHYLAB", true],
    ["Varun Beverages Q2 profit rises", "Varun Beverages", "VBL", true],
    ["Bikaji Foods International Q2 profit rises", "Bikaji Foods International", "BIKAJI", true],
    ["Radico Khaitan Q2 profit rises", "United Spirits", "UNITDSPR", false],
  ]);
});

test("isAbout: recent listings (Nov 2026) match their own headlines, not look-alikes or everyday words", () => {
  const co = (name: string, ticker: string) => ({ name, ticker });
  const cases: [string, { name: string; ticker: string }, boolean][] = [
    ["Orient Cables shares jump after order win", co("Orient Cables (India)", "ORIENTCABL"), true],
    ["Orient Electric Q2 results: profit rises", co("Orient Cables (India)", "ORIENTCABL"), false],
    ["Bonfiglioli Transmissions Q3 profit up", co("Bonfiglioli Transmissions (India)", "BONFIG"), true],
    ["Power transmissions capex set to rise", co("Bonfiglioli Transmissions (India)", "BONFIG"), false],
    ["Snapdeal sales jump in festive season", co("AceVector (Snapdeal)", "ACEVECTOR"), true],
    ["Whizdm Finance raises debt", co("Moneyview", "MONEYVIEW"), true],
    ["EAAA shares rise on fund-raising news", co("EAAA India Alternatives (Edelweiss Alternatives)", "EDELALTS"), true],
    ["Investors seek alternatives to fixed deposits", co("EAAA India Alternatives (Edelweiss Alternatives)", "EDELALTS"), false],
    ["Aadhaar-based digital identity push gathers pace", co("Manipal Payment & Identity Solutions", "MPIMANIPAL"), false],
    ["Fusion CX bags US contract", co("Fusion CX", "FUSIONCX"), true],
    ["Fusion Finance Q2 loss narrows", co("Fusion CX", "FUSIONCX"), false],
    ["Breakthrough in nuclear fusion research", co("Fusion CX", "FUSIONCX"), false],
    ["Sahajanand Medical Technologies shares rally", co("Sahajanand Medical Technologies", "SMT"), true],
    ["Dixon adds new SMT lines at Noida plant", co("Sahajanand Medical Technologies", "SMT"), false],
    ["Hero Motors Q2 profit rises", co("Hero Motors", "HEROMOTORS"), true],
    ["Hero Motors Q2 profit rises", co("Hero MotoCorp", "HEROMOTOCO"), false],
    ["Tonbo shares jump after listing", co("Tonbo Imaging India", "TONBO"), true],
    ["Thermal imaging demand rises in defence", co("Tonbo Imaging India", "TONBO"), false],
    ["Elevate Campuses shares slip below IPO price", co("Elevate Campuses", "ELEVATE"), true],
    ["Banks look to elevate digital lending", co("Elevate Campuses", "ELEVATE"), false],
    ["Elevate Campuses shares slip below IPO price", co("Campus Activewear", "CAMPUS"), false],
    ["Glass Wall Systems wins facade order", co("Glass Wall Systems (India)", "GLASSWALL"), true],
    ["Wall Street rallies on rate-cut hopes", co("Glass Wall Systems (India)", "GLASSWALL"), false],
    ["Glass wall collapses at Mumbai mall", co("Glass Wall Systems (India)", "GLASSWALL"), false],
    ["Smart money view: banks look cheap", co("Moneyview", "MONEYVIEW"), false],
    ["Moneyview shares rise after Q2", co("Moneyview", "MONEYVIEW"), true],
    ["Kwality Wall's ice cream sales rise", co("Kwality Wall's (India)", "KWIL"), true],
    ["HD Fire Protect shares gain", co("HD Fire Protect", "HDFIRE"), true],
    ["Fire at factory protect workers", co("HD Fire Protect", "HDFIRE"), false],
  ];
  for (const [h, c, want] of cases) assert.equal(isAbout(h, c), want, `${c.ticker}: ${h}`);
});

// Broad indices (Dec 2026): the 25 constituents no module covered. Same-name siblings (MMTC-PAMP, IRB InvIT,
// Indraprastha Medical, Mahanagar Telephone, NMDC vs NMDC Steel), the two graphite-electrode makers, foreign parents
// (KSB SE, RHI Magnesita N.V.) and names that are everyday words ("ace", "graphite", "prime focus", "Martin", "Lloyds").
test("isAbout tells the broad-index newcomers apart from siblings, parents, each other and everyday words", () => {
  const ACE = "Action Construction Equipment", CP = "Aditya Infotech", CU = "Carborundum Universal", GR = "Graphite India";
  const HEGAM = "HEG Advanced Materials (TACC anode)", IGL = "Indraprastha Gas", MGL = "Mahanagar Gas", IRB = "IRB Infrastructure Developers";
  const PF = "Prime Focus", MMTC = "MMTC", SW = "Swan Corp", UM = "Usha Martin", LM = "Lloyds Metals & Energy", JSL = "Jindal Stainless";
  check([
    // Each name in the shape the coverage check uses, and in the short forms headlines use.
    ...([
      ["AIA Engineering", "AIAENG"], [ACE, "ACE"], [CP, "CPPLUS"], [CU, "CARBORUNIV"], ["Elecon Engineering", "ELECON"],
      ["Godawari Power & Ispat", "GPIL"], [GR, "GRAPHITE"], ["Jindal Saw", "JINDALSAW"], ["KSB", "KSB"],
      ["RHI Magnesita India", "RHIM"], ["Tega Industries", "TEGA"], [UM, "USHAMART"], ["Welspun Corp", "WELCORP"], [JSL, "JSL"],
      [LM, "LLOYDSME"], ["NMDC Steel", "NSLNISP"], ["Sarda Energy & Minerals", "SARDAEN"], ["Adani Total Gas", "ATGL"],
      ["Bharat Coking Coal", "BHARATCOAL"], [IGL, "IGL"], [MGL, "MGL"], [SW, "SWANCORP"], [IRB, "IRB"], [PF, "PFOCUS"], [MMTC, "MMTC"],
    ] as [string, string][]).map(([name, ticker]): [string, string, string, boolean] => [`${name} shares jump after Q2 results`, name, ticker, true]),
    ["ACE shares jump 6% on defence order win", ACE, "ACE", true],
    ["Ace investor Ashish Kacholia picks up stake in a smallcap", ACE, "ACE", false],
    ["Rate cut could be RBI's ace for growth", ACE, "ACE", false],
    ["AceVector shares slip after Snapdeal results", ACE, "ACE", false],
    ["CP Plus maker Aditya Infotech posts higher profit", CP, "CPPLUS", true],
    ["Infotech stocks rally on deal wins", CP, "CPPLUS", false],
    ["Aditya Birla Capital Q2 profit rises", CP, "CPPLUS", false],
    ["CUMI profit rises on ceramics demand", CU, "CARBORUNIV", true],
    ["Murugappa group's Tube Investments Q2 profit up", CU, "CARBORUNIV", false],
    ["Elecon bags gearbox order from steel plant", "Elecon Engineering", "ELECON", true],
    ["Godavari Biorefineries IPO opens", "Godawari Power & Ispat", "GPIL", false],
    // Graphite India and HEG's anode spin-off: each only on its own name (HEG Ltd, ticker HEGRAPHITE, is not covered yet).
    ["Graphite electrode prices rise as steel output picks up", GR, "GRAPHITE", false],
    ["India's graphite reserves draw interest from battery makers", GR, "GRAPHITE", false],
    ["HEG shares surge on electrode price hike", GR, "GRAPHITE", false],
    ["HEG Advanced Materials' TACC commissions anode line", HEGAM, "HEGAM", true],
    ["HEG Ltd shares debut after demerger", HEGAM, "HEGAM", false],
    ["Building materials demand rises in Q3", HEGAM, "HEGAM", false],
    ["Naveen Jindal saw strong steel demand ahead", "Jindal Saw", "JINDALSAW", false],
    ["Jindal Saw bags water pipeline order", "Jindal Saw", "JINDALSAW", true],
    ["Jindal Saw bags water pipeline order", JSL, "JSL", false],
    ["KSB shares rise after nuclear pump order", "KSB", "KSB", true],
    ["KSB SE raises full-year outlook", "KSB", "KSB", false],
    ["RHI Magnesita N.V. cuts EBITA guidance", "RHI Magnesita India", "RHIM", false],
    ["RHI Magnesita India Q2 profit falls", "RHI Magnesita India", "RHIM", true],
    ["Tega Cay council approves new budget", "Tega Industries", "TEGA", false],
    ["Lockheed Martin wins missile contract", UM, "USHAMART", false],
    ["Usha Martin University holds convocation", UM, "USHAMART", false],
    ["Welspun Corp bags pipe order in US", "Welspun Living", "WELSPUNLIV", false],
    ["Welspun Living Q2 profit rises", "Welspun Corp", "WELCORP", false],
    ["Stainless steel imports surge from Indonesia", JSL, "JSL", false],
    ["Jindal Steel Q2 profit rises", JSL, "JSL", false],
    ["Lloyds Banking Group profit beats estimates", LM, "LLOYDSME", false],
    ["Lloyds Engineering Works bags order", LM, "LLOYDSME", false],
    ["NMDC Steel posts Q2 loss at Nagarnar plant", "NMDC Steel", "NSLNISP", true],
    ["NMDC raises iron ore prices", "NMDC Steel", "NSLNISP", false],
    ["Adani Total Gas raises CNG prices", "Adani Enterprises", "ADANIENT", false],
    ["Adani Green Energy commissions solar park", "Adani Total Gas", "ATGL", false],
    ["Coking coal prices jump on Australian supply curbs", "Bharat Coking Coal", "BHARATCOAL", false],
    ["BCCL shares list at a premium", "Bharat Coking Coal", "BHARATCOAL", true],
    // City gas: IGL vs Indraprastha Medical and the university; MGL vs Mahanagar Telephone (MTNL).
    ["IGL cuts CNG price in Delhi", IGL, "IGL", true],
    ["Indraprastha Medical Corp Q2 profit rises", IGL, "IGL", false],
    ["Indraprastha Apollo Hospitals adds beds", IGL, "IGL", false],
    ["MGL raises CNG price in Mumbai", MGL, "MGL", true],
    ["Mahanagar Telephone Nigam misses bond payment", MGL, "MGL", false],
    ["MTNL bond default worries lenders", MGL, "MGL", false],
    ["Mahanagar Gas Q2 profit falls", "Mahanagar Telephone Nigam (MTNL)", "MTNL", false],
    ["Swan Energy shares rally on LNG terminal deal", SW, "SWANCORP", true],
    ["Black swan event rattles global markets", SW, "SWANCORP", false],
    // IRB vs its InvITs and the police India Reserve Battalion.
    ["IRB InvIT Fund declares distribution", IRB, "IRB", false],
    ["IRB Infrastructure Trust raises funds", IRB, "IRB", false],
    ["IRB jawans deployed for election duty", IRB, "IRB", false],
    ["IRB toll collection rises 18% in November", IRB, "IRB", true],
    ["IRB approves raising Rs 2,000 crore via NCDs", IRB, "IRB", true],
    ["Institutional review board clears trial", IRB, "IRB", false],
    ["Infra Remains Govt's Prime Focus In Budget", PF, "PFOCUS", false],
    ["Exports a prime focus for the commerce ministry", PF, "PFOCUS", false],
    ["Why is Prime Focus stock rising today", PF, "PFOCUS", true],
    ["DNEG wins visual effects Oscar", PF, "PFOCUS", true],
    ["Namit Malhotra's Prime Focus to raise Rs 500 crore", PF, "PFOCUS", true],
    ["The Prime Focus board approves DNEG merger", PF, "PFOCUS", true],
    ["MMTC-PAMP launches new gold coins", MMTC, "MMTC", false],
    ["MMTC shares surge on asset sale", MMTC, "MMTC", true],
    ["Tata AIA Life launches new plan", "AIA Engineering", "AIAENG", false],
    ["Hindustan Construction Co bags metro order", "Hindustan Construction Company", "HCC", true],
    ["Construction activity picks up after monsoon", "Hindustan Construction Company", "HCC", false],
  ]);
});

// Industrial machinery (Dec 2026): names that are everyday words or people (Happy, Shakti, Shanthi, Norton, Ajax, Wendt,
// Vesuvius), Indian listings vs their parents abroad (Ingersoll Rand, ESAB, Vesuvius plc), the two SKF India companies,
// and the four covered Kirloskar companies.
test("isAbout tells the machinery companies apart from parents, siblings, each other and everyday words", () => {
  const GN = "Grindwell Norton", IR = "Ingersoll-Rand (India)", LMW = "LMW (Lakshmi Machine Works)", SG = "Shanthi Gears";
  const ESAB = "ESAB India", HF = "Happy Forgings", WE = "Wendt (India)", GMM = "GMM Pfaudler", IS = "ISGEC Heavy Engineering";
  const SKI = "SKF India (Industrial)", SKA = "SKF India", SP = "Shakti Pumps", VE = "Vesuvius India", IF = "IFGL Refractories";
  const AJ = "Ajax Engineering", KBL = "Kirloskar Brothers", KOEL = "Kirloskar Oil Engines", KPCL = "Kirloskar Pneumatic";
  const KFIL = "Kirloskar Ferrous Industries";
  check([
    // Each name in the shape the coverage check uses (SKF India (Industrial) is tested on its own name below).
    ...([
      [GN, "GRINDWELL"], [IR, "INGERRAND"], [LMW, "LMW"], [SG, "SHANTIGEAR"], [ESAB, "ESABINDIA"], [HF, "HAPPYFORGE"],
      [WE, "WENDT"], [GMM, "GMMPFAUDLR"], [IS, "ISGEC"], [SP, "SHAKTIPUMP"], [KFIL, "KIRLFER"], [VE, "VESUVIUS"],
      [IF, "IFGLEXPOR"], [AJ, "AJAXENGG"], [KBL, "KIRLOSBROS"], [KOEL, "KIRLOSENG"], [KPCL, "KIRLPNU"],
    ] as [string, string][]).map(([name, ticker]): [string, string, string, boolean] => [`${name.replace(/\s*\(.*?\)/g, "")} shares jump after Q2 results`, name, ticker, true]),
    // Grindwell Norton vs Norton antivirus and Norton motorcycles; Saint-Gobain the parent.
    ["Grindwell Norton Q2 profit rises 8% on abrasives demand", GN, "GRINDWELL", true],
    ["Grindwell shares slip after ceramics margins narrow", GN, "GRINDWELL", true],
    ["Norton antivirus adds AI scam detection", GN, "GRINDWELL", false],
    ["Norton Motorcycles unveils new V4 at EICMA", GN, "GRINDWELL", false],
    ["Saint-Gobain to buy US building materials maker", GN, "GRINDWELL", false],
    // Ingersoll-Rand (India) vs Ingersoll Rand Inc (NYSE: IR) and Trane (the former Ingersoll-Rand plc).
    ["Ingersoll-Rand India Q2 profit rises 12%", IR, "INGERRAND", true],
    ["Ingersoll Rand India declares Rs 50 interim dividend", IR, "INGERRAND", true],
    ["Ingersoll Rand raises full-year adjusted EBITDA guidance", IR, "INGERRAND", false],
    ["Ingersoll Rand Inc to acquire compressor maker for $1.2 billion", IR, "INGERRAND", false],
    ["Ingersoll Rand (NYSE: IR) Q3 earnings beat estimates", IR, "INGERRAND", false],
    ["Trane Technologies, formerly Ingersoll-Rand plc, lifts outlook", IR, "INGERRAND", false],
    // LMW by its old name; Lakshmi the goddess and other Lakshmis.
    ["Lakshmi Machine Works bags textile machinery order", LMW, "LMW", true],
    ["LMW Q2 profit falls as spinning demand slows", LMW, "LMW", true],
    ["Lakshmi Puja muhurat timings for Diwali", LMW, "LMW", false],
    // Shanthi Gears vs people named Shanthi.
    ["Shanthi Gears Q2 net profit up 15%", SG, "SHANTIGEAR", true],
    ["Actress Shanthi Priya returns to films after 20 years", SG, "SHANTIGEAR", false],
    ["Murugappa group's Tube Investments Q2 profit up", SG, "SHANTIGEAR", false],
    // ESAB India vs ESAB Corporation (NYSE: ESAB).
    ["ESAB India Q2 profit rises on welding demand", ESAB, "ESABINDIA", true],
    ["ESAB Corporation raises 2026 guidance", ESAB, "ESABINDIA", false],
    ["ESAB Corp (NYSE: ESAB) Q3 sales beat estimates", ESAB, "ESABINDIA", false],
    // Happy Forgings vs the word.
    ["Happy Forgings bags Rs 250 crore order from European OEM", HF, "HAPPYFORGE", true],
    ["Investors happy as forgings exports rise", HF, "HAPPYFORGE", false],
    ["Happy Diwali: Bharat Forge greets shareholders", HF, "HAPPYFORGE", false],
    // Wendt (India) vs the surname.
    ["Wendt India Q2 profit rises 20%", WE, "WENDT", true],
    ["WENDT shares hit 52-week high", WE, "WENDT", true],
    ["George Wendt, Cheers actor, dies at 76", WE, "WENDT", false],
    // GMM Pfaudler and ISGEC by their short names.
    ["Pfaudler Group wins glass-lined reactor order in Germany", GMM, "GMMPFAUDLR", true],
    ["Isgec bags Rs 400 crore boiler order", IS, "ISGEC", true],
    // SKF: plain "SKF India" is the automotive company; the industrial one only on its own name; SKF AB is neither.
    ["SKF India (Industrial) Q2 profit rises 10%", SKI, "SKFINDUS", true],
    ["SKF India Industrial shares list at a premium after demerger", SKI, "SKFINDUS", true],
    ["SKF Industrial bags railway bearings order", SKI, "SKFINDUS", true],
    ["SKF India Q2 profit rises on two-wheeler demand", SKI, "SKFINDUS", false],
    ["SKF India Q2 profit rises on two-wheeler demand", SKA, "SKFINDIA", true],
    ["SKF India (Industrial) Q2 profit rises 10%", SKA, "SKFINDIA", false],
    ["SKF India Industrial shares list at a premium after demerger", SKA, "SKFINDIA", false],
    ["SKF Q3 operating profit beats estimates in Gothenburg", SKA, "SKFINDIA", false],
    ["SKF Q3 operating profit beats estimates in Gothenburg", SKI, "SKFINDUS", false],
    // Shakti Pumps vs Nari Shakti, Mission Shakti, Shakti Bhog and the actor.
    ["Shakti Pumps bags Rs 900 crore solar pump order", SP, "SHAKTIPUMP", true],
    ["Nari Shakti Vandan Adhiniyam to take effect after census", SP, "SHAKTIPUMP", false],
    ["Mission Shakti: DRDO's anti-satellite test anniversary", SP, "SHAKTIPUMP", false],
    ["Shakti Kapoor shares memories of his first film", SP, "SHAKTIPUMP", false],
    // Vesuvius India vs the volcano and Vesuvius plc (London).
    ["Vesuvius India Q2 profit rises 18%", VE, "VESUVIUS", true],
    ["Vesuvius shares jump 8% on strong Q2 profit", VE, "VESUVIUS", true],
    ["Mount Vesuvius: new finds at Pompeii", VE, "VESUVIUS", false],
    ["Vesuvius plc cuts profit guidance as steel output falls", VE, "VESUVIUS", false],
    ["Hikers visit Vesuvius crater", VE, "VESUVIUS", false],
    // IFGL Refractories vs the industry word.
    ["IFGL shares rise after Q2 profit doubles", IF, "IFGLEXPOR", true],
    ["Refractories demand rises as steel output grows", IF, "IFGLEXPOR", false],
    ["Refractories demand rises as steel output grows", VE, "VESUVIUS", false],
    ["RHI Magnesita India Q2 profit falls", IF, "IFGLEXPOR", false],
    // Ajax Engineering vs Ajax the football club.
    ["Ajax Engineering shares list at a premium", AJ, "AJAXENGG", true],
    ["Ajax Fiori Engineering files DRHP for IPO", AJ, "AJAXENGG", true],
    ["Ajax beat PSV 2-1 in Eredivisie", AJ, "AJAXENGG", false],
    // The four covered Kirloskar companies: each only on its own name; the group, Kirloskar Industries, Kirloskar
    // Electric and Toyota Kirloskar on none.
    ["Kirloskar Brothers bags Rs 300 crore pump order", KBL, "KIRLOSBROS", true],
    ["Kirloskar Brothers bags Rs 300 crore pump order", KOEL, "KIRLOSENG", false],
    ["Kirloskar Brothers bags Rs 300 crore pump order", KPCL, "KIRLPNU", false],
    ["Kirloskar Brothers bags Rs 300 crore pump order", KFIL, "KIRLFER", false],
    ["Kirloskar Ferrous Q2 profit rises on pig iron prices", KFIL, "KIRLFER", true],
    ["KFIL shares rally after capacity expansion", KFIL, "KIRLFER", true],
    ["Kirloskar Ferrous Q2 profit rises on pig iron prices", KBL, "KIRLOSBROS", false],
    ["Kirloskar Ferrous Q2 profit rises on pig iron prices", KOEL, "KIRLOSENG", false],
    ["Kirloskar Pneumatic bags compression order from ONGC", KPCL, "KIRLPNU", true],
    ["Kirloskar Pneumatic bags compression order from ONGC", KFIL, "KIRLFER", false],
    ["Kirloskar Oil Engines Q2 net profit up 18%", KOEL, "KIRLOSENG", true],
    ["KOEL bags genset order for data centres", KOEL, "KIRLOSENG", true],
    ["Kirloskar Oil Engines Q2 net profit up 18%", KPCL, "KIRLPNU", false],
    ["Koel Mallick's new film opens to good reviews", KOEL, "KIRLOSENG", false],
    ["Kirloskar Industries Q2 profit rises", KFIL, "KIRLFER", false],
    ["Kirloskar Industries Q2 profit rises", KBL, "KIRLOSBROS", false],
    ["Kirloskar group family dispute reaches Supreme Court", KOEL, "KIRLOSENG", false],
    ["Toyota Kirloskar Motor sales rise 20% in November", KOEL, "KIRLOSENG", false],
    ["Kirloskar Electric shares hit upper circuit", KPCL, "KIRLPNU", false],
    // Industry words that are not a company: ferrous scrap, pneumatic tools.
    ["Ferrous scrap prices rise on steel demand", KFIL, "KIRLFER", false],
    ["Pneumatic tools market to grow 6% a year", KPCL, "KIRLPNU", false],
  ]);
});

// Steel and metals (Dec 2026): the Jindal, Kalyani, Vedanta, Welspun, Lloyds, Shyam and Hindustan names, NMDC vs NMDC
// Steel, Electrosteel vs Electrosteel Steels, names that are everyday words (SAIL, MOIL, Man, Hi-Tech, Mukand, Sandur,
// Maithan) and the metal words themselves.
test("isAbout tells the steel and metal makers apart from siblings, groups, each other and everyday words", () => {
  const JSPL = "Jindal Steel", JSL = "Jindal Stainless", JSAW = "Jindal Saw", JSW = "JSW Steel", MS = "Maharashtra Seamless";
  const KSL = "Kalyani Steels", BF = "Bharat Forge", VEDL = "Vedanta", VAML = "Vedanta Aluminium Metal", VISL = "Vedanta Iron and Steel";
  const NMDC = "NMDC", NSL = "NMDC Steel", HT = "Hi-Tech Pipes", MAN = "Man Industries", SUN = "Sunflag Iron & Steel", MUK = "Mukand";
  const SAIL = "Steel Authority of India (SAIL)", LM = "Lloyds Metals & Energy", SAN = "Sandur Manganese & Iron Ores", SHY = "Shyam Metalics";
  const EC = "Electrosteel Castings", WC = "Welspun Corp", WL = "Welspun Living", HZ = "Hindustan Zinc", HC = "Hindustan Copper";
  const MOIL = "MOIL", MA = "Maithan Alloys", IMFA = "Indian Metals & Ferro Alloys (IMFA)", POCL = "Pondy Oxides & Chemicals (POCL)";
  const NALCO = "National Aluminium Company (NALCO)", BCCL = "Bharat Coking Coal (BCCL)", RM = "Ratnamani Metals & Tubes";
  // Every new name, plus the index-only names now in the industry.
  const ALL: [string, string][] = [
    [RM, "RATNAMANI"], [MS, "MAHSEAMLES"], [MAN, "MANINDS"], [EC, "ELECTCAST"], [HT, "HITECH"], [SUN, "SUNFLAG"], [MUK, "MUKANDLTD"],
    [KSL, "KSL"], [MOIL, "MOIL"], [MA, "MAITHANALL"], [IMFA, "IMFA"], [SAN, "SANDUMA"], ["KIOCL", "KIOCL"], [POCL, "POCL"],
    [JSL, "JSL"], [LM, "LLOYDSME"], [NSL, "NSLNISP"], ["Sarda Energy & Minerals", "SARDAEN"], ["Godawari Power & Ispat", "GPIL"],
    [WC, "WELCORP"], [JSAW, "JINDALSAW"], [BCCL, "BHARATCOAL"], [JSPL, "JINDALSTEL"], [SAIL, "SAIL"], [VISL, "VISL"], [VAML, "VAML"],
  ];
  check([
    ...ALL.map(([name, ticker]): [string, string, string, boolean] => [`${name.replace(/\s*\(.*?\)/g, "")} shares jump after Q2 results`, name, ticker, true]),
    // Metal words alone name no company.
    ...[
      "Seamless pipes demand surges", "Ferro alloys prices fall", "Manganese ore prices rise", "Aluminium castings demand rises",
      "Special steels PLI scheme gets more bids", "Nitrogen oxides emission norms tightened for smelters", "Iron ore prices rise",
      "Stainless steel imports surge", "Zinc prices rise", "Copper hits record high on LME", "Sponge iron prices rise",
    ].flatMap((h) => ALL.map(([name, ticker]): [string, string, string, boolean] => [h, name, ticker, false])),
    // The Jindal companies: each on its own name only; JSPL is Jindal Steel; JSW is Sajjan Jindal's; uncovered Jindals on none.
    ["JSPL commissions new blast furnace at Angul", JSPL, "JINDALSTEL", true],
    ["Jindal Steel & Power raises Rs 3,000 crore", JSPL, "JINDALSTEL", true],
    ["Jindal Steel Q2 profit rises", JSL, "JSL", false],
    ["Jindal Steel Q2 profit rises", JSAW, "JINDALSAW", false],
    ["Jindal Stainless raises EBITDA guidance", JSL, "JSL", true],
    ["Jindal Stainless raises EBITDA guidance", JSPL, "JINDALSTEL", false],
    ["JSL shares rise on nickel venture in Indonesia", JSL, "JSL", true],
    ["Jindal Saw bags water pipeline order", JSPL, "JINDALSTEL", false],
    ["JSW Steel Q2 output rises 9%", JSPL, "JINDALSTEL", false],
    ["JSW Steel Q2 output rises 9%", JSW, "JSWSTEEL", true],
    ["Sajjan Jindal's JSW Energy commissions plant", JSW, "JSWSTEEL", false],
    ["Sajjan Jindal's JSW Energy commissions plant", JSPL, "JINDALSTEL", false],
    ["Maharashtra Seamless bags ONGC casing pipe order", MS, "MAHSEAMLES", true],
    ...[JSPL, JSL, JSAW, MS].flatMap((name, i): [string, string, string, boolean][] => {
      const ticker = ["JINDALSTEL", "JSL", "JINDALSAW", "MAHSEAMLES"][i];
      return [
        ["Jindal Poly Film Q2 profit rises", name, ticker, false],
        ["Jindal Worldwide shares surge on denim exports", name, ticker, false],
        ["Jindal Drilling bags rig contract", name, ticker, false],
        ["Naveen Jindal joins Rajya Sabha", name, ticker, false],
      ];
    }),
    // Kalyani: Kalyani Steels vs Bharat Forge; the group and Baba Kalyani alone are neither.
    ["Kalyani Steels Q2 profit rises 12%", KSL, "KSL", true],
    ["Kalyani Steels Q2 profit rises 12%", BF, "BHARATFORG", false],
    ["Bharat Forge bags defence order", KSL, "KSL", false],
    ["Kalyani Strategic Systems bags artillery order", KSL, "KSL", false],
    ["Kalyani group firm to invest Rs 1,000 crore in defence", KSL, "KSL", false],
    ["Kalyani group firm to invest Rs 1,000 crore in defence", BF, "BHARATFORG", false],
    ["Baba Kalyani says forging exports will grow", KSL, "KSL", false],
    ["Kerala Super League: KSL final in Kochi", KSL, "KSL", false],
    // Vedanta's pieces: VEDL, VAML (BALCO), VISL (ESL Steel); Vedanta Oil and Gas, Vedanta Power and the UK parent are not VEDL's.
    ["BALCO starts second zone of Korba smelter expansion", VAML, "VAML", true],
    ["BALCO starts second zone of Korba smelter expansion", VEDL, "VEDL", false],
    ["Vedanta Aluminium Metal Q2 profit doubles", VEDL, "VEDL", false],
    ["Vedanta Iron and Steel shares list after demerger", VISL, "VISL", true],
    ["Vedanta Iron and Steel shares list after demerger", VEDL, "VEDL", false],
    ["Vedanta Iron and Steel shares list after demerger", VAML, "VAML", false],
    ["ESL Steel expands Bokaro plant", VISL, "VISL", true],
    ["Sesa Goa iron ore output rises", VISL, "VISL", true],
    ["Vedanta Oil and Gas finds new well in Barmer", VEDL, "VEDL", false],
    ["Vedanta Power IPO plan", VEDL, "VEDL", false],
    ["Vedanta Resources bonds rally", VEDL, "VEDL", false],
    ["Vedanta Resources bonds rally", VAML, "VAML", false],
    ["Vedanta Q2 profit rises on zinc and silver", VEDL, "VEDL", true],
    // NMDC vs NMDC Steel (Nagarnar).
    ["NMDC raises lump ore prices", NMDC, "NMDC", true],
    ["NMDC raises lump ore prices", NSL, "NSLNISP", false],
    ["NMDC Steel posts Q2 loss at Nagarnar plant", NMDC, "NMDC", false],
    ["Nagarnar steel plant ramps up output", NSL, "NSLNISP", true],
    // Everyday words: Hi-Tech, Man, Sunflag, Mukand, Sandur, Maithan, MOIL.
    ["Hi-Tech Pipes bags Rs 200 crore order", HT, "HITECH", true],
    ["Hitech Pipes shares hit upper circuit", HT, "HITECH", true],
    ["Hi-tech farming gets a boost in Punjab", HT, "HITECH", false],
    ["Hitech City office leasing hits record", HT, "HITECH", false],
    ["Hi-Tech Gears shares jump on export orders", HT, "HITECH", false],
    ["Man Industries bags Rs 900 crore line pipe export order", MAN, "MANINDS", true],
    ["Man arrested for stealing steel from pipe yard", MAN, "MANINDS", false],
    ["MAN Energy Solutions wins engine order", MAN, "MANINDS", false],
    ["Sunflag Iron Q2 profit rises", SUN, "SUNFLAG", true],
    ["Rising Sun flag row at the Olympics", SUN, "SUNFLAG", false],
    ["Mukand Q2 profit rises on alloy steel demand", MUK, "MUKANDLTD", true],
    ["Mukand Ltd sells Thane land parcel", MUK, "MUKANDLTD", true],
    ["Mukand Lal, freedom fighter, remembered on birth anniversary", MUK, "MUKANDLTD", false],
    ["Mukand Sumi Special Steel expands capacity", MUK, "MUKANDLTD", false],
    ["Sandur shares jump 8% on iron ore output", SAN, "SANDUMA", true],
    ["Sandur Manganese Q2 profit doubles", SAN, "SANDUMA", true],
    ["Sandur bypoll: Congress retains seat", SAN, "SANDUMA", false],
    ["Maithan Alloys Q2 profit rises", MA, "MAITHANALL", true],
    ["Maithan dam gates opened after heavy rain", MA, "MAITHANALL", false],
    ["Maithan Power plant capacity expanded", MA, "MAITHANALL", false],
    ["MOIL raises manganese ore prices for December", MOIL, "MOIL", true],
    ["Manganese Ore India Q2 output rises", MOIL, "MOIL", true],
    ["The toil and moil of small traders", MOIL, "MOIL", false],
    ["IMFA Q2 profit rises on ferro chrome prices", IMFA, "IMFA", true],
    ["Pondy Oxides shares rally on lead recycling", POCL, "POCL", true],
    ["KIOCL resumes pellet exports", "KIOCL", "KIOCL", true],
    // SAIL the word.
    ["SAIL Q2 profit rises", SAIL, "SAIL", true],
    ["Steel Authority raises HRC prices", SAIL, "SAIL", true],
    ["Markets Sail Higher After Fed Cut", SAIL, "SAIL", false],
    ["Sail away: cruise bookings rise", SAIL, "SAIL", false],
    // Lloyds: only Lloyds Metals.
    ["Lloyds Metals ramps up Surjagarh iron ore output", LM, "LLOYDSME", true],
    ["Lloyds Bank profit beats estimates", LM, "LLOYDSME", false],
    ["Lloyds Enterprises shares jump", LM, "LLOYDSME", false],
    ["LME copper hits record high", LM, "LLOYDSME", false],
    // Shyam: Shyam Metalics, not Shyam Steel (unlisted) or Shyam Century Ferrous.
    ["Shyam Metalics Q2 profit rises 30%", SHY, "SHYAMMETL", true],
    ["Shyam Steel launches new TMT campaign", SHY, "SHYAMMETL", false],
    ["Shyam Century Ferrous shares jump", SHY, "SHYAMMETL", false],
    ["Shyam Century Ferrous shares jump", "Century Plyboards (India)", "CENTURYPLY", false],
    // Electrosteel Castings vs Electrosteel Steels (now ESL Steel, VISL's).
    ["Electrosteel Castings bags DI pipe order", EC, "ELECTCAST", true],
    ["Electrosteel shares rise on export orders", EC, "ELECTCAST", true],
    ["Electrosteel Steels insolvency case closed", EC, "ELECTCAST", false],
    ["Electrosteel Steels insolvency case closed", VISL, "VISL", true],
    // Welspun: Welspun Corp, not Welspun Living (home textiles) or Welspun Enterprises.
    ["Welspun Corp bags line pipe order in US", WC, "WELCORP", true],
    ["Welspun Corp bags line pipe order in US", WL, "WELSPUNLIV", false],
    ["Welspun Enterprises bags road order", WC, "WELCORP", false],
    ["Welspun group to invest Rs 5,000 crore", WC, "WELCORP", false],
    // Hindustan: Zinc, Copper, Aeronautics and Unilever are four companies.
    ["Hindustan Zinc Q2 profit rises on silver", HZ, "HINDZINC", true],
    ["Hindustan Zinc Q2 profit rises on silver", HC, "HINDCOPPER", false],
    ["Hindustan Copper shares surge on copper record", HC, "HINDCOPPER", true],
    ["Hindustan Copper shares surge on copper record", HZ, "HINDZINC", false],
    ["Hindustan Aeronautics bags Tejas order", HZ, "HINDZINC", false],
    ["Hindustan Aeronautics bags Tejas order", HC, "HINDCOPPER", false],
    ["Hindustan Unilever Q2 profit rises", HC, "HINDCOPPER", false],
    ["HCL Tech wins $500 million deal", HC, "HINDCOPPER", false],
    // Look-alike acronyms: Ecolab's Nalco Water, Bennett Coleman's BCCL.
    ["NALCO raises aluminium output", NALCO, "NATIONALUM", true],
    ["Nalco Water launches new treatment chemical", NALCO, "NATIONALUM", false],
    ["BCCL shares list at a premium", BCCL, "BHARATCOAL", true],
    ["Bennett Coleman's BCCL posts higher ad revenue", BCCL, "BHARATCOAL", false],
    ["Coal India arm BCCL raises coking coal output", BCCL, "BHARATCOAL", true],
    ["Ratnamani bags Rs 300 crore stainless tube order", RM, "RATNAMANI", true],
  ]);
});

// Off-topic headlines found tagged to covered companies in the Daily's late news (13 Dec 2026 edition).
test("headlines that only share a covered company's name, ticker or word are not its news", () => {
  const trent = { name: "Trent", ticker: "TRENT" };
  const card = "ROH on HonorClub results (12/10): Mistico, Mascara Dorada, and The Rascalz vs. Jay Lethal, Blake Christian, Lee Johnson, Rocky Romero, and Trent Beretta, Action Andretti vs. Cappuccino Jones";
  assert.ok(!isCompanyHeadline(card, trent, "Pro Wrestling Dot Net"), "a wrestler named Trent, from a wrestling outlet");
  assert.ok(!isAbout("Trent Beretta wins wrestling title at ROH event", trent));
  assert.ok(isAbout("Trent shares rise 4% after Q2 results beat estimates", trent));
  const rec = { name: "REC", ticker: "RECLTD" };
  assert.ok(!isAbout("REC determined the order of candidates in the presidential elections", rec), "Serbia's election commission");
  assert.ok(!isAbout("REC determined the order of presidential candidates: Karić first, Dacić second, Saičić third", rec));
  assert.ok(isAbout("REC sanctions ₹5,000 crore loan for pumped storage project", rec));
  const ltm = { name: "LTM", ticker: "LTM" };
  assert.ok(!isAbout("LTM: LATAM group November capacity up 11.6%, load factor 84.2%", ltm), "LATAM Airlines trades as LTM in New York");
  assert.ok(!isAbout("LATAM Airlines Group picks up 9% as airline peers gain (LTM:NYSE)", ltm));
  assert.ok(!isAbout("LATAM Airlines Group SA (LTM)'s True Worth: Is the Stock Modestly Overvalued?", ltm));
  assert.ok(isAbout("LTM shares rise 3% after $500 million deal win", ltm));
  const acc = { name: "ACC", ticker: "ACC" };
  assert.ok(!isAbout("HWSC.SW interactive stock chart | HSBC MSCI WLD SC ESG USD Acc stock", acc), "an accumulating fund unit");
  assert.ok(isAbout("ACC commissions 3 MTPA cement plant in Uttar Pradesh", acc));
});

test("foreign quote pages, US stock lists and career pieces are dropped before any company match", () => {
  const drop = [
    "HWSC.SW interactive stock chart | HSBC MSCI WLD SC ESG USD Acc stock",
    "LTM Mar 2027 60.000 put (LTM270319P00060000) interactive stock chart",
    "Infosys Limited Tokenized Stock (Coinbase) USD (INFYC-USD) Cryptocurrency Profile & Facts",
    "LATAM Airlines Group picks up 9% as airline peers gain (LTM:NYSE)",
    "Coca-Cola, Costco, Colgate-Palmolive, and Procter & Gamble Are Up Over 23% in 2026. Here's My Top Buy",
    "What Does a Key Account Manager Do? A Day with Altera Institute Alumni at Honasa and Flipkart",
  ];
  const kept = parseGoogleNewsRss(rss(...drop.map((t, i) => item(t, "Outlet", "Mon, 12 Oct 2026 10:00:00 GMT", `https://x.test/${i}`))), NOW);
  assert.deepEqual(kept.map((h) => h.headline), []);
  assert.ok(isListHeadline("Coca-Cola, Costco, Colgate-Palmolive, and Procter & Gamble Are Up Over 23% in 2026"), "an Oxford comma before the last name");
  // Indian companies' own news still passes, ADR moves included.
  const ok = ["Infosys ADR rises 4% on NYSE after deal win", "Honasa Consumer Q2 profit rises 20%"];
  assert.equal(parseGoogleNewsRss(rss(...ok.map((t, i) => item(t, "Outlet", "Mon, 12 Oct 2026 10:00:00 GMT", `https://y.test/${i}`))), NOW).length, 2);
});

test("isCompanyHeadline: the same checks as the news fetch, for headlines stored before a rule was added", () => {
  assert.ok(!isCompanyHeadline("REC determined the order of candidates in the presidential elections", { name: "REC", ticker: "RECLTD" }));
  assert.ok(!isCompanyHeadline("Infosys Limited Tokenized Stock (Coinbase) USD (INFYC-USD) Cryptocurrency Profile & Facts", { name: "Infosys", ticker: "INFY" }));
  assert.ok(isCompanyHeadline("Infosys wins $1.5 billion deal from European bank", { name: "Infosys", ticker: "INFY" }));
});

test("namesakes abroad, foreign listings, quote pages and low-quality sources are not the company's news", () => {
  const no = (h: string, name: string, ticker: string, source = "Some Outlet") => assert.equal(isCompanyHeadline(h, { name, ticker }, source), false, h);
  const yes = (h: string, name: string, ticker: string, source = "Some Outlet") => assert.equal(isCompanyHeadline(h, { name, ticker }, source), true, h);
  // Seen in the 11-13 Dec 2026 editions.
  no("Severn Trent (LSE:SVT) Gains Ground After A Higher Interim Dividend", "Trent", "TRENT");
  no("Trident Digital Tech Holdings (TDTH) Stock Chart", "Trident", "TRIDENT");
  no("Ethos (LIFE) Reaches One Million Policies; Q3 Revenue Rose 151% to $235M", "Ethos", "ETHOSLTD");
  no("Global Health Clinics Ltd. (L000.SG) Stock Major Holders", "Global Health", "MEDANTA");
  no("ICICI Bank (NYSE:IBN) Hits New 12-Month High - Time to Buy?", "ICICI Bank", "ICICIBANK");
  no("Briscoe Wind Sees PPA and REC Revenue Rise in Q1", "REC Ltd", "RECLTD");
  no("Senco Gold Share Price", "Senco Gold", "SENCO");
  no("Equity in earnings of Vishwas Refoils - BSE:VRCL", "Vishwas Refoils", "VRCL");
  no("ICICI Bank shares in focus", "ICICI Bank", "ICICIBANK", "Zacks Investment Research");
  no("PI Industries शेयर में तेजी", "PI Industries", "PIIND", "Facebook");
  // The real ones stay.
  yes("Trent Q2 results: Zudio drives 20% revenue growth", "Trent", "TRENT");
  yes("Trident shares rise after textile export order", "Trident", "TRIDENT");
  yes("Ethos Ltd shares jump 6% as luxury watch sales grow", "Ethos", "ETHOSLTD");
  yes("REC Ltd sanctions Rs 5,000 crore loan for wind and solar projects", "REC Ltd", "RECLTD");
  yes("Senco Gold share price jumps 8% on strong festive sales", "Senco Gold", "SENCO");
  yes("ICICI Bank Q2 profit rises 14%", "ICICI Bank", "ICICIBANK");
});

test("Updates and company feeds drop quote pages and old stories the feed dates as new", async () => {
  const now = new Date().toUTCString();
  globalThis.fetch = (async () => ({
    ok: true,
    text: async () =>
      rss(
        item("KEI Industries Share Price - Live NSE: KEI Stock Price &amp; Chart - Upstox", "Upstox", now, "https://x.test/1"),
        item("KEI Industries Q1 FY20 profit rises 20% - scanx.trade", "scanx.trade", now, "https://x.test/2"),
        item("KEI Industries sets Aug 28, 2019 AGM - scanx.trade", "scanx.trade", now, "https://x.test/3"),
        item("KEI Industries wins ₹500 crore cable order - Mint", "Mint", now, "https://x.test/4"),
      ),
  }) as Response) as typeof fetch;
  const r = await getCompanyNews("KEI");
  assert.deepEqual(r.items.map((n) => n.headline), ["KEI Industries wins ₹500 crore cable order"]);
});

test("a stored headline is checked against its date: an old story re-dated by the feed is left out", () => {
  const kei = { name: "KEI Industries", ticker: "KEI" };
  const dec = Date.parse("2026-12-20T10:00:00+05:30");
  assert.equal(isCompanyHeadline("KEI Industries Q1FY27 profit rises 20%", kei, "scanx.trade", dec), false);
  assert.equal(isCompanyHeadline("KEI Industries Q1FY27 profit rises 20%", kei, "scanx.trade", Date.parse("2026-08-05T10:00:00+05:30")), true);
  assert.equal(isCompanyHeadline("KEI Industries wins ₹500 crore cable order", kei, "Mint", dec), true);
});

test("isAbout knows PRISM by its OYO name, and not Prism Johnson or a prism", () => {
  const prism = { name: "PRISM (OYO)", ticker: "PRISMOYO" };
  for (const h of ["Oyo opens 100 hotels in UP", "Oravel Stays shares hit upper circuit", "PRISM shares rise 5% after Q3 results", "OYO parent PRISM lists at a premium"]) assert.ok(isAbout(h, prism), h);
  for (const h of ["Prism Johnson Q2 profit rises", "Prism Johnson shares rise on order", "Seeing the budget through a new prism"]) assert.ok(!isAbout(h, prism), h);
});

// 27 Dec 2026, live Updates page: two stories about the NBA player Gary Trent Jr. sat under Trent. The news search
// asks for the name beside "shares OR stock OR results OR order OR earnings", so a namesake's headline arrives
// carrying those very words ("Laughing Stock", "Survey Results"): alone they are no evidence of the company.
test("a company named by an ordinary word or a person's name needs its own business around the name", () => {
  const trent = { name: "Trent", ticker: "TRENT" };
  // Ordinary company news with no market term still belongs to the company when the name stands alone.
  const titan = { name: "Titan Company", ticker: "TITAN" };
  for (const h of ["Titan appoints Ajoy Chawla as managing director", "Titan opens 50 new stores in Middle East", "Titan to acquire majority in Damas", "Titan festive sales rise 20%"]) assert.ok(isAbout(h, titan), h);
  assert.ok(isAbout("Sobha launches luxury project in Gurugram", { name: "Sobha", ticker: "SOBHA" }));
  assert.ok(isAbout("Raymond demerger gets NCLT nod", { name: "Raymond", ticker: "RAYMOND" }));
  assert.ok(isAbout("Gail to set up petrochemical plant", { name: "GAIL (India)", ticker: "GAIL" }));
  assert.ok(!isAbout("Gary Trent Jr. launches new sneaker line", trent));
  assert.ok(isCompanyHeadline("Tata Consultancy Services (NS:TCS) wins $1 bn deal", { name: "Tata Consultancy Services", ticker: "TCS" }, "Investing.com"));
  // The retailer's "growth engine" is its own; a jet engine is Rolls-Royce's Trent.
  assert.ok(isAbout("Zudio remains the growth engine as Trent Q2 profit rises 20%", trent));
  assert.ok(!isAbout("Airline orders 35 Trent XWB engines in $2 billion deal", trent));
  const stock = "Gary Trent Jr. Becomes Laughing Stock of NBA After Scoreless Trail Blazers Debut";
  const survey = "Bucks Reacts Survey Results: Gary Trent Jr. Punishment Deemed Fair";
  assert.equal(isAbout(stock, trent), false, stock);
  assert.equal(isAbout(survey, trent), false, survey);
  // The outlets too: sports sites whose names run the word together or never say "sports".
  assert.equal(isCompanyHeadline("Trent stock rises after strong quarter", trent, "EssentiallySports"), false);
  assert.equal(isCompanyHeadline("Trent stock rises after strong quarter", trent, "Brew Hoop"), false);
  assert.equal(isCompanyHeadline("Trent stock rises after strong quarter", trent, "Mint"), true);
  // A transport trade paper is not a sports outlet.
  assert.equal(isCompanyHeadline("Trent stock rises after strong quarter", trent, "Transport Topics"), true);
  check([
    // People named Trent, with the search's own words in the headline.
    ["Gary Trent Jr. stock rising after 30-point night for Bucks", "Trent", "TRENT", false],
    ["Gary Trent stock rising after 30-point night for Bucks", "Trent", "TRENT", false],
    ["Gary Trent Becomes Laughing Stock of NBA", "Trent", "TRENT", false],
    ["Trent Williams contract talks: 49ers star wants new deal", "Trent", "TRENT", false],
    ["Trent Boult's results with the new ball earn him a fresh contract", "Trent", "TRENT", false],
    ["Trent Alexander-Arnold's stock falls at Real Madrid after injury", "Trent", "TRENT", false],
    ["Trent Reznor takes stock of Nine Inch Nails tour results", "Trent", "TRENT", false],
    ["Trent Grisham earnings: what the Yankees outfielder made in 2026", "Trent", "TRENT", false],
    ["Trent Bridge Test: England order collapses on day two", "Trent", "TRENT", false],
    // The company: its own form, the market's words bound to its name, or its brands.
    ["Trent shares rise 4% after Q2 results beat estimates", "Trent", "TRENT", true],
    ["Trent Ltd Q2 profit rises", "Trent", "TRENT", true],
    ["Zudio owner Trent shares jump", "Trent", "TRENT", true],
    ["Trent Q3 update: revenue grows 17%, Zudio adds 48 stores", "Trent", "TRENT", true],
    ["Trent stock falls 8% as growth slows", "Trent", "TRENT", true],
    ["Why Trent stock is down 40% from its peak", "Trent", "TRENT", true],
    ["Trent's results disappoint the Street", "Trent", "TRENT", true],
    ["Trent net profit rises 12% on festive demand", "Trent", "TRENT", true],
    ["Noel Tata-led Trent posts 20% revenue growth", "Trent", "TRENT", true],
    ["Trent opens 30 new Westside stores in the December quarter", "Trent", "TRENT", true],
    ["Trent share price today: stock hits 52-week low", "Trent", "TRENT", true],
    ["LIC raises stake in Trent to 5.1%", "Trent", "TRENT", true],
    ["Trent Limited board approves fund raise", "Trent", "TRENT", true],
    // Titan: the jeweller and watch maker, not the moon, the anime, the submersible or companies abroad.
    ["Titan shares jump on Tanishq sales", "Titan Company", "TITAN", true],
    ["Titan Company Q3 update: jewellery business grows 26%", "Titan Company", "TITAN", true],
    ["Titan Q2 profit rises 59% to Rs 1,120 crore", "Titan Company", "TITAN", true],
    ["Titan launches new Sonata watches for festive season", "Titan Company", "TITAN", true],
    ["Titan stock hits record high as gold demand holds", "Titan Company", "TITAN", true],
    ["Attack on Titan creator takes stock of the series' final results", "Titan Company", "TITAN", false],
    ["NASA's Dragonfly mission to Titan passes key review; contract awarded", "Titan Company", "TITAN", false],
    ["Titan International stock falls after Q3 results miss", "Titan Company", "TITAN", false],
    ["Titan Machinery earnings: revenue drops as farm demand weakens", "Titan Company", "TITAN", false],
    ["Clash of the Titans: order of play for the semi-finals", "Titan Company", "TITAN", false],
    // Page Industries goes by its full name: a person or a web page is never enough.
    ["Page Industries Q2 profit rises", "Page Industries", "PAGEIND", true],
    ["Jockey India maker's stock gains 3%", "Page Industries", "PAGEIND", true],
    ["Larry Page sells Alphabet stock worth $100 million", "Page Industries", "PAGEIND", false],
    ["Results page for Class 12 exams goes live", "Page Industries", "PAGEIND", false],
    // Other word-named companies: real order wins and results still match, the word alone does not.
    ["Skipper bags ₹740 crore transmission tower orders", "Skipper", "SKIPPER", true],
    ["Skipper wins new orders worth Rs 1,135 crore from Power Grid", "Skipper", "SKIPPER", true],
    ["Skipper bags transmission tower order from Power Grid", "Skipper", "SKIPPER", true],
    ["Skipper order book crosses Rs 8,000 crore", "Skipper", "SKIPPER", true],
    ["Skipper Rohit Sharma takes stock of batting order after results", "Skipper", "SKIPPER", false],
    ["Astral profit falls 10% on weak pipe demand", "Astral", "ASTRAL", true],
    ["Astral projection: do the results stand up to science?", "Astral", "ASTRAL", false],
    ["Prince Harry takes stock of Invictus Games results", "Prince Pipes and Fittings", "PRINCEPIPE", false],
    ["Gabriel Jesus contract: Arsenal striker's stock rises", "Gabriel India", "GABRIEL", false],
    ["Gabriel India shares jump 5% on order win", "Gabriel India", "GABRIEL", true],
  ]);
});

// Found by running the old and new rules over a month of live headlines for every covered company (27 Dec 2026):
// the same fault as Trent's, in the feeds of other companies whose name is also a person's. All from the live feed.
test("other names that are also a person's: Raymond James, Cesc Fabregas, people named Gail, Nava, Sobha or Emami", () => {
  check([
    ["Raymond shares extend rally for second day on aerospace unit's quality authorisation", "Raymond", "RAYMOND", true],
    ["Raymond Ltd. Share Price rises 5.24% amid valuation focus", "Raymond", "RAYMOND", true],
    ["Raymond shareholders approve name change with 99.99% support", "Raymond", "RAYMOND", true],
    ["Raymond Aerospace Unit Secures Quality Approval From Top US Aerospace Company", "Raymond", "RAYMOND", true],
    ["Raymond Realty Q2 pre-sales rise 30%", "Raymond", "RAYMOND", false],
    ["NVIDIA stock rating reiterated by Raymond James amid China chip probe", "Raymond", "RAYMOND", false],
    ["Raymond James downgrades Alaska Air Group to Market Perform", "Raymond", "RAYMOND", false],
    ["Is Raymond James Financial (RJF) Below Fair Value After Its $2b Buyback?", "Raymond", "RAYMOND", false],
    ["Ceribell CTO Raymond Woo sells $94,264 in company stock", "Raymond", "RAYMOND", false],
    ["Xenora Minerals Director Raymond Shorrocks Acquires 1,000,000 Shares at Average $0.2129", "Raymond", "RAYMOND", false],
    ["Raymond Jacobsen – FIDE rating, tournaments and results", "Raymond", "RAYMOND", false],
    ["CESC Limited closes 1.4 GWp ReNew deal after delays", "CESC", "CESC", true],
    ["CESC subsidiary wins 215 MW round-the-clock renewable power award", "CESC", "CESC", true],
    ["How Cesc Fabregas' Como went from a €1 million to a €1 billion valuation in fewer than 10 years", "CESC", "CESC", false],
    ["Cesc Fabregas says his Spain election comments a ‘controversy with no reason to exist’", "CESC", "CESC", false],
    ["Milan vs Como: The tactics board - Amorim and Cesc play out a cerebral stalemate at the San Siro", "CESC", "CESC", false],
    ["GAIL declares Rs 5 interim dividend for FY27; fixes December 22 as record date", "GAIL (India)", "GAIL", true],
    ["New pipeline networks, easing gas prices offer positive triggers for GAIL", "GAIL (India)", "GAIL", true],
    ["Gail’s full-year sales spike despite rising costs", "GAIL (India)", "GAIL", false],
    ["Gail Simmons Shares the Top Five Things You Can Do to Be the Best Guest", "GAIL (India)", "GAIL", false],
    ["Nava PAT Jumps 116%; Dividend at Record High", "Nava", "NAVA", true],
    ["Nava Ltd resumes operations at 150 MW Paloncha power plant", "Nava", "NAVA", true],
    ["Giovanni Nava", "Nava", "NAVA", false],
    ["Cristian Nava to Help Coach New Mexico United Winter Camp", "Nava", "NAVA", false],
    ["Ahmedabad's ₹4.67-Crore Nava Vadaj Sports Complex to Be Leased", "Nava", "NAVA", false],
    ["Navamedic ASA Market Cap – OSL:NAVA", "Nava", "NAVA", false],
    ["Sobha stock gets legal relief in Sobha Arena tribunal ruling", "Sobha", "SOBHA", true],
    ["Realty index surges 4%; Oberoi, Sobha, Lodha up 5%; DLF nears 52-week high", "Sobha", "SOBHA", true],
    ["Phoenix Mills vs Sobha Share: Q2 FY27 Compared", "Sobha", "SOBHA", true],
    ["Trade Spotlight: How should you trade Larsen and Toubro, Hindustan Aeronautics, Mankind Pharma, Sobha,...", "Sobha", "SOBHA", true],
    ["PM Modi Pays Tribute to Sobha Singh on 125th Birth Anniversary, Recalls Iconic Sikh Guru Portraits", "Sobha", "SOBHA", false],
    ["Sobha Singh Market Performance: Price Trends & Analytics", "Sobha", "SOBHA", false],
    ["MoS Sobha Karandlaje urges Karnataka Governor to block Societies Bill that targets RSS", "Sobha", "SOBHA", false],
    ["Sobha Realty partners with NEOPAY to enhance digital payment experience across its growing UAE operations", "Sobha", "SOBHA", false],
    ["Emami promoters release pledged shares with Standard Chartered", "Emami", "EMAMILTD", true],
    ["Emami forays into compressed biogas sector, plans to invest ₹2,000 cr", "Emami", "EMAMILTD", true],
    ["New Quick Commerce Winners? Goldman Sachs Sees Marico, Tata Consumer And Emami As Key Players", "Emami", "EMAMILTD", true],
    ["Warri delineation: Ayiri Emami accuses INEC of disobeying Tinubu", "Emami", "EMAMILTD", false],
    ["WARRI CRISIS: Emami faults INEC over mock election", "Emami", "EMAMILTD", false],
    ["Form 4 SoundHound AI Inc: Majid Emami (10% Owner, CSO & SVP, Engineering) For: 15 December", "Emami", "EMAMILTD", false],
    ["Redington Share Review: Sales Up 48%, Profit Up 40%", "Redington", "REDINGTON", true],
    ["Family files suit against Redington Beach over boat access for daughter with disabilities", "Redington", "REDINGTON", false],
    ["Redington High School (Wasilla, AK) Basketball", "Redington", "REDINGTON", false],
  ]);
  // Sports outlets whose names run the word in, and quotes on exchanges abroad.
  assert.equal(isCompanyHeadline("Nava Ltd schedules investor meet", { name: "Nava", ticker: "NAVA" }, "FloWrestling"), false);
  assert.equal(isCompanyHeadline("Sparc AI Inc. (CSE:SPAI) in Focus: What the S&P/TSX and TSXV Market Turnaround Means for Investors", { name: "SPARC", ticker: "SPARC" }, "kalkine.ca"), false);
  assert.equal(isCompanyHeadline("Etteplan Oyj (STU:EPL) Stock Price & 30 Year Financial Data", { name: "EPL", ticker: "EPL" }, "GuruFocus"), false);
  // India's own exchanges, however the quote writes them, are not "abroad".
  assert.equal(isCompanyHeadline("Kaynes Technology India (NSEI:KAYNES) Stock Looks Pricey On Earnings Alone", { name: "Kaynes Technology India", ticker: "KAYNES" }, "Simply Wall St"), true);
  assert.equal(isCompanyHeadline("JSW Cement Limited (NSE:JSWCEMENT) Receives ₹2.21 Crore ITC Demand Order, Plans Appeal", { name: "JSW Cement", ticker: "JSWCEMENT" }, "Kalkine"), true);
});

// Dec 2026: a chart site's data pages for Indian listings and trading-tip lines reached the Updates feed.
test("a symbol data page and a trading tip are never headlines", () => {
  const kaynes = { name: "Kaynes Technology India", ticker: "KAYNES" };
  const xml = (titles: string[]) =>
    `<rss><channel>${titles.map((t, i) => `<item><title>${t} - TradingView</title><link>https://example.com/${i}</link><pubDate>Sat, 26 Dec 2026 06:00:00 GMT</pubDate><source url="https://www.tradingview.com">TradingView</source></item>`).join("")}</channel></rss>`;
  const now = Date.parse("2026-12-27T00:00:00Z");
  const kept = parseGoogleNewsRss(xml(["Kaynes Technology India Ltd Market Cap – NSE:KAYNES", "Reliance Industries Ltd Stock Price and Chart — BSE:500325", "Kaynes Technology wins Rs 500 crore order from a European client"]), now).map((h) => h.headline);
  assert.deepEqual(kept, ["Kaynes Technology wins Rs 500 crore order from a European client"]);
  for (const h of ["Kaynes Technology India Ltd Market Cap – NSE:KAYNES", "Kaynes Technology India Ltd Market Cap - NSE:KAYNES", "KAYNES Financials | BSE:543664"]) assert.ok(!isCompanyHeadline(h, kaynes, "TradingView"), h);
  assert.ok(!isStoryHeadline("Carlsberg India Limited Earnings and Revenue – BSE:CARLINDIA", "TradingView"));
  assert.ok(isStoryHeadline("Just 0.2% of investors drive over 80% of NSE cash market turnover", "Business Standard"));
  // The exchange named in a story's brackets is still the company's news.
  assert.ok(isCompanyHeadline("Kaynes Technology (NSE:KAYNES) wins Rs 500 crore order", kaynes, "Mint"));

  const paytm = { name: "One 97 Communications (Paytm)", ticker: "PAYTM" };
  for (const h of ["stock of the day sell paytm futures buy pvr inox cash", "Stocks of the day: Paytm, PVR Inox", "Sell Paytm futures, buy PVR Inox cash: analysts", "Intraday tips: Paytm in focus"]) {
    assert.ok(NOISE_TITLE.test(h), h);
    assert.ok(!isCompanyHeadline(h, paytm, "Economic Times"), h);
  }
  // Selling a business, or paying cash, is news.
  for (const h of ["Paytm to sell its futures broking unit to Zerodha", "Paytm to buy back shares for Rs 850 crore in cash", "Paytm to sell entertainment ticketing business to Zomato for cash", "MCX launches futures on electricity"]) assert.ok(!NOISE_TITLE.test(h), h);
});

test("GST's input tax credit (ITC) is not ITC the company", () => {
  const itc = { name: "ITC", ticker: "ITC" };
  for (const h of [
    "Dr Reddy's Receives GST Order Over Alleged Excess ITC Claim",
    "Tata Steel gets Rs 890 crore GST demand over ineligible ITC",
    "GST officers bust fake ITC racket worth Rs 200 crore",
    "Zomato gets GST notice as department disputes ITC claims",
    "Input tax credit: ITC rules eased for exporters",
  ])
    assert.ok(!isAbout(h, itc), h);
  for (const h of ["ITC Q2 profit rises 4% on cigarette volumes", "ITC claims top spot in packaged foods", "ITC gets GST demand of Rs 50 crore", "ITC to acquire stake in a frozen foods maker"]) assert.ok(isAbout(h, itc), h);
});

test("a company's headlines are matched against its name once per fetch, not on every read", async () => {
  const now = new Date().toUTCString();
  globalThis.fetch = (async () => ({ ok: true, text: async () => rss(item("Thermax wins boiler order - Mint", "Mint", now), item("Markets close flat - Mint", "Mint", now)) }) as Response) as typeof fetch;
  const c = listCompanyMetrics().find((m) => m.ticker === "THERMAX")!;
  let checks = 0;
  const about: typeof isAbout = (h, co) => (checks++, isAbout(h, co));
  const first = await liveForCompany(c, about);
  const after = checks;
  assert.ok(after > 0, "the first read checks the headlines");
  // The same ticker under another industry: the kept headlines carry the asker's own industry.
  const second = await liveForCompany({ ...c, sectorSlug: "elsewhere" }, about);
  assert.equal(checks, after, "the second read checks nothing again");
  assert.deepEqual(second.map((n) => n.headline), first.map((n) => n.headline));
  assert.deepEqual(first.map((n) => n.headline), ["Thermax wins boiler order"]);
  assert.equal(second[0].sectorSlug, "elsewhere");
});
