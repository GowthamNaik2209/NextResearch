// Pure comment rules for the blog: cleaning and the tip filter. No DB, no React.

export const COMMENT_MAX = 1000;
export const COMMENTS_PER_HOUR = 10;

/** Trim, normalise line breaks, collapse 3+ newlines to 2. Null if empty or too long. */
export function cleanComment(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw
    .replace(/\r\n?/g, "\n")
    .trim()
    .replace(/\n{3,}/g, "\n\n");
  if (s.length === 0 || s.length > COMMENT_MAX) return null;
  return s;
}

const UNITS = "lakh|crore|cr|trillion|bn|billion|mn|million|k";
const NUM = "\\d[\\d,]*(?:\\.\\d+)?";

const TIP_PATTERNS: RegExp[] = [
  /\b(?:buy|sell|accumulate|multi-?bagger)\b/i,
  /\bstop[\s-]?loss\b/i,
  /\b(?:sl|tp)\s*:?\s*\d/i,
  // a bare year ("target of 2030") is a date, not a price
  /\btargets?\s*(?:price\s*)?(?:of|at|is|:)?\s*(?:₹|rs\.?)?\s*(?!20\d\d\b(?![,.]?\d))\d/i,
  // "entry"/"exit" only when a number follows within 3 words
  new RegExp(`\\b(?:entry|exit)\\b(?:\\s+[^\\s\\d]+){0,3}?\\s+(?:₹|rs\\.?)?\\s*\\d`, "i"),
  // a rupee price; sizes like "₹8 lakh crore" are fine
  // "₹23 of every ₹100" and "₹17 per ₹100" are shares of sales, not prices
  new RegExp(`(?<!\\b(?:every|per)\\s)(?:₹|\\brs\\.?)\\s*${NUM}(?![,.]?\\d)(?!\\s*(?:${UNITS})\\b)(?!\\s+(?:of\\s+every|per)\\s+(?:₹|rs\\.?))`, "i"),
];

/** True when a comment reads like a buy/sell tip and should be held for review. */
export function looksLikeTip(body: string): boolean {
  return TIP_PATTERNS.some((re) => re.test(body));
}
