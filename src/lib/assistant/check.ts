// The checks an AI-written answer passes before anyone sees it. Every figure in it must be one our
// lookups returned (or the reader typed), in the same kind of unit, and, where the sentence names a
// company, on a line about that company. No buy or sell advice.

export type Num = { value: number; decimals: number; scale: number; unit: "pct" | "money" | "plain" };

const NUMBER = /(₹|\bRs\.?\s?)?\s?(\d[\d,]*(?:\.\d+)?)(?:\s?(%|per ?cent\b|percent\b|percentage points?\b|pts?\b|points?\b|lakh crore\b|lakh cr\b|L Cr\b|crore\b|cr\b))?/gi;

/** Every number in the text with its unit; money in crore whatever way it is written. */
export function numbersIn(text: string): Num[] {
  return [...text.matchAll(NUMBER)].map((m) => {
    const digits = m[2].replace(/,+$/, "").replace(/,/g, "");
    const unit = (m[3] ?? "").toLowerCase();
    const scale = /^(lakh cr|l cr)/.test(unit) ? 100_000 : 1;
    return {
      value: Number(digits) * scale,
      decimals: digits.includes(".") ? digits.split(".")[1].length : 0,
      scale,
      unit: /cr/.test(unit) || (m[1] && !unit) ? "money" : unit ? "pct" : "plain",
    };
  });
}

/** `said` is `given`, or `given` rounded to the decimals `said` is written with. */
function same(said: Num, given: Num): boolean {
  if (said.unit !== given.unit && said.unit !== "plain" && given.unit !== "plain") return false;
  // A bare number may stand for any figure (a P/E, a year); a figure with a unit needs that unit.
  if (said.unit !== "plain" && given.unit === "plain") return false;
  return Math.abs(said.value - given.value) <= 0.5 * 10 ** -said.decimals * said.scale + 1e-9;
}

// Names and labels that carry a number but state no figure: indices, "52-week high", "1-year return", "5G", "Semicon 2.0".
const LABELS = /\b(?:nifty\s*(?:midcap|smallcap)?\s*\d+|sensex\s*30|\d+-(?:year|month|week|day|slide)|\d+[YMWD]|[2-6]G|semicon\s*2\.0)\b/gi;
// First words of company names that ordinary sentences about markets also use.
const COMMON = new Set("data power life star capital global united national indian india bank home action general green solar steel motor industrial premier prime standard supreme universal central city eternal happiest popular one five the".split(" "));
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parts = (name: string) => name.split(/[\s(]+/);
/** "sun phar" for Sun Pharmaceutical Industries: its first word and the start of its second. */
const two = (name: string) => `${parts(name)[0]} ${(parts(name)[1] ?? "").slice(0, 4)}`.toLowerCase();

/**
 * The ways a sentence may name a company: its full name and, for one the lookups gave, its first word or
 * its first word with the start of its second ("Polycab", "Sun Pharma") where no other covered name shares them.
 */
function forms(name: string, all: string[], short: boolean): RegExp {
  const out = [escape(name)];
  if (short) {
    const [first, second = ""] = parts(name);
    const only = (f: (n: string) => string) => all.filter((n) => f(n) === f(name)).length === 1;
    if (first.length >= 3 && !/^\d/.test(first) && !COMMON.has(first.toLowerCase()) && only((n) => parts(n)[0].toLowerCase())) out.push(escape(first));
    if (second.length >= 3 && only(two)) out.push(`${escape(first)}\\s+${escape(second.slice(0, 4))}\\w*`);
  }
  return new RegExp(`(?<![\\w&])(?:${out.join("|")})(?![\\w&])`, "i");
}

// Full stops in "Rs. 5", "3.5" and "Ltd. " are not sentence ends.
const sentences = (text: string) => text.split(/(?<=[^\s.]{2}[.!?])(?<!\b(?:Rs|Ltd|Co|vs|No)\.)\s+/).filter((s) => s.trim());

const ADVICE =
  /\b(?:(?:you|investors?|readers?) (?:should|could|may want to|might want to) (?:buy|sell|hold|invest|accumulate|avoid|book)|(?:i|we|nextresearch) (?:recommend|suggest)s? (?:buying|selling|holding|investing|that you)|(?:good|great|strong|safe|best) (?:stock |time |one )?to (?:buy|sell|invest)|worth (?:buying|selling)|target price|price target|(?:buy|sell|hold) (?:rating|call)|(?:will|is going to|is set to|is likely to) (?:rise|fall|go up|go down|rally|outperform|double))\b/i;
const DECLINES = /\b(?:can(?:'|’)?t|cannot|can not|does(?:n(?:'|’)?t| not)|do(?:n(?:'|’)?t| not)|not|no|never|without)\b/i;

/** What is wrong with an answer, in words the model can act on; empty when it may be shown. */
export function problemsWith(answer: string, given: { facts: string[]; names: string[]; question: string; covered?: string[] }): string[] {
  const out: string[] = [];
  if (!answer.trim()) return ["The answer is empty."];
  if (answer.length > 1_200) out.push("The answer is too long: keep it under 120 words.");
  // Every covered company the answer or the facts name, not only the ones looked up: a figure pinned to
  // a company nobody looked up must fail.
  const looked = new Set(given.names);
  const all = [...new Set([...given.names, ...(given.covered ?? [])])];
  const text = [answer, given.question, ...given.facts].join("\n").toLowerCase();
  const names = all.filter((n) => looked.has(n) || text.includes(n.toLowerCase())).sort((a, b) => b.length - a.length);
  const matchers = names.map((name) => ({ name, re: forms(name, all, looked.has(name)) }));
  const stripNames = (s: string) => matchers.reduce((t, m) => t.replace(new RegExp(m.re.source, "gi"), " "), s).replace(LABELS, " ");
  const lines = given.facts.flatMap((f) => f.split("\n")).map((text) => ({
    about: new Set(matchers.filter((m) => m.re.test(text)).map((m) => m.name)),
    // "Rs. 18,88,45,808" in a filing may be written as ₹18.9 crore.
    nums: numbersIn(stripNames(text)).flatMap((n) => (n.unit === "money" && n.value >= 1_000_000 ? [n, { ...n, value: n.value / 10_000_000 }] : [n])),
  }));
  const asked = numbersIn(stripNames(given.question));
  for (const s of sentences(answer)) {
    if (ADVICE.test(s) && !DECLINES.test(s)) out.push(`This reads as advice or a forecast, which NextResearch does not give: "${s.trim()}"`);
    const about = matchers.filter((m) => m.re.test(s)).map((m) => m.name);
    const open = about.length ? lines.filter((l) => !l.about.size || about.some((n) => l.about.has(n))) : lines;
    for (const n of numbersIn(stripNames(s))) {
      if (asked.some((g) => same({ ...n, unit: "plain" }, g))) continue;
      if (!open.some((l) => l.nums.some((g) => same(n, g))))
        out.push(`${n.value / n.scale}${n.unit === "pct" ? "%" : ""} in "${s.trim()}" is not a figure the lookups gave${about.length ? ` for ${about.join(" or ")}` : ""}.`);
    }
  }
  return [...new Set(out)];
}
