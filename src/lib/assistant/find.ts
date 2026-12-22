// Finding the page or the companies a name points at: "HBL", "sun pharma", "data center", "zepto ipo".
// Plain matching, not embeddings: the site's whole vocabulary is its search index.
import { getIpo } from "../ipo-content";
import { getSector, listSectors } from "../sector-content";
import { getCompanyPage, listCompanyPages } from "../sector-content/companies";
import { buildSearchIndex, type SearchEntry } from "../sector-content/stats";
import { memoByFinancials } from "../financials/store";
import { guideTopic, matchGuide } from "./guide";
import { NOT_A_NAME, ORDINARY, otherNames } from "./names";

const STOP = new Set(["the", "and", "of", "for", "in", "on", "ltd", "limited", "india", "indian", "industries", "industry", "company", "co", "corp", "corporation"]);
// What readers call an industry that its name and slug don't say.
const THEMES: Record<string, string[]> = { banks: ["bank", "banking", "nbfc", "nbfcs", "lenders"], ev4w: ["ev", "evs"], datacenter: ["data center"], pharma: ["pharma"], itservices: ["it companies", "it stocks", "it sector"], defenceproc: ["defense"], metals: ["steel"], consumerbrands: ["retail"] };
/** Lower-case words; "HAL's" is HAL, and a centre is a center. */
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]s\b/g, "")
    .replace(/\bcentre/g, "center")
    .split(/[^a-z0-9&]+/)
    .filter(Boolean);

/** Where a search entry's link points, as a page key; null for a link to no page the assistant knows. */
export function keyForHref(href: string): string | null {
  const [path, query = ""] = href.split("?");
  const p = new URLSearchParams(query);
  const [, first, slug] = path.split("/");
  if (first === "ipos" && p.get("ipo")) return `ipo:${p.get("ipo")}`;
  // An unlisted company's entry opens its industry's map: the industry is what there are facts on.
  if (first === "sector" && slug) return `sector:${slug}`;
  if (first === "company" && slug) return `company:${slug}`;
  return null;
}

/** A page key's address. */
export function hrefForKey(key: string): string {
  const [kind, slug] = key.split(":");
  if (kind === "guide") return guideTopic(slug)?.href ?? "/";
  if (kind === "sector") return `/sector/${slug}`;
  if (kind === "company") return `/company/${slug}`;
  if (kind === "ipo") return `/ipos?ipo=${slug}`;
  if (kind === "ipos") return "/ipos";
  return "/";
}

type Entry = { key: string; kind: SearchEntry["kind"]; label: string; words: string[]; /** Other names, as words. */ also: { words: string[]; capsOnly: boolean }[]; /** Its first word names no other company and is no ordinary word. */ alone: boolean };

/** Every page with the ways a reader may name it. */
const entries = memoByFinancials((): Entry[] => {
  const pages = new Map(listCompanyPages().map((p) => [`company:${p.slug}`, p]));
  const firsts = new Map<string, number>();
  for (const p of pages.values()) firsts.set(words(p.name)[0], (firsts.get(words(p.name)[0]) ?? 0) + 1);
  // `loose`: names people use. The rest are initials from the search index, which count only in capitals.
  const said = (names: string[], loose: (n: string) => boolean = () => true) =>
    names.filter((n) => !NOT_A_NAME.has(n.toUpperCase())).map((n) => ({ words: words(n), capsOnly: n.length < 3 || ORDINARY.has(n.toLowerCase()) || !loose(n) })).filter((a) => a.words.length);
  return buildSearchIndex().flatMap((e): Entry[] => {
    const key = keyForHref(e.href);
    if (!key) return [];
    const label = e.kind === "ipo" ? e.label.replace(/\s+IPO$/i, "") : e.label;
    const w = words(label.replace(/\s*\([^)]*\)/g, ""));
    const slug = key.split(":")[1];
    if (e.kind === "sector") return [{ key, kind: e.kind, label, words: w, also: [slug, ...(THEMES[slug] ?? [])].map((n) => ({ words: words(n), capsOnly: false })), alone: true }];
    // An IPO goes by the names of the covered company it is ("Reliance Jio IPO").
    const page = pages.get(key) ?? [...pages.values()].find((p) => p.name === label);
    const spoken = new Set((page ? otherNames(page.ticker, page.name) : []).map((n) => n.toLowerCase()));
    const also = said([...new Set([...(e.aliases ?? []).filter((a) => a !== "ipo" && a !== "ipos"), ...spoken])], (n) => spoken.has(n) || n.length > 4);
    return [{ key, kind: e.kind, label, words: w, also, alone: e.kind === "company" && w[0].length >= 4 && !ORDINARY.has(w[0]) && firsts.get(w[0]) === 1 }];
  });
});

const startsAt = (text: string[], name: string[], i: number) => name.every((w, k) => text[i + k] === w);
/** Where in the text an entry is named and over how many words, or null: the longest way of naming it wins. */
function mention(e: Entry, text: string[], caps: Set<string>): { at: number; len: number } | null {
  let best: { at: number; len: number } | null = null;
  const found = (at: number, len: number) => {
    if (!best || len > best.len) best = { at, len };
  };
  // "Life Insurance Corporation" for ... of India: the words a reader leaves out.
  const core = e.words.filter((w) => !STOP.has(w));
  const ordinary = (w: string) => ORDINARY.has(w) || w.length < 3;
  for (let i = 0; i < text.length; i++) {
    if (startsAt(text, e.words, i) && (e.words.length > 1 || !ordinary(e.words[0]) || caps.has(e.words[0]))) found(i, e.words.length);
    if (core.length > 1 && startsAt(text, core, i)) found(i, core.length);
    if (core.length === 1 && !ordinary(core[0]) && text[i] === core[0]) found(i, 1);
    for (const a of e.also) if (startsAt(text, a.words, i) && (!a.capsOnly || a.words.every((w) => caps.has(w)))) found(i, a.words.length);
    if (e.kind === "sector") {
      // A theme also goes by the start of its first word ("semicon"), a plural ("data centers"), or its slug in two words.
      const slug = e.key.slice(7);
      if (text[i].length >= 5 && e.words[0].startsWith(text[i])) found(i, 1);
      if (i + 1 < text.length && (text[i] + text[i + 1]).replace(/s$/, "") === slug.replace(/s$/, "")) found(i, 2);
    } else {
      const [a, b = ""] = e.words;
      if (a.length >= 3 && text[i] === a && (text[i + 1]?.length ?? 0) >= 4 && b.startsWith(text[i + 1])) found(i, 2);
      if (e.alone && text[i] === a) found(i, 1);
    }
  }
  return best;
}

/** The pages a text names, in its order. A name inside a longer one ("bank" in "Kotak Bank") does not count. */
function named(text: string): Entry[] {
  const qw = words(text);
  const caps = new Set(text.split(/[^A-Za-z0-9&]+/).filter((w) => w.length >= 2 && w === w.toUpperCase() && /[A-Z]/.test(w)).map((w) => w.toLowerCase()));
  const ipo = /\bipos?\b/i.test(text);
  const hits = entries().flatMap((e) => {
    // Exchange names and the like only name an IPO when the text says IPO: "NSE filings" does not.
    const m = mention(e, qw, caps);
    return m && !(e.kind === "ipo" && !ipo && NOT_A_NAME.has(e.label.toUpperCase())) ? [{ e, ...m }] : [];
  });
  const first = (k: Entry["kind"]) => (k === "ipo" ? (ipo ? 0 : 2) : 1);
  return hits
    .filter((h) => !hits.some((o) => o.len > h.len && o.at <= h.at && o.at + o.len >= h.at + h.len))
    .sort((a, b) => a.at - b.at || b.len - a.len || first(a.e.kind) - first(b.e.kind) || a.e.label.length - b.e.label.length)
    .map((h) => h.e);
}

/** The pages a question is about, in the order it names them; the page the reader is on when it names none. */
export function findKeys(question: string, currentKey: string, max = 4): string[] {
  const keys = [...new Set(named(question).map((e) => e.key))];
  if (!keys.some((k) => k.startsWith("ipo:")) && /\bipos?\b/i.test(question)) keys.push("ipos");
  for (const t of matchGuide(question)) keys.push(`guide:${t.id}`);
  if (!keys.length) keys.push(currentKey);
  return keys.slice(0, max);
}

/** One page key for what the model asked to open: a key ("sector:datacenter"), or a name or ticker. */
export function resolveKey(what: string): string | null {
  const w = what.trim();
  const [kind, slug = ""] = w.split(":");
  if ((w === "ipos" || w === "platform") as boolean) return w;
  if (kind === "sector" && isLive(slug)) return w;
  if (kind === "company" && getCompanyPage(slug)) return w;
  if (kind === "ipo" && getIpo(slug)) return w;
  if (kind === "guide" && guideTopic(slug)) return w;
  if (isLive(w)) return `sector:${w}`;
  const name = slug && /^(sector|company|ipo|guide)$/.test(kind) ? slug.replace(/-/g, " ") : w;
  const lower = name.trim().toLowerCase();
  const all = entries();
  const exact = all.find((e) => e.kind !== "ipo" && e.label.toLowerCase() === lower);
  if (exact) return exact.key;
  // A ticker that is also a market word ("NSE", "OIL") names its company only when it is the whole of what was asked for.
  const ticker = listCompanyPages().find((p) => p.ticker === name.trim());
  if (ticker) return `company:${ticker.slug}`;
  // The start of just one company's name, whole words: "Power Finance", "Kotak Mahindra".
  const qw = words(name);
  const starts = qw.join("").length >= 4 ? all.filter((e) => e.kind === "company" && startsAt(e.words, qw, 0)) : [];
  if (starts.length === 1) return starts[0].key;
  const [first] = findKeys(name, "", 1);
  return first || null;
}

/** Companies a short name fits when it fits several: "Tata Motors" is two since the demerger, "HDFC" is four. */
export function couldBe(what: string): { key: string; name: string }[] {
  const qw = words(what);
  const all = entries().filter((e) => e.kind === "company");
  if (qw.join("").length < 4 || all.some((e) => e.label.toLowerCase() === what.trim().toLowerCase() || e.also.some((a) => a.words.join(" ") === qw.join(" ")))) return [];
  const fits = all.filter((e) => e.key.startsWith("company:") && startsAt(e.words, qw, 0));
  return fits.length > 1 && fits.length <= 8 ? fits.map((e) => ({ key: e.key, name: e.label })) : [];
}

/** A live industry, policy or index by its slug. */
export function isLive(slug: string): boolean {
  const s = getSector(slug);
  return !!s && !s.muted;
}

/** The industry, policy or index a name or slug points at. */
export function resolveSector(where: string): string | null {
  const w = where.trim().replace(/^sector:/, "");
  if (isLive(w)) return w;
  const lower = w.toLowerCase();
  const themes = entries().filter((e) => e.kind === "sector");
  const hit = themes.find((e) => e.label.toLowerCase() === lower) ?? named(w).find((e) => e.kind === "sector");
  const slug = hit?.key.slice("sector:".length);
  return slug && isLive(slug) ? slug : (listSectors().find((s) => !s.muted && s.name.toLowerCase().includes(lower) && lower.length >= 4)?.slug ?? null);
}
