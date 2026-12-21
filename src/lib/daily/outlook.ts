// The "What to expect" section of a preview edition (the edition that comes out on a trading morning after
// a closed day: Monday, or the morning after a midweek holiday). It links to market-wide outlook pieces
// other publishers ran since the last close ("Dalal Street week ahead", "Trade setup for Monday"): headline,
// source and link only. Stock tips, single-stock outlooks, prediction sites and foreign-market pieces are
// left out. The filters are pure; fetchOutlook does the Google News reads.
import { NOISE_TITLE, isListHeadline, isQuotePage, parseGoogleNewsItems, type Headline } from "@/lib/live/news";
import { SCRAPE_UA } from "@/lib/scrape-ua";
import type { Story } from "./types";

/** A piece about what comes next for the market. "This week" alone is not enough: Friday's recaps say it too. */
const OUTLOOK =
  /\b(?:outlook|week ahead|what to expect|trade set ?up|trading set ?up|trading plan|things to know|key (?:factors|triggers|events|levels|cues)|factors to (?:watch|track)|triggers to watch|cues (?:this|for the) week|(?:next|coming) week|before the (?:opening )?bell|pre-?opening|gift nifty)\b|\b(?:drive|shape|steer|move|guide)\s+(?:the\s+)?(?:stock\s+)?markets?\b|\b(?:to|will|may|could|likely to|set to)\b[^.;]*\bthis week\b/i;
/** A report of what happened ("Nifty ends week higher", "what drove markets this week"), not what comes next. */
const RECAP = /\b(?:ends?|ended|snaps?|snapped|settles?|settled|what drove|for the week|weekly (?:gain|loss|recap|wrap)|week in review)\b/i;

/** About the Indian market as a whole. */
const INDIA_MARKET = /\b(?:nifty|sensex|dalal street|d-street|indian (?:stock |equity |share )?markets?|indian equities|bank nifty)\b/i;
/** A market-wide word or preview format, enough when the source is an Indian business outlet ("stocks" alone is not: "Reliance, HDFC Bank stocks outlook"). */
const ANY_MARKET = /\b(?:markets?|equities|share market|stock market|trade set ?up|trading set ?up|trading plan|opening bell|things to know)\b/i;
/** About another country's market; passes only when it also names the Indian one. */
const FOREIGN = /\b(?:wall st(?:reet)?|us stocks?|u\.s\. stocks?|s&p 500|s&p|dow jones|dow|nasdaq|nikkei|hang seng|kospi|ftse|dax|asian markets|european markets|global markets|jobs data|payrolls|apple|nvidia|tesla)\b/i;
/** Indian business news outlets, picked first (brokers are left out: their outlooks are their own research). */
const INDIAN_OUTLETS =
  /^(?:moneycontrol|the economic times|economic times|business standard|mint|livemint|the financial express|financial express|the hindu businessline|businessline|cnbc ?tv18|ndtv profit|business today|zee business|outlook money|the times of india|hindustan times|india today|news18|etmarkets)/i;

/** Tips and calls the platform never links to (on top of the shared NOISE_TITLE rules): any buy/sell call, named picks, options strikes. */
const TIPS =
  /\b(?:buy|buying|sell|selling|recommends?|recommended|accumulate|short|bet on|bets|top picks?|picks?|trades? for (?:today|the day|tomorrow)|stocks? (?:to|you should) (?:buy|sell|watch|bet on|keep an eye on|track)|shares? to (?:buy|sell|watch)|keep an eye on|with upside|upside potential|apply or (?:avoid|skip)|should you (?:buy|sell|apply|subscribe)|multibagger|intraday|prediction|forecast|target)\b|\b\d+\s+(?:stocks|shares)\b|\b\d{3,6}\s?(?:ce|pe)\b/i;

/** Republishers and social posts of other outlets' pieces. */
const BAD_SOURCE = /linkedin|facebook|twitter|x\.com|youtube|instagram|telegram|scribd|tradingview|investing\.com|hindi|marathi|gujarati|tamil|telugu|bangla|kannada|malayalam/i;
/** Hindi, other Indian scripts and Arabic: pieces the English page cannot serve. */
const NON_LATIN = /[\u0600-\u06FF\u0900-\u0DFF]/;

/** One piece for the section: market-wide, about what comes next, from a real outlet, no tips. */
export function isOutlook(h: Pick<Headline, "headline" | "source">): boolean {
  const t = h.headline;
  if (!OUTLOOK.test(t) || RECAP.test(t) || TIPS.test(t) || NOISE_TITLE.test(t) || isQuotePage(t) || isListHeadline(t) || NON_LATIN.test(t)) return false;
  // A source with no Latin letters is a foreign-language aggregator copying an Indian outlet's piece.
  if (!/[a-z]/i.test(h.source) || NON_LATIN.test(h.source) || BAD_SOURCE.test(h.source)) return false;
  if (FOREIGN.test(t) && !INDIA_MARKET.test(t)) return false;
  return INDIA_MARKET.test(t) || (ANY_MARKET.test(t) && INDIAN_OUTLETS.test(h.source));
}

const sameText = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 60);

/**
 * The pieces for the section: outlook pieces published in [from, to], the same headline once. Picked newest
 * first: one per established Indian business outlet, then a second from each, then one per other outlet;
 * `max` caps the list, which is shown newest first.
 */
export function pickOutlook(items: Headline[], from: number, to: number, max = 8): Headline[] {
  const seenUrl = new Set<string>();
  const seenText = new Set<string>();
  const known = (h: Headline) => (INDIAN_OUTLETS.test(h.source) ? 0 : 1);
  const pool = [...items]
    .sort((a, b) => known(a) - known(b) || b.ts - a.ts)
    .filter((h) => h.ts >= from && h.ts <= to && isOutlook(h))
    .filter((h) => {
      const k = sameText(h.headline);
      if (seenUrl.has(h.url) || seenText.has(k)) return false;
      seenUrl.add(h.url);
      seenText.add(k);
      return true;
    });
  const perSource = new Map<string, number>();
  const picked: Headline[] = [];
  // Established outlets one each, then a second each, then other outlets one each.
  for (const [tier, round] of [[0, 1], [0, 2], [1, 1]] as const) {
    for (const h of pool) {
      if (picked.length >= max) break;
      if (known(h) !== tier) continue;
      const outlet = h.source.toLowerCase().replace(/\.(?:com|in)$/, "");
      const n = perSource.get(outlet) ?? 0;
      if (n !== round - 1 || picked.includes(h)) continue;
      perSource.set(outlet, n + 1);
      picked.push(h);
    }
  }
  return picked.sort((a, b) => b.ts - a.ts);
}

/** The Google News searches, over the days since the last close (at least 2, at most 7). */
export function outlookQueries(days: number, maxDays = 7): string[] {
  const d = Math.min(maxDays, Math.max(2, Math.ceil(days)));
  return [
    `(Nifty OR Sensex) ("market outlook" OR "week ahead" OR "what to expect" OR "trade setup" OR "things to know") when:${d}d`,
    `"Dalal Street" ("week ahead" OR outlook OR "this week" OR factors) when:${d}d`,
    `(Nifty OR Sensex OR "stock market") ("key triggers" OR "factors to watch" OR cues OR "GIFT Nifty") when:${d}d`,
  ];
}

export const asStory = (h: Headline): Story => ({
  headline: h.headline, source: h.source, url: h.url, publishedAt: new Date(h.ts).toISOString(),
  ticker: null, companyName: null, companySlug: null, sectorSlug: null, score: 0,
});

const FETCH_TIMEOUT_MS = 8000;

/**
 * Outlook pieces published from `since` (the last close, 3:30 pm IST) to `now`. Null when every search
 * failed; [] when they worked and found nothing that passes.
 */
/**
 * `now` ends the window: pieces published after it are left out. `rebuild` (a past edition rebuilt later) searches
 * from `since` to the real present, up to 14 days back, so pieces from that window are still found.
 */
export async function fetchOutlook(since: Date, now: Date, rebuild = false): Promise<Story[] | null> {
  const days = ((rebuild ? Date.now() : now.getTime()) - since.getTime()) / 86_400_000 + 1;
  const got = await Promise.all(
    outlookQueries(days, rebuild ? 14 : 7).map(async (q) => {
      try {
        const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`;
        const res = await fetch(url, { headers: { "User-Agent": SCRAPE_UA }, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), cache: "no-store" });
        return res.ok ? parseGoogleNewsItems(await res.text(), now.getTime()) : null;
      } catch {
        return null;
      }
    }),
  );
  if (got.every((g) => g === null)) return null;
  return pickOutlook(got.flatMap((g) => g ?? []), since.getTime(), now.getTime()).map(asStory);
}
