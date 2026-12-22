// Finding the page or the companies a name points at: "HBL", "sun pharma", "data center", "zepto ipo".
// Plain matching, not embeddings: the site's whole vocabulary is its search index.
import { getIpo } from "../ipo-content";
import { getSector, listSectors } from "../sector-content";
import { getCompanyPage } from "../sector-content/companies";
import { buildSearchIndex, type SearchEntry } from "../sector-content/stats";
import { guideTopic, matchGuide } from "./guide";

const STOP = new Set(["the", "and", "of", "for", "in", "on", "ltd", "limited", "india", "indian", "industries", "industry", "company", "co", "corp", "corporation"]);
// Aliases that name a kind of page, not one page: "ipo" means the IPO list.
const GENERIC = new Set(["ipo", "ipos"]);
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9&]+/).filter(Boolean);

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

/**
 * Where in the text an entry is named (word index), or -1. A name counts when it appears whole
 * ("Bharat Electronics"), or as its first word plus the start of its second ("sun pharma"); a short form
 * (ticker, initials) as a word of its own of 3+ letters, or written in capitals ("LT", "M&M").
 */
export function mentionAt(entry: Pick<SearchEntry, "kind" | "label" | "aliases" | "href">, text: string): number {
  const qw = words(text);
  if (entry.kind === "sector") {
    // A theme also goes by its slug ("pharma", "datacenter") or the start of its first word.
    const slug = entry.href.split("/")[2] ?? "";
    const first = words(entry.label)[0] ?? "";
    const i = qw.findIndex((w, k) => w === slug || (k + 1 < qw.length && w + qw[k + 1] === slug) || (w.length >= 5 && first.startsWith(w)));
    if (i >= 0) return i;
  }
  const lw = words(entry.label.replace(/\s+IPO$/i, "")).filter((w) => !STOP.has(w) && /[a-z0-9]{2}/.test(w));
  if (!lw.length) return -1;
  // Theme names are few and distinct, so one word names one. A company needs its whole name or its first
  // word plus the start of its second, or "tata" would match every Tata company.
  const one = lw.length === 1 || entry.kind === "sector";
  for (let i = 0; i < qw.length; i++) {
    if (qw[i] !== lw[0] || lw[0].length < 3) continue;
    if (one || (i + 1 < qw.length && qw[i + 1].length >= 4 && lw[1].startsWith(qw[i + 1]))) return i;
  }
  const caps = new Set(text.split(/[^A-Za-z0-9&]+/).filter((w) => w.length >= 2 && w === w.toUpperCase() && /[A-Z]/.test(w)).map((w) => w.toLowerCase()));
  for (const a of (entry.aliases ?? []).filter((x) => !GENERIC.has(x))) {
    const i = qw.indexOf(a);
    if (i >= 0 && (a.length >= 3 || caps.has(a))) return i;
  }
  return -1;
}

/** The pages a question is about, in the order it names them; the page the reader is on when it names none. */
export function findKeys(question: string, currentKey: string, index: SearchEntry[] = buildSearchIndex(), max = 4): string[] {
  const named = index
    .map((e) => ({ e, at: mentionAt(e, question), key: keyForHref(e.href) }))
    .filter((x) => x.at >= 0 && x.key)
    // The longer name wins at the same spot ("Tata Steel" over "Tata").
    .sort((a, b) => a.at - b.at || b.e.label.length - a.e.label.length)
    .map((x) => x.key!);
  const keys = [...new Set(named)];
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
  const index = buildSearchIndex();
  const lower = name.toLowerCase();
  const exact = index.find((e) => e.label.toLowerCase() === lower) ?? index.find((e) => e.aliases?.includes(lower));
  if (exact) return keyForHref(exact.href);
  const [first] = findKeys(name, "", index, 1);
  return first || null;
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
  const themes = buildSearchIndex().filter((e) => e.kind === "sector");
  const lower = w.toLowerCase();
  const hit = themes.find((e) => e.label.toLowerCase() === lower) ?? themes.find((e) => mentionAt(e, w) >= 0);
  const slug = hit ? keyForHref(hit.href)?.slice("sector:".length) : null;
  return slug && isLive(slug) ? slug : (listSectors().find((s) => !s.muted && s.name.toLowerCase().includes(lower) && lower.length >= 4)?.slug ?? null);
}
