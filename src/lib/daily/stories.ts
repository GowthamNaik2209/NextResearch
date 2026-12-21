// Story ranking, the lead headline, the "In 30 seconds" box and the closed-day spotlight rotation.
// Pure: the 11:15 pm build feeds it plain data. Wording is fixed templates in the house style.
import { NOISE_TITLE } from "@/lib/live/news";
import { filingSentence } from "./clean";
import { NOT_AVAILABLE, roundFixed, signedCr, signedPct } from "./format";
import { shortName } from "./short-names";
import { isNewHigh, type Bar } from "./tape";
import type { EditionData, Story } from "./types";

const EN = "–";

export type StoryCandidate = {
  kind: "headline" | "filing";
  ticker: string;
  industry: string;
  text: string;
  source: string;
  url: string;
  ts: number;
  mcapCr: number | null;
  /** Filing size as a percent of revenue (the build fills it from sizeOf when sizeBasis is "revenue"). */
  sizePctOfRevenue: number | null;
  /** How many outlets carried the story. */
  outlets: number;
  /** The stock's move that day, percent. */
  movePct: number | null;
  /** Filled by the build from the company table; left out (null) rather than guessed. */
  companyName?: string | null;
  /** The company page slug, only when /company/<slug> exists. */
  companySlug?: string | null;
};

const MATERIAL_PCT = 10;
const PER_COMPANY = 1;
const PER_INDUSTRY = 2;

/** Cuts at a word boundary to at most `max` characters, with no ellipsis. */
export function fitHeadline(s: string, max = 110): string {
  const t = s.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1);
  const sp = cut.lastIndexOf(" ");
  const head = sp > 0 ? cut.slice(0, sp) : t.slice(0, max);
  // A cut headline never ends on a joining word ("... Dashagriv Aerospace and").
  return head.replace(/[\s,;:\-–—]+$/, "").replace(/(\s+(and|or|of|the|in|for|to|a|an|with|by|on|at|from|as|its|their))+$/i, "");
}

function score(c: StoryCandidate): number {
  let s = c.kind === "filing" ? 20 : 0;
  if (c.sizePctOfRevenue != null && c.sizePctOfRevenue >= MATERIAL_PCT) s += 100;
  if (c.mcapCr != null && c.mcapCr > 0) s += Math.log10(c.mcapCr) * 5;
  s += Math.max(1, c.outlets) * 8;
  if (c.movePct != null) s += Math.min(Math.abs(c.movePct), 5) * 3;
  return Math.round(s * 100) / 100;
}

/** The day's top stories: noise headlines dropped, one per company, two per industry, best first. */
export function rankStories(cands: StoryCandidate[], n = 7, perIndustryCap = PER_INDUSTRY): Story[] {
  const scored = cands
    .filter((c) => !(c.kind === "headline" && NOISE_TITLE.test(c.text)))
    .map((c) => ({ c, score: score(c) }))
    .sort((a, b) => b.score - a.score || b.c.ts - a.c.ts);
  const perCompany = new Map<string, number>();
  const perIndustry = new Map<string, number>();
  const out: Story[] = [];
  // One article tagged to several companies (a list of names) is stored once per company: it runs once.
  const seenText = new Set<string>();
  const textKey = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();
  for (const { c, score: sc } of scored) {
    if (out.length >= n) break;
    if (seenText.has(textKey(c.text))) continue;
    if ((perCompany.get(c.ticker) ?? 0) >= PER_COMPANY) continue;
    if ((perIndustry.get(c.industry) ?? 0) >= perIndustryCap) continue;
    seenText.add(textKey(c.text));
    perCompany.set(c.ticker, (perCompany.get(c.ticker) ?? 0) + 1);
    perIndustry.set(c.industry, (perIndustry.get(c.industry) ?? 0) + 1);
    out.push({
      headline: fitHeadline(c.text),
      source: c.source,
      url: c.url,
      publishedAt: new Date(c.ts).toISOString(),
      ticker: c.ticker,
      companyName: c.companyName ?? null,
      companySlug: c.companySlug ?? null,
      // "?TICKER" is the build's per-company stand-in for a missing industry (for the cap above), never a page's tag.
      sectorSlug: c.industry.startsWith("?") ? null : c.industry,
      score: sc,
    });
  }
  return out;
}

// Non-finite figures print "not available", never "NaN" (format.ts).
const round1 = (v: number) => (Number.isFinite(v) ? roundFixed(v, 1) : NOT_AVAILABLE);
const grouped0 = (v: number) => (Number.isFinite(v) ? new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(v) : NOT_AVAILABLE);
const joinNames = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** "IT lifts the Nifty 0.9% to 25,921 as TCS, Infosys and HCL Tech climb 4–5%". */
export function leadHeadline(m: {
  niftyPct: number;
  niftyClose: number;
  industry: { slug: string; ret: number };
  names: { name: string; pct: number }[];
}): string {
  const up = m.niftyPct >= 0;
  const head = `${shortName(m.industry.slug).headline} ${up ? "lifts" : "drags"} the Nifty ${round1(m.niftyPct)}% to ${grouped0(m.niftyClose)}`;
  if (!m.names.length) return head;
  const abs = m.names.map((x) => Math.round(Math.abs(x.pct)));
  const lo = Math.min(...abs);
  const hi = Math.max(...abs);
  const range = lo === hi ? `${lo}%` : `${lo}${EN}${hi}%`;
  const verb = m.names.length === 1 ? (up ? "climbs" : "falls") : up ? "climb" : "fall";
  return `${head} as ${joinNames(m.names.map((x) => x.name))} ${verb} ${range}`;
}

/** The lead on a market day when no industry moved the Nifty's way: "The Nifty climbs 0.3% to 25,921". */
export function indexHeadline(niftyPct: number, niftyClose: number): string {
  if (!Number.isFinite(niftyPct)) return `The Nifty closes at ${grouped0(niftyClose)}`;
  const pct = round1(niftyPct);
  if (Number(pct) === 0) return `The Nifty ends flat at ${grouped0(niftyClose)}`;
  return `The Nifty ${niftyPct > 0 ? "climbs" : "falls"} ${pct}% to ${grouped0(niftyClose)}`;
}

/** The industry that moved most in the Nifty's direction on the day; null when none moved that way. */
export function pickLeadIndustry(days: { slug: string; ret: number }[], niftyPct: number): { slug: string; ret: number } | null {
  const dir = niftyPct >= 0 ? 1 : -1;
  const ok = days.filter((d) => d.ret * dir > 0).sort((a, b) => b.ret * dir - a.ret * dir || a.slug.localeCompare(b.slug));
  return ok[0] ?? null;
}

/** The three largest companies by market value that moved in the Nifty's direction. */
export function pickLeadNames(cos: { name: string; mcapCr: number | null; pct: number }[], niftyPct: number, n = 3): { name: string; pct: number }[] {
  const dir = niftyPct >= 0 ? 1 : -1;
  return cos
    .filter((c) => c.pct * dir > 0)
    .sort((a, b) => (b.mcapCr ?? 0) - (a.mcapCr ?? 0))
    .slice(0, n)
    .map(({ name, pct }) => ({ name, pct }));
}

/**
 * The lead when there is no market lead (a closed day, or a market day whose market part failed): the top-ranked
 * story with a plain dek, marked by its url so it is not repeated. A closed day's page says markets were closed
 * in its own line, so the dek does not.
 */
export function storyLead(top: Story): { headline: string; dek: string; storyUrl: string } {
  return { headline: top.headline, dek: `The day's biggest story, reported by ${top.source}.`, storyUrl: top.url };
}

/** The top stories with the one that leads the page left out (all of them under a market lead). */
export function storiesAfterLead(e: Pick<EditionData, "stories" | "lead">): Story[] {
  const lead = e.lead?.storyUrl;
  return (e.stories ?? []).filter((s) => !lead || s.url !== lead);
}

const sizeWords = (f: { sizePct: number | null; sizeBasis: string | null }) =>
  f.sizePct != null && Number.isFinite(f.sizePct) && f.sizeBasis ? `, ${f.sizePct.toFixed(1)}% of ${f.sizeBasis === "revenue" ? "revenue" : f.sizeBasis === "netProfit" ? "net profit" : "market value"}` : "";

/**
 * Up to five lines, built only from real content (never filler). `marketDay` comes from the build (the price
 * store has a session for the covered day). A closed day has no market or flows line, one spotlight line
 * when there is a spotlight, and a preview edition opens with its first outlook piece. A market day whose market part failed drops the market line and fills from the rest.
 */
export function brief30(e: EditionData, marketDay: boolean, personal?: string): string[] {
  const m = e.market;
  // "In the news" lines are the stories after the lead (spec: In 30 seconds uses the next stories).
  // The after-the-bell line is the newest late filing that is not the lead's own company; it has its own line, so
  // no "In the news" line repeats that company (another outlet's story on the same news).
  const leadTicker = e.lead?.storyUrl ? (e.stories?.find((s) => s.url === e.lead!.storyUrl)?.ticker ?? null) : null;
  const after = e.afterBell?.find((f) => f.url !== e.lead?.storyUrl && (!leadTicker || f.ticker !== leadTicker));
  const stories = storiesAfterLead(e).filter((s) => !after || (s.url !== after.url && s.ticker !== after.ticker));
  const afterLine = after ? `After the bell: ${filingSentence(after) ?? `${after.companyName}, ${after.subject}`}${sizeWords(after)}` : "";
  const highs = e.tape ? e.tape.highs.reduce((s, x) => s + x.count, 0) : null;
  const lows = e.tape ? e.tape.lows.reduce((s, x) => s + x.count, 0) : null;
  const best = [...(e.results?.reported ?? [])].filter((r) => r.netProfit != null).sort((a, b) => (b.netProfit ?? 0) - (a.netProfit ?? 0))[0];
  const resultLine = best
    ? `Biggest result: ${best.companyName}${best.netProfitYoyPct != null ? `, net profit ${signedPct(best.netProfitYoyPct, 1)} on a year ago` : ""}`
    : "";
  const story = (i: number) => (stories[i] ? `In the news: ${stories[i].headline}` : null);
  const last = personal ?? (best ? resultLine : null);
  const afterL = after ? afterLine : null;

  let lines: (string | null)[];
  if (!marketDay) {
    const sp = e.spotlight;
    const month = sp?.returns.find((r) => r.period === "1M");
    const spotLine = sp
      ? `Spotlight: ${shortName(sp.slug, sp.name).bar}${month?.basketPct != null ? `, ${signedPct(month.basketPct, 1)} over a month` : ""}${month?.niftyPct != null ? ` against the Nifty's ${signedPct(month.niftyPct, 1)}` : ""}`
      : null;
    // A preview edition leads with the first outlook piece (one line: the section has the rest).
    const ahead = e.preview?.articles[0];
    const expectLine = ahead ? `What to expect: ${ahead.headline} (${ahead.source})` : null;
    lines = [expectLine, story(0), story(1), afterL ?? story(2), spotLine, last, story(3), story(4)];
  } else {
    const marketLine = m && m.niftyPct != null && m.nifty != null
      ? `Nifty ${grouped0(m.nifty)}, ${signedPct(m.niftyPct, 2)}${m.sensexPct != null ? `; Sensex ${signedPct(m.sensexPct, 2)}` : ""}`
      : null;
    const highLine = highs != null && lows != null ? `${highs} covered ${highs === 1 ? "company" : "companies"} at 52-week highs, ${lows} at lows` : null;
    const flowLine = m?.fii && m.dii ? `FII ${signedCr(m.fii.day)}, DII ${signedCr(m.dii.day)} in cash` : null;
    lines = [marketLine, afterL, highLine, flowLine, last, story(0), story(1), story(2)];
  }
  return lines.filter((l): l is string => l != null).slice(0, 5);
}

/** The spotlight's "past week": 00:00 IST on D-6 up to (not including) 00:00 IST on D+1, for covered day D ("YYYY-MM-DD"). */
export function weekWindowIst(covers: string): { from: Date; to: Date } {
  const shift = (days: number) => new Date(Date.parse(`${covers}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
  return { from: new Date(`${shift(-6)}T00:00:00+05:30`), to: new Date(`${shift(1)}T00:00:00+05:30`) };
}

// ---- closed-day spotlight: rotation and pure helpers (the database reads are in spotlight.ts) ----

/** A stable order over the live industry and policy modules (index and muted ones are left out by the caller). */
export function spotlightOrder(slugs: string[]): string[] {
  return [...new Set(slugs)].sort((a, b) => a.localeCompare(b));
}

/** The module after `previous`, wrapping round; one failing `has1M` is skipped. */
export function nextSpotlight(order: string[], previous: string | null, has1M: (slug: string) => boolean): string {
  if (!order.length) return "";
  const at = previous ? order.indexOf(previous) : -1;
  for (let i = 1; i <= order.length; i++) {
    const slug = order[(at + i) % order.length];
    if (has1M(slug)) return slug;
  }
  return order[(at + 1) % order.length];
}

/** The `n` companies of largest market value (no value sorts last). */
export function largestBy<T extends { mcapCr: number | null }>(cos: T[], n = 5): T[] {
  return [...cos].sort((a, b) => (b.mcapCr ?? -1) - (a.mcapCr ?? -1)).slice(0, n);
}

/** The move over one month to `asOf`: the last close on or before it against the last close on or before a month earlier. */
export function monthMovePct(bars: { day: string; close: number }[], asOf: string): number | null {
  const d = new Date(`${asOf}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - 1);
  const from = d.toISOString().slice(0, 10);
  const upTo = (day: string) => [...bars].filter((b) => b.day <= day).sort((a, b) => (a.day < b.day ? -1 : 1)).pop();
  const end = upTo(asOf);
  const start = upTo(from);
  if (!end || !start || !(start.close > 0)) return null;
  return ((end.close - start.close) / start.close) * 100;
}

/** True when the stock closed at a new 52-week high on any of its last `days` sessions up to `asOf`. */
export function highInLastSessions(bars: Bar[], asOf: string, days = 5): boolean {
  const upto = [...bars].filter((b) => b.day <= asOf).sort((a, b) => (a.day < b.day ? -1 : 1));
  for (let i = Math.max(0, upto.length - days); i < upto.length; i++) {
    if (isNewHigh(upto[i].close, upto.slice(0, i))) return true;
  }
  return false;
}

/** Basket returns for the five spotlight periods; the Nifty's is the basket's return less its lead. */
export function spotlightReturns(
  figs: Partial<Record<"1W" | "1M" | "3M" | "1Y" | "3Y", Record<string, { ret: number; vs: number | null }>>>,
  slug: string,
) {
  return (["1W", "1M", "3M", "1Y", "3Y"] as const).map((period) => {
    const f = figs[period]?.[slug];
    return { period, basketPct: f ? f.ret : null, niftyPct: f && f.vs != null ? f.ret - f.vs : null };
  });
}
