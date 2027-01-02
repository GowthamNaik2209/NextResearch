// What NextResearch Intel can look up. Each lookup reads the same builders the pages use and answers with
// plain fact lines for the model, plus (where rows help) a table our own code draws. The model never
// writes a table and never sees a figure the site doesn't show; ./check.ts holds its answer to these lines.
import { readBasketReturnsCached } from "../baskets/basket-returns";
import { basketStock } from "../baskets/industry";
import { moverReturnsFromFigures } from "../baskets/movers";
import { PERIODS, PERIOD_SRC, isPeriod, periodFigures, type Period } from "../baskets/periods";
import { backtestBasket, pricesPending, type BasketBacktest } from "../baskets/run";
import type { BasketFigures } from "../baskets/stats";
import { heldStrategy } from "../baskets/strategy";
import { flowsOfStocks, getFlowsData } from "../flows/query";
import { NA, croreShort, fmtDay, fmtMonth, signedCroreShort, signedPct } from "../format";
import { getFilingsForTickers, getLatestFilings } from "../live/filings";
import { getCompanyNews, getLatestNews, getNewsForTickers, mapPool } from "../live/news";
import { formatNewsDate } from "../live/news-date";
import { changePct } from "../math";
import { basketSymbolChart } from "../prices/store";
import { istIsoDate } from "../ist";
import { fmtPrice } from "../../components/stock/merge";
import { buildProTable } from "../protables/build";
import { PRO_METRIC_BY_ID, PRO_METRICS, type ProMetric } from "../protables/catalogue";
import { proTableCompanies } from "../protables/companies";
import { formatCell } from "../protables/format";
import { addPageRanks, layerRows, type ProRow } from "../protables/state";
import { findSupplierByTicker, getSector, listSectors } from "../sector-content";
import { BENCHMARKS } from "../sector-content/benchmarks";
import { companySlug, getCompanyPage, primaryIndustry } from "../sector-content/companies";
import { dataAsOf } from "../sector-content/insights";
import { scenarioCompanies, scenarioZoneImpacts } from "../sector-content/scenario-logic";
import { listScenarios } from "../sector-content/scenarios";
import { companyLinkKey } from "../sector-content/core";
import { buildContext } from "./contexts";
import { guideTopic } from "./guide";
import { couldBe, hrefForKey, resolveKey, resolveSector } from "./find";
import { ORDINARY, otherNames } from "./names";
import { MAX_TABLE_ROWS, type AskLink, type AskTable, type Own, type OwnBasket, type Saved } from "./types";

export type Lookup = {
  /** What the model reads, one figure-bearing statement a line. */
  facts: string[];
  /** Companies the lines are about, as the lines name them. */
  names: string[];
  /** The reader's baskets the lines are about, by name. */
  baskets?: string[];
  table: AskTable | null;
  links: AskLink[];
  /** The lookup found nothing it can answer with; `facts` says why. */
  empty?: boolean;
};

const NOTHING = (why: string): Lookup => ({ facts: [why], names: [], table: null, links: [], empty: true });
const MAX_ROWS = 15;
const MAX_COLUMNS = 6;
/** A lookup slower than this answers from the figures already in memory, or not at all. */
const SLOW_MS = 9_000;
/** The same for a watchlist spread over many industries. */
const HOMES_MS = 18_000;

async function within<T>(p: Promise<T>, ms = SLOW_MS): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([p, new Promise<null>((r) => (timer = setTimeout(() => r(null), ms)))]);
  } finally {
    clearTimeout(timer);
  }
}

const sectorLink = (slug: string): AskLink => ({ title: getSector(slug)?.name ?? slug, href: `/sector/${slug}` });
const companyLink = (ticker: string, name: string): AskLink => ({ title: name, href: `/company/${companySlug(ticker)}` });

// ------------------------------------------------------------------ the reader's own stocks

const WATCHLIST: AskLink = { title: "Your watchlist", href: "/watchlist" };
const BASKETS: AskLink = { title: "Your baskets", href: "/baskets" };
/** "watchlist", "my watch list", "my saved stocks": the reader's own stocks as the place to look. */
export const isWatchlist = (where: string) => /^\s*(?:(?:my|your|the|reader['’]?s?|saved)\s+)*(?:watch[-\s]?lists?(?:\s+(?:stocks|companies))?|(?<=\b(?:my|your|saved)\s+)(?:stocks|companies))\s*$/i.test(where);
const unquoted = (s: string) => s.trim().replace(/^["'“‘]+|["'”’]+$/g, "").trim();
/** What a place calls a basket of the reader's ("basket: Power bets", "my Power bets basket", "the reader's basket "G1""), or null for any other place. */
export function basketNamed(where: string): string | null {
  const m = /^\s*(?:(?:my|your|the reader['’]?s)\s+)?baskets?\s*:\s*(.*)$/i.exec(where) ?? /^\s*the reader['’]?s\s+(?:own\s+)?baskets?\s+(.+)$/i.exec(where);
  if (m) return unquoted(m[1]);
  return /^\s*(?:my|your|the reader['’]?s)\s+(?:.*\s)?baskets?\s*$/i.test(where) ? unquoted(where) : null;
}

/** The reader's stocks in one place, and how the facts call them. */
type Mine = { stocks: Saved[]; place: string; title: string; /** "saved stocks" on the watchlist. */ kind: "saved " | ""; link: AskLink };

/**
 * What to tell the model when it looked in the watchlist and the reader has a basket named after it: "my watchlist
 * basket" (the name the site itself gives a basket made from the watchlist) is that basket, not the watchlist.
 */
const POINTER_MS = 1_500;
export async function alsoABasket(where: string, own?: Own): Promise<string | null> {
  if (!own || !isWatchlist(where)) return null;
  const named = ((await within(own.baskets(), POINTER_MS)) ?? []).filter((b) => /\bwatch[-\s]?lists?\b/i.test(b.name));
  return named.length ? `These are the saved stocks on the watchlist. The reader also has ${named.length === 1 ? "a basket" : "baskets"} called ${named.slice(0, 5).map(called).join(", ")}: if the question says basket, this is the wrong list, so look again with "basket: ${plain(named[0])}" as the place.` : null;
}

/** The saved stocks or one basket's, or why there are none to look at: never the whole market in their place. Null: `where` is no list of the reader's. */
async function ownStocks(where: string, own?: Own): Promise<Mine | Lookup | null> {
  if (isWatchlist(where)) {
    const list = own ? await within(own.watchlist()) : null;
    if (!list) return { ...NOTHING("The reader's watchlist could not be read just now."), links: [WATCHLIST] };
    if (!list.length) return { ...NOTHING("The reader's watchlist is empty. The heart beside any company saves it there."), links: [WATCHLIST] };
    return { stocks: list, place: "the reader's watchlist", title: "Your watchlist", kind: "saved ", link: WATCHLIST };
  }
  const name = basketNamed(where);
  // "Power bets" with nothing to say it is a basket: the reader's, unless a covered place or company is called just that.
  const b = name != null ? await ownBasket(name, own) : /^\s*all\s*$/i.test(where) || isPlace(where) ? null : fullyNamed((own && (await within(own.baskets()))) || [], where)[0];
  if (!b) return null;
  if ("facts" in b) return b;
  if (!b.items.length) return { ...NOTHING(`The reader's basket ${called(b)} has no stocks in it.`), links: [basketLink(b)] };
  return { stocks: b.items.map((i) => ({ ticker: i.ticker, name: getCompanyPage(companySlug(i.ticker))?.name ?? i.ticker })), place: `the reader's basket ${called(b)}`, title: asBasket(b), kind: "", link: basketLink(b) };
}

/** A name someone typed, on one line and without the marks our own lines use. */
const plain = (b: OwnBasket) => b.name.replace(/[<>|"\s]+/g, " ").trim();
const called = (b: OwnBasket) => `"${plain(b)}"`;
/** "Power bets basket", and "My watchlist basket" as it is. */
const asBasket = (b: OwnBasket) => (/\bbasket$/i.test(plain(b)) ? plain(b) : `${plain(b)} basket`);
const basketLink = (b: OwnBasket): AskLink => ({ title: asBasket(b), href: `/baskets/${b.id}` });

async function ownBaskets(own?: Own): Promise<OwnBasket[] | Lookup> {
  const list = own ? await within(own.baskets()) : null;
  if (!list) return { ...NOTHING("The reader's baskets could not be read just now."), links: [BASKETS] };
  if (!list.length) return { ...NOTHING("The reader has no baskets of their own yet. Create basket on the Baskets page makes one."), links: [BASKETS] };
  return list;
}

/** A covered industry, policy, index or company by its full name, slug, key or ticker. */
function isPlace(where: string): boolean {
  const w = where.trim().toLowerCase();
  const key = resolveKey(where);
  const p = key?.startsWith("company:") ? getCompanyPage(key.slice(8)) : null;
  return w === key || listSectors().some((s) => s.slug === w || s.name.toLowerCase() === w) || (!!p && [p.name, p.ticker, ...otherNames(p.ticker, p.name)].some((n) => n.toLowerCase() === w));
}
const spaced = (s: string) => s.toLowerCase().replace(/[<>|"\s]+/g, " ").trim();
/** The baskets called exactly this, with or without the word basket after it. */
const fullyNamed = (list: OwnBasket[], said: string): OwnBasket[] => {
  const w = spaced(said);
  const exact = list.filter((b) => spaced(b.name) === w);
  return exact.length ? exact : list.filter((b) => `${spaced(b.name)} basket` === w);
};

/** The one basket a name means, or which ones there are. With one basket, no name is needed. */
async function ownBasket(name: string, own?: Own): Promise<OwnBasket | Lookup> {
  const list = await ownBaskets(own);
  if (!Array.isArray(list)) return list;
  const words = (s: string) => s.toLowerCase().replace(/^\s*(?:my|your|the reader['’]?s)\b|\bbaskets?\b/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const said = name.trim();
  const want = words(said);
  // The name in full first ("My basket 1"), then without its "my ... basket", then as part of a name.
  const tiers = [
    () => fullyNamed(list, said),
    () => fullyNamed(list, said.replace(/^(?:my|your|the reader['’]?s)\s+/i, "")),
    () => (want ? list.filter((b) => words(b.name) === want) : []),
    () => (want ? list.filter((b) => ` ${words(b.name)} `.includes(` ${want} `)) : []),
  ];
  const fits = tiers.reduce<OwnBasket[]>((got, tier) => (got.length ? got : tier()), []);
  if (!fits.length && !want && list.length === 1) return list[0];
  if (fits.length === 1) return fits[0];
  const names = (fits.length ? fits : list).slice(0, 12).map(called).join(", ");
  return { ...NOTHING(!want && !fits.length ? `The reader has ${list.length} baskets: ${names}. Ask for the one meant.` : fits.length ? `${fits.length} of the reader's baskets fit "${name.slice(0, 60)}": ${names}.` : `The reader has no basket called "${name.slice(0, 60)}". Their baskets: ${names}.`), links: [BASKETS] };
}

// ------------------------------------------------------------------ one page

/** Everything the site's own text says about one page: an industry, company, IPO or how-it-works topic. */
export function openPage(what: string): Lookup {
  const key = resolveKey(what);
  const fits = couldBe(what);
  if (!key) return NOTHING(`No covered company, industry or IPO matched "${what.slice(0, 80)}". ${fits.length ? `It could be ${fits.map((f) => f.name).join(", ")}: open the one meant.` : "Try its full name or ticker."}`);
  if (key.startsWith("guide:")) {
    const t = guideTopic(key.slice(6))!;
    return { facts: [`${t.title}:`, ...t.facts], names: [], table: null, links: [{ title: t.title, href: t.href }] };
  }
  const c = buildContext(key);
  if (!c) return NOTHING(`No page matches "${what.slice(0, 80)}".`);
  // A company's or an IPO's lines each say whose they are, so its figures can't pass for another's.
  const whose = /^(?:company|ipo):/.test(key) ? c.title.replace(/ IPO$/, "") : null;
  const lines = [...new Set(c.questions.flatMap((q) => q.facts))].map((l) => (whose && !l.startsWith(whose) ? `${whose}: ${l}` : l));
  const facts = [`${c.title}${c.asOf ? `, figures as of ${c.asOf}` : ""}.`, ...lines];
  const names = new Set<string>();
  if (key.startsWith("sector:")) sectorFacts(key.slice(7), facts, names);
  if (whose) names.add(whose);
  const others = fits.filter((f) => f.key !== key).map((f) => f.name);
  if (others.length) facts.push(`"${what.slice(0, 80)}" also fits ${others.join(", ")}: say which company this is, and cover the other when the question could mean either.`);
  return { facts, names: [...names], table: null, links: [{ title: c.title, href: hrefForKey(key) }] };
}

/** An industry's layers with their companies, and its what-ifs. */
function sectorFacts(slug: string, facts: string[], names: Set<string>) {
  const s = getSector(slug);
  if (!s) return;
  for (const z of s.zones) {
    const listed = [...new Set(z.suppliers.map((l) => s.suppliers[companyLinkKey(l)]).filter((x) => x?.listed).map((x) => x.name))];
    listed.forEach((n) => names.add(n));
    // An index's groups hold hundreds of names; its rankings come from rank_companies.
    const shown = listed.slice(0, 12);
    facts.push(`${s.category === "index" ? "Industry group" : "Layer"} "${z.label}"${shown.length ? `: ${shown.join(", ")}${listed.length > shown.length ? ` and ${listed.length - shown.length} more` : ""}` : ": no listed covered company"}.`);
  }
  for (const sc of listScenarios(slug)) {
    const zones = scenarioZoneImpacts(s, sc).slice(0, 3).map((z) => `${z.label} (${z.effect})`);
    const cs = scenarioCompanies(s, sc).slice(0, 5);
    cs.forEach((c) => names.add(c.name));
    facts.push(`What-if "${sc.title}": ${sc.story} Layers touched most: ${zones.join(", ")}. Companies touched most: ${cs.map((c) => `${c.name} (${c.effect})`).join(", ")}.`);
  }
}

// ------------------------------------------------------------------ company tables

export type Filter = { metric: string; op: "above" | "below"; value: number };
export type RankInput = { where: string; sort_by: string; order: "highest" | "lowest"; columns: string[]; filters: Filter[]; layer: string; limit: number };

type Row = ProRow & { missing?: string };
type Rows = { rows: Row[]; asOf: string; partial: boolean };

/** One industry's rows, with everything its Pro table has when that is ready in time. */
async function industryRows(slug: string): Promise<Rows | null> {
  const full = await within(buildProTable(slug).catch(() => null));
  if (full) {
    // Volatility and beta arrive for every company at once: none at all means not loaded, whatever the blank says.
    const risk = full.rows.some((r) => typeof r.values.vol === "number");
    return { rows: risk ? full.rows : unread(full.rows, "still loading"), asOf: full.asOf.prices ?? full.asOf.figures, partial: full.partial || !risk };
  }
  const rows = proTableCompanies(slug);
  return rows ? { rows: unread(rows, "still loading"), asOf: dataAsOf(), partial: true } : null;
}

/** The company table alone can't tell "too new" from "prices not read here", so it must not claim the first. */
const unread = (rows: Row[], reason: string): Row[] =>
  rows.map((r) => ({ ...r, why: Object.fromEntries(Object.entries(r.why).map(([id, w]) => [id, /price history/i.test(w) ? reason : w])) }));

const ONE_INDUSTRY = "worked out one industry at a time";
/** Every covered company once, with the figures the company table itself carries. */
function allRows(): Rows {
  const by = new Map<string, Row>();
  // Industries first, then policies, then indices, so a company keeps its industry's layer.
  const rank = { sector: 0, policy: 1, index: 2 } as const;
  const live = listSectors().filter((s) => !s.muted).sort((a, b) => rank[a.category ?? "sector"] - rank[b.category ?? "sector"]);
  for (const s of live) for (const r of proTableCompanies(s.slug) ?? []) if (!by.has(r.ticker)) by.set(r.ticker, r);
  return { rows: unread([...by.values()], ONE_INDUSTRY), asOf: dataAsOf(), partial: false };
}

const STAKES = new Set(["fii", "dii", "dFii", "dDii"]);
/** The given stocks' rows with institutions' latest holdings and their change over the quarter, as the watchlist card has them. */
async function withStakes(rows: Row[], stocks: { ticker: string; name: string }[]): Promise<Row[]> {
  const got = await within(flowsOfStocks(stocks, "3M"));
  const by = new Map((got && !got.failed.includes("stakes") ? got.rows : []).map((r) => [r.ticker, r]));
  return rows.map((r) => {
    const f = by.get(r.ticker);
    if (!f) return r;
    const held = { fii: f.latest?.fii ?? null, dii: f.latest?.dii ?? null, dFii: f.stake?.dFii ?? null, dDii: f.stake?.dDii ?? null };
    const why = Object.fromEntries(Object.entries(held).flatMap(([id, v]) => (v == null ? [[id, f.latest ? "no change to show over the quarter" : "no shareholding filing on record"]] : [])));
    return { ...r, values: { ...r.values, ...held }, why: { ...r.why, ...why } };
  });
}

/** A table not finished in time still gets its holdings: they are a quick read of their own. */
async function stakesIfBlank(t: Rows, want: string[]): Promise<Rows> {
  const ids = want.filter((id) => STAKES.has(id));
  return t.partial && ids.length && !t.rows.some((r) => ids.some((id) => typeof r.values[id] === "number")) ? { ...t, rows: await withStakes(t.rows, t.rows) } : t;
}

/** The saved stocks' rows from the table of each one's own industry, for figures worked out one industry at a time. */
async function homeRows(stocks: Saved[]): Promise<Rows> {
  const homes = [...new Set(stocks.flatMap((s) => { const p = getCompanyPage(companySlug(s.ticker)); return p ? [primaryIndustry(p).sectorSlug] : []; }))];
  // Four at a time: a long watchlist must not read a dozen industries' prices at once.
  const got = (await mapPool(homes, 4, industryRows, HOMES_MS)).filter((t): t is Rows => !!t);
  const by = new Map(got.flatMap((t) => t.rows.map((r) => [r.ticker, r] as const)));
  const all = new Map(allRows().rows.map((r) => [r.ticker, r]));
  const late = stocks.filter((s) => !by.has(s.ticker) && all.has(s.ticker));
  for (const r of unread(late.map((s) => all.get(s.ticker)!), "still loading")) by.set(r.ticker, { ...r, why: {} });
  return { rows: [...by.values()], asOf: got[0]?.asOf ?? dataAsOf(), partial: late.length > 0 || got.some((t) => t.partial) };
}

// Words that mean less than the industry they open: Banks & NBFCs also holds lenders that are no bank.
const NARROWER: Record<string, RegExp> = { banks: /^banks?$/i, hotels: /^hotels?$/i };
/** The covered companies a word like "bank", "IT" or "data center" picks out: an industry's or policy's own, or those in the layers so called. */
function partOfMarket(word: string): { has: (ticker: string) => boolean; what: string } {
  const w = word.trim().slice(0, 60);
  // Whole words: "ev" is not in "developer", nor "bank" in "bank-promoted life insurers".
  const re = new RegExp(`(?<![\\w-])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/s$/i, "")}(?:s|es)?(?![\\w-])`, "i");
  const slug = resolveSector(w) ?? resolveSector(`${w} stocks`);
  const placed = (t: string) => (getCompanyPage(companySlug(t))?.appearances ?? []).filter((a) => !a.side);
  const inLayer = (within?: string) => (t: string) => placed(t).some((a) => (!within || a.sectorSlug === within) && re.test(a.zoneLabel));
  const name = slug && getSector(slug)!.name;
  const own = !!name && (!/\s/.test(w) || name.toLowerCase().startsWith(w.toLowerCase()));
  const narrow = !!slug && !!NARROWER[slug]?.test(w);
  const called = listSectors().some((s) => !s.muted && s.zones.some((z) => re.test(z.label)));
  if (slug && !narrow && (own || !called)) return { has: (t) => placed(t).some((a) => a.sectorSlug === slug), what: `mapped in ${name}` };
  return { has: inLayer(narrow ? slug! : undefined), what: `in a layer called "${w}"${narrow ? ` of ${name}` : ""}` };
}

/** An industry's layers a word names. One several layers share takes them all: "bank" is the large, public-sector, private and small finance banks. */
function layersCalled(slug: string, word: string) {
  const want = word.trim().toLowerCase();
  const zones = getSector(slug)!.zones;
  const one = zones.find((x) => x.id === want || x.label.toLowerCase() === want);
  return one ? [one] : zones.filter((x) => x.label.toLowerCase().includes(want.replace(/s$/, "")));
}
const noLayer = (slug: string, word: string) => NOTHING(`${getSector(slug)!.name} has no layer called "${word.slice(0, 60)}". Its layers: ${getSector(slug)!.zones.map((x) => x.label).join(", ")}.`);

const metricsFor = (ids: string[]): ProMetric[] => [...new Set(ids)].map((id) => PRO_METRIC_BY_ID.get(id)).filter((m): m is ProMetric => !!m).slice(0, MAX_COLUMNS);
/** A figure as an answer shows it: a change measured in percentage points says points, never "%". */
const shownAs = (m: ProMetric, v: ProRow["values"][string]) => formatCell(m.format === "signedPct" && /percentage points/i.test(m.note) ? { ...m, format: "signedPts" } : m, v).text;
const cell = (m: ProMetric, r: ProRow) => shownAs(m, r.values[m.id] ?? null);
const asDay = (iso: string) => (/^\d{4}-\d\d-\d\d/.test(iso) ? fmtDay(iso) : iso);

/** A shown figure is blank only because the table was not finished. */
const waiting = (rows: ProRow[], cols: ProMetric[]) => rows.some((r) => cols.some((m) => cell(m, r) === NA && (!r.why[m.id] || /loading/i.test(r.why[m.id]))));

/** "HBL Engineering (Backup power) | ROCE 59.3% | P/E 34.5x": its layer in the industry, with why a figure is blank and any one-off note. */
function rowLine(r: ProRow, cols: ProMetric[], filed?: string): string {
  const parts = cols.map((m) => {
    const t = cell(m, r);
    if (t === NA) return `${m.label}: none (${r.why[m.id] ?? "still loading"})`;
    return `${m.label} ${t}${r.flag?.[m.id] ? ` (one-off: ${r.flag[m.id]})` : ""}`;
  });
  return [r.layer ? `${r.name} (${r.layer})` : r.name, ...parts, ...(filed ? [`holdings filed for: ${filed}`] : [])].join(" | ");
}

// Who holds a company comes from its quarterly filing, not from the day of the prices beside it.
const FILED = "Holdings are from each company's latest quarterly shareholding filing.";
const isHolding = (m: ProMetric) => m.group === "own";
/** The day a list of figures is as of, in words. */
const datedAs = (cols: ProMetric[], asOf: string) => [...(cols.every(isHolding) ? [] : [`Figures as of ${asDay(asOf)}.`]), ...(cols.some(isHolding) ? [FILED] : [])].join(" ");

/** The quarter each company's shown holdings were filed for, in words; without those that can't be told. */
async function filedFor(rows: ProRow[], cols: ProMetric[]): Promise<Map<string, string>> {
  if (!cols.some(isHolding)) return new Map();
  const got = await within(flowsOfStocks(rows, "3M"), FILED_MS);
  const by = new Map(rows.map((r) => [r.ticker, r]));
  // The table and this read keep their own copies: a quarter is given only where both hold the same filing.
  const agrees = (a: unknown, b: number | null) => typeof a !== "number" || (b != null && Math.abs(a - b) < 0.05);
  return new Map((got?.rows ?? []).flatMap((r) => { const v = by.get(r.ticker)?.values; return r.latest && v && agrees(v.fii, r.latest.fii) && agrees(v.dii, r.latest.dii) ? [[r.ticker, filedIn(r.latest.quarter)] as const] : []; }));
}
const FILED_MS = 3_000;

function drawTable(title: string, rows: ProRow[], cols: ProMetric[], asOf: string, note: string | null, filed: Map<string, string>): AskTable {
  const quarters = new Set(rows.map((r) => filed.get(r.ticker)));
  const [quarter] = quarters;
  return {
    title,
    columns: ["Company", ...cols.map((m) => m.label)],
    rows: rows.map((r) => ({ name: r.name, href: getCompanyPage(companySlug(r.ticker)) ? `/company/${companySlug(r.ticker)}` : null, cells: cols.map((m) => cell(m, r)) })),
    asOf: cols.every(isHolding) ? null : asDay(asOf),
    note: [cols.some(isHolding) ? (quarters.size === 1 && quarter ? `Holdings: ${quarter}.` : FILED) : "", note].filter(Boolean).join(" ") || null,
  };
}

const STILL_LOADING = "Some price readings are still loading; ask again in a minute for the full table.";

// Figures a one-off year or a changed financial year distorts. As on the site's screens, a company with such a
// year is left out of any ranking or filter on them; it still shows, with the note, when asked for by name.
const FROM_EARNINGS = new Set(["pe", "earningsYield", "peg3", "payout"]);
const FROM_PROFIT = new Set([...FROM_EARNINGS, "roce", "roe", "revGrowth", "profitGrowth", "revGrowth3", "profitGrowth3", "revGrowth4", "profitGrowth4", "growthYears", "growthAccel", "netMargin", "marginChange", "margin3", "profitYears"]);
/** A trailing profit this many times the last full year's is a one-off or a rebound from near zero, not a low P/E. */
const PROFIT_JUMP = 3;
const DISTORTED = "a one-off, a changed financial year or a sudden jump in profit distorts the figure";
function distorted(r: ProRow, ids: string[]): boolean {
  if (ids.some((id) => FROM_PROFIT.has(id)) && (Object.keys(r.flag ?? {}).length > 0 || /year with a note/.test(r.why.peg3 ?? ""))) return true;
  const { pe, mcap, netProfit } = r.values;
  return ids.some((id) => FROM_EARNINGS.has(id)) && typeof pe === "number" && typeof mcap === "number" && typeof netProfit === "number" && netProfit > 0 && mcap / netProfit / pe > PROFIT_JUMP;
}

// Stored as minus figures, asked for as sizes: "the largest fall" is the deepest one, not the one nearest zero.
const FALLS = new Set(["fromHigh52", "maxFall1y", "maxFall3y"]);

/** The top (or bottom) covered companies of one industry, or of all of them, on one figure. */
export async function rankCompanies(i: RankInput, own?: Own): Promise<Lookup> {
  const sort = PRO_METRIC_BY_ID.get(i.sort_by);
  if (!sort || sort.format === "text" || sort.format === "yesNo") return NOTHING(`"${i.sort_by}" is not a figure companies can be ranked by.`);
  const mine = await ownStocks(i.where, own);
  if (mine && "facts" in mine) return mine;
  // The reader's own stocks span industries, so they are read from the same all-company rows as "all".
  const everywhere = !!mine || i.where.trim().toLowerCase() === "all";
  const slug = everywhere ? null : resolveSector(i.where);
  if (!everywhere && !slug) return NOTHING(`"${i.where.slice(0, 80)}" is not a covered industry, policy or index.`);
  let got = slug ? await industryRows(slug) : allRows();
  if (mine && got) {
    const want = [sort.id, ...i.columns, ...i.filters.map((f) => f.metric)];
    const stakes = want.some((id) => STAKES.has(id));
    const any = got.rows;
    if (metricsFor(want).some((m) => !STAKES.has(m.id) && !any.some((r) => typeof r.values[m.id] === "number"))) got = await homeRows(mine.stocks);
    if (stakes) got = { ...got, rows: await withStakes(got.rows, mine.stocks) };
  } else if (slug && got) got = await stakesIfBlank(got, [sort.id, ...i.columns, ...i.filters.map((f) => f.metric)]);
  if (!got) return NOTHING("Those companies could not be read just now.");
  const place = slug ? getSector(slug)!.name : mine ? mine.place : "all covered companies";

  let rows = got.rows;
  const facts: string[] = [];
  if (mine) {
    const by = new Map(rows.map((r) => [r.ticker, r]));
    rows = mine.stocks.flatMap((s) => by.get(s.ticker) ?? []);
    const gone = mine.stocks.filter((s) => !by.has(s.ticker));
    if (gone.length) facts.push(`In ${place} but without figures here: ${gone.map((s) => s.name).join(", ")}.`);
    // Each under its place in its own industry, whichever table the figures came from.
    rows = rows.map((r) => { const p = getCompanyPage(companySlug(r.ticker)); return p ? { ...r, layer: primaryIndustry(p).zoneLabel } : r; });
    if (i.layer.trim()) {
      const part = partOfMarket(i.layer);
      rows = rows.filter((r) => part.has(r.ticker));
      if (!rows.length) return { ...NOTHING(`No stock in ${place} is ${part.what}.`), links: [mine.link] };
      facts.push(`Only the ${mine.kind}stocks ${part.what}.`);
    }
  }
  let layer: string | null = null;
  if (slug && i.layer.trim()) {
    const want = i.layer.trim().toLowerCase();
    const some = layersCalled(slug, i.layer);
    if (!some.length) return noLayer(slug, i.layer);
    const by = new Map<string, Row>();
    for (const z of some) for (const r of layerRows(rows, z.id).rows) if (!by.has(r.ticker)) by.set(r.ticker, { ...r, layer: z.label });
    rows = [...by.values()];
    // Share of revenue and size rank are worked out among the rows shown.
    addPageRanks(rows);
    layer = some.length === 1 ? some[0].label : `${want} layers`;
    if (some.length > 1) facts.push(`The ${layer}: ${some.map((z) => z.label).join(", ")}.`);
  }
  const from = rows.length;
  for (const f of i.filters.slice(0, 5)) {
    const m = PRO_METRIC_BY_ID.get(f.metric);
    if (!m || m.format === "text" || m.format === "yesNo") return NOTHING(`"${f.metric}" is not a figure companies can be filtered by.`);
    rows = rows.filter((r) => {
      const raw = r.values[m.id];
      if (typeof raw !== "number") return false;
      const v = FALLS.has(m.id) && f.value >= 0 ? Math.abs(raw) : raw;
      return f.op === "above" ? v > f.value : v < f.value;
    });
    facts.push(`Kept only companies with ${m.label} ${f.op} ${shownAs(m, f.value)}.`);
  }
  const fall = FALLS.has(sort.id);
  const size = (r: ProRow) => (fall ? Math.abs(r.values[sort.id] as number) : (r.values[sort.id] as number));
  const by = [sort.id, ...i.filters.map((f) => f.metric)];
  const oneOff = rows.filter((r) => distorted(r, by));
  const blank = rows.filter((r) => typeof r.values[sort.id] !== "number" && !oneOff.includes(r));
  const ranked = rows
    .filter((r) => typeof r.values[sort.id] === "number" && !oneOff.includes(r))
    .sort((a, b) => (size(b) - size(a)) * (i.order === "lowest" ? -1 : 1) || a.name.localeCompare(b.name));
  if (!ranked.length && everywhere && !mine && !oneOff.length && !got.rows.some((r) => typeof r.values[sort.id] === "number")) return NOTHING(`${sort.label} is ${ONE_INDUSTRY}: rank it inside one industry.`);
  if (!ranked.length && got.partial && waiting(got.rows, metricsFor([sort.id, ...i.filters.map((f) => f.metric)]))) return NOTHING(`${sort.label} for ${place} is still loading. Ask again in a minute.`);
  const leftOut = [
    ...(oneOff.length ? [`Left out because ${DISTORTED}: ${oneOff.slice(0, 5).map((r) => r.name).join(", ")}${oneOff.length > 5 ? ` and ${oneOff.length - 5} more` : ""}.`] : []),
    ...(blank.length ? [`Left out with no ${sort.label} figure: ${blank.length}${blank.length <= 5 ? ` (${blank.map((r) => `${r.name}: ${r.why[sort.id] ?? "not available"}`).join("; ")})` : ""}.`] : []),
  ];
  if (!ranked.length) {
    const why = rows.length ? "can be ranked on " + sort.label : from ? "has figures that pass those filters" : "has figures here";
    return { ...NOTHING([`No company in ${layer ? `the ${layer} layer of ` : ""}${place} ${why}.`, ...(mine ? facts : []), ...leftOut].join(" ")), links: mine ? [mine.link] : [] };
  }
  const shown = ranked.slice(0, Math.min(MAX_ROWS, Math.max(1, Math.round(i.limit) || 5)));
  const cols = metricsFor([sort.id, ...i.columns]);
  const filed = await filedFor(shown, cols);

  const title = `${layer ? `${layer}, ` : ""}${slug ? place : mine ? mine.title : "All covered companies"}: ${fall ? (i.order === "lowest" ? "smallest" : "deepest") : i.order} ${sort.label}`;
  facts.unshift(`${title}. ${from} listed covered companies looked at, ${ranked.length} ranked, ${shown.length} shown. ${datedAs(cols, got.asOf)}`);
  shown.forEach((r, n) => facts.push(`${n + 1}. ${rowLine(r, cols, filed.get(r.ticker))}`));
  facts.push(...leftOut);
  for (const m of cols) facts.push(`${m.label}: ${m.note}`);
  const partial = got.partial && waiting(shown, cols);
  if (partial) facts.push(STILL_LOADING);
  return {
    facts,
    names: [...shown, ...oneOff.slice(0, 5), ...(blank.length <= 5 ? blank : [])].map((r) => r.name),
    table: drawTable(title, shown, cols, got.asOf, oneOff.length ? `${oneOff.length} left out: ${DISTORTED}.` : partial ? STILL_LOADING : null, filed),
    links: slug ? [sectorLink(slug)] : mine ? [mine.link] : shown.slice(0, 2).map((r) => companyLink(r.ticker, r.name)),
  };
}

export type CompareInput = { companies: string[]; columns: string[] };

/** Two to six named companies side by side, each from its own industry's table. */
export async function compareCompanies(i: CompareInput): Promise<Lookup> {
  const missing: string[] = [];
  const unreadable: string[] = [];
  const notes: string[] = [];
  const pages = new Map<string, NonNullable<ReturnType<typeof getCompanyPage>>>();
  for (const c of i.companies.slice(0, 6)) {
    const key = resolveKey(c);
    const page = key?.startsWith("company:") ? getCompanyPage(key.slice(8)) : null;
    if (page) {
      pages.set(page.ticker, page);
      const others = couldBe(c).filter((f) => f.key !== key).map((f) => f.name);
      if (others.length) notes.push(`"${c.slice(0, 60)}" also fits ${others.join(", ")}; the row is ${page.name}.`);
    } else missing.push(c.slice(0, 60));
  }
  if (!pages.size) return NOTHING(`No covered company matched ${missing.map((x) => `"${x}"`).join(", ")}. Try the full name or ticker.`);
  const cols = metricsFor(i.columns.length ? i.columns : ["mcap", "pe", "roce", "revGrowth", "netMargin", "ret1y"]);
  const homes = [...new Set([...pages.values()].map((p) => primaryIndustry(p).sectorSlug))];
  const tables = new Map(await Promise.all(homes.map(async (s) => { const t = await industryRows(s); return [s, t && (await stakesIfBlank(t, cols.map((m) => m.id)))] as const; })));
  const rows: ProRow[] = [];
  let asOf = dataAsOf();
  let partial = false;
  for (const p of pages.values()) {
    const t = tables.get(primaryIndustry(p).sectorSlug);
    const r = t?.rows.find((x) => x.ticker === p.ticker);
    if (!t || !r) {
      unreadable.push(p.name);
      continue;
    }
    rows.push(r);
    asOf = t.asOf;
    partial ||= t.partial;
  }
  if (!rows.length) return NOTHING("Those companies could not be read just now.");
  const filed = await filedFor(rows, cols);
  const facts = [`${rows.length} covered companies side by side. ${datedAs(cols, asOf)}`, ...rows.map((r) => rowLine(r, cols, filed.get(r.ticker))), ...notes];
  if (missing.length) facts.push(`No covered company matched ${missing.map((x) => `"${x}"`).join(", ")}: try the full name or ticker.`);
  if (unreadable.length) facts.push(`Could not be read just now: ${unreadable.join(", ")}.`);
  for (const m of cols) facts.push(`${m.label}: ${m.note}`);
  partial &&= waiting(rows, cols);
  if (partial) facts.push(STILL_LOADING);
  return {
    facts,
    names: rows.map((r) => r.name),
    table: drawTable(rows.map((r) => r.name).join(" vs "), rows, cols, asOf, partial ? STILL_LOADING : null, filed),
    links: rows.slice(0, 3).map((r) => companyLink(r.ticker, r.name)),
  };
}

// ------------------------------------------------------------------ industries, news, flows

/** Every industry and policy basket's return over a period, best first, beside the Nifty 50's. */
export async function industryReturns(period: string): Promise<Lookup> {
  if (!isPeriod(period)) return NOTHING(`The period must be one of ${PERIODS.join(", ")}.`);
  const all = (await within(readBasketReturnsCached()))?.[period];
  if (!all || !Object.keys(all).length) return NOTHING("Industry returns could not be read just now.");
  const live = listSectors().filter((s) => !s.muted && s.category !== "index" && all[s.slug]);
  const rows = live.map((s) => ({ s, f: all[s.slug] })).sort((a, b) => b.f.ret - a.f.ret);
  if (!rows.length) return NOTHING("Industry returns could not be read just now.");
  const vs = (v: number | null) => (v == null ? NA : signedPct(v).replace(/%$/, " pts"));
  const asOf = asDay(dataAsOf());
  return {
    facts: [
      `Returns over ${period} of every covered industry and policy: its listed companies at equal weight, best first. Total over the whole period, not per year. Prices as of ${asOf}.`,
      ...rows.map(({ s, f }, n) => `${n + 1}. ${s.name} (${s.category === "policy" ? "policy" : "industry"}): return ${signedPct(f.ret)}, against the Nifty 50 ${vs(f.vs)}, largest fall on the way ${signedPct(f.maxDd)}`),
    ],
    names: [],
    table: {
      title: `Industries and policies, ${period} return`,
      columns: ["Industry", "Return", "vs Nifty 50"],
      rows: rows.slice(0, MAX_ROWS).map(({ s, f }) => ({ name: s.name, href: `/sector/${s.slug}`, cells: [signedPct(f.ret), vs(f.vs)] })),
      asOf,
      note: rows.length > MAX_ROWS ? `The top ${MAX_ROWS} of ${rows.length}.` : null,
    },
    links: [{ title: "Baskets", href: "/baskets" }, ...rows.slice(0, 2).map(({ s }) => sectorLink(s.slug))],
  };
}

/** A covered company's name as the site writes it (NSE and the news use their own). */
const ourName = (ticker: string, theirs: string) => getCompanyPage(companySlug(ticker))?.name ?? theirs;

/** The latest headlines or exchange filings on one company, one industry, or everything covered. */
export async function latestNews(about: string, kind: "news" | "filings", own?: Own): Promise<Lookup> {
  const mine = await ownStocks(about, own);
  if (mine && "facts" in mine) return mine;
  const tickers = mine?.stocks.map((s) => s.ticker);
  const key = mine || /^all$/i.test(about.trim()) ? null : resolveKey(about);
  if (!mine && !key && !/^all$/i.test(about.trim())) return NOTHING(`No covered company or industry matched "${about.slice(0, 80)}". Try its full name or ticker.`);
  const page = key?.startsWith("company:") ? getCompanyPage(key.slice(8)) : null;
  const slug = key?.startsWith("sector:") ? key.slice(7) : undefined;
  if (key && !page && !slug) return NOTHING("There is news for covered companies and industries only.");
  const where = page?.name ?? (slug ? getSector(slug)!.name : mine ? mine.place : "covered companies");
  const link: AskLink = mine ? (mine.link === WATCHLIST && kind === "filings" ? { ...WATCHLIST, href: "/watchlist?feed=filings" } : mine.link) : page ? companyLink(page.ticker, page.name) : slug ? sectorLink(slug) : { title: "Updates", href: "/updates" };
  if (kind === "filings") {
    const got = await within(tickers ? getFilingsForTickers(tickers, 12) : page ? getFilingsForTickers([page.ticker], 8) : getLatestFilings({ sectorSlug: slug, limit: 12 }));
    if (!got?.items.length) return { ...NOTHING(got?.live ? `No recent exchange filings from ${where}.` : "NSE filings could not be read just now."), links: [link] };
    return {
      facts: [`Latest exchange filings, ${where}, newest first:`, ...got.items.map((f) => `${formatNewsDate(f.ts)}: ${ourName(f.ticker, f.company)}: ${(f.summary || f.subject).replace(/\s+/g, " ").slice(0, 240)}`)],
      names: [...new Set(got.items.map((f) => ourName(f.ticker, f.company)))],
      table: null,
      links: [link],
    };
  }
  const got = await within(tickers ? getNewsForTickers(tickers, 12) : page ? getCompanyNews(page.ticker, 8) : getLatestNews({ sectorSlug: slug, limit: 12 }));
  if (!got) return { ...NOTHING("Headlines could not be read just now."), links: [link] };
  if (!got.items.length) return { ...NOTHING(`No recent headlines on ${where}.`), links: [link] };
  return {
    facts: [`Latest headlines, ${where}, newest first (written by the news source, not by NextResearch):`, ...got.items.map((n) => `${n.date}: ${n.company}: "${n.headline}" (${n.source})`)],
    names: [...new Set(got.items.map((n) => n.company))],
    table: null,
    links: [link],
  };
}

const pts = (v: number) => signedPct(v, 2).replace(/%$/, " pts");

/** A holding filed part-way through a quarter carries that quarter's end, which may not have come yet. */
const filedIn = (q: Date) => (q.getTime() > Date.now() ? `latest filing in the quarter to ${fmtDay(q)}` : `quarter ended ${fmtDay(q)}`);

const points = (v: number | null | undefined) => (v == null ? NA : signedPct(v, 1).replace(/%$/, " pts"));
const held = (v: number | null | undefined) => (v == null ? NA : `${v.toFixed(1)}%`);
/** NSE's record of a deal, in the words every lookup uses. */
type Deal = { day: Date; client: string; side: string; name: string; valueCr: number; kind: string };
const dealLine = (x: Deal) =>
  `${fmtDay(x.day)}: ${x.client} ${x.side.toLowerCase() === "buy" ? "bought" : "sold"} ${x.name} shares worth ${croreShort(x.valueCr)} (${x.kind.toLowerCase()} deal, from the exchanges' own records)`;

/** Institutions' stakes and deals in each of the reader's stocks (the "Your watchlist" card on Updates, as a table), or in the one `company` asked about. */
async function stockFlows(period: Period, stocks: Saved[], company: AskLink | null, mine?: Mine): Promise<Lookup> {
  const link: AskLink = { title: "FII / DII", href: `/updates?view=flows&period=${period}` };
  const links = company ? [company, link] : [link, ...(mine ? [mine.link] : [])];
  const d = await within(flowsOfStocks(stocks, period));
  if (!d || d.failed.includes("stakes")) return { ...NOTHING("Shareholding filings could not be read just now."), links };
  const rows = d.rows;
  const kind = mine?.kind ?? "";
  const filed = rows.flatMap((r) => (r.stake ? [{ name: r.name, ...r.stake }] : []));
  // Late filers aside, every company files for the same quarter.
  const same = new Set(filed.map((r) => `${r.quarter.getTime()}:${r.base.getTime()}`)).size === 1 ? filed[0] : null;
  const facts = [`${company ? "" : `${mine!.place.replace(/^t/, "T")}: ${rows.length} ${kind}${rows.length === 1 ? "stock" : "stocks"}. `}Stakes are from quarterly shareholding filings, so they move once a quarter; changes are in points of the company's equity.`];
  if (!company) for (const [who, key] of [["Foreign institutions (FII)", "dFii"], ["Domestic institutions (DII)", "dDii"]] as const) {
    const all = `of the ${rows.length} ${kind}${rows.length === 1 ? "stock" : "stocks"}`;
    // A move that shows as 0.0 is no move, as on the card.
    const up = filed.filter((r) => (r[key] ?? 0) >= 0.05);
    const down = filed.filter((r) => (r[key] ?? 0) <= -0.05);
    facts.push(`${who}: stake up in ${up.length} ${all}.`, `${who}: stake down in ${down.length} ${all}.`);
    const flat = filed.filter((r) => r[key] != null).length - up.length - down.length;
    if (flat) facts.push(`${who}: stake little changed in ${flat} ${all}.`);
    const by = [...up, ...down].sort((a, b) => b[key]! - a[key]!);
    if (up.length) facts.push(`${who} added most in ${by[0].name}: ${points(by[0][key])}.`);
    if (down.length) facts.push(`${who} cut most in ${by.at(-1)!.name}: ${points(by.at(-1)![key])}.`);
  }
  if (!company) {
    const both = filed.filter((r) => (r.dFii ?? 0) >= 0.05 && (r.dDii ?? 0) >= 0.05);
    if (both.length) facts.push(`Both foreign and domestic institutions added in ${both.length}: ${both.slice(0, 12).map((r) => r.name).join(", ")}${both.length > 12 ? ` and ${both.length - 12} more` : ""}.`);
  }
  for (const r of rows) {
    const s = r.stake;
    facts.push(s ? `${r.name}: FII ${held(s.fii)}, change ${points(s.dFii)} | DII ${held(s.dii)}, change ${points(s.dDii)} | ${filedIn(s.quarter)} against the quarter ended ${fmtDay(s.base)}` : r.latest ? `${r.name}: FII ${held(r.latest.fii)} | DII ${held(r.latest.dii)} | ${filedIn(r.latest.quarter)}, with no change to show over ${period}` : `${r.name}: no shareholding filing on record`);
  }
  const deals = rows.flatMap((r) => r.deals.map((x) => ({ ...x, name: r.name }))).sort((a, b) => b.day.getTime() - a.day.getTime());
  const since = `${fmtDay(d.from)} to ${fmtDay(d.latest)}`;
  if (deals.length) {
    const largest = (xs: typeof deals) => xs.reduce((a, b) => (b.valueCr > a.valueCr ? b : a));
    if (!company) facts.push(`Largest bulk or block deal in these stocks, ${since}: ${dealLine(largest(deals))}`);
    // Each stock's latest and largest, so one stock's busy day can't push the others out.
    const perStock = rows.flatMap((r) => { const own = deals.filter((x) => x.name === r.name); return own.length ? [...new Set([...own.slice(0, company ? 6 : 1), largest(own)])] : []; });
    facts.push(...perStock.map(dealLine));
    for (const r of rows) if (r.deals.length > (company ? 7 : 2)) facts.push(`${r.name}: ${r.deals.length} bulk and block deals, ${since}; its latest and its largest are given.`);
  }
  else facts.push(d.failed.includes("deals") ? "Bulk and block deals could not be read just now." : `No FII or DII bulk or block deal found by name in ${company ? company.title : "these stocks"}, ${since}.`);
  const deal = (r: (typeof rows)[number]) => {
    const [x, ...more] = r.deals;
    return x ? `${x.side === "BUY" ? "Bought" : "Sold"} ${croreShort(x.valueCr)}, ${fmtDay(x.day)}${more.length ? ` +${more.length} more` : ""}` : NA;
  };
  const shown = rows.slice(0, MAX_TABLE_ROWS);
  const now = (r: (typeof rows)[number]) => r.stake ?? r.latest;
  const mixed = !same && filed.length > 0;
  const notes = [
    rows.length > shown.length ? `The ${shown.length} of ${rows.length} ${mine?.kind ? "saved last" : "added first"}.` : "",
    same ? `Stakes: ${filedIn(same.quarter)}; change since ${fmtDay(same.base)}.` :  `Stakes: each company's latest filing.${mixed ? " Changes run from the quarter shown." : ""}`,
    deals.length ? `Deals: ${since}.` : "",
  ];
  return {
    facts,
    names: rows.map((r) => r.name),
    table: {
      title: `${company?.title ?? mine!.title}: FII and DII stakes`,
      columns: ["Company", "FII", "FII change", "DII", "DII change", ...(mixed ? ["Change since"] : []), ...(deals.length ? ["Latest deal"] : [])],
      rows: shown.map((r) => ({ name: r.name, href: getCompanyPage(companySlug(r.ticker)) ? `/company/${companySlug(r.ticker)}` : null, cells: [held(now(r)?.fii), points(r.stake?.dFii), held(now(r)?.dii), points(r.stake?.dDii), ...(mixed ? [r.stake ? fmtMonth(r.stake.base) : NA] : []), ...(deals.length ? [deal(r)] : [])] })),
      asOf: null,
      note: notes.filter(Boolean).join(" "),
    },
    links,
  };
}

/** Foreign and domestic institutions' net buying, and whose stakes moved most in an industry or in the `layer` of it asked about. */
export async function fundFlows(period: string, where: string, own?: Own, layer = ""): Promise<Lookup> {
  if (!isPeriod(period)) return NOTHING(`The period must be one of ${PERIODS.join(", ")}.`);
  const mine = await ownStocks(where, own);
  if (mine) {
    if ("facts" in mine) return mine;
    if (!layer.trim()) return stockFlows(period, mine.stocks, null, mine);
    const part = partOfMarket(layer);
    const stocks = mine.stocks.filter((s) => part.has(s.ticker));
    if (!stocks.length) return { ...NOTHING(`No stock in ${mine.place} is ${part.what}.`), links: [mine.link] };
    return stockFlows(period, stocks, null, { ...mine, title: `${mine.title}, ${layer.trim().slice(0, 40)}`, place: `the part of ${mine.place} ${part.what}` });
  }
  const key = resolveKey(where);
  const page = key?.startsWith("company:") ? getCompanyPage(key.slice(8)) : null;
  const slugOf = /^all$/i.test(where.trim()) ? null : resolveSector(where);
  const said = where.trim().toLowerCase();
  const exact = !!page && (where === key || [page.name, page.ticker, ...otherNames(page.ticker, page.name)].some((n) => n.toLowerCase() === said));
  // "electronics", "shipping": a trade, not the one company whose name starts with it.
  if (page && !exact && !slugOf && ORDINARY.has(said)) return NOTHING(`"${where.slice(0, 60)}" is not a covered industry. The company ${page.name} can be asked for by its full name.`);
  if (page && (exact || !slugOf)) {
    const got = await stockFlows(period, [{ ticker: page.ticker, name: page.name }], companyLink(page.ticker, page.name));
    const others = couldBe(where).filter((f) => f.key !== key).map((f) => f.name);
    if (others.length) got.facts.push(`"${where.slice(0, 60)}" also fits ${others.join(", ")}; these are ${page.name}'s.`);
    return got;
  }
  const everywhere = /^all$/i.test(where.trim());
  const slug = slugOf ?? undefined;
  if (!everywhere && !slug) {
    const fits = couldBe(where).map((f) => f.name);
    return NOTHING(fits.length ? `"${where.slice(0, 80)}" could be ${fits.join(", ")}: ask for the one meant.` : `"${where.slice(0, 80)}" is not a covered company, industry, policy or index.`);
  }
  const some = slug && layer.trim() ? layersCalled(slug, layer) : [];
  if (slug && layer.trim() && !some.length) return noLayer(slug, layer);
  const part = slug || !layer.trim() ? null : partOfMarket(layer);
  const inside = (ticker: string) => (part ? part.has(ticker) : !some.length || (getCompanyPage(companySlug(ticker))?.appearances ?? []).some((a) => a.sectorSlug === slug && some.some((z) => z.label === a.zoneLabel)));
  // An industry's view leaves out companies on its edge, some of them in the very layer asked about: with a layer, that alone decides.
  const d = await within(getFlowsData(period, some.length ? undefined : slug));
  if (!d) return NOTHING("Fund flows could not be read just now.");
  const facts: string[] = [];
  if (some.length) facts.push(`Only the companies of ${getSector(slug!)!.name} in ${some.map((z) => z.label).join(", ")}; the whole market's figures are not theirs.`);
  if (part) facts.push(`Only the companies ${part.what}; the whole market's figures are not theirs.`);
  const names = new Set<string>();
  if (page) facts.push(`"${where.slice(0, 60)}" is read as the industry ${getSector(slug!)!.name}; the company ${page.name} can be asked for by its full name.`);
  if (d.cash) {
    const { fiiNetCr, diiNetCr, sessions } = d.cash.total;
    facts.push(`Whole market, cash, ${period} to ${fmtDay(d.cash.latest.day)} (${sessions} sessions): foreign institutions (FII) net ${signedCroreShort(fiiNetCr)}, domestic institutions (DII) net ${signedCroreShort(diiNetCr)}. A plus is net buying.`);
  }
  if (d.sectors?.rows.length) {
    const r = [...d.sectors.rows].sort((a, b) => b.netCr - a.netCr);
    const say = (x: (typeof r)[number]) => `${x.sector} ${signedCroreShort(x.netCr)}`;
    facts.push(`Foreign investors by sector (NSDL's own sector names), ${fmtDay(d.sectors.from)} to ${fmtDay(d.sectors.to)}: most bought ${r.slice(0, 5).map(say).join(", ")}; most sold ${r.slice(-5).reverse().map(say).join(", ")}.`);
  }
  // A layer's name stays out of the companies' own lines: "insurers" in one would read as the holder of the stake.
  const place = some.length || part ? "these companies" : slug ? getSector(slug)!.name : "covered companies";
  const stakes = (d.stakes?.rows ?? []).filter((r) => inside(r.ticker)).map((r) => ({ ...r, name: ourName(r.ticker, r.name) }));
  if ((some.length || part) && d.stakes && !stakes.length) facts.push(`No shareholding filing to compare over ${period} in ${place}.`);
  for (const [who, get] of [["Foreign", (r: { dFii: number | null }) => r.dFii], ["Domestic", (r: { dDii: number | null }) => r.dDii]] as const) {
    const moved = stakes.filter((r) => get(r as never) != null).sort((a, b) => get(b as never)! - get(a as never)!);
    if (!moved.length) continue;
    for (const [word, list] of [["added", moved.filter((r) => get(r as never)! > 0).slice(0, 5)], ["cut", moved.filter((r) => get(r as never)! < 0).slice(-5).reverse()]] as const) {
      for (const r of list) {
        names.add(r.name);
        facts.push(`${who} institutions ${word} most in ${place}: ${r.name} ${pts(get(r as never)!)} of the company, ${filedIn(r.quarter)} against the quarter ended ${fmtDay(r.base)}`);
      }
    }
  }
  for (const x of (d.deals ?? []).filter((x) => inside(x.ticker)).slice(0, 6).map((x) => ({ ...x, name: ourName(x.ticker, x.name) }))) {
    names.add(x.name);
    facts.push(dealLine(x));
  }
  if (!facts.length) return NOTHING("Fund flows could not be read just now.");
  return { facts, names: [...names], table: null, links: [{ title: "FII / DII", href: `/updates?view=flows&period=${period}${slug ? `&sector=${slug}` : ""}` }, ...(slug ? [sectorLink(slug)] : [])] };
}

// ------------------------------------------------------------------ since saving, and the reader's baskets

const priceOf = (ticker: string) => findSupplierByTicker(ticker)?.f ?? null;
const hrefOf = (ticker: string) => (getCompanyPage(companySlug(ticker)) ? `/company/${companySlug(ticker)}` : null);
/** "4 of the 6 saved stocks are up since being saved.", in the words ./check.ts counts by. */
const upDown = (rows: { v: number | null }[], what: string, noun: string) => {
  // A move that shows as 0.0% is no move.
  const up = rows.filter((r) => (r.v ?? 0) >= 0.05).length;
  const down = rows.filter((r) => (r.v ?? 0) <= -0.05).length;
  const say = (n: number, way: string) => `${n} of the ${rows.length} ${noun}${rows.length === 1 ? "" : "s"} ${n === 1 ? "is" : "are"} ${way} ${what}.`;
  return [say(up, "up"), say(down, "down")];
};

/** Each saved stock's price move since it was saved, the watchlist page's own figure, best first. */
export async function sinceSaved(own?: Own): Promise<Lookup> {
  const mine = (await ownStocks("watchlist", own))!;
  if ("facts" in mine) return mine;
  const all = mine.stocks.map((s) => {
    const f = priceOf(s.ticker);
    const close = f?.close && f.close > 0 ? f.close : null;
    const day = s.addedAt ? istIsoDate(Date.parse(s.addedAt)) : null;
    return { ...s, close, closeDay: f?.closeDay ?? null, day, v: changePct(s.priceAtAdd, close) };
  });
  const rows = all.filter((r) => r.v != null).sort((a, b) => b.v! - a.v!);
  const blank = all.filter((r) => r.v == null);
  const why = (r: (typeof all)[number]) => (r.close == null ? "no closing price here" : "its price when saved isn't recorded yet");
  const unknown = blank.length ? `No figure for ${blank.slice(0, 8).map((r) => `${r.name} (${why(r)})`).join(", ")}${blank.length > 8 ? ` and ${blank.length - 8} more` : ""}.` : "";
  if (!rows.length) return { ...NOTHING(`How the saved stocks have done since they were saved can't be worked out yet. ${unknown}`), links: [WATCHLIST] };
  const asOf = rows.map((r) => r.closeDay).filter((d) => d != null).sort().at(-1) ?? dataAsOf();
  const shown = rows.slice(0, MAX_TABLE_ROWS);
  return {
    facts: [
      `The reader's watchlist since each stock was saved, best first: price change from the day it was saved to the last close, ${asDay(asOf)}. Each was saved on its own day, so these are not one period's returns. Dividends are not counted.`,
      ...upDown(rows, "since being saved", "saved stock"),
      ...rows.map((r, n) => `${n + 1}. ${r.name}: ${signedPct(r.v)} since it was saved${r.day ? ` on ${fmtDay(r.day)}` : ""} at ${fmtPrice(r.priceAtAdd)}, last close ${fmtPrice(r.close)}`),
      ...(unknown ? [unknown] : []),
    ],
    names: all.map((r) => r.name),
    table: {
      title: "Your watchlist: since you saved each stock",
      columns: ["Company", "Saved on", "Price then", "Last close", "Since saved"],
      rows: shown.map((r) => ({ name: r.name, href: hrefOf(r.ticker), cells: [r.day ? fmtDay(r.day) : NA, fmtPrice(r.priceAtAdd), fmtPrice(r.close), signedPct(r.v)] })),
      asOf: asDay(asOf),
      note: [rows.length > shown.length ? `The top ${shown.length} of ${rows.length}.` : "", unknown].filter(Boolean).join(" ") || null,
    },
    links: [WATCHLIST],
  };
}

/** The most baskets worked out for one question, newest first. */
const MAX_OWN_BASKETS = 20;
const HOW_WEIGHTED = { equal: "equal weights", mcap: "weighted by market cap", custom: "the reader's own weights" } as const;
type BasketRun = { b: OwnBasket; tickers: string[]; bt: BasketBacktest | null; fig: BasketFigures | null; why: string | null };

/** One basket over a period, as its row on the Baskets page works it out. */
async function runOwn(b: OwnBasket, period: Period, bench: ReturnType<typeof basketSymbolChart>): Promise<BasketRun> {
  // Stocks no longer covered are left out, as on the page.
  const tickers = b.items.map((i) => i.ticker).filter((t) => basketStock(t));
  const none = { b, tickers, bt: null, fig: null };
  if (!tickers.length) return { ...none, why: "no covered stocks in it" };
  const weights = b.weighting === "custom" && b.weights ? Object.fromEntries(Object.entries(b.weights).filter(([t]) => tickers.includes(t))) : undefined;
  try {
    const [bt, nifty] = await Promise.all([backtestBasket(tickers, PERIOD_SRC[period].range, heldStrategy(b.weighting, weights)), bench]);
    if (pricesPending(bt)) return { ...none, why: "prices still loading" };
    const fig = periodFigures(bt.points, nifty?.points ?? null, period);
    return { ...none, bt, fig, why: fig ? null : "none of its stocks was listed for the whole period" };
  } catch (e) {
    console.error("[ask] basket failed", e instanceof Error ? e.message : e);
    return { ...none, why: "prices could not be read just now" };
  }
}

const versus = (v: number | null) => (v == null ? "no Nifty 50 figure to compare" : `${v < 0 ? "behind" : "ahead of"} the Nifty 50 by ${lead(v)}`);
const lead = (v: number | null) => (v == null ? NA : signedPct(v).replace(/%$/, " pts"));

/** How the reader's baskets have done over a period, or one of them stock by stock. */
export async function ownBasketReturns(name: string, period: string, own?: Own): Promise<Lookup> {
  if (!isPeriod(period)) return NOTHING(`The period must be one of ${PERIODS.join(", ")}.`);
  const list = await ownBaskets(own);
  if (!Array.isArray(list)) return list;
  const bench = basketSymbolChart(BENCHMARKS.nifty50.symbol, PERIOD_SRC[period].range);
  bench.catch(() => {});
  const asked = basketNamed(name) ?? unquoted(name);
  const every = !asked || /^(?:all(?: of)?\s*)?(?:(?:my|your|the|the reader['’]?s)\s+)*(?:all|baskets)?$/i.test(asked);
  if (fullyNamed(list, asked).length || !every) {
    const b = await ownBasket(asked, own);
    return "facts" in b ? b : oneBasket(b, period, bench);
  }
  const some = list.slice(0, MAX_OWN_BASKETS);
  const got = await mapPool(some, 4, (b) => runOwn(b, period, bench), HOMES_MS);
  const by = new Map(got.map((r) => [r.b.id, r]));
  const done = got.flatMap((r) => (r.fig ? [{ ...r, fig: r.fig, asOf: r.bt!.points.at(-1)!.t }] : [])).sort((a, b) => b.fig.ret - a.fig.ret);
  const left = some.filter((b) => !by.get(b.id)?.fig).map((b) => `${called(b)} (${by.get(b.id)?.why ?? "prices still loading"})`);
  const without = left.length ? `No return for ${left.join(", ")}.` : "";
  if (!done.length) return { ...NOTHING(`The reader's ${list.length === 1 ? "basket has" : "baskets have"} no return to show over ${period}. ${without}`), links: [BASKETS] };
  const asOf = asDay(done.map((r) => r.asOf).sort().at(-1)!);
  const waiting = some.filter((b) => (by.get(b.id)?.why ?? "prices still loading") === "prices still loading" && !by.get(b.id)?.fig).length;
  const soFar = waiting ? `Only ${done.length} of ${some.length} baskets worked out so far, so say that no best or worst of all of them can be named yet. ` : "";
  const beat = done.filter((r) => (r.fig.vs ?? 0) > 0).length;
  const more = list.length > some.length ? `The ${some.length} newest of the reader's ${list.length} baskets.` : "";
  return {
    facts: [
      `${soFar}The reader's own baskets over ${period}, best first: what each would have returned bought at its own weights at the start of the period and held, whenever the reader made it. A test on past prices, not money the reader made. Prices as of ${asOf}.`,
      ...done.map((r, n) => `${n + 1}. ${called(r.b)} (${r.tickers.length} stocks, ${HOW_WEIGHTED[r.b.weighting]}): return ${signedPct(r.fig.ret)}, ${versus(r.fig.vs)}, largest fall on the way ${signedPct(r.fig.maxDd)}`),
      ...(done.length > 1 ? [...upDown(done.map((r) => ({ v: r.fig.ret })), `over ${period}`, "basket"), `${beat} of the ${done.length} baskets beat the Nifty 50 over ${period}.`] : []),
      ...[without, more].filter(Boolean),
    ],
    names: [],
    baskets: some.map(plain),
    table: {
      title: `Your baskets, ${period} return`,
      columns: ["Basket", "Stocks", "Return", "vs Nifty 50", "Largest fall"],
      rows: done.map((r) => ({ name: plain(r.b), href: `/baskets/${r.b.id}`, cells: [String(r.tickers.length), signedPct(r.fig.ret), lead(r.fig.vs), signedPct(r.fig.maxDd)] })),
      asOf,
      note: [more, without].filter(Boolean).join(" ") || null,
    },
    links: [BASKETS, ...done.slice(0, 2).map((r) => basketLink(r.b))],
  };
}

async function oneBasket(b: OwnBasket, period: Period, bench: ReturnType<typeof basketSymbolChart>): Promise<Lookup> {
  const links = [basketLink(b), BASKETS];
  if (!b.items.length) return { ...NOTHING(`The reader's basket ${called(b)} has no stocks in it.`), links };
  const r = await within(runOwn(b, period, bench), HOMES_MS);
  const out = new Map((r?.bt?.excluded ?? []).map((x) => [x.ticker, x]));
  // Over the ranges the basket's page charts, each stock's return is the page's own.
  const held = new Map(PERIOD_SRC[period].days == null ? r?.bt?.holdings.map((h) => [h.ticker, h.ret]) : []);
  const stocks = b.items.map((i) => {
    const f = priceOf(i.ticker);
    const x = out.get(i.ticker);
    return {
      ticker: i.ticker,
      name: getCompanyPage(companySlug(i.ticker))?.name ?? i.ticker,
      v: held.get(i.ticker) ?? moverReturnsFromFigures(f?.priceRet)[period] ?? null,
      since: changePct(i.priceAtAdd, f?.close),
      weight: b.weighting === "custom" ? (b.weights?.[i.ticker] ?? null) : null,
      why: !basketStock(i.ticker) ? "no longer covered" : x?.reason === "late" ? "listed during the period" : x?.reason === "zero" ? "set to a 0% weight" : x ? "no prices here" : null,
    };
  });
  const rows = [...stocks].sort((a, c) => (c.v ?? -Infinity) - (a.v ?? -Infinity));
  const known = rows.filter((x) => x.v != null);
  const custom = b.weighting === "custom";
  const asOf = asDay(r?.bt?.points.at(-1)?.t ?? dataAsOf());
  const leftOut = rows.filter((x) => x.why);
  const notCounted = r?.fig && leftOut.length ? `Not counted in the basket's return: ${leftOut.map((x) => `${x.name} (${x.why})`).join(", ")}.` : "";
  const shown = rows.slice(0, MAX_TABLE_ROWS);
  return {
    facts: [
      r?.fig
        ? `The reader's basket ${called(b)} over ${period}: return ${signedPct(r.fig.ret)}, ${versus(r.fig.vs)}, largest fall on the way ${signedPct(r.fig.maxDd)}. ${HOW_WEIGHTED[b.weighting].replace(/^./, (c) => c.toUpperCase())}, bought at the start of the period and held: a test on past prices, not money the reader made. Prices as of ${asOf}.`
        : `The reader's basket ${called(b)}: its return over ${period} can't be given (${r?.why ?? "prices still loading"}).`,
      ...(known.length ? upDown(known, `over ${period}`, "stock") : []),
      "Its stocks, best first:",
      ...rows.map((x, n) => `${n + 1}. ${x.name}: ${x.v == null ? `no ${period} return` : `${signedPct(x.v)} over ${period}`}, ${x.since == null ? "its price when added isn't recorded" : `${signedPct(x.since)} since it was added to the basket`}${x.weight != null ? `, target weight ${x.weight}%` : ""}`),
      ...(notCounted ? [notCounted] : []),
    ],
    names: stocks.map((x) => x.name),
    baskets: [plain(b)],
    table: {
      title: `${asBasket(b)}, stock by stock`,
      columns: ["Company", `${period} return`, "Since added", ...(custom ? ["Target weight"] : [])],
      rows: shown.map((x) => ({ name: x.name, href: hrefOf(x.ticker), cells: [signedPct(x.v), signedPct(x.since), ...(custom ? [x.weight == null ? NA : `${x.weight}%`] : [])] })),
      asOf,
      note: [rows.length > shown.length ? `The top ${shown.length} of ${rows.length}.` : "", notCounted].filter(Boolean).join(" ") || null,
    },
    links,
  };
}

/** Figures the model can rank, filter and show, as "id: label" lines for its instructions. */
export const METRIC_LIST = PRO_METRICS.filter((m) => m.format !== "text" && m.format !== "yesNo").map((m) => `${m.id}: ${m.label}`);
