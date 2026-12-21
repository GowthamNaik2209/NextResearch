// Clean-up helpers for filings and bulk/block deals.

const squash = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Drops repeats: same ticker + type + first 80 characters of the squashed summary. First one wins. */
export function dedupeFilings<T extends { ticker: string; type: string; summary: string }>(fs: T[]): T[] {
  const seen = new Set<string>();
  return fs.filter((f) => {
    const key = `${f.ticker}|${f.type}|${squash(f.summary).slice(0, 80)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

type Deal = { symbol: string; clientName: string; side: "BUY" | "SELL"; day: string };

/** True when the same client both bought and sold the same symbol on the same day. */
export function isRoundTrip(deals: Deal[], d: Deal): boolean {
  return deals.some((x) => x.symbol === d.symbol && x.clientName === d.clientName && x.day === d.day && x.side !== d.side);
}

// ---- headlines: one link per story, however many outlets carried it

/** Words that say nothing about which story a headline is. */
const STOP = new Set(
  "a an the to of in for on at by with and as is its it from after over into up says said ltd limited rs inr crore cr lakh bn billion mn million share stock company india indian".split(" "),
);

/** A headline's words: lower case, digit groups joined ("12,83,333" → "1283333"), a plural "s" dropped. */
function words(s: string): Set<string> {
  const out = new Set<string>();
  for (let w of s.toLowerCase().replace(/(\d),(?=\d)/g, "$1").split(/[^a-z0-9.]+/)) {
    w = w.replace(/^\.+|\.+$/g, "");
    if (!w || STOP.has(w)) continue;
    if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
    out.add(w);
  }
  return out;
}

type Headline = { headline: string; source: string; ticker: string | null; companyName: string | null; publishedAt: string };

/**
 * True when two headlines tell the same story: the same title, or the same company with at least half of the
 * shorter headline's words shared and two of those words not from the company's own name ("Organon",
 * "acquisition"), so a company's name alone never joins two different stories.
 */
function sameStory(a: { ticker: string | null; w: Set<string>; name: Set<string> }, b: { ticker: string | null; w: Set<string> }): boolean {
  const A = a.w;
  const B = b.w;
  if (A.size > 0 && A.size === B.size && [...A].every((x) => B.has(x))) return true;
  if (!a.ticker || a.ticker !== b.ticker || !A.size || !B.size) return false;
  const shared = [...A].filter((x) => B.has(x));
  if (shared.length / Math.min(A.size, B.size) < 0.5) return false;
  return shared.filter((x) => !a.name.has(x)).length >= 2;
}

/**
 * Folds headlines that tell the same story into one (any chain of matching pairs is one story, whatever order
 * they come in): the first outlet to report it is kept, `also` names the other outlets once each, newest first.
 * The result is newest first by the kept headline's time.
 */
export function foldSameStory<T extends Headline>(rows: T[]): { story: T; also: string[] }[] {
  const time = (r: T) => Date.parse(r.publishedAt);
  const keyed = rows.map((r) => {
    const name = words(r.companyName ?? "");
    if (r.ticker) name.add(r.ticker.toLowerCase());
    return { ticker: r.ticker, w: words(r.headline), name };
  });
  const root = rows.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  for (let i = 0; i < rows.length; i++)
    for (let j = i + 1; j < rows.length; j++) if (find(i) !== find(j) && sameStory(keyed[i], keyed[j])) root[find(j)] = find(i);
  const groups = new Map<number, T[]>();
  rows.forEach((r, i) => (groups.get(find(i)) ?? groups.set(find(i), []).get(find(i))!).push(r));
  return [...groups.values()]
    .map((members) => {
      const byTime = [...members].sort((x, y) => time(x) - time(y));
      const story = byTime[0];
      const also = [...new Set(byTime.slice(1).reverse().map((m) => m.source))].filter((s) => s !== story.source);
      return { story, also };
    })
    .sort((x, y) => time(y.story) - time(x.story));
}

/**
 * Items grouped by industry: the reader's followed industries first, then the industries with the most items,
 * then by name; items with no industry last. Each group keeps its items in the order given.
 */
export function groupByIndustry<T>(items: T[], slugOf: (t: T) => string | null, follows: Set<string>, nameOf: (slug: string) => string): { slug: string | null; items: T[] }[] {
  const by = new Map<string | null, T[]>();
  for (const it of items) {
    const s = slugOf(it) || null;
    (by.get(s) ?? by.set(s, []).get(s)!).push(it);
  }
  const rank = (s: string | null) => (s === null ? 2 : follows.has(s) ? 0 : 1);
  return [...by.entries()]
    .map(([slug, its]) => ({ slug, items: its }))
    .sort((x, y) => rank(x.slug) - rank(y.slug) || y.items.length - x.items.length || (x.slug && y.slug ? nameOf(x.slug).localeCompare(nameOf(y.slug)) : 0));
}

// NSE's catch-all subjects: the subject says nothing, the summary says what happened.
const CATCH_ALL = new Set(["General Updates", "Updates", "Press Release", "Press Release (Revised)", "Outcome of Board Meeting"]);
// A full stop after one of these does not end the sentence ("Pvt. Ltd.", "Rs. 50").
const ABBREV = /\b(pvt|ltd|rs|no|co|inc|corp|mr|ms|mrs|dr|st|bros|viz|approx|govt|dept)$/i;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type HeadlineIn = { companyName: string; type: string; subject: string; summary: string };

/** The summary's first sentence, with the company's name (or "The Company") opening it. */
function firstSentence(summary: string): string {
  const t = summary.trim();
  const re = /\.\s+(?=[A-Z])/g;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    if (!ABBREV.test(t.slice(0, m.index))) return t.slice(0, m.index);
  }
  return t.replace(/\.$/, "");
}

/**
 * A catch-all filing told from its summary: "Affle 3i provides an update on the acquisition of Perion Network Ltd
 * by its wholly owned subsidiary". Null for any other subject, a results filing or an empty summary.
 */
export function filingSentence(f: HeadlineIn): string | null {
  if (!CATCH_ALL.has(f.subject.trim()) || f.type === "results") return null;
  const s = firstSentence(f.summary);
  if (!s) return null;
  const own = new RegExp(`^(the company|${escapeRe(f.companyName)}(\\s+(limited|ltd\\.?))?)\\b\\s*`, "i");
  return own.test(s) ? s.replace(own, `${f.companyName} `).trim() : `${f.companyName}: ${s}`;
}

/**
 * A filing as a story line: "Alpha Tech: Bagging/Receiving of orders/contracts (10% of FY26 revenue)", or the
 * summary's first sentence for a catch-all subject. "Value not stated" stays on the filings desk, out of headlines.
 */
export function filingHeadline(f: HeadlineIn & { sizeLine: string | null }): string {
  const base = filingSentence(f) ?? `${f.companyName}: ${f.type === "results" ? "quarterly results filed" : f.subject}`;
  const size = (f.sizeLine ?? "").split(" · ").filter((p) => p && p !== "Value not stated").join(" · ");
  return size ? `${base} (${size})` : base;
}
