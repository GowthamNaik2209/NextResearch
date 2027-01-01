// Latest headlines per company, from Google News RSS (public, no key) - the live replacement
// for the static curated set. Every function degrades to the curated seed news
// (sector-content/insights.ts) when the live feed returns nothing, so no screen is ever empty
// because an upstream is down.
//
// Caching: the fetch itself is cached by Next's data cache for 15 minutes (shared across
// serverless instances), and parsed per-company results are also memoised in-process.
import { cached } from "./cache";
import { formatNewsDate } from "./news-date";

export { formatNewsDate };
import { CORE_CENTRALITY, listCompanyMetrics, listNews, sectorCompanyMetrics, newsForTickers, type CompanyMetrics, type NewsItem } from "@/lib/sector-content/insights";
import { companyLinkExposure, companyLinkKey, listSectors, tickerForSupplier } from "@/lib/sector-content";
import { SCRAPE_UA } from "@/lib/scrape-ua";
import { isQuotePage } from "./quote-page";
import { isStaleHeadline } from "./stale";

const REVALIDATE_S = 15 * 60;
const MAX_AGE_DAYS = 30;
// Not company news: price-prediction pages, "stock analysis" boilerplate, and multi-stock
// tip lists ("Stocks to watch", "top 3 stocks to buy") - the latter also read as advice. Broker
// calls on a stock read as advice too: an upgrade or downgrade to buy/sell/hold (or the like), a
// "buy rating", and a target price in rupees. Credit ratings (ICRA, CRISIL, CARE, Moody's...: "to
// AA+", "outlook"), policy targets ("to 500 GW", "₹11 lakh crore") and company goals are news and pass.
const BROKER_CALL = "buy|sell|hold|neutral|add|reduce|accumulate|overweight|underweight|outperform|underperform|equal[- ]?weight";
export const NOISE_TITLE = new RegExp(
  // The call ends its clause ("to buy", "to buy, target", "to buy from hold"), so "upgrades plant to add 500 MW" passes.
  `\\b(?:up|down)grade[sd]?\\b.*\\bto\\s+(?:an?\\s+)?['"‘“]?(?:strong\\s+)?(?:${BROKER_CALL})['"’”]?(?=\\s*(?:$|[,;:.(|]|-\\s|\\s(?:from|on|with|rating|call)\\b))|` +
    `(?<!\\bon\\s)\\b(?:strong\\s+)?(?:${BROKER_CALL})\\s+(?:rating|call)\\b|` +
    // A per-share price, so "target of ₹47,000 crore" / "₹11 lakh crore" / "$5 billion" (policy and company goals) pass.
    `\\btarget\\s+(?:price\\s+)?(?:(?:cut|raised|lowered|hiked|revised|trimmed)\\s+)?(?:to\\s+|of\\s+|at\\s+)?(?:₹|rs\\.?\\s?|inr\\s?)\\d[\\d,.]*(?![\\d,.])(?!\\s*(?:lakh|lac|crore|cr\\b|k\\b|mn|million|bn|billion|trillion|tn\\b))|` +
    /\b(price target|forecast|prediction|stock analysis|dividend history|share price (today|live|history)|stocks? to (watch|buy|sell)|top \d+ stocks|stock picks?|buy or sell|target price|price-to-earnings ratio)\b/i.source +
    // Trading tips: "stock of the day sell paytm futures buy pvr inox cash". A company that sells its futures
    // business, or buys something for cash, is news and passes.
    "|" +
    /\bstocks? of the day\b|\bintraday (?:tips?|calls?|picks?)\b|\b(?:buy|sell)\s+(?:[\w&'.-]+\s+){1,3}(?:futures?\b(?!\s+(?:business|unit|arm|contracts?|exchange|broking|brokerage))|cash$|cash(?=\s+(?:buy|sell)\b))/i.source,
  "i",
);
// Multi-company round-ups: "Q2 results today: DLF, Tata Elxsi, Indus Towers and more",
// "Stocks in news: ...", "Earnings calendar ...". They mention the company in passing.
const ROUNDUP =
  /\b(results|earnings) (today|tomorrow|this week|calendar)\b|\bstocks? in (focus|news)\b|\b(earnings|results) (calendar|preview)\b|\bbuzzing stocks\b|\b\d+ (?:[a-z0-9]+ ){0,2}stocks\b|\bf&o ban\b|\bothers to (post|report|announce)\b/i;
/** A headline whose tail (after ":" or "-") is a list of 3+ names: "Q2 results: DLF, Havells, KEI, ..." */
export function isListHeadline(headline: string): boolean {
  if (ROUNDUP.test(headline)) return true;
  const tail = headline.split(/[:|]\s+/).slice(1).join(" ") || headline;
  if (!/,/.test(tail)) return false;
  const parts = tail
    .split(/\s*,\s*|\s+(?:and|&)\s+/)
    .map((p) => p.replace(/[.…]+$/, "").replace(/^(?:and|&)\s+/i, "").trim())
    .filter((p) => p && !/^(more|others?|many more|other stocks)$/i.test(p));
  // Three or more short, capitalised, figure-free parts = names, not clauses
  // ("pre-sales up 14%, collections rise, debt falls" is a story, not a list).
  const nameLike = (p: string) => p.split(/\s+/).length <= 4 && /^[A-Z0-9]/.test(p) && !/%|\d{2,}/.test(p);
  // The last part may carry the verb ("..., Urban Company to post earnings").
  const names = nameLike(parts[parts.length - 1] ?? "") ? parts : parts.slice(0, -1);
  return names.length >= 3 && names.every(nameLike);
}
// Entertainment that shares a company's name (Netflix's "Lupin").
// Dec 2026: career pieces that name employers in passing ("A Day with ... Alumni at Honasa and Flipkart"), and a
// company with a US listing symbol ("(LTM:NYSE)": LATAM Airlines, not LTIMindtree). Indian ADR news names the company.
// Foreign listings either way round ("(LSE:SVT)", "(NYSE:IBN)") and foreign quote suffixes ("(L000.SG)"):
// a UK water utility called Severn Trent, or a US ADR's buy-the-dip piece, is not the Indian company's news.
// A UK regulatory notice ("REG - NCC Group PLC - ..."): a namesake listed in London (Dec 2026).
const NOT_BUSINESS =
  /^REG\s+-\s|\b(netflix|season \d+|episode|web series|trailer|box office|alumni)\b|\(\s*[A-Z.]{1,6}\s*:\s*(?:NYSE|NASDAQ|AMEX)\s*\)|\(\s*(?:NYSE|NASDAQ|AMEX|LSE|LON|TSX|ASX|SGX|HKEX|OTC)\s*:\s*[A-Z0-9.]{1,8}\s*\)|\([A-Z0-9]{1,6}\.(?:SG|SI|L|TO|AX|HK)\)/i;
// A listing on any exchange but India's (NSE, also written NSEI or NS; BSE, also BOM or BO), in the capitals a quote takes:
// "Etteplan Oyj (STU:EPL)", "(TSXV:ROCK)", "Sparc AI Inc. (CSE:SPAI)", "Navamedic ASA Market Cap – OSL:NAVA".
const FOREIGN_LISTING = /\(\s*(?!(?:NSE|NSEI|NS|BSE|BOM|BO)\s*:)[A-Z]{2,6}\s*:\s*[A-Z0-9.]{1,8}\s*\)|(?<![A-Za-z])(?!(?:NSE|NSEI|NS|BSE|BOM|BO):)[A-Z]{2,6}:[A-Z][A-Z0-9.]{1,7}(?![A-Za-z0-9])/;
// A chart site's data page for an Indian listing, which the rule above lets through: "Kaynes Technology India Ltd
// Market Cap – NSE:KAYNES", "... Stock Price and Chart — BSE:500325". A story does not end its title on a symbol.
const SYMBOL_PAGE = /\s[–—|-]\s*(?:NSE|NSEI|BSE|BOM)\s*:\s*[A-Z0-9&_.-]{1,15}(?![A-Za-z0-9])|\bmarket cap\s*[–—|-]\s*[A-Z]{2,6}\s*:/;
const notBusiness = (headline: string) => NOT_BUSINESS.test(headline) || FOREIGN_LISTING.test(headline) || SYMBOL_PAGE.test(headline);
const NOT_BUSINESS_SOURCES = new Set(["IMDb"]);
// Social posts and link shorteners, and US-market blogs that mention an Indian ADR among US names.
const LOW_SOURCE = /\bfacebook\b|\bhowl\.link\b|\bzacks\b|\bmarketbeat\b|\bcision\b|yahoo finance canada/i;
// Sports outlets: a wrestling card with "Trent Beretta" on it is not Trent's news (Dec 2026). The word opens a
// word of the outlet's name ("Sportskeeda", "Brew Hoop", "HoopsHype") or is run into it ("EssentiallySports", "FloWrestling", "talkSPORT");
// "Transport Topics" is neither, and TechnoSports carries business news.
const SPORTS_SOURCE = /(?<![a-z])(?:wrestl|sport|cricket|cricbuzz|football|soccer|basketball|baseball|hoop|espn|sofascore|flashscore|maxpreps)|\b(?:nba|nfl|mlb|nhl|ufc|wwe)\b/i;
const SPORTS_SOURCE_JOINED = /(?<!Techno)(?<=[a-z])(?:Sports?|SPORT|Hoops?|Wrestling)(?![a-z])/;
const notBusinessSource = (source: string) => NOT_BUSINESS_SOURCES.has(source) || SPORTS_SOURCE.test(source) || SPORTS_SOURCE_JOINED.test(source) || LOW_SOURCE.test(source);

export type Headline = { headline: string; source: string; url: string; ts: number };

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " " };
const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
const tag = (item: string, name: string) => decode(item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? "");

/** Every item of a Google News RSS document (newest first), with only bad dates dropped: no noise filter. */
export function parseGoogleNewsItems(xml: string, now = Date.now()): Headline[] {
  const out: Headline[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const rawSource = tag(item, "source");
    const source = cleanSource(rawSource) || "News";
    // Google appends " - Source" to every title; our UI shows the source separately.
    let headline = tag(item, "title");
    for (const suffix of [rawSource, source]) if (suffix && headline.endsWith(` - ${suffix}`)) headline = headline.slice(0, -(suffix.length + 3));
    const url = tag(item, "link");
    const ts = Date.parse(tag(item, "pubDate"));
    if (!headline || !url || !Number.isFinite(ts) || ts > now + 3_600_000) continue;
    out.push({ headline, source, url, ts });
  }
  return out.sort((a, b) => b.ts - a.ts);
}

export { isQuotePage };

/** Parse a Google News RSS document into headlines (newest first, noise and bad dates dropped). */
export function parseGoogleNewsRss(xml: string, now = Date.now()): Headline[] {
  return parseGoogleNewsItems(xml, now).filter(
    ({ headline, source }) =>
      !(NOISE_TITLE.test(headline) || isQuotePage(headline) || isListHeadline(headline) || notBusiness(headline) || notBusinessSource(source)),
  );
}

/**
 * A publisher name for display. Google sometimes gives the site URL as the source name
 * ("https://www.siam.in/"); show its bare domain ("siam.in") instead.
 */
export function cleanSource(source: string): string {
  const s = source.trim();
  if (!/^(https?:\/\/|www\.)/i.test(s) && !/^[a-z0-9-]+(\.[a-z0-9-]+)+\/?$/i.test(s)) return s;
  try {
    return new URL(/^https?:/i.test(s) ? s : `https://${s}`).hostname.replace(/^www\./i, "");
  } catch {
    return s;
  }
}

// null = the request failed (so the cache only remembers it briefly); [] = it worked but found nothing.
async function fetchHeadlines(companyName: string): Promise<Headline[] | null> {
  // Quoted name keeps results on-topic; the keyword OR-group biases toward market news. A bracketed
  // part ("Horizon Industrial Parks (Blackstone)") is dropped: no headline quotes it, so the quoted
  // phrase would find nothing (isAbout drops it too).
  const q = `"${companyName.replace(/\s*\(.*?\)/g, "").trim()}" (shares OR stock OR results OR order OR earnings) when:${MAX_AGE_DAYS}d`;
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;
  // The abort signal covers the request; the race also covers reading the body and Next's data
  // cache (a /updates request once hung for 50+ minutes), so one stuck upstream can't hold a feed.
  const load = (async () => {
    const res = await fetch(url, { headers: { "User-Agent": SCRAPE_UA }, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), next: { revalidate: REVALIDATE_S } });
    return res.ok ? parseGoogleNewsRss(await res.text()) : null;
  })().catch(() => null);
  return withDeadline(load, FETCH_TIMEOUT_MS + 1000, null);
}

const FETCH_TIMEOUT_MS = 8000;
// A whole feed waits at most this long; companies still loading are left out of this render and
// keep loading into the cache, so the next visit has them. Keeps /updates from taking 10-15 s
// (75 companies, 6 at a time) on a cold cache.
const FEED_BUDGET_MS = 3500;

/** `p`, or `fallback` once `ms` have passed (the promise keeps running). */
function withDeadline<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

// Words too common in company names to identify one on their own ("Bharat", "Industries",
// "Forgings", "Motors", ...).
const GENERIC = new Set(
  ("industries industrial solutions technologies technology engineering systems international infrastructure limited energy power electric " +
    "electronics services enterprises corporation company holdings global india indian private research equipment components products " +
    "manufacturing businesses auto bharat national micro precision advanced of " +
    "forgings mobility automation fasteners motors passenger vehicles wiring exchange semiconductor fluorine fluorochemicals engines " +
    "transformers cables bearings peripherals wagons microsystems future finance railway projects techno equipments container " +
    "shipbuilders shipyard engineers authority welding dynamics premier explosives patterns microwave defence brothers aerospace aviation " +
    "aeronautics telecom digital telematics networks innovations communications teleservices telephone renewable renewables energies " +
    "system orient sterling garden hindustan gujarat mahanagar cochin mishra towers " +
    "pharmaceutical pharmaceuticals pharma laboratories labs lifesciences life sciences healthcare health biotech biosciences " +
    "hospitals scientific chemicals drugs active organics worldwide institute biological " +
    "realty trust reit estates developers properties parks business office mills cement cements steel tubes paints ceramics " +
    "plyboards panels glass pipes fittings financiers housing contracts infraprojects knowledge photovoltaic platforms " +
    // Hospitals, capital markets, transmission, consumer internet, battery and hydrogen names (Nov 2026):
    // "US Medicare", "children's hospital", "capital expenditure", "Indian Express", "aluminium prices".
    "enterprise hospital medical medicare children trauma dental diagnostic diagnostics centre center allied insurance " +
    "assurance general new assist fintech quality management asset assets financial corporate advisory wealth capital " +
    "commodity central depository depositories securities computer ratings lighting universal infrastructures electrical " +
    "electricals aluminium aluminum metal metals copper investment investments online commerce ecommerce ventures planners " +
    "express mobile travel exports export chemical speciality specialty packaging petroleum phosphates fertilizers " +
    "fertilisers valley transition transitions mineral minerals mining development " +
    // Banks, insurers, hotels and travel (Nov 2026): "Indian banks", "Karnataka polls", "US Federal Reserve",
    // "Aadhar card", "Oracle Corp", "five-star hotels", "Jammu and Kashmir", "small savings", "payments".
    "bank banks banking credit lending loans small payment payments fincorp microfin grameen network agency " +
    "union city south federal overseas mercantile punjab karnataka jammu kashmir maharashtra baroda " +
    "aadhar shelter oracle consultancy software design hotel hotels resorts palaces holidays hospitality " +
    "associated entertainment airports orchid " +
    // IT services, autos and chemicals (Nov 2026, Wave 2): "machine learning", "coworking demand", "commercial
    // vehicle sales", "tractor sales", "new wheels", "organic farming", "logistics costs", "shipping rates".
    "analytics learning coworking spaces commercial vehicle control automotive automobile automobiles tractor " +
    "tractors wheels strips lubricants lubricant science organic petrochemical petrochemicals petrochem nitrite " +
    "agritech logistics terminals terminal shipping eastern surfactants surfactant amines amine rasayan " +
    // FMCG and retail & consumer brands (Wave 3): "fashion retail", "lifestyle brands", "consumer sentiment",
    // "jewellery demand", "spirits and breweries", "living costs", "writing skills", "shoppers", "natural resources".
    "fashion fashions retail lifestyle brands consumer jewellery jewellers jewelers spirits breweries distilleries " +
    "distillers blenders beverages cookers writing agro restaurant restaurants living wellness vineyards activewear " +
    "footwears textiles hygiene foodworks foodworld resources specialities shoppers product " +
    // Recent listings (Nov 2026): "elevate", "college campuses", "protect", "power transmissions", "thermal imaging",
    // "digital identity", "investment alternatives", "nuclear fusion", "a glass wall collapses".
    "elevate campuses protect transmissions imaging identity alternative alternatives fusion wall " +
    // Broad indices (Dec 2026): "graphite electrode prices", "action on", "construction activity", "stainless steel
    // imports", "coking coal prices", "building materials", and Infotech in many names.
    "graphite action construction infotech stainless coking materials " +
    // Industrial machinery (Dec 2026): "ferrous scrap prices", "pneumatic tools", "refractories demand".
    "ferrous pneumatic refractories refractory " +
    // Steel and metals (Dec 2026): "seamless pipes", "aluminium castings", "manganese ore", "ferro alloys", "special
    // steels", "nitrogen oxides" - words from the new names that alone say nothing about one company.
    "seamless castings manganese alloys alloy steels oxides").split(" ")
);
// "&" and "and" are dropped so "Transformers and Rectifiers" matches "Transformers & Rectifiers".
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/\band\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Business-group (family) names: several listed companies share them, so on their own they don't
// say which one ("Mahindra Holidays" is not M&M, "Kirloskar Brothers" is not Kirloskar Oil Engines).
const GROUP = new Set(
  ("mahindra tata adani bajaj birla kirloskar motherson minda bharti jsw reliance godrej jindal vedanta sterlite apollo kalpataru " +
    "texmaco waaree borosil cyient hinduja piramal torrent aarti finolex bosch embassy brookfield supreme " +
    "aditya prudential canara nippon motilal hitachi siemens powergrid manipal paras " +
    // Not families, but names that alone say nothing about one company: people ("Narayana Murthy",
    // "Anil Agarwal"), places and rivers ("Atlanta Fed", "Krishna", "Narmada", "Fifth Avenue"), words
    // ("diamond prices", "Mangal" = Mars).
    "narayana krishna agarwal rajesh advait atlanta diamond mangal narmada avenue " +
    // Nov 2026 lenders and hotels: Shriram Properties/Pistons/Life, Muthoot Fincorp/Capital, Sundaram-Clayton,
    // Cholamandalam MS, Adar Poonawalla (Serum), Juniper Green Energy, Brigade Enterprises; people named
    // Thomas or Utkarsh; the PM Suryoday rooftop-solar scheme.
    "shriram muthoot sundaram cholamandalam poonawalla juniper brigade thomas utkarsh suryoday " +
    // Wave 2 (Nov 2026): groups with several companies (NIIT, Quess, Lumax, Jubilant, Deepak, Sanmar, Sumitomo,
    // Kubota, Suzuki), people ("Anupam Kher", "Acharya Balkrishna", "Vijay Kelkar"), rivers ("Kaveri",
    // "Chambal"), "Rashtriya Swayamsevak Sangh", "Travancore Devaswom", "Samsung Galaxy", "Balaji Telefilms",
    // "Mission Sudarshan Chakra", "chintan shivir", "Landmark Group", and words ("happiest", "popular", "latent").
    "niit quess lumax jubilant deepak sanmar sumitomo kubota suzuki anupam balkrishna kelkar kaveri chambal " +
    "rashtriya travancore galaxy balaji sudarshan chintan thirumalai landmark happiest popular latent " +
    // Wave 3 (Nov 2026): Welspun (Living, Corp, Enterprises), Arvind (Ltd, Fashions, SmartSpaces), Raymond (Lifestyle,
    // Ltd), United (Spirits, Breweries, Nations), Vishal (a first name), Kalyan (the city), Sheela, Khaitan, Heritage
    // ("heritage site"), Avanti, Balrampur (the district).
    "welspun arvind raymond united vishal kalyan sheela khaitan heritage avanti balrampur godfrey phillips " +
    // Broad indices (Dec 2026): Lockheed Martin and people named Martin; Lloyds Banking, Lloyd's of London and the
    // other Lloyds companies (Engineering, Enterprises); Indraprastha Medical, Indraprastha Apollo and the university.
    "martin lloyds indraprastha " +
    // Industrial machinery (Dec 2026): Norton antivirus and Norton motorcycles (Grindwell Norton goes by "Grindwell");
    // "Nari Shakti", "Mission Shakti", Shakti Bhog and the actor (Shakti Pumps); people named Shanthi (Shanthi Gears).
    "norton shakti shanthi " +
    // Steel and metals (Dec 2026): the Kalyani group (Kalyani Steels, Bharat Forge, "Baba Kalyani"); Maithan the dam,
    // the town and Maithan Power (Tata Power-DVC).
    "kalyani maithan").split(" ")
);
// Short names headlines use, including a group name that alone conventionally means one company
// here ("Mahindra" = M&M).
const ALIASES: Record<string, string[]> = {
  "M&M": ["mahindra"],
  // Named PRISM since 2025; headlines still say OYO.
  PRISMOYO: ["oyo", "oravel stays", "oravel"],
  // Recent listings (Nov 2026).
  BONFIG: ["bonfiglioli"],
  ACEVECTOR: ["snapdeal"],
  MONEYVIEW: ["whizdm"],
  EDELALTS: ["eaaa", "edelweiss alternatives", "edelweiss alternative"],
  MOTHERSON: ["motherson"],
  CYIENT: ["cyient"],
  WAAREEENER: ["waaree"],
  STLTECH: ["sterlite tech"],
  SUNPHARMA: ["sun pharma"],
  TORNTPHARM: ["torrent pharma"],
  ZYDUSLIFE: ["zydus"],
  IPCALAB: ["ipca"],
  ALKEM: ["alkem"],
  DRREDDY: ["dr reddys"],
  DIVISLAB: ["divis"],
  LODHA: ["lodha", "macrotech"],
  EMBASSY: ["embassy reit"],
  BIRET: ["brookfield reit", "brookfield india reit"],
  PHOENIXLTD: ["phoenix mills"],
  SBIN: ["sbi", "state bank"],
  AAVAS: ["aavas"],
  GMDCLTD: ["gmdc", "gujarat mineral development"],
  MINDACORP: ["minda corp", "spark minda"],
  BHARATFORG: ["bharat forge", "kalyani strategic"],
  CGPOWER: ["cg power", "cg semi"],
  // Nifty 50 names (Oct 2026).
  RELIANCE: ["reliance", "ril", "reliance retail"],
  KOTAKBANK: ["kotak bank", "kotak mahindra bank"],
  HINDUNILVR: ["hul"],
  HCLTECH: ["hcl tech", "hcltech"],
  INDIGO: ["indigo"],
  ETERNAL: ["zomato", "blinkit"],
  EICHERMOT: ["eicher", "royal enfield", "vecv", "volvo eicher"],
  TITAN: ["titan"],
  TRENT: ["zudio", "westside stores"],
  ADANIPORTS: ["apsez"],
  MAXHEALTH: ["max healthcare"],
  // Solar and energy listings (Nov 2026).
  JPL: ["jio", "reliance jio"],
  CLEANMAX: ["cleanmax"],
  UTLSOLAR: ["utl solar"],
  WAAREERTL: ["waaree rtl"],
  ZETWERK: ["zetwerk"],
  LT: ["l t", "larsen"],
  // Hospitals and health insurers (Nov 2026).
  APOLLOHOSP: ["apollo hospitals", "apollo healthco", "apollo 24 7"],
  MANIPALHOS: ["manipal hospitals", "manipal health"],
  PARASHLTH: ["paras healthcare", "paras hospitals", "paras health"],
  PARAS: ["paras defence"],
  NH: ["narayana health", "narayana hrudayalaya"],
  KIMS: ["kims hospitals"],
  ASTERDM: ["aster dm", "care hospitals"],
  JLHL: ["jupiter hospital", "jupiter life line"],
  PARKHOSPS: ["park hospital"],
  RAINBOW: ["rainbow children", "rainbow hospitals"],
  AGARWALEYE: ["dr agarwals", "dr agarwal s"],
  HCG: ["healthcare global"],
  LALPATHLAB: ["lal pathlabs", "dr lal path labs"],
  NIACL: ["new india assurance"],
  ICICIGI: ["icici lombard"],
  POLICYBZR: ["policybazaar", "paisabazaar"],
  // Capital markets.
  SBIFUNDS: ["sbi mutual fund", "sbi mf", "sbi amc", "sbi funds"],
  ICICIAMC: ["icici prudential amc", "icici pru amc", "icici prudential mutual fund", "icici prudential mf", "icici pru mf"],
  HDFCAMC: ["hdfc amc", "hdfc mutual fund", "hdfc mf"],
  "NAM-INDIA": ["nippon india mutual fund", "nippon india mf", "nippon life india", "nippon india amc", "nippon amc"],
  ABSLAMC: ["absl amc", "aditya birla sun life amc", "aditya birla sun life mutual fund", "absl mf"],
  UTIAMC: ["uti amc", "uti mutual fund", "uti mf"],
  CRAMC: ["canara robeco"],
  GROWW: ["billionbrains"],
  "360ONE": ["iifl wealth"],
  IIFLCAPS: ["iifl securities"],
  CARERATING: ["careedge", "care edge"],
  KFINTECH: ["kfin"],
  NSE: ["national stock exchange"],
  CDSL: ["central depository"],
  // Transmission.
  ADANIENSOL: ["aesl", "adani transmission"],
  NATIONALUM: ["nalco", "national aluminium"],
  TECHNOE: ["techno electric"],
  QPOWER: ["quality power"],
  PGINVIT: ["powergrid invit", "power grid invit"],
  INDIGRID: ["india grid trust"],
  RECLTD: ["rec ltd", "rec limited", "rural electrification"],
  POWERINDIA: ["hitachi energy"],
  "GVT&D": ["ge vernova t d", "ge t d india"],
  // Consumer internet.
  SWIGGY: ["instamart"],
  DMART: ["d mart"],
  NYKAA: ["nykaa"],
  FIRSTCRY: ["firstcry", "first cry"],
  IXIGO: ["ixigo", "abhibus"],
  EASEMYTRIP: ["ease my trip"],
  IRCTC: ["indian railway catering"],
  NAUKRI: ["naukri"],
  CARTRADE: ["carwale", "bikewale", "olx india"],
  PWL: ["physics wallah"],
  PAYTM: ["one 97"],
  // Batteries, hydrogen, critical minerals.
  EXIDEIND: ["exide"],
  HEGAM: ["tacc"],
  KABRAEXTRU: ["battrixx"],
  HYUNDAI: ["hmil"],
  IOC: ["indian oil", "indianoil", "iocl"],
  HINDPETRO: ["hpcl"],
  ADVAIT: ["advait infratech"],
  INOXINDIA: ["inoxcva"],
  ADANIENT: ["adani new industries", "kutch copper", "adani airport holdings", "adani airports"],
  NTPCGREEN: ["ngel"],
  HINDZINC: ["hzl"],
  VEDL: ["vedanta ltd", "vedanta limited"],
  // Banks and lenders (Nov 2026). Group names alone ("HDFC", "ICICI", "Bajaj", "Muthoot", "Shriram") stay
  // unaliased: each has several listed companies.
  "M&MFIN": ["mahindra finance", "mahindra mahindra financial", "m m financial", "m m finance", "mmfsl"],
  LTF: ["l t finance", "lt finance", "ltfh"],
  ABCAPITAL: ["aditya birla capital", "abcl", "ab capital", "aditya birla finance", "aditya birla housing finance",
    "aditya birla sun life insurance", "absli", "aditya birla health insurance", "aditya birla health"],
  TATACAP: ["tata capital"],
  PIRAMALFIN: ["piramal finance"],
  SAMMAANCAP: ["sammaan", "indiabulls housing"],
  HDBFS: ["hdb financial"],
  SBICARD: ["sbi card", "sbi cards"],
  KISSHT: ["kissht", "onemi"],
  CHOLAFIN: ["cholamandalam", "chola finance", "chola investment", "cholamandalam investment"],
  CHOLAHLDNG: ["chola holdings", "cholamandalam financial holdings"],
  IIFL: ["iifl finance"],
  FUSION: ["fusion finance", "fusion micro"],
  FIVESTAR: ["five star business", "five star finance"],
  HOMEFIRST: ["home first finance", "homefirst"],
  APTUS: ["aptus"],
  REPCOHOME: ["repco home"],
  UGROCAP: ["ugro"],
  CGCL: ["capri global"],
  JIOFIN: ["jio financial", "jio finance"],
  FINOPB: ["fino payments", "fino bank"],
  PNB: ["punjab national bank"],
  PSB: ["punjab sind bank"],
  BANKBARODA: ["bank of baroda"],
  UNIONBANK: ["union bank"],
  INDIANB: ["indian bank"],
  IOB: ["indian overseas bank"],
  CUB: ["city union bank"],
  SOUTHBANK: ["south indian bank"],
  KARURVYSYA: ["kvb", "karur vysya"],
  "J&KBANK": ["j k bank", "jk bank", "jammu kashmir bank"],
  RBLBANK: ["rbl"],
  IDBI: ["industrial development bank of india"],
  AUBANK: ["au bank", "au small finance", "au sfb"],
  EQUITASBNK: ["equitas sfb"],
  UJJIVANSFB: ["ujjivan sfb"],
  JSFB: ["jana small finance", "jana sfb"],
  UTKARSHBNK: ["utkarsh sfb", "utkarsh small finance"],
  SURYODAY: ["suryoday sfb", "suryoday small finance"],
  ESAFSFB: ["esaf sfb", "esaf small finance"],
  CAPITALSFB: ["capital sfb"],
  PFC: ["power finance corp"],
  OFSS: ["oracle financial services", "oracle financial"],
  IREDA: ["indian renewable energy development"],
  // Insurers (Nov 2026). The old names stay as aliases: "ICICI Prudential Life", "Max Life", "Max Bupa",
  // "Bajaj Allianz" (Bajaj Finserv's insurers, renamed Bajaj Life / Bajaj General in Oct 2025).
  ICICILIFE: ["icici prudential life", "icici pru life", "icici prulife"],
  MFSL: ["axis max life", "max life", "max financial"],
  NIVABUPA: ["max bupa"],
  BAJAJFINSV: ["bajaj life", "bajaj general", "bajaj allianz"],
  LICI: ["lic"],
  GICRE: ["gic re", "general insurance corporation"],
  GODIGIT: ["digit insurance"],
  CANHLIFE: ["canara hsbc life"],
  RELIGARE: ["care health insurance", "care health"],
  // Hotels and travel (Nov 2026). Never bare "Taj", "Leela", "Sterling" or "Park".
  INDHOTEL: ["ihcl", "indian hotels", "taj hotels"],
  EIHOTEL: ["eih ltd", "eih limited", "oberoi hotels"],
  THELEELA: ["the leela", "leela palaces", "leela hotels", "schloss bangalore"],
  LEMONTREE: ["fleur hotels"],
  PARKHOTELS: ["park hotels", "the park hotels"],
  THOMASCOOK: ["thomas cook india", "sotc", "sterling holiday", "sterling holidays"],
  MHRIL: ["club mahindra"],
  TRAVELFOOD: ["travel food services"],
  VENTIVE: ["ventive hospitality"],
  // IT services and GCCs (Wave 2, Nov 2026). LTIMindtree trades as LTM; NIIT Technologies is Coforge's old name.
  LTM: ["ltimindtree", "lti mindtree", "mindtree"],
  LTTS: ["l t tech", "l t technology"],
  TATATECH: ["tata tech"],
  KPITTECH: ["kpit"],
  COFORGE: ["niit technologies", "niit tech"],
  MAPMYINDIA: ["mapmyindia", "map my india", "ce info systems", "c e info systems"],
  ADSL: ["allied digital"],
  // Automobiles (Wave 2). TMCV took the "Tata Motors Ltd" name and owns Iveco (since 30 Oct 2026); TMPV is the
  // car and JLR company. Never bare "Apollo", "Hero", "Bajaj", "TVS", "Vida", "Norton" or "Traveller".
  TMPV: ["tata motors pv", "tata motors passenger", "jaguar land rover", "jlr"],
  TMCV: ["tata motors cv", "tata motors commercial", "tml commercial vehicles", "tata trucks", "iveco"],
  HEROMOTOCO: ["hero honda", "hero vida"],
  "BAJAJ-AUTO": ["chetak", "ktm"],
  TVSMOTOR: ["tvs motors", "iqube", "norton motorcycles"],
  ATHERENERG: ["ather", "rizta"],
  OLAELEC: ["ola"],
  FORCEMOT: ["force traveller", "urbania"],
  SMLMAH: ["sml isuzu", "swaraj mazda"],
  ESCORTS: ["farmtrac", "powertrac"],
  UNOMINDA: ["minda industries"],
  FIEMIND: ["fiem"],
  ZFCVINDIA: ["zf cv", "wabco india", "zf commercial vehicle"],
  RML: ["rane madras", "rane brake", "rane engine valve"],
  JTEKTINDIA: ["jtekt", "sona koyo"],
  ASAHIINDIA: ["ais glass"],
  SHRIPISTON: ["shriram pistons", "spr auto"],
  CIEINDIA: ["mahindra cie"],
  RKFORGE: ["rkfl"],
  SCHAEFFLER: ["fag bearings"],
  TIINDIA: ["ti india"],
  SONACOMS: ["sona comstar"],
  MRF: ["madras rubber factory", "mrf tyres"],
  APOLLOTYRE: ["apollo tyre", "vredestein"],
  BALKRISIND: ["bkt"],
  TVSSRICHAK: ["eurogrip", "tvs eurogrip"],
  "ARE&M": ["amaron"],
  // Chemicals and fertilisers (Wave 2). No bare "GFL": GFL Ltd (ex-parent) and GFL Environmental are others.
  UPL: ["advanta"],
  INSECTICID: ["insecticides india"],
  NACLIND: ["nagarjuna agrichem"],
  CHAMBLFERT: ["chambal fertilizers", "chambal fert"],
  FACT: ["fact", "fertilizers chemicals travancore"],
  NFL: ["national fertilisers"],
  KSCL: ["kaveri seeds"],
  PIIND: ["pi inds"],
  NAVINFLUOR: ["nfil"],
  FLUOROCHEM: ["gujarat fluoro", "gfcl"],
  DEEPAKNTR: ["deepak phenolics"],
  PIDILITIND: ["fevicol", "fevikwik"],
  SHK: ["s h kelkar", "sh kelkar", "keva"],
  PCBL: ["phillips carbon"],
  GUJALKALI: ["gacl"],
  GOCLCORP: ["gocl", "idl explosives", "gulf oil corporation"],
  // FMCG (Wave 3). "Fortune", "Parachute", "Marlboro", "Mamaearth" are brands; bare group names stay unaliased.
  AWL: ["adani wilmar", "fortune oil", "fortune rice"],
  PATANJALI: ["ruchi soya", "patanjali foods"],
  LTFOODS: ["daawat"],
  KRBL: ["india gate"],
  VENKEYS: ["venkys"],
  KWIL: ["kwality walls"],
  BECTORFOOD: ["bectors"],
  TATACONSUM: ["tata tea", "tata salt", "tata sampann", "tetley"],
  NESTLEIND: ["maggi"],
  GODREJCP: ["gcpl"],
  MARICO: ["saffola", "parachute oil", "parachute coconut"],
  HONASA: ["mamaearth", "the derma co", "bblunt"],
  PGHH: ["p g hygiene", "pg hygiene"],
  BAJAJCON: ["bajaj almond drops"],
  PARAGMILK: ["gowardhan"],
  EPL: ["essel propack"],
  MOLDTKPAC: ["moldtek", "mold tek"],
  // Retail and consumer brands (Wave 3). KPR and P N Gadgil open with letters ("k p", "p n") that are initials
  // elsewhere, so they go by their written-out forms. Never bare "Metro", "Campus", "Hawkins" or "Westside".
  LGEINDIA: ["lg india"],
  KPRMILL: ["kpr mill", "kpr"],
  PAGEIND: ["jockey india"],
  WELSPUNLIV: ["welspun india"],
  SFL: ["sleepwell", "kurlon"],
  PNGJL: ["p n gadgil", "pn gadgil", "png jewellers"],
  KALYANKJIL: ["kalyan jewelers"],
  ABLBL: ["louis philippe", "van heusen", "allen solly", "peter england"],
  ABFRL: ["pantaloons", "tcns"],
  JUBLFOOD: ["domino s india", "dominos india", "popeyes india"],
  DEVYANI: ["kfc india", "pizza hut india"],
  WESTLIFE: ["hardcastle restaurants", "mcdonald s india west south"],
  RBA: ["burger king india"],
  UNITDSPR: ["diageo india", "mcdowell s"],
  UBL: ["kingfisher beer", "kingfisher strong", "kingfisher ultra"],
  RADICO: ["magic moments"],
  ABDL: ["officer s choice", "allied blenders"],
  TI: ["imperial blue", "mansion house brandy", "mansion house whisky"],
  PVRINOX: ["pvr", "inox leisure"],
  // Broad indices (Dec 2026). "Construction" is generic now, so HCC keeps its short name here. Never bare "Swan",
  // "Lloyds", "Martin", "Graphite", "Ace" or "Prime".
  HCC: ["hindustan construction"],
  ACE: ["action construction"],
  CPPLUS: ["cp plus"],
  CARBORUNIV: ["cumi"],
  LLOYDSME: ["lmel"],
  NSLNISP: ["nagarnar steel"],
  ATGL: ["adani gas"],
  BHARATCOAL: ["bccl"],
  SWANCORP: ["swan energy"],
  PFOCUS: ["dneg"],
  // Industrial machinery (Dec 2026). Never bare "Kirloskar", "Norton", "Shakti", "Ajax", "Happy" or "SKF"; no "KBL"
  // (Karnataka Bank) or "KPCL" (Karnataka Power Corporation). KOEL is guarded in ACRONYM_NAMES (the bird, Koel Mallick).
  KIRLOSENG: ["koel"],
  KIRLFER: ["kfil"],
  LMW: ["lakshmi machine works", "lakshmi machine"],
  SKFINDUS: ["skf india industrial", "skf industrial"],
  INGERRAND: ["ingersoll rand india"],
  WENDT: ["wendt india"],
  IFGLEXPOR: ["ifgl"],
  AJAXENGG: ["ajax fiori"],
  // Steel and metals (Dec 2026). Never bare "Jindal", "Kalyani", "Shyam", "Lloyds", "Welspun", "Hindustan", "LME" (the
  // London Metal Exchange), "HCL" (HCL Tech) or "CIL". BALCO is VAML's; ESL Steel (formerly Electrosteel Steels) and
  // Sesa Goa's ore are VISL's; Novelis is Hindalco's.
  JINDALSTEL: ["jspl"],
  SAIL: ["steel authority"],
  TATASTEEL: ["tiscon"],
  JSWSTEEL: ["neosteel"],
  VAML: ["balco", "bharat aluminium"],
  VISL: ["esl steel", "electrosteel steels", "sesa goa"],
  HINDALCO: ["novelis", "birla copper"],
  MOIL: ["manganese ore india"],
  KIOCL: ["kudremukh iron ore"],
  SANDUMA: ["smiore"],
  HITECH: ["hitech pipes"],
};
// A broker's research desk or a rating agency quoted on someone else ("Motilal Oswal sees 25% upside
// in Dixon", "ICRA expects steel demand to grow", "... GDP seen at 6.5%: CRISIL"): the name opens the
// headline before a research verb, follows an attribution, or closes it after a colon.
const quoted = (names: string, verbs: string) =>
  new RegExp(
    `\\b(?:${names})(?:['’]s?)?\\s+(?:[\\w&.-]+\\s+){0,3}?(?:${verbs})\\b|\\b(?:says|according to|as per|per|brokerage|analysts? at|report by|survey by|data from)\\s+(?:(?:domestic )?brokerage\\s+)?(?:${names})\\b|[:|]\\s*(?:${names})\\s*$`,
    "i"
  );
const BROKER_VERBS =
  "sees|says|expects|estimates|projects|forecasts|recommends?|suggests|upgrades?|downgrades?|initiates?|maintains?|reiterates?|" +
  "retains?|top picks?|picks|likes|prefers|bullish|bearish|overweight|underweight|neutral|buy (?:on|rating|call|for)|" +
  "sell (?:on|rating|call)|target|research|analysts?|strategists?|report|note|view|flags|warns";
const RATING_VERBS =
  "sees|says|expects|estimates|projects|forecasts|pegs|upgrades?|downgrades?|reaffirms?|affirms?|assigns?|rates|revises?|" +
  "places|retains?|withdraws?|maintains?|cuts|raises|report|survey|study|research|analysis|outlook|index|data|analysts?|" +
  "ratings? (?:on|for|of|action|upgrade|downgrade)";
// The parent abroad, not its Indian listing: a headline that names it with nothing Indian about it.
const abroad = (parent: string, indian: string) => new RegExp(`^(?!.*(?:\\b(?:${indian})\\b|₹)).*\\b(?:${parent})\\b`, "i");
// Only headlines that carry one of these names: the company's opening words alone are its parent's or
// an everyday phrase ("L&T bags order", "Mahindra & Mahindra Q2", "Aditya Birla Group", "a five-star hotel").
const only = (names: string) => new RegExp(`^(?!.*(?:${names}))`, "i");
// Headlines that name the company but are about a sibling it no longer owns. Tata Motors
// demerged in Oct 2025: the commercial-vehicle business kept the "Tata Motors Ltd" name (TMCV),
// so "Tata Motors" + CV/truck wording is TMCV's news, not TMPV's.
const NOT_ABOUT: Record<string, RegExp> = {
  // Namesakes abroad: Severn Trent (UK water), Trident Digital Tech (US), Ethos the US life insurer. And the
  // NBA's Gary Trent Jr., the cricket ground, the river and its towns (Dec 2026).
  // Rolls-Royce's Trent jet engines ("orders eight Trent 1000 XE engines", "35 Trent XWB engines"); a "growth
  // engine" is the retailer's own (Zudio).
  TRENT: /\bsevern trent\b|\bgary trent\b|\btrent bridge\b|\b(?:stoke|burton|newark)[- ]on[- ]trent\b|\briver trent\b|\btrent (?:river|valley|university)\b|\brolls[- ]royce\b|\btrent (?:xwb|\d{3,4})\b|(?<!growth )\bengines?\b/i,
  TRIDENT: /\btrident digital\b|\bcyber (?:trident|command)\b/i,
  ETHOSLTD: /\bethos\s*\(\s*life\s*\)|\blife insur\w*|\bpolic(?:y|ies)\b/i,
  TMPV: /\b(tmcv|commercial vehicles?|cvs?|trucks?|buses|iveco|tata motors (ltd|limited)\b)/i,
  // And the other way: car, SUV and JLR news is TMPV's unless the headline is also about trucks.
  TMCV: /^(?!.*\b(?:tmcv|cvs?|commercial vehicles?|trucks?|buses|iveco|tata motors (?:ltd|limited))\b).*\b(?:tmpv|pvs?|passenger vehicles?|cars?|suvs?|evs?|jlr|jaguar|land rover|nexon|punch|harrier|safari|sierra|curvv|tiago|tigor|altroz|avinya)\b/i,
  // Dec 2026: Astral Foods (South African poultry) and the out-of-body kind; "an emerging global health order";
  // a symphony concert; the US military's Cyber TRIDENT.
  ASTRAL: /\bastral (?:foods|projection|plane|body|travel)\b|\b(?:chicken|poultry)\b/i,
  MEDANTA: /\bglobal health (?:order|security|crisis|emergency|policy|governance|agenda|community|equity|systems?|initiative|diplomacy|fund)\b/i,
  SYMPHONY: /\b(?:concerts?|orchestra|philharmonic|rodeo)\b/i,
  // Dec 2026: a locality in Ahmedabad, a Thai industrial estate, a Norwegian drug firm and the poet Nava'i (Nava);
  // the painter and the minister (Sobha); a beach town and a high school in the US (Redington).
  NAVA: /\bnava (?:vadaj|nakorn|raipur|kerala)\b|\bnavamedic\b|\bnava['’]i\b/i,
  SOBHA: /\bsobha (?:singh|karandlaje|surendran)\b/i,
  REDINGTON: /\bredington (?:beach|shores|pass|high school)\b/i,
  // The word, not the company: weather alerts, traffic lights.
  AMBER: /\bamber (alert|warning|light|signal|zone)/i,
  // "Below poverty line" ration cards and households.
  // The US region, not the company.
  MIDWESTLTD: /\b(us|u s|american|the) midwest\b|\bmidwest (farmers?|states?|region|storms?|weather|drought|crops?)/i,
  // The 2009 Pricol workers' case (convicts, prisoners), not the company's business.
  PRICOLLTD: /\b(convicts?|prisoners?|life sentence|murder)\b/i,
  // Vodafone Group plc and its other operators, not the Indian listing.
  IDEA: /\bvodafone (group|plc|uk|spain|germany|egypt|turkey)\b|\bxavier niel\b/i,
  BPL: /\bbpl (cards?|card ?holders?|families|households|category|list|beneficiar)|below (the )?poverty/i,
  // The exchange's indices and listings, not the company's own news.
  BSE: /\b(bse )?sensex\b|\bbse[- ](listed|smallcap|midcap|500|100|200|sme)\b|\bon (the )?bse\b|\b(nse|bse)\s*(,|\/|and|&)\s*(nse|bse)\b|\bbse:\s*\d/i,
  // Same for the NSE, named in every market wrap ("Sensex, Nifty close higher on NSE", "NSE: TCS").
  NSE: /\bnifty\b|\bsensex\b|\bon (the )?nse\b|\bnse[- ](listed|data|indices|sme|emerge|platform)\b|\b(nse|bse)\s*(,|\/|and|&)\s*(nse|bse)\b|\bnse:\s*[a-z0-9]|\(nse\b|\bnse (advances?|declines?|advance-decline|turnover|circular|surveillance|data)\b|\bas per nse\b/i,
  // Commodity prices traded on the exchange, not the exchange.
  MCX: /\bmcx (gold|silver|crude|copper|zinc|aluminium|natural gas|nickel|lead|cotton|mentha|metals?|bullion|futures?|prices?|rates?)\b|\bon (the )?mcx\b|\bmcx[- ](traded|listed)\b/i,
  CAMS: /\b(dash|speed|web|traffic|body|security|cctv|spy|hidden|surveillance|nanny|trail)[- ]?cams?\b/i,
  // Research desks and rating agencies quoted on other companies (see quoted()).
  MOTILALOFS: quoted("motilal oswal|mofsl|mosl", BROKER_VERBS),
  NUVAMA: quoted("nuvama", BROKER_VERBS),
  JMFINANCIL: quoted("jm financial", BROKER_VERBS),
  IIFLCAPS: quoted("iifl(?: capital| securities)?", BROKER_VERBS),
  ANGELONE: quoted("angel one", BROKER_VERBS),
  // Also the separately listed broker Anand Rathi Share and Stock Brokers: only "Anand Rathi Wealth" is ours.
  ANANDRATHI: new RegExp(`${quoted("anand rathi", BROKER_VERBS).source}|\\banand rathi\\b(?!\\s+wealth)`, "i"),
  CRISIL: quoted("crisil", RATING_VERBS),
  ICRA: quoted("icra", RATING_VERBS),
  CARERATING: quoted("care ratings|careedge|care edge", RATING_VERBS),
  // "Aditya Birla" alone is the group (Hindalco, Grasim, Aditya Birla Capital), not the AMC.
  ABSLAMC: /\baditya birla\b(?!\s+sun\s+life)/i,
  // GE Vernova Inc (NYSE) and Hitachi Energy abroad, not their Indian listings.
  "GVT&D": abroad("(?:ge )?vernova", "t ?& ?d|t and d|india|indian|crore|rs"),
  POWERINDIA: abroad("hitachi energy", "india|indian|crore|rs|shares?|stocks?|q[1-4]|nse|bse|powergrid|power grid|ntpc|adani|tata"),
  // Hyundai Motor Company in Seoul and its Korean affiliates, not Hyundai Motor India.
  HYUNDAI: abroad("korea|korean|seoul|kia|hyundai motor (?:company|co|group)", "india|indian|hmil|crore|rs|creta|venue|chennai"),
  // The US food-safety company Neogen Corp.
  NEOGEN: /\bneogen (corp|corporation|food)\b|\bneog\b|\bfood[- ]safety\b/i,
  // The International Olympic Committee.
  IOC: /\bolympics?\b|\bioc (president|member|members|session|executive|chief|ban|bans|athletes?)\b/i,
  SAIL: /\b(set|sets|setting|to|will|ships?|vessels?|yachts?) sail\b/i,
  // Renewable energy certificates traded on the exchanges ("REC trade volumes"), not REC Ltd.
  // Also Recursion Pharmaceuticals' drug codes ("REC-617", "REC-4881").
  // Dec 2026: Serbia's Republic Electoral Commission (REC) and its presidential-election rulings.
  RECLTD: /\bppas? and rec\b|\brec revenue\b|\b(?:presidential|elections?|electoral|candidates?|ballots?|voters?)\b|\brecursion\b|\brec-\d|\brecs\b|\brenewable energy certificates?\b|\brec (trad\w*|market|segment|volumes?|prices?)\b/i,
  // The pregnancy hormone hCG.
  HCG: /\bhcg (levels?|hormone|injections?|tests?|diet|drops)\b|\bpregnan/i,
  // Pilgrimages and political marches ("Amarnath Yatra", "Bharat Jodo Yatra"), not Yatra Online.
  YATRA: /\b(char dham|amarnath|kailash|kanwar|kavad|rath|padyatra|jodo|nyay|parivartan|jan|vijay|shobha|ganga) yatra\b|\byatra (route|pilgrims?|devotees|registration)\b|\bpilgrim/i,
  COROMANDEL: /\bcoromandel (express|coast|train)\b/i,
  PARADEEP: /\bparadeep (port|refinery)\b|\biffco paradeep\b/i,
  // L&T's hydrogen arm, not Olectra Greentech.
  OLECTRA: /\bl ?& ?t energy greentech\b/i,
  // A doctor named Agarwal, not Dr Agarwal's Health Care.
  AGARWALEYE: /\bdr\.? agarwal\b(?!['’]s)/i,
  // Unilever plc and the global group, not its Indian listing.
  HINDUNILVR: /\bunilever (plc|ceo|global|group)\b/i,
  // The word and the moon of Saturn, not the jeweller; the lost submersible; the anime.
  TITAN: /\btitan (submersible|sub|moon)\b|\boceangate\b|\battack on titan\b|\b(?:saturn|nasa|dragonfly|anime|manga)\b/i,
  // Banks and lenders (Nov 2026).
  "M&MFIN": only("mahindra (?:&|and)? ?mahindra financ|mahindra financ|\\bm ?& ?m financ|\\bmmfsl\\b|\\bm&mfin"),
  LTF: only("\\bl ?& ?t financ|\\blt finance|\\bltfh?\\b"),
  ABCAPITAL: only("aditya birla (?:capital|finance|housing|sun life insurance|health)|\\babcl\\b|\\bab capital\\b|\\babsli\\b|\\babcapital\\b"),
  FIVESTAR: only("five[- ]?star (?:business|finance)|\\bfivestar\\b"),
  HOMEFIRST: only("home ?first (?:finance|fin)\\b|\\bhomefirst\\b"),
  // A broker's research desk quoted on other companies (see IIFLCAPS).
  IIFL: quoted("iifl(?: capital| securities)?", BROKER_VERBS),
  // "an Indian bank", the Indian Banks' Association.
  INDIANB: /\b(?:an|any|one|another|every|no) indian bank\b|\bindian banks?['’]? association\b/i,
  // US federal bank regulators.
  FEDERALBNK: /\b(?:us|u\.s\.|american) federal bank|\bfederal bank(?:ing)? (?:regulators?|regulation|agencies|supervisors?)\b/i,
  // The festival.
  BANDHANBNK: /\braksha ?bandhan\b/i,
  // LIC as a shareholder in someone else ("LIC raises stake in ..."): the target's news.
  LICI: /\blic (?:raises|ups|hikes|increases|cuts|trims|reduces|lowers|sells|offloads|buys|picks up|acquires|adds) (?:its )?(?:stake|holding|shareholding|shares)\b|\blic(?:['’]s)? (?:stake|holding|shareholding) in\b/i,
  // Thomas Cook plc (UK, collapsed 2019; brand now Fosun's), not Thomas Cook (India).
  THOMASCOOK: abroad("thomas cook", "india|indian|sotc|sterling|crore|rs|shares?|stocks?|q[1-4]|nse|bse|fy\\d*"),
  TRAVELFOOD: only("travel food services|\\btravelfood\\b"),
  // "Indian hotels" as an industry, not IHCL.
  INDHOTEL: /\bindian hotels? (?:industry|sector|association|market)\b|\bhotel association of india\b/i,
  // IT services (Wave 2). "LTM" is also finance shorthand for the last twelve months ("18x LTM EBITDA").
  LTM: /\bltm (?:ebitda|ebit|eps|p\/?e|multiples?|basis|period)\b|\b\d+(?:\.\d+)?x ltm\b|\bon an? ltm\b|\blatam\b|\bairlines?\b/i,
  LTTS: only("\\bl ?(?:&|and) ?t tech|\\bltts\\b"),
  PERSISTENT: /\bpersistent (?:inflation|selling|buying|fii|dii|foreign|outflows?|inflows?|weakness|strength|pressure|demand|rains?|concerns?|worries|volatility|deficits?|heat|fog|smog|pollution|threats?|risks?|losses|delays?|shortages?|uncertainty|headwinds|rally|decline)\b/i,
  SONATSOFTW: /\bsonata (?:watch|watches)\b|\bhyundai sonata\b/i,
  // The aircraft flight recorder.
  BBOX: only("\\bbbox\\b|black box (?:ltd|limited|shares?|stock|q[1-4]|results?|profit|revenue|orders?|bags|wins|secures|board|net|ipo)"),
  // The government's Indian Knowledge Systems (IKS) programme.
  IKS: /\bindian knowledge systems?\b/i,
  MAPMYINDIA: only("mapmyindia|map my india|\\bc\\.? ?e\\.? info|\\bce info"),
  WEWORK: abroad("wework", "india|indian|embassy|crore|rs|nse|bse"),
  // Automobiles (Wave 2): Robert Bosch, Tenneco, Schaeffler, Timken, Goodyear and BP's Castrol abroad.
  BOSCHLTD: abroad("bosch", "india|indian|bosch ltd|crore|rs|nse|bse|q[1-4]|fy\\d*"),
  TENNIND: abroad("tenneco", "india|indian|crore|rs|nse|bse"),
  SCHAEFFLER: abroad("schaeffler", "india|indian|crore|rs|nse|bse"),
  TIMKEN: abroad("timken", "india|indian|crore|rs|nse|bse"),
  GOODYEAR: abroad("goodyear", "india|indian|crore|rs|nse|bse"),
  CASTROLIND: abroad("castrol", "india|indian|crore|rs|nse|bse"),
  // Gulf (the region) oil and Gulf Oil Corporation (now GOCL).
  GULFOILLUB: /\bgulf oil (?:corporation|corp|producers?|exports?|exporters?|supplies|supply|prices?|output|states?|countries|nations|majors?|fields?|imports?|shipments?|flows?|giants?)\b|\bgocl\b/i,
  // Ola the ride-hailing app (ANI Technologies) and Krutrim, not Ola Electric.
  OLAELEC: /\bola (?:cabs?|rides?|drivers?|consumer|krutrim|maps|money)\b|\bkrutrim\b|\b(?:uber|rapido)\b/i,
  // Fortis Escorts Heart Institute.
  ESCORTS: /\bfortis escorts\b|\bescorts heart\b/i,
  // Maharashtra's Rane politicians.
  RML: /\b(?:nitesh|narayan|nilesh) rane\b/i,
  // Waste "material recovery facilities" (MRFs).
  MRF: /\bmaterial recovery facilit|\bmrfs\b/i,
  // Chemicals (Wave 2).
  GNFC: only("gujarat narmada valley|\\bgnfc\\b"),
  GSFC: only("gujarat state fertili[sz]ers|\\bgsfc\\b"),
  SUMICHEM: abroad("sumitomo chemical", "india|indian|crore|rs|nse|bse"),
  INSECTICID: only("insecticides \\(?india|\\binsecticid\\b"),
  SHK: only("\\bs\\.? ?h\\.? kelkar|\\bshk\\b|\\bkeva\\b"),
  FACT: /\bfact[- ]?check|\bfact ?sheet|\btravancore devaswom\b/i,
  // Rail Coach Factory, Kapurthala (and Rae Bareli's Modern Coach Factory).
  RCF: /\brail coach factory\b|\bkapurthala\b|\brae ?bareli\b|\bcoach(?:es)?\b/i,
  // American football.
  // FMCG and retail & consumer brands (Wave 3).
  // The English Premier League.
  EPL: /\b(?:premier league|arsenal|chelsea|liverpool|tottenham|man(?:chester)? (?:city|united|utd)|gameweek|fpl|striker|midfielder|fixtures?|relegation)\b/i,
  // Gillette Stadium (New England Patriots).
  GILLETTE: /\bgillette stadium\b|\bpatriots\b/i,
  // Malayala Manorama, Manorama Online and the media group.
  MANORAMA: /\bmalayala manorama\b|\bmanorama (?:online|news|tv|yearbook|group|max|books|publications)\b/i,
  // The Finnish parent, LG in Korea and the US appliance maker, Procter & Gamble in Cincinnati, Restaurant Brands
  // International (Burger King, Tim Hortons, Popeyes) abroad: not the Indian listings.
  HUHTAMAKI: abroad("huhtamaki", "india|indian|crore|rs|nse|bse|q[1-4]|fy\\d*"),
  LGEINDIA: abroad("lg electronics|lg energy|lg chem|lg display|lg innotek|lg uplus|lg group|lg corp", "india|indian|crore|rs|nse|bse|noida|pune|lgeindia"),
  WHIRLPOOL: abroad("whirlpool", "india|indian|crore|rs|nse|bse|advent|stake sale|stake in"),
  PGHH: abroad("procter|p ?& ?g|\\bpg\\b", "india|indian|hygiene|health care|crore|rs|nse|bse|pghh|vicks|whisper|ariel"),
  RBA: abroad("restaurant brands international|\\brbi\\b|tim hortons|popeyes", "india|indian|asia|crore|rs|nse|bse"),
  // Aditya Birla Group, Capital and the rest: only the two retail companies' own names count (the demerged
  // lifestyle brands, and the old fashion-and-retail company with Pantaloons).
  ABLBL: only("aditya birla lifestyle|\\bablbl\\b|louis philippe|van heusen|allen solly|peter england"),
  ABFRL: only("aditya birla fashion|\\babfrl\\b|pantaloons|\\btcns\\b"),
  // "Arvind Kejriwal", "Arvind Subramanian": the textile maker needs its own business around the name.
  ARVIND: /^(?!.*\barvind (?:ltd|limited|mills|denim|textiles?|q[1-4]|shares?|stock|results?|profit|net|fy|board|dividend|order|plant|exports?)\b|.*\bdenim maker arvind\b|.*\blalbhai\b|.*\bnse:\s*arvind\b)/i,
  // K.P.R. Mill and P N Gadgil: "K P Sharma Oli", "P N Rao" open the same way.
  KPRMILL: only("\\bk\\.? ?p\\.? ?r\\b|\\bkpr\\b"),
  PNGJL: only("gadgil|\\bpngjl\\b|png jewellers"),
  // Broad indices (Dec 2026).
  // Police India Reserve Battalions and US research review boards, not IRB Infrastructure.
  IRB: /\birb (?:jawans?|personnel|battalions?|constables?|commandos?|men)\b|\bindia reserve battalion|\binstitutional review board/i,
  // KSB SE & Co. KGaA, the German parent.
  KSB: /\bksb (?:se|ag|kgaa|gmbh)\b|\bfrankenthal\b/i,
  // RHI Magnesita N.V., the global parent.
  RHIM: abroad("rhi magnesita", "india|indian|crore|rs|nse|bse|q[1-4]|fy\\d*"),
  // The town in South Carolina.
  TEGA: /\btega cay\b/i,
  // Usha Martin University (Ranchi) and the group's foundation and schools.
  USHAMART: /\busha martin (?:university|school|schools|foundation|academy)\b/i,
  // A Jindal who "saw" something ("Naveen Jindal saw ...").
  JINDALSAW: /\b(?:naveen|sajjan|savitri|parth|prithviraj|ratan|nirmal|shallu|sangita|tarun|abhyuday|o ?p) jindal saw\b/i,
  // "Infra remains the government's prime focus": the phrase, not the company. Never when the headline names DNEG,
  // the ticker or the promoter, or a business word follows ("The Prime Focus board approves ...").
  PFOCUS: /^(?!.*\b(?:dneg|pfocus|namit malhotra)\b)(?:.*\bprime focus (?:of|area|areas)\b|.*\b(?:govt|government|centre|center|ministry|budget|rbi|sebi|india|state|party|policy|pm|modi)['’]s prime focus\b|.*\b(?:the|our|a|its|their|his|her|my|key|main|top)\s+prime focus\b(?!\s+(?:ltd|limited|technologies|shares?|stock|group|board|q[1-4]|results?|profit|net|to|says|plans?|raises?|posts?|reports?|bags|wins)\b))/i,
  // Industrial machinery (Dec 2026).
  // SKF India's industrial business, demerged and listed as SKF India (Industrial): its news, not the automotive SKF India's.
  SKFINDIA: /\bskf india \(?industrial\b|\bskf industrial\b|\bskfindus\b/i,
  // Plain "SKF India" is the automotive company: the industrial one only on its own name.
  SKFINDUS: only("skf india \\(?industrial|\\bskf industrial\\b|\\bskfindus\\b"),
  // Ingersoll Rand Inc (NYSE: IR) and Trane (the former Ingersoll-Rand plc), not the Indian listing.
  INGERRAND: new RegExp(
    `${abroad("ingersoll", "india|indian|crore|rs|lakh|nse|bse|fy\\d*|shares?|stocks?").source}|\\bingersoll[- ]rand (?:inc|plc|corp)\\b|\\bnyse\\b|\\btrane\\b`,
    "i"
  ),
  // ESAB Corporation (NYSE: ESAB), the US parent.
  ESABINDIA: /\besab (?:corp|corporation)\b|\bnyse\b/i,
  // The volcano and Pompeii; Vesuvius plc, the London-listed parent.
  VESUVIUS: /\bmount vesuvius\b|\bpompeii\b|\bvolcan|\berupt|\bvesuvius (?:plc|group)\b|\bftse\b/i,
  // George Wendt, the actor.
  WENDT: /\bgeorge wendt\b/i,
  // Steel and metals (Dec 2026).
  // "Hi-tech" the word, Hyderabad's Hitech City and Hi-Tech Gears: only the pipe maker's own name counts.
  HITECH: only("hi[- ]?tech pipes|\\bnse:\\s*hitech\\b"),
  // Ecolab's Nalco Water and Nalco Champion, not National Aluminium.
  NATIONALUM: /\bnalco (?:water|champion)\b|\becolab\b/i,
  // Bennett, Coleman & Co (BCCL, the Times Group), not Bharat Coking Coal.
  BHARATCOAL: /\bbennett,? coleman\b|\btimes (?:group|network|internet)\b/i,
  // GST's input tax credit, written "ITC" ("Dr Reddy's receives GST order over alleged excess ITC claim"). "ITC claims
  // the top spot" is the company, so the plural needs GST in the headline.
  ITC: /\binput tax credit\b|\b(?:excess|ineligible|wrongful|wrongly availed|fake|bogus|fraudulent|blocked|irregular|inadmissible|disallowed|alleged) itc\b|\bitc (?:claim|reversal|mismatch|availment|disallowance|racket|fraud)\b|^(?=.*\b(?:gst|cgst|sgst|igst)\b).*\bitc (?:claims|refunds?|credit|benefit)\b/i,
  NFL: /\b(?:playoffs?|super bowl|touchdowns?|quarterbacks?|chiefs|bills|patriots|eagles|cowboys|49ers|packers|steelers|ravens|nfl (?:season|games?|teams?|week|stars?|players?|draft))\b/i,
};
// Companies that go by an acronym that is also a short word ("Forest Rec parkrun", "Highlights: Rec"):
// a headline must carry the acronym in capitals (case-sensitive) or one of the fuller names.
const ACRONYM_NAMES: Record<string, { caps: RegExp; full: RegExp }> = {
  RECLTD: { caps: /\bREC\b/, full: /\brec (?:ltd|limited)\b|\brural electrification\b/i },
  // "in fact", "fact check".
  FACT: { caps: /\bFACT\b/, full: /\bfertili[sz]ers (?:and|&) chemicals,? travancore\b/i },
  // "Ace investor", "an ace up the sleeve": only the capitalised ticker or the full name.
  ACE: { caps: /\bACE\b/, full: /\baction construction\b/i },
  // "Prime focus" as a phrase: the name must be capitalised (or the studio named).
  PFOCUS: { caps: /\bPrime Focus\b|\bPRIME FOCUS\b|\bPFOCUS\b|\bDNEG\b/, full: /\bprime focus (?:ltd|limited|technologies)\b/i },
  // Kirloskar Oil Engines' short name is also the bird and a first name ("Koel Mallick"): "KOEL" in capitals only.
  KIRLOSENG: { caps: /\bKOEL\b|\bKIRLOSENG\b/, full: /\bkirloskar oil\b/i },
  // "Set sail", "markets sail higher"; "toil and moil".
  SAIL: { caps: /\bSAIL\b/, full: /\bsteel authority\b/i },
  MOIL: { caps: /\bMOIL\b/, full: /\bmanganese ore \(?india\b/i },
  // "USD Acc" (an accumulating fund unit), "acc." for account.
  ACC: { caps: /\bACC\b/, full: /\bacc (?:ltd|limited|cements?)\b|\bassociated cement\b/i },
  // People named Gail, and Gail's bakeries; Cesc Fabregas, the football coach (most of CESC's feed in Dec 2026).
  GAIL: { caps: /\bGAIL\b/, full: /\bgail \(?india\b|\bgas authority of india\b|\bgail\b(?=.*\b(?:gas|lng|pipelines?|petrochem\w*|cgd|psu|maharatna)\b)/i },
  CESC: { caps: /\bCESC\b/, full: /\bcalcutta electric supply\b/i },
};

// Tickers that are ordinary words ("US Embassy ..."), so they don't identify the company on their own.
// OIL and ROUTE are words; MEIL is also Megha Engineering's initials; "ARE&M" reads as "are m"
// ("These are M&M's..."); ADVAIT is a first name.
// Nov 2026: CUB, PSB ("PSB merger" = public-sector banks), TMB, SATIN, FUSION, CHALET, SOUTHBANK (London's
// Southbank Centre), BLS (the US Bureau of Labor Statistics jobs report) and POONAWALLA (Adar Poonawalla).
const WORD_TICKERS = new Set(["EMBASSY", "ACI", "OIL", "ROUTE", "MEIL", "ARE&M", "ADVAIT", "CUB", "PSB", "TMB", "SATIN", "FUSION", "CHALET", "SOUTHBANK", "BLS", "POONAWALLA",
  // Wave 2 (Nov 2026): ADSL broadband, the Forensic Science Lab (FSL), Delhi's RML hospital, "wheels", the Landmark
  // Group, "clean", the zodiac sign, "tatva" (Hindi: element), GNA, and companies named by an everyday word.
  "ADSL", "FSL", "RML", "WHEELS", "LANDMARK", "CLEAN", "ARIES", "TATVA", "GNA", "ATUL", "PERSISTENT", "GABRIEL", "ESCORTS",
  // Wave 3 (Nov 2026): Cupid, flair, "AGI" (artificial general intelligence), EPL (English Premier League), CCL (Carnival,
  // CCL Industries), DOMS, TI (Texas Instruments), Symphony, Ethos, Redtape, Trent, Campus, Trident, Sapphire (the card),
  // Westlife (the band), Manorama, RBA (Reserve Bank of Australia), SFL (SFL Corp), UBL (United Bank Ltd), Arvind (a name).
  "CUPID", "FLAIR", "AGI", "EPL", "CCL", "DOMS", "TI", "SYMPHONY", "ETHOSLTD", "REDTAPE", "TRENT", "CAMPUS", "TRIDENT",
  "SAPPHIRE", "WESTLIFE", "MANORAMA", "RBA", "SFL", "UBL", "ARVIND", "HAWKINCOOK",
  // Recent listings (Nov 2026): "elevate", SMT lines (surface-mount technology) in electronics plants.
  "ELEVATE", "SMT",
  // Broad indices (Dec 2026): "an ace", "graphite" the mineral.
  "ACE", "GRAPHITE",
  // Industrial machinery (Dec 2026): the volcano, a surname.
  "VESUVIUS", "WENDT",
  // Steel and metals (Dec 2026): "hi-tech", the Kerala Super League and KSL.com.
  "HITECH", "KSL"]);
// Separately listed companies, outside our coverage, whose names contain one of ours. A match
// that sits inside one of these (or inside another covered company's name) doesn't count.
const OTHER_COMPANIES = [
  // Recent listings (Nov 2026): look-alikes outside our coverage.
  "Orient Paper", "Orient Bell", "Orient Technologies", "Bonfiglioli Riduttori", "Varmora Plastech",
  "Manipal Technologies", "Sahajanand Laser", "Prism Johnson", "Prism Cement",
  "Mahindra Lifespace", "Mahindra Logistics", "Mahindra Susten", "Mahindra EPC", "Siemens Energy", "Borosil Ltd",
  "Kirloskar Industries", "Motherson Sumi Systems", "Indian Railway Catering",
  "Sun Pharma Advanced Research", "Torrent Power", "Zydus Wellness", "Piramal Enterprises",
  "Abbott Laboratories", "Embassy Developments",
  "SBI General", "HDFC Securities", "HDFC Ergo",
  "ICICI Securities", "Axis Mutual Fund", "Axis Securities", "Axis Finance",
  "Kotak Mahindra AMC", "Kotak Securities", "Kotak Mutual Fund",
  "Bajaj Electricals", "Bajaj Consumer", "Bajaj Hindusthan", "Reliance Power", "Reliance Infrastructure", "Reliance Infra",
  "Reliance Capital", "Reliance Communications", "Reliance Home Finance", "Reliance Nippon", "Reliance General Insurance",
  "Jio BlackRock", "HCL Infosystems", "Indigo Paints", "Max Estates",
  "Shriram Properties", "Power Grid InvIT", "PowerGrid InvIT", "Tata Investment", "Nestle SA",
  "Brookfield Asset Management", "Waaree RTL", "Juniper Networks", "Jio Hotstar",
  "Midwest Energy", "Midwest Advanced Materials", "Bajaj Auto Credit", "Hinduja Leyland Finance", "ACI Worldwide",
  "Jyoti Structures", "Ola Cabs", "ASM International", "Bharat FIH", "Indian Rare Earths",
  "TVS Supply Chain", "TVS Holdings",
  // Nov 2026 sectors. (SBI Funds, HDFC AMC, ICICI Prudential AMC and ICICI Lombard are covered now, so
  // their names and aliases come in through rivals().)
  "L&T Realty",
  "Dr Agarwal's Eye Hospital", "Nippon Life Insurance",
  "Aditya Birla Fashion", "Anand Rathi Share", "PTC India Financial",
  "REC Power Development", "Vedanta Resources", "Vedanta Oil", "Vedanta Power", "Vedanta Iron", "Yatra Online Inc",
  "Hyundai Motor Company", "Hyundai Motor Co", "Hyundai Motor Group", "Hyundai Mobis", "Hyundai Rotem", "Hyundai Heavy",
  "Hyundai Steel", "Hyundai Glovis", "Hyundai Engineering", "Hyundai Capital", "Neogen Corporation", "Neogen Corp",
  "Exide Life", "Indian Oil Adani", "IndianOil Adani", "Bharat Petroleum Resources", "HPCL Mittal", "Coromandel Engineering",
  // Nov 2026 banks, insurers and hotels: same-name siblings that are unlisted or not covered. (Mahindra
  // Finance, L&T Finance, SBI Card, Canara Bank, Aditya Birla Capital, ICICI Life, Max Life, Bajaj Allianz,
  // ITC Hotels, Mahindra Holidays and the like are covered now: their names come in through rivals().)
  "Reserve Bank of India", "Small Industries Development Bank of India", "Export-Import Bank of India",
  "Exim Bank of India", "Bank of India Mutual Fund", "State Bank of Pakistan", "Union Bank of Switzerland",
  "Union Bank of the Philippines", "SBI Pension Funds", "SBI Capital Markets", "SBI Caps", "HDFC Credila",
  "HDFC Capital", "HDFC Sales", "HDFC Pension", "ICICI Home Finance", "ICICI Venture", "Kotak Mahindra Life",
  "Kotak Life", "Kotak General", "Kotak Mahindra Prime", "Kotak Mahindra Investments", "Shriram Life",
  "Shriram General", "Shriram Asset Management", "Shriram AMC", "Muthoot Fincorp", "Muthoot Capital",
  "Cholamandalam MS", "Chola MS", "IIFL Home Finance", "IIFL Samasta", "PNB MetLife", "PNB Gilts", "IDBI Capital",
  "IDBI Trusteeship", "Edelweiss Mutual Fund", "Edelweiss MF", "Edelweiss AMC", "Edelweiss Tokio", "Edelweiss Life",
  "Edelweiss Asset Management", "Bandhan Mutual Fund", "Bandhan MF", "Bandhan AMC", "Bandhan Financial Holdings",
  "IndusInd International", "Jana Holdings", "Tata AIA", "Tata AIG", "Mahindra Rural Housing", "LIC Mutual Fund",
  "LIC MF", "GIC Housing Finance", "Max India", "Max Ventures", "Baroda BNP Paribas",
  "InterGlobe Hotels", "InterGlobe Enterprises", "InterGlobe Technology", "Park Hotels & Resorts",
  "Thomas Cook Group", "BLS E-Services",
  // Wave 2 (Nov 2026): unlisted or uncovered namesakes. (Tech Mahindra, L&T Technology Services, Tata Motors CV,
  // Apollo Tyres, Bosch, Shriram Pistons, TVS Srichakra, Mahindra CIE and Aarti Industries are covered now.)
  "Wipro Consumer Care", "Wipro Consumer", "Wipro Enterprises", "NIIT University", "NIIT Foundation",
  "Bosch Global Software", "Robert Bosch", "Rane Holdings", "Fortis Escorts", "Escorts Heart Institute",
  "Hero Cycles", "Hero FinCorp", "Hero Electric", "Hero Future Energies", "Bajaj Auto Finance",
  "Ola Krutrim", "ANI Technologies", "Sonata Finance", "Jubilant FoodWorks", "Jubilant Pharmova",
  "Godrej Consumer Products", "Aarti Surfactants", "Great Eastern Life", "Great Eastern Holdings",
  "DCM Shriram Industries", "DCM Shriram Fine Chemicals", "GHCL Textiles",
  // Wave 3 (Nov 2026): same-name siblings that are unlisted or not covered. (Bajaj Consumer, Bajaj Electricals, Bajaj
  // Hindusthan, Zydus Wellness, Jubilant FoodWorks and Godrej Consumer above are covered now: their own names are fine.)
  "Patanjali Ayurved", "Patanjali Ayurveda", "Patanjali Wellness", "Emami Paper", "Emami Realty", "Emami Infrastructure",
  "Emami Agrotech", "Emami Frank Ross", "Dhampur Bio Organics", "Dhampur Specialty", "Gokul Refoils", "Triveni Turbine",
  "Welspun Enterprises", "Welspun One", "Welspun Specialty", "Welspun Global Brands", "Welspun Steel",
  "Arvind SmartSpaces", "Arvind Envisol", "Arvind Youth Brands", "Arvind Mills",
  "Raymond Consumer Care", "Trident Hotel", "Trident Nariman", "Trident Group Hotels", "Trident Techlabs", "Vardhman Special Steels",
  "Vardhman Acrylics", "Vardhman Holdings", "KPR Sugar", "INOX Wind", "INOX Green", "INOX Clean", "INOX Solar", "Jubilant Ingrevia",
  "Philip Morris", "Colgate-Palmolive Co", "Colgate-Palmolive Company", "Colgate-Palmolive Pakistan",
  "Nestle Pakistan", "Unilever plc", "Unilever PLC", "Aditya Birla Capital", "Aditya Birla Group",
  // Broad indices (Dec 2026): look-alikes of the newly covered names. (Mahanagar Gas, NMDC Steel and Welspun Corp are
  // covered now: their names come in through rivals().)
  "MMTC-PAMP", "IRB InvIT", "IRB Infrastructure Trust", "Indraprastha Medical", "Indraprastha Apollo", "Swan Defence",
  "Lloyds Engineering", "Lloyds Enterprises", "Usha International",
  // Industrial machinery (Dec 2026): Kirloskar Industries (above) stays uncovered; Kirloskar Ferrous and SKF India
  // Industrial are covered now, so their names come in through rivals().
  // Steel and metals (Dec 2026): look-alikes of the new names. (Kalyani Steels and the index-only metal names are
  // covered now: their names come in through rivals().)
  "Shyam Century", "Mukand Sumi", "Mukand Engineers", "Maithan Power",
  // Companies abroad that share Titan's name (Dec 2026): their results and stock moves are not the jeweller's.
  "Titan International", "Titan Machinery", "Titan Pharmaceuticals", "Titan Cement", "Titan Mining", "Titan America",
  "Titan Minerals", "Titan Medical", "Trident Lifeline", "Trident Resources", "Ethos Technologies", "Global Health Care",
  "Astral Foods", "Raymond James", "Sobha Realty", "Sparc AI", "Sparc Technologies",
].map(normalize);

const nameWords = (name: string) => normalize(name.replace(/\(.*?\)/g, "")).split(" ").filter(Boolean);
// The company's opening words: the first two, extended while they are all generic ("Indian
// Railway Finance ..." is not identified by "Indian Railway").
function openingOf(words: string[]): string {
  let n = Math.min(2, words.length);
  while (n < words.length && words.slice(0, n).every((w) => GENERIC.has(w))) n++;
  return words.slice(0, n).join(" ");
}

// Every listed company in the content, muted sectors too (a look-alike name is one whether or not its
// sector is live yet), under each name it goes by: full name, opening words and aliases.
let rivalCache: { ticker: string; name: string; phrases: string[] }[] | null = null;
const rivals = () =>
  (rivalCache ??= (() => {
    const out = new Map<string, { ticker: string; name: string; phrases: string[] }>();
    for (const s of listSectors())
      for (const sup of Object.values(s.suppliers)) {
        if (!sup.listed) continue;
        const ticker = tickerForSupplier(sup);
        const words = nameWords(sup.name);
        const name = words.join(" ");
        if (!out.has(`${ticker}|${name}`)) out.set(`${ticker}|${name}`, { ticker, name, phrases: [name, openingOf(words), ...(ALIASES[ticker] ?? [])] });
      }
    return [...out.values()];
  })());

// Every other-company phrase by its first word. A phrase can only occur in a headline that has that
// word, so a headline is looked up by its own words instead of scanned for every phrase (~3,000).
type Look = { phrase: string; ticker: string | null; name: string | null };
let lookCache: Map<string, Look[]> | null = null;
const lookAlikes = () =>
  (lookCache ??= (() => {
    const out = new Map<string, Look[]>();
    const add = (l: Look) => {
      const first = l.phrase.split(" ")[0];
      const list = out.get(first);
      if (list) list.push(l);
      else out.set(first, [l]);
    };
    for (const r of rivals()) for (const phrase of r.phrases) add({ phrase, ticker: r.ticker, name: r.name });
    for (const phrase of OTHER_COMPANIES) add({ phrase, ticker: null, name: null });
    return out;
  })());

/** Every [start, end) span in `h` where the phrase occurs as whole words. */
function spans(h: string, phrase: string): [number, number][] {
  const out: [number, number][] = [];
  for (let i = h.indexOf(` ${phrase} `); i >= 0; i = h.indexOf(` ${phrase} `, i + 1)) out.push([i, i + phrase.length + 2]);
  return out;
}

/**
 * Is this headline actually about the company? Google News matches the body text too, so a
 * market wrap that merely lists the stock would otherwise show up. The headline itself must
 * contain the company's opening words ("CG Power"), a distinctive word from its name
 * ("Ramkrishna"), its ticker, or an alias ("Mahindra" for M&M) - and that mention must not be
 * part of a longer company name ("Tech Mahindra", "Mahindra Holidays", "Motherson Sumi Wiring").
 */
export function isAbout(headline: string, company: { name: string; ticker: string }): boolean {
  if (NOT_ABOUT[company.ticker]?.test(headline)) return false;
  const acronym = ACRONYM_NAMES[company.ticker];
  if (acronym && !acronym.caps.test(headline) && !acronym.full.test(headline)) return false;
  const h = ` ${normalize(headline)} `;
  const words = nameWords(company.name);
  const own = words.join(" ");
  const distinctive = words.filter((w) => w.length >= 6 && !GENERIC.has(w) && !GROUP.has(w));
  const ticker = WORD_TICKERS.has(company.ticker) ? "" : normalize(company.ticker);
  // A company named after an everyday word: the bare word is no evidence on its own (see aboutWordName).
  const word = WORD_NAMES[company.ticker];
  const keys = [openingOf(words), ticker, ...distinctive, ...(ALIASES[company.ticker] ?? [])].filter((k) => k.length >= 3 && k !== word);
  const covering = [...new Set(h.split(" "))]
    .flatMap((w) => lookAlikes().get(w) ?? [])
    .filter((l) => l.ticker !== company.ticker && l.name !== own && !` ${own} `.includes(` ${l.phrase} `))
    .flatMap((l) => spans(h, l.phrase));
  const uncovered = (k: string) => spans(h, k).some(([s, e]) => !covering.some(([cs, ce]) => cs <= s && ce >= e && ce - cs > e - s));
  if (keys.some(uncovered)) return true;
  // The word must also stand outside other names ("Jupiter Wagons" is not "Jupiter Life Line").
  if (!word || !uncovered(word)) return false;
  // What the company's name goes on to say after the word ("technologies" for Endurance Technologies).
  const rest = own.startsWith(`${word} `) ? own.slice(word.length + 1).split(" ") : [];
  return aboutWordName(headline, word, company.ticker, rest);
}

// Companies whose name is an everyday word, so most headlines with it are about something else:
// "England skipper", "Skipper Shubman Gill", the "Supreme Court", "eternal love". Keyed by ticker,
// the word as normalize() writes it.
const WORD_NAMES: Record<string, string> = {
  SKIPPER: "skipper",
  SUPREMEIND: "supreme",
  PRISMOYO: "prism",
  ETERNAL: "eternal",
  ASTRAL: "astral",
  // Names whose distinctive word is also everyday English ("Prince Harry", "a win for mankind",
  // "Jupiter's moons"); their fuller names ("Mankind Pharma", "Prince Pipes") still match as before.
  TRENT: "trent",
  // The moon, the anime, the submersible, a "titan of industry" and companies abroad (Dec 2026).
  TITAN: "titan",
  MANKIND: "mankind",
  ENDURANCE: "endurance",
  ANTHEM: "anthem",
  CONCORDBIO: "concord",
  PRESTIGE: "prestige",
  CENTURYPLY: "century",
  QUADFUTURE: "quadrant",
  PANACEABIO: "panacea",
  JWL: "jupiter",
  BRIGADE: "brigade",
  PRINCEPIPE: "prince",
  CRAFTSMAN: "craftsman",
  HORIZONIND: "horizon",
  // Nov 2026: "a rainbow", "global health" (WHO), "prudent policy", pilgrim "yatras", "ion exchange" resins.
  RAINBOW: "rainbow",
  METROPOLIS: "metropolis",
  JLHL: "jupiter",
  MEDANTA: "global health",
  PRUDENT: "prudent",
  YATRA: "yatra",
  IONEXCHANG: "ion exchange",
  // Nov 2026: "nuclear fusion", "the nucleus of", "artificial intellect", a ski chalet.
  FUSION: "fusion",
  NUCLEUS: "nucleus",
  INTELLECT: "intellect",
  CHALET: "chalet",
  // Wave 2: "persistent inflation", "fractal patterns", "a Sonata watch", people named Atul, Gabriel or Rane,
  // "police escorts", "a stallion", "the aether".
  PERSISTENT: "persistent",
  FRACTAL: "fractal",
  SONATSOFTW: "sonata",
  ATUL: "atul",
  GABRIEL: "gabriel",
  RML: "rane",
  ESCORTS: "escorts",
  STALLION: "stallion",
  AETHER: "aether",
  // Wave 3: Cupid's arrow, "a flair for", the English Premier League, doms, an orchestra's symphony, ethos, red tape,
  // Campus placements, the trident, a sapphire, the band Westlife, Malayala Manorama, Stranger Things' Hawkins,
  // "Prestige" (also Prestige Estates), "Arvind" (a first name).
  CUPID: "cupid",
  FLAIR: "flair",
  EPL: "epl",
  DOMS: "doms",
  SYMPHONY: "symphony",
  ETHOSLTD: "ethos",
  REDTAPE: "redtape",
  CAMPUS: "campus",
  TRIDENT: "trident",
  SAPPHIRE: "sapphire",
  WESTLIFE: "westlife",
  MANORAMA: "manorama",
  HAWKINCOOK: "hawkins",
  TTKPRESTIG: "prestige",
  // Broad indices: "an ace", "ace investor" (with ACRONYM_NAMES: only "ACE" in capitals counts).
  ACE: "ace",
  // Industrial machinery: the volcano; the surname ("Wendt India" and "Vesuvius India" still match as before).
  VESUVIUS: "vesuvius",
  WENDT: "wendt",
  // Steel and metals: people named Mukand; the Sandur assembly seat and town ("Sandur Manganese" still matches as before).
  MUKANDLTD: "mukand",
  SANDUMA: "sandur",
  // Dec 2026: names that are also a person's, with a month of live headlines to show for it - Raymond James (the US
  // broker, in every "stock rating" story), people named Nava, Sobha (the painter Sobha Singh, a minister) or Emami.
  RAYMOND: "raymond",
  NAVA: "nava",
  SOBHA: "sobha",
  EMAMILTD: "emami",
};
// What puts a headline in a word-named company's business, and what takes it out (sport, courts).
//
// The news search asks for the name beside "shares OR stock OR results OR order OR earnings", so a namesake's
// headline arrives carrying those very words: "Gary Trent Jr. Becomes Laughing Stock of NBA", "Survey Results:
// Gary Trent Jr. ..." (Dec 2026, both shown under Trent). So the evidence comes in two strengths:
//   1. Market terms that mean the market wherever they stand ("share price", "Q2", "₹", "crore", "NSE"), and the
//      company's own world, its brands and group (WORD_CONTEXT).
//   2. Words the market shares with everyday speech ("stock", "results", "order", "contract"): they count only
//      when the name stands as a name on its own, not inside a longer one - a person's ("Gary Trent", "Trent
//      Williams"), a product's ("Trent XWB") or another company's ("Trident Lifeline") - see standsAlone.
// A name inside a person's own form ("Trent Jr.", "Trent Alexander-Arnold", "Trent Boult's") is no mention at all.
const MARKET_CONTEXT =
  // "shares" alone is also a verb ("skipper shares insights"): it counts only as a moving stock.
  /\b(?:share price|shares? (?:jump|jumps|rise|rises|rose|fall|falls|fell|surge|surges|gain|gains|slump|slumps|slip|slips|drop|drops|rally|rallies|tank|tanks|climb|climbs|slide|slides|soar|soars|zoom|zooms|plunge|plunges|tumble|tumbles|dip|dips|crash|crashes|decline|declines|extend|extends|snap|snaps|rebound|rebounds|recover|recovers|end|ends|close|closes|open|opens|hit|hits|up|down|trade|in focus)|q[1-4](?:\s?fy\s?\d{2,4})?|h[12]\s?fy\s?\d{2,4}|fy\s?\d{2,4}|crores?|cr|nse|bse|sensex|nifty|dividend|ipo|qip|block deals?|bulk deals?|trade spotlight|stocks to (?:watch|buy)|target prices?|ebitda|net profit|buyback|market cap|brokerage)\b|₹|\brs\.?\s?\d/i;
// The company's own brands, products and group, for names with nothing else to go by ("Titan launches new watches").
const WORD_CONTEXT: Record<string, RegExp> = {
  TRENT: /\b(?:zudio|westside|star bazaar|hypermarket|zara|inditex|tata)\b/i,
  TITAN: /\b(?:tanishq|caratlane|fastrack|taneira|zoya|skinn|watch(?:es)?|jewell?ery|jewell?ers?|eyewear|gold|silver|tata|sales|festive|damas)\b/i,
  ASTRAL: /\b(?:pipes?|cpvc|adhesives?|bathware|paints)\b/i,
  RAYMOND: /\b(?:aerospace|jk files|maini|singhania|realty|lifestyle)\b/i,
  SOBHA: /\b(?:realty index|real estate|pre-?sales|bookings|housing|homes|apartments?|developers?|projects?|luxury|launch(?:es|ed)?)\b/i,
  EMAMILTD: /\b(?:dabur|marico|fmcg|boroplus|navratna|zandu|kesh king|biogas|quick commerce)\b/i,
};
const EVERYDAY = /\b(?:stocks?|results?|profits?|revenues?|earnings|margins?|orders?|contracts?|stake|valuation|promoters?|shareholders?|towers?|transmission|plant|capacity|stores?|outlets?|acquir\w+|acquisitions?|appoints?|appointed|demerger|merger|expansion|capex|dividend|managing director|md|ceo|cfo|chairman|board|investors?|fund ?raise\w*|qip|subsidiary|guidance)\b/i;
// Idioms and other people's results and orders, set aside before an everyday word is counted.
const NOT_MARKET = /\blaughing[- ]stock\b|\b(?:takes?|taking|took) stock\b|\bstock show\b|\b(?:survey|poll|exam|election|match|race|test|lab|search) results?\b|\b(?:batting|pecking|running|court|restraining|executive|gag) orders?\b/gi;
// The name inside a person's: "Trent Jr.", "Trent Alexander-Arnold", "Trent Boult's", "Raymond van Barneveld".
const PERSON_AFTER = /^,? (?:Jr|Sr|II|III|IV)\b|^ [A-Z][a-z]{2,}-[A-Z][a-z]{2,}|^ [A-Z][a-z]+['’]s\b|^ (?:van|von|de|da|di|del|della|der|den|bin|al|le|la) [A-Z]/;
// Capitalised words that may follow a company's name in a headline without being part of a longer name: its
// legal form, the market's nouns and headline verbs (a Title Case Headline Capitalises Them Too).
const FORM_WORDS = new Set(
  ("ltd limited india group company co shares share stock stocks board promoter promoters founder chairman chief ceo md cmd cfo coo " +
    "results profit revenue sales order orders contract contracts stake net quarterly annual consolidated standalone earnings margin " +
    "margins dividend ipo qip ofs agm egm esop pat ebitda arm unit subsidiary parent owner plant capacity deal bonus buyback stores store " +
    "outlook update news valuation rally surge growth expansion acquisition merger demerger listing target price market business investor " +
    "investors shareholder shareholders analysis rating upgrade downgrade guidance forecast preview review expectations estimates " +
    "performance momentum breakout technical chart levels returns multibagger turnaround story bet play call vs and or among amid after " +
    "before as at by for from in into is are was on of to with will may can could should has have had not").split(" "),
);
const HEADLINE_VERBS = new Set(
  ("bag win secure get receive land clinch award report post log clock declare announce plan raise acquire buy sell invest expand " +
    "commission sign ink launch open start begin complete close end set target eye see say hit gain jump rise fall drop slip slide soar " +
    "surge zoom rally climb tank plunge tumble crash sink dip decline shed lose add cut hike slash trim lift boost extend snap touch " +
    "scale cross near trade turn become remain stay hold keep enter exit foray partner team tie join name appoint elevate approve file " +
    "seek mull consider weigh explore unveil introduce roll debut deliver beat miss top lead lag trail outperform underperform rebound " +
    "recover reverse pare reach record double triple grow face flag warn deny clarify respond confirm reject pay skip propose recommend " +
    "issue allot grant bid emerge make take give move shift merge demerge spin list delist split forge strike seal bet back fund infuse " +
    "pump pick earn won rose fell got made took gave sold bought led saw said").split(" "),
);
// "Bags", "Bagged", "Raising", "Tallies": a headline verb in any of its forms.
const isHeadlineVerb = (w: string) =>
  [w, w.replace(/s$/, ""), w.replace(/es$/, ""), w.replace(/ies$/, "y"), w.replace(/(?:ed|ing)$/, ""), w.replace(/(?:ed|ing)$/, "e"), w.replace(/([a-z])\1(?:ed|ing)$/, "$1"), w.replace(/d$/, "")].some((x) => HEADLINE_VERBS.has(x));
// Words that open a headline, or a role, before a company's name: "Why Trent ...", "Retailer Trent ...", "Buy Trent".
const LEAD_WORDS = new Set(
  ("why how what when where which who is are was will can should could would did does do has have had as after before with for in on at " +
    "and but the a an from buy sell hold here inside behind despite amid even not no now today watch this that these those its their if " +
    "while since once to by of up down over under multibagger smallcap midcap largecap stock stocks shares retailer jeweller maker owner " +
    "parent firm company giant major developer rival rivals peer peers like including among both only also just").split(" "),
);
// A sentence-case headline keeps its ordinary words in lower case, so a capital there marks a proper noun.
const isSentenceCase = (headline: string) => (headline.match(/(?<![\w'’-])[a-z]{4,}(?![\w'’-])/g) ?? []).filter((w) => !/^(?:with|from|into|over|amid|upon|after|before|among|between|through|despite|against|during|under|about|above|below|near|than|that)$/.test(w)).length >= 2;

/**
 * Does the name at [start, end) stand as a name on its own? No when a capitalised word that is neither part of the
 * company's own name nor a business word follows it ("Trent Williams", "Trent XWB", "Trident Lifeline", "Symphony
 * Concert"), or, in a sentence-case headline, when a proper noun comes right before it ("Gary Trent").
 */
function standsAlone(headline: string, start: number, end: number, ownWords: string[]): boolean {
  const next = headline.slice(end).match(/^ ([A-Z][A-Za-z]+)/)?.[1].toLowerCase();
  if (next && !FORM_WORDS.has(next) && !isHeadlineVerb(next) && !ownWords.some((w) => w.length >= 3 && (w.startsWith(next) || next.startsWith(w)))) return false;
  const prev = headline.slice(0, start).match(/(?:^|\s)([A-Z][a-z]+) $/)?.[1].toLowerCase();
  if (prev && !LEAD_WORDS.has(prev) && isSentenceCase(headline)) return false;
  return true;
}

const OFF_TOPIC =
  /\b(?:wrestl\w*|wwe|aew|ufc|cricket|odi|t20|test match|match|cup|captain|captaincy|vice-captain\w*|series|squad|rugby|football|hockey|innings|wickets?|batting|bowling|runs|ipl|coach|tournament|court|judges?|bench|petition|verdict|nba|nfl|mlb|nhl|basketball|baseball|playoffs?|touchdowns?|quarterbacks?|strikers?|midfielders?|goalkeepers?|scoreless|roster|free agent|anime|manga)\b/i;

/**
 * Is a headline that names a word-named company only by that word about the company? Yes when it
 * gives the company's own form ("Skipper Ltd", "SKIPPER.NS", "NSE: SKIPPER", "Endurance Tech" for
 * Endurance Technologies), or capitalises the word as a name with the market or the company's own
 * business around it and away from sport and courts ("Skipper Share Price Falls 5%", "Trent stock
 * falls 8%"); no for "England skipper shares ...", "Skipper Shubman Gill reaches New Zealand" or
 * "Gary Trent Jr. Becomes Laughing Stock of NBA". `nameRest` is the rest of the company's own name.
 */
function aboutWordName(headline: string, word: string, ticker: string, nameRest: string[]): boolean {
  const cap = word.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const upper = word.toUpperCase();
  if (new RegExp(`\\b(?:${cap}|${upper}) (?:Ltd|LTD|Limited|LIMITED|Industries|INDUSTRIES)\\b|\\b${upper}\\.(?:NS|BO)\\b|\\bNSE:\\s*${upper}\\b`).test(headline)) return true;
  if (OFF_TOPIC.test(headline)) return false;
  let named = false;
  let alone = false;
  for (const m of headline.matchAll(new RegExp(`\\b(?:${cap}|${upper})\\b`, "g"))) {
    const end = m.index + m[0].length;
    const after = headline.slice(end);
    if (PERSON_AFTER.test(after)) continue;
    // The next word of its own name, as headlines shorten it: "Endurance Tech", "Panacea Biotech", "Century Ply".
    const next = after.match(/^ ([A-Z][A-Za-z]{2,})/)?.[1].toLowerCase();
    if (next && nameRest[0] && nameRest[0].length >= 3 && (nameRest[0].startsWith(next) || (next.startsWith(nameRest[0]) && next.length - nameRest[0].length <= 1))) return true;
    named = true;
    alone ||= standsAlone(headline, m.index, end, nameRest);
  }
  if (!named) return false;
  if (MARKET_CONTEXT.test(headline) || WORD_CONTEXT[ticker]?.test(headline)) return true;
  return alone && EVERYDAY.test(headline.replace(NOT_MARKET, " "));
}

const toItem = (h: Headline, c: CompanyMetrics): NewsItem => ({
  ticker: c.ticker,
  company: c.name,
  sectorSlug: c.sectorSlug,
  sectorName: c.sectorName,
  date: formatNewsDate(h.ts),
  ts: h.ts,
  headline: h.headline,
  source: h.source,
  url: h.url,
});

const metricsByTicker = () => new Map(listCompanyMetrics().map((c) => [c.ticker, c]));

/**
 * Run `fn` over `items` with at most `limit` in flight (be polite to the upstream), returning
 * whatever has finished after `budgetMs` (unfinished items are left out; they keep running).
 */
export async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>, budgetMs = FEED_BUDGET_MS): Promise<R[]> {
  const results: (R | undefined)[] = new Array(items.length);
  let next = 0;
  const all = Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    })
  ).then(() => true);
  await withDeadline(all, budgetMs, false);
  return results.filter((r): r is R => r !== undefined);
}

// Newest first, but no company takes more than its share while others have news: a watchlist
// feed of eight was all one company's stories once it had a busy week.
function balanced(items: NewsItem[], limit: number): NewsItem[] {
  const sorted = [...items].sort((a, b) => b.ts - a.ts);
  const companies = new Set(sorted.map((n) => n.ticker)).size;
  const cap = Math.max(2, Math.ceil(limit / Math.max(1, companies)));
  const count = new Map<string, number>();
  const first: NewsItem[] = [];
  const rest: NewsItem[] = [];
  for (const n of sorted) {
    const c = count.get(n.ticker) ?? 0;
    count.set(n.ticker, c + 1);
    (c < cap ? first : rest).push(n);
  }
  return [...first.slice(0, limit), ...rest].slice(0, limit).sort((a, b) => b.ts - a.ts);
}

// One story, many outlets: "DLF Q2 profit rises 15%" and "DLF Q2 Results: net profit up 15%"
// are the same news. Within a company and ~1.5 days, two results headlines (or two headlines
// sharing most of their words) count as one, so a feed isn't five copies of one earnings release.
const EARNINGS = /\b(q[1-4]|quarter(ly)?|results?|net profit|earnings|pat)\b/i;
const STOP = new Set("the a an of to in on for and with at as by from its is are was rs crore cr per cent percent".split(" "));
const words = (h: string) => new Set(h.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(" ").filter((w) => w && !STOP.has(w)));
const overlap = (a: Set<string>, b: Set<string>) => {
  let n = 0;
  for (const w of a) if (b.has(w)) n++;
  return n / Math.max(1, Math.min(a.size, b.size));
};
const SAME_STORY_MS = 36 * 3_600_000;
export function sameStory(a: { ticker: string; headline: string; ts: number }, b: { ticker: string; headline: string; ts: number }) {
  if (a.ticker !== b.ticker || Math.abs(a.ts - b.ts) > SAME_STORY_MS) return false;
  if (EARNINGS.test(a.headline) && EARNINGS.test(b.headline)) return true;
  return overlap(words(a.headline), words(b.headline)) >= 0.6;
}

const dedupe = (items: NewsItem[]) => {
  const seen = new Set<string>();
  const kept: NewsItem[] = [];
  for (const n of items) {
    const key = n.headline.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 70);
    if (seen.has(key) || kept.some((k) => sameStory(k, n))) continue;
    seen.add(key);
    kept.push(n);
  }
  return kept;
};

/**
 * A company's headlines, newest fetch first checked and then kept: matching a headline against every
 * company's names is the slow part, so the list held in memory is the checked one. (Keyed by ticker:
 * what depends on the asker, its industry and centrality, is added on each call by toItem.)
 */
export async function liveForCompany(c: CompanyMetrics, about = isAbout): Promise<NewsItem[]> {
  const headlines = await cached(`news:${c.ticker}`, REVALIDATE_S * 1000, async () =>
    // null is a failed fetch, held only a minute (cached); an empty list is a fetch with nothing about the company.
    (await fetchHeadlines(c.name))?.filter((h) => about(h.headline, c) && !isStaleHeadline(h.headline, h.ts, c.ticker)) ?? null,
  );
  return (headlines ?? []).map((h) => toItem(h, c));
}

export type NewsResult = { items: NewsItem[]; live: boolean };

/** Latest headlines for one company; falls back to its curated headlines. */
export async function getCompanyNews(ticker: string, limit = 8): Promise<NewsResult> {
  const c = metricsByTicker().get(ticker);
  const live = c ? dedupe(await liveForCompany(c)).slice(0, limit) : [];
  if (live.length > 0) return { items: live, live: true };
  return { items: newsForTickers([ticker]).slice(0, limit), live: false };
}

/** Latest headlines across a set of tickers (e.g. a watchlist), newest first. */
export async function getNewsForTickers(tickers: string[], limit = 8): Promise<NewsResult> {
  const byTicker = metricsByTicker();
  const companies = tickers.map((t) => byTicker.get(t)).filter((c): c is CompanyMetrics => !!c);
  const live = balanced(dedupe((await mapPool(companies, 6, liveForCompany)).flat()), limit);
  if (live.length > 0) return { items: live, live: true };
  return { items: newsForTickers(tickers).slice(0, limit), live: false };
}

// Which companies stand in for a sector when building a feed: the biggest by market cap
// (their news is what investors follow, and it bounds the number of upstream requests),
// discounted by how central the sector is to them - otherwise a mega-cap lender or steel
// maker with a side exposure fills a sector's feed with news about its own business.
const PER_SECTOR_ALL = 5;
const PER_SECTOR_SINGLE = 12;
const feedWeight = (c: CompanyMetrics) => (c.mcapCr ?? 0) * c.centrality;

// Centrality alone isn't enough: a cement or paint maker is a *high-strength* supplier to real
// estate (centrality 1) and dwarfs most developers by market cap, so the real estate feed came
// out as cement/paints/steel news. The companies that *are* the sector - owners and operators
// (developers, REITs, hospital chains), or anyone in its integrator zone (EV OEMs, shipyards) -
// get most of the slots; suppliers fill the rest by weight.
const CORE_SHARE = 0.75;
const CORE_TYPES = new Set(["owner", "operator"]);
let coreCache: Map<string, Set<string>> | null = null;
function coreTickers(sectorSlug: string): Set<string> {
  if (!coreCache) {
    coreCache = new Map();
    for (const s of listSectors().filter((x) => !x.muted)) {
      const core = new Set<string>();
      for (const z of s.zones)
        for (const link of z.suppliers) {
          const sup = s.suppliers[companyLinkKey(link)];
          if (!sup?.listed) continue;
          const { exposureType, exposureStrength } = companyLinkExposure(link);
          const central = exposureStrength !== "low" && exposureStrength !== "medium";
          if (central && (z.id === s.integratorZoneId || (exposureType && CORE_TYPES.has(exposureType)))) core.add(tickerForSupplier(sup));
        }
      coreCache.set(s.slug, core);
    }
  }
  return coreCache.get(sectorSlug) ?? new Set();
}

/** The companies whose headlines make up a sector's feed (exported for tests). */
export function feedCompanies(sectorSlug: string, companies: CompanyMetrics[], n: number): CompanyMetrics[] {
  const core = coreTickers(sectorSlug);
  const ranked = [...companies].sort((a, b) => feedWeight(b) - feedWeight(a));
  const lead = ranked.filter((c) => core.has(c.ticker)).slice(0, Math.ceil(n * CORE_SHARE));
  const rest = ranked.filter((c) => !lead.includes(c)).slice(0, n - lead.length);
  return [...lead, ...rest];
}

// Followed industries (/watchlist): every followed module's feed companies, shared out so the
// whole feed asks about FOLLOWED_TOTAL companies (one module gets its full PER_SECTOR_SINGLE; many get two
// each, never more than FOLLOWED_MAX in all). A company in two followed modules is asked
// about once, and the watchlist's own stocks are left out: their news is already in the section
// above, so the same story never shows twice on the page.
const FOLLOWED_TOTAL = 24;
const FOLLOWED_MIN_PER_SECTOR = 2;
// Every module followed (two each would be ~45 companies): the hard ceiling on upstream asks.
const FOLLOWED_MAX = 36;

/** The companies whose headlines make up the followed-industries feed (exported for tests). */
export function followedFeedCompanies(slugs: string[], exclude: Iterable<string> = [], metricsFor = sectorCompanyMetrics): CompanyMetrics[] {
  const skip = new Set(exclude);
  const per = Math.max(FOLLOWED_MIN_PER_SECTOR, Math.min(PER_SECTOR_SINGLE, Math.floor(FOLLOWED_TOTAL / Math.max(1, slugs.length))));
  const lists = slugs.map((slug) => feedCompanies(slug, metricsFor(slug).filter((c) => c.centrality >= CORE_CENTRALITY && !skip.has(c.ticker)), per));
  // Round-robin, each module's biggest names first, so a cap still leaves every module its leaders.
  const seen = new Set<string>();
  const out: CompanyMetrics[] = [];
  for (let i = 0; i < per && out.length < FOLLOWED_MAX; i++)
    for (const list of lists) {
      const c = list[i];
      if (!c || seen.has(c.ticker) || out.length >= FOLLOWED_MAX) continue;
      seen.add(c.ticker);
      out.push(c);
    }
  return out;
}

/** Latest headlines across followed industries, newest first, leaving out `exclude`'s tickers. */
export async function getNewsForSectors(slugs: string[], limit = 8, exclude: string[] = []): Promise<NewsResult> {
  const companies = followedFeedCompanies(slugs, exclude);
  if (companies.length === 0) return { items: [], live: false };
  const live = balanced(dedupe((await mapPool(companies, 6, liveForCompany)).flat()), limit);
  if (live.length > 0) return { items: live, live: true };
  // Curated fallback: the followed modules' headlines, tagged with the module they came from.
  const want = new Set(slugs);
  const skip = new Set(exclude);
  const tickers = new Set(companies.map((c) => c.ticker));
  return { items: listNews().filter((n) => tickers.has(n.ticker) && !skip.has(n.ticker) && want.has(n.sectorSlug)).slice(0, limit), live: false };
}

/** Latest headlines for the whole platform, or one sector, newest first. */
export async function getLatestNews({ sectorSlug, limit = 20 }: { sectorSlug?: string; limit?: number } = {}): Promise<NewsResult> {
  // One theme: every company in it (a company shared with other themes counts here too), tagged
  // with this theme. All themes: each company once, under the theme most central to it. Either
  // way side-exposed companies are left out - Hindalco's aluminium news isn't ECMS news.
  const bySector = new Map<string, CompanyMetrics[]>();
  const pool = sectorSlug ? sectorCompanyMetrics(sectorSlug) : listCompanyMetrics();
  for (const c of pool) {
    if (c.centrality < CORE_CENTRALITY) continue;
    bySector.set(c.sectorSlug, [...(bySector.get(c.sectorSlug) ?? []), c]);
  }
  const perSector = sectorSlug ? PER_SECTOR_SINGLE : PER_SECTOR_ALL;
  const companies = [...bySector.entries()].flatMap(([slug, cs]) => feedCompanies(slug, cs, perSector));
  const live = dedupe((await mapPool(companies, 6, liveForCompany)).flat()).sort((a, b) => b.ts - a.ts).slice(0, limit);
  if (live.length >= 3) return { items: live, live: true };
  const curated = listNews().filter((n) => !sectorSlug || n.sectorSlug === sectorSlug);
  return { items: curated.slice(0, limit), live: false };
}

/**
 * The news fetch's own checks for one headline already stored under a company: not noise, a quote page, a
 * list or entertainment, not an old story re-dated by the feed (when `ts` is given), and about the company (isAbout). For headlines stored before a rule was added, so a
 * build or a page can leave them out without fetching again.
 */
export function isCompanyHeadline(headline: string, company: { name: string; ticker: string }, source = "", ts?: number): boolean {
  if (ts !== undefined && isStaleHeadline(headline, ts, company.ticker)) return false;
  if (!isStoryHeadline(headline, source)) return false;
  return isAbout(headline, company);
}

/**
 * A stored headline that is a story at all, whoever it is about: not a tip, a quote or data page, a list of
 * names, entertainment or a sports outlet. For lists that show stored headlines (the Daily's sections), so a
 * page a later rule would drop is left out without fetching again.
 */
export function isStoryHeadline(headline: string, source = ""): boolean {
  return !(NOISE_TITLE.test(headline) || isQuotePage(headline) || isListHeadline(headline) || notBusiness(headline) || notBusinessSource(source));
}
