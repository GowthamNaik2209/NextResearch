// The checks an AI-written answer passes before anyone sees it. Every figure in it must be one our
// lookups returned, in the same kind of unit, with the same sign and measure, and on a line about the
// company the sentence gives it to. No buy or sell advice. Pure text work: no data is read here.

import { ORDINARY } from "./names";

type Unit = "pct" | "money" | "rupee" | "usd" | "plain";
export type Num = { value: number; decimals: number; scale: number; unit: Unit; sign: -1 | 0 | 1; at: number; end: number; raw: string };

const NUMBER =
  /((?<![\w.%])[+\-−–])?(₹|\bRs\.?\s?|(?:\bUS)?\$)?((?<![\w%])[+\-−–])?\s?(\d[\d,]*(?:\.\d+)?)(?:\s?(%|per ?cent\b|percentage points?\b|pts?\b|points?\b|lakh crores?\b|lakh cr\b|L Cr\b|crores?\b|cr\b|lakhs?\b|million\b|mn\b|m\b|billion\b|bn\b|trillion\b|thousand\b))?/gi;

/** The unit and what one of it is worth: rupee money in crore, dollars in millions, plain numbers as they are. */
function unitOf(currency: string, word: string): [Unit, number] {
  const inr = /₹|rs/i.test(currency);
  const usd = /\$/.test(currency);
  if (/^(?:%|per|p(?:oin)?t)/.test(word)) return ["pct", 1];
  if (/cr/.test(word)) return [usd ? "usd" : "money", /^l/.test(word) ? 100_000 : 1];
  const times = /^lakh/.test(word) ? 1e5 : /^(?:million|mn)/.test(word) || (word === "m" && (inr || usd)) ? 1e6 : /^(?:billion|bn)/.test(word) ? 1e9 : word === "trillion" ? 1e12 : word === "thousand" ? 1e3 : 1;
  if (usd) return ["usd", times / 1e6];
  if (inr) return times >= 1e5 ? ["money", times / 1e7] : ["rupee", times];
  return ["plain", times];
}

/** Every number in the text with its unit; money in crore whatever way it is written. */
export function numbersIn(text: string): Num[] {
  const found = [...text.matchAll(NUMBER)].map((m) => ({ m, digits: m[4].replace(/,+$/, "").replace(/,/g, ""), currency: m[2] ?? "", word: (m[5] ?? "").toLowerCase(), end: m.index + m[0].length }));
  // "₹5,000-6,000 Cr" and "10 to 12%": both ends share the currency and the unit.
  found.forEach((a, i) => {
    const b = found[i + 1];
    if (!b) return;
    const joint = text.slice(a.end, b.m.index + b.m[0].search(/\S/));
    if (!/^\s?(?:-|–|—|to)\s?$/.test(joint) && !(/^\s?and\s?$/.test(joint) && /\bbetween\s*$/i.test(text.slice(0, a.m.index + a.m[0].search(/\S/))))) return;
    if (!a.word && b.word) a.word = b.word;
    if (a.currency && !b.currency) b.currency = a.currency;
  });
  return found.map(({ m, digits, currency, word, end }) => {
    const [unit, scale] = unitOf(currency, word);
    const s = m[1] ?? m[3];
    return { value: Number(digits) * scale, decimals: digits.includes(".") ? digits.split(".")[1].length : 0, scale, unit, sign: !s ? 0 : s === "+" ? 1 : -1, at: m.index, end, raw: m[0].trim() };
  });
}

// Words just before a figure that make it a round one, and which side of the true figure it may sit.
const NEAR = /\b(about|around|roughly|approximately|close to|some|almost|nearly|just (?:under|below)|just (?:over|above)|over|more than)\s*$/i;
const sameUnit = (said: Unit, given: Unit) => said === given || said === "plain" || (said === "rupee" && given === "plain");

/** `said` is `given`, or `given` rounded: to the decimals it is written with, or within 2% after "about". */
function same(said: Num, given: Num, near: string | null): boolean {
  if (!sameUnit(said.unit, given.unit)) return false;
  const off = said.value - given.value;
  if (Math.abs(off) <= 0.5 * 10 ** -said.decimals * said.scale + 1e-9) return true;
  if (!near || Math.abs(off) > 0.02 * given.value) return false;
  return /over|above|more/i.test(near) ? off < 0 : /almost|nearly|under|below/i.test(near) ? off > 0 : true;
}

// Names and labels that carry a number but state no figure: indices, "52-week high", "over 3 years", "top 5", "FY26", "Mk1A", "Kavach 4.0".
const LABELS =
  /\b(?:nifty\s*(?:midcap|smallcap)?\s*\d+|sensex\s*30|top \d+|\d+[- ](?:year|month|week|day|slide|quarter|session)s?|\d+[YMWD]|[2-6]G|(?:semicon|kavach|industry|web)\s*\d\.0|(?!Rs)[A-Za-z]+\d[\w.]*\w|(?!Rs)[A-Za-z]+\d)\b/gi;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const blank = (s: string, re: RegExp) => s.replace(re, (x) => " ".repeat(x.length));

const parts = (name: string) => name.split(/[\s(]+/);
/** "sun phar" for Sun Pharmaceutical Industries: its first word and the start of its second. */
const two = (name: string) => `${parts(name)[0]} ${(parts(name)[1] ?? "").slice(0, 4)}`.toLowerCase();

type Form = { name: string; text: string; re: RegExp };
/**
 * The ways a sentence may name each company: its full name, its first word with the start of its second
 * ("Sun Pharma"), its ticker and other names, and for one the lookups gave, its first word alone
 * ("Polycab"). A short form counts only where no other covered company shares it.
 */
function formsOf(looked: Set<string>, covered: Record<string, string[]>): Form[] {
  const all = [...new Set([...looked, ...Object.keys(covered)])];
  const count = (f: (n: string) => string) => all.reduce((m, n) => m.set(f(n), (m.get(f(n)) ?? 0) + 1), new Map<string, number>());
  const first = (n: string) => parts(n)[0].toLowerCase();
  const firsts = count(first);
  const twos = count(two);
  const form = (name: string, text: string, src: string, anyCase: boolean): Form => ({ name, text: text.toLowerCase(), re: new RegExp(`(?<![\\w&])(?:${src})(?![\\w&])`, anyCase ? "gi" : "g") });
  return all
    .flatMap((name) => {
      const out = [form(name, name, escape(name), true)];
      const plain = name.replace(/\s*\([^)]*\)/g, "").trim();
      if (plain !== name && all.every((n) => n === name || !n.startsWith(plain))) out.push(form(name, plain, escape(plain), true));
      const [a, b = ""] = parts(name);
      if (b.length >= 3 && twos.get(two(name)) === 1) out.push(form(name, `${a} ${b.slice(0, 4)}`, `${escape(a)}\\s+${escape(b.slice(0, 4))}\\w*`, looked.has(name)));
      if (looked.has(name) && a.length >= 3 && !/^\d/.test(a) && !ORDINARY.has(first(name)) && firsts.get(first(name)) === 1) out.push(form(name, a, escape(a), true));
      for (const x of covered[name] ?? []) out.push(form(name, x, escape(x), false));
      return out;
    })
    // The longest form claims its words first: "SBI Life Insurance" is not the State Bank.
    .sort((x, y) => y.text.length - x.text.length);
}

type Read = { text: string; names: { name: string; at: number }[]; nums: Num[] };
/** Who a line names and what figures it states. In `text` each name is a § and labels are blank. */
function read(line: string, forms: Form[]): Read {
  let text = line;
  const names: Read["names"] = [];
  const lower = line.toLowerCase();
  for (const f of forms) {
    if (!lower.includes(f.text)) continue;
    text = text.replace(f.re, (hit, at: number) => {
      names.push({ name: f.name, at });
      return "§".padEnd(hit.length, "\u200b");
    });
  }
  text = blank(text, LABELS);
  return { text, names: names.sort((a, b) => a.at - b.at), nums: numbersIn(text) };
}

/** "HBL Engineering 59.3% and Polycab 33.2%": every name followed by its own figures. */
function paired(r: Read): boolean {
  return new Set(r.names.map((n) => n.name)).size > 1 && r.names.every((n, i) => r.nums.some((x) => x.at > n.at && x.at < (r.names[i + 1]?.at ?? Infinity)));
}
const ownerOf = (r: Read, x: Num) => r.names.findLast((n) => n.at < x.at)?.name ?? null;

// Measures that are easily swapped for one another. A figure under one of these may not be given under another.
const MEASURES: [string, string][] = [
  ["roce", "ROCE|return on capital(?: employed)?"],
  ["roe", "ROE|return on equity"],
  ["pe", "P\\/?E(?: ratio)?|price[- ]to[- ]earnings"],
  ["pb", "P\\/?B|price[- ]to[- ]book"],
  ["yield", "dividend yield"],
  ["margin", "(?:net )?margin"],
  ["beta", "beta"],
  ["rsi", "RSI"],
];
const ANY_MEASURE = new RegExp(`\\b(?:${MEASURES.map(([, s]) => s).join("|")})\\b`, "gi");
const measureOf = (s: string) => MEASURES.find(([, re]) => new RegExp(`^(?:${re})$`, "i").test(s))![0];
const FILLER = /^(?:['’]s|[\s,:(|]|\b(?:of|is|at|was|stands|about|around|nearly|almost|just|only|a|an|the|over|under)\b)*$/i;

/** The text between the figure before this one and this one. */
const gap = (r: Read, i: number) => r.text.slice(i ? r.nums[i - 1].end : 0, r.nums[i].at);
/** The measure written right beside a figure ("a ROCE of 59.3%", "59.3% ROCE"), if one is. */
function measure(r: Read, i: number, loose: boolean): string | null {
  const before = gap(r, i);
  const hits = [...before.matchAll(ANY_MEASURE)];
  const last = hits.at(-1);
  if (last && (loose || (hits.length === 1 && FILLER.test(before.slice(last.index + last[0].length))))) return measureOf(last[0]);
  if (last || loose) return null;
  const after = new RegExp(`^x?\\s(?:${MEASURES.map(([, s]) => s).join("|")})\\b`, "i").exec(r.text.slice(r.nums[i].end));
  return after ? measureOf(after[0].replace(/^x?\s/i, "")) : null;
}

const ROSE = "rose|risen|gained|up(?! to\\b)|climbed|jumped|grew|grown|surged|rallied|advanced|bought|raised|raising|added|adding|increas(?:ed|ing)|lifted|boosted|net buy(?:ers?|ing)";
const FELL = "fell|fallen|lost|down|dropped|declined|slid|shed|slipped|shrank|sold|cut|cutting|reduced|reducing|trimmed|trimming|pared|lowered|decreased|narrowed|dipped|eased|net sell(?:ers?|ing)";
const DIRECTION = new RegExp(`\\b(?:(${ROSE})|(${FELL}))\\b`, "gi");
const AFTER_FALL = /^\s(?:fall|drop|decline|loss|lower|below)\b/i;
const AFTER_RISE = /^\s(?:rise|gain|jump|increase|higher)\b/i;
const ANY_FALL = new RegExp(`\\b(?:${FELL}|falls?|falling|declin\\w+|drops?|below|under|behind|trail\\w*|lag\\w*|lower|lowest|weak\\w*|worst|negative|loss(?:es)?|selling|sales|outflows?|pulled|withdrew|exited|cuts?|cutting|reduc\\w*|trim\\w*|pared|lowered|decreas\\w*|narrow\\w*|dip\\w*|eased|easing|sellers?|shrink\\w*|off)\\b`, "i");
/** Which way a sentence says a figure went: by its sign, or by the verb leading up to it. */
function direction(r: Read, i: number): -1 | 0 | 1 {
  if (r.nums[i].sign) return r.nums[i].sign;
  const after = r.text.slice(r.nums[i].end);
  if (AFTER_FALL.test(after)) return -1;
  if (AFTER_RISE.test(after)) return 1;
  const last = [...gap(r, i).matchAll(DIRECTION)].at(-1);
  return !last ? 0 : last[1] ? 1 : -1;
}

// Foreign and domestic institutions' figures sit side by side on a line, so whose each one is counts too.
type Holder = "fii" | "dii";
const HOLDER = "(?:(FIIs?|FPIs?|foreign(?=[- ]+(?:institution|investor|portfolio|fund|hold|stake|own|buy|sell)|\\s*(?:[,.;)]|$|and\\b)))|(DIIs?|domestic(?=[- ]+(?:institution|investor|mutual|fund|hold|stake|own|buy|sell)|\\s*(?:[,.;)]|$|and\\b))))\\b";
const HOLDERS = new RegExp(`\\b${HOLDER}`, "gi");
/** "44.5% by domestic institutions", "39.4% foreign-owned", "1.9 points for DIIs". */
const HOLDER_NEXT = new RegExp(`^\\s(?:(?:held|owned|by|for|with|from)\\s)*${HOLDER}`, "i");
const kindsIn = (s: string) => new Set([...s.matchAll(HOLDERS)].map((m): Holder => (m[1] ? "fii" : "dii")));
const only = (k: Set<Holder>) => (k.size === 1 ? [...k][0] : null);
/** Whose holding each figure in a line is, or null where the line doesn't settle it ("FIIs and DIIs hold 38% and 44%"). */
function holdersOf(r: Read): (Holder | null)[] {
  const all = kindsIn(r.text);
  if (all.size < 2) return r.nums.map(() => only(all));
  const first = r.text.search(HOLDERS);
  let now: Holder | null = null;
  return r.nums.map((n, i) => {
    const between = kindsIn(gap(r, i));
    if (between.size) now = only(between);
    const next = HOLDER_NEXT.exec(r.text.slice(n.end));
    if (next) return next[1] ? "fii" : "dii";
    return n.at < first ? only(kindsIn(r.text.slice(n.end, r.nums[i + 1]?.at))) : now;
  });
}

// "FIIs cut their stakes in 4 of your 7 stocks": how many stocks, which is no percentage, and out of how many.
const COUNTED = /^\s+(?:out\s+)?(?:of\s+(?:your|the|those|these|them|all|\d)|(?:of\s+)?(?:(?:your|saved|watchlist|covered|listed)\s+)*(?:stocks?|companies|names|holdings)\b)/i;
const isTotal = (r: Read, i: number) => /\b(?:of|across|among|your)(?:\s+(?:the|your|these|those|all))*\s*$/i.test(r.text.slice(0, r.nums[i].at));
function isCount(r: Read, i: number): boolean {
  const n = r.nums[i];
  if (n.unit !== "plain" || n.sign || n.decimals || n.scale !== 1 || n.value >= 1_000) return false;
  const after = r.text.slice(n.end);
  return COUNTED.test(after) || (/\b(?:in|of|all|only|just)\s*$/i.test(r.text.slice(0, n.at)) && /^\s*(?:$|[.,;:)]|(?:and|while|but)\b)/i.test(after));
}
/** Which way those stocks went: the verb before the count, or else the first after it ("in 4 of your 7, FIIs raised..."). */
function countWay(r: Read, i: number): -1 | 0 | 1 {
  if (isTotal(r, i)) return 0;
  const before = direction(r, i);
  if (before) return before;
  const next = r.nums.findIndex((_, j) => j > i && !isTotal(r, j));
  const m = [...r.text.slice(r.nums[i].end, next < 0 ? undefined : r.nums[next].at).matchAll(DIRECTION)][0];
  return !m ? 0 : m[1] ? 1 : -1;
}
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const COUNT_WORD = new RegExp(`(?<!\\b(?:other|last|first|every)\\s)\\b(?:(?<=\\b(?:only|just)\\s)one|${WORDS.slice(2).join("|")})\\b(?=\\s+(?:of\\s+(?:your|the|those|these|them|all|\\d|${WORDS.slice(2).join("|")})\\b|(?:saved\\s+)?(?:stocks|companies)\\b)|\\s*(?:[.,;]|$)|\\s+(?:and|while|but)\\b)`, "gi");
/** "four of your seven stocks" as "4 of your 7 stocks", in a sentence about institutions' stakes only. */
const inDigits = (s: string) => (kindsIn(s).size ? s.replace(COUNT_WORD, (w) => String(WORDS.indexOf(w.toLowerCase()))) : s);

const DEAL = /\((?:bulk|block) deal\b/i;
const WHOLE_MARKET = /^Whole market\b/;
const THEIRS = /\bwatch-?\s?list\b|\b(?:your|saved) (?:saved )?(?:stocks|companies)\b/i;

// Full stops in "Rs. 5", "3.5" and "Ltd. " are not sentence ends.
const sentences = (text: string) => text.split(/(?<=[^\s.]{2}[.!?])(?<!\b(?:Rs|Ltd|Co|vs|No|Dr)\.)\s+/).filter((s) => s.trim());

const ACT = "(?:buy|sell|hold|invest|accumulate|avoid|book)";
const ADVICE = new RegExp(
  `\\b(?:(?:you|investors?|readers?) (?:should(?: not|n['’]t)?|could|may want to|might want to) ${ACT}|(?:i|we|nextresearch) (?:recommend|suggest)s? (?:buying|selling|holding|investing|that you)|consider (?:buying|selling|adding|accumulating|investing)|(?:good|great|strong|safe|best) (?:stock |time |one )?to (?:buy|sell|invest)|(?:strong|better|good|clear|great|attractive|top) buys?|(?:is|looks like|remains) (?:still )?a (?:buy|sell)|worth (?:buying|selling|adding|owning)|(?:under|over)valued|target price|price target|(?:buy|sell|hold) (?:rating|call))\\b`,
  "i",
);
// "§ will rise", "the stock should double". A cost, a price of steel or a capacity may; a share may not.
const FORECAST = /(§\u200b*|\b(?:shares?|stocks?|share prices?|it|they|which)) (?:will|should|could|is going to|are going to|is set to|is likely to) (?:rise|fall|go up|go down|climb|rally|outperform)\b|\b(?:shares?|stocks?|share prices?) (?:will|should|could|is going to|is set to|is likely to) double\b/i;
const DECLINES = /\b(?:i|we|nextresearch|no one|nobody)\b[^.;]*?\b(?:can(?:['’]t|not| not)|does(?:n['’]t| not)|do(?:n['’]t| not)|won['’]t|never|can)\b/i;
// The sentence sets a typed number as a bar or denies it, rather than stating it as the company's own.
const AS_A_BAR = /\b(?:above|below|over|under|more|less|fewer|than|between|least|most|not|no|none|isn['’]t|cross\w*|exceed\w*|pass(?:es)?|meet)\b/i;
const IT = /\b(?:it|its|it['’]s|the company|the stock|the share)\b/i;

/** What is wrong with an answer, in words the model can act on; empty when it may be shown. */
export function problemsWith(answer: string, given: { facts: string[]; names: string[]; question: string; /** Every covered company, with what else it is called. */ covered?: Record<string, string[]> }): string[] {
  const out: string[] = [];
  if (!answer.trim()) return ["The answer is empty."];
  if (answer.length > 1_200) out.push("The answer is too long: keep it under 120 words.");
  // Every covered company the answer or the facts name, not only the ones looked up: a figure pinned to
  // a company nobody looked up must fail.
  const everything = [answer, given.question, ...given.facts].join("\n").toLowerCase();
  const forms = formsOf(new Set(given.names), given.covered ?? {}).filter((f) => everything.includes(f.text));

  // Each fact as who it is about and what it says. A line pairing several companies with their own figures
  // counts for each company separately. Row numbers and "5 shown" are the list's, not figures.
  const lines = given.facts
    .flatMap((f) => f.split("\n"))
    .flatMap((raw) => {
      const r = read(raw.replace(/^\d+\.\s/, "").replace(/, \d+ shown/, ""), forms);
      const holders = holdersOf(r);
      const market = WHOLE_MARKET.test(raw);
      const nums = r.nums.flatMap((n, i) => {
        const count = isCount(r, i);
        // A deal's value has no sign; the line says who bought and who sold.
        const way = n.sign || (count ? countWay(r, i) : DEAL.test(raw) ? direction(r, i) : 0);
        const x = { n, measure: measure(r, i, true), owner: ownerOf(r, n), holder: holders[i], count, total: count && isTotal(r, i), way, market };
        // "Rs. 18,88,45,808" in a filing may be written as ₹18.9 crore.
        return n.unit === "rupee" && n.value >= 1_000_000 ? [x, { ...x, n: { ...n, unit: "money" as const, value: n.value / 1e7 } }] : [x];
      });
      if (!paired(r)) return [{ about: new Set(r.names.map((n) => n.name)), nums }];
      return [null, ...new Set(r.names.map((n) => n.name))].map((name) => ({ about: new Set(name ? [name] : []), nums: nums.filter((x) => x.owner === name) }));
    });
  const asked = read(given.question, forms).nums;

  let before: string[] = [];
  for (const s of sentences(answer).map(inDigits)) {
    const r = read(s, forms);
    const holders = holdersOf(r);
    const theirs = THEIRS.test(s) && !/\bmarket\b/i.test(s);
    const advice = ADVICE.exec(s) ?? FORECAST.exec(r.text);
    if (advice && !DECLINES.test(s.slice(0, advice.index))) out.push(`This reads as advice or a forecast, which NextResearch does not give: "${s.trim()}"`);
    const named = [...new Set(r.names.map((n) => n.name))];
    // "Its ROCE is 77.4%" is about whoever the sentence before named.
    const whole = named.length ? named : IT.test(s) ? before : [];
    if (named.length) before = named;
    const each = paired(r) && r.nums.every((n) => n.at > r.names[0].at);
    r.nums.forEach((n, i) => {
      const about = each ? [ownerOf(r, n)!] : whole;
      if (asked.some((g) => same({ ...n, unit: "plain" }, g, null)) && (!about.length || AS_A_BAR.test(s))) return;
      const near = NEAR.exec(r.text.slice(0, n.at))?.[1] ?? null;
      const kind = measure(r, i, false);
      const count = holders[i] != null && isCount(r, i);
      const total = count && isTotal(r, i);
      const way = count ? countWay(r, i) : direction(r, i);
      const fits = lines.some(
        (l) =>
          (!about.length || !l.about.size || about.some((x) => l.about.has(x))) &&
          l.nums.some((g) => same(n, g.n, near) && (!kind || !g.measure || kind === g.measure) && !(holders[i] && g.holder && holders[i] !== g.holder) && !(theirs && g.market) && (!count || (g.count && (total ? g.total : !way || (way === g.way && !g.total)))) && !(g.way && way && way !== g.way) && !(g.n.sign < 0 && !way && !ANY_FALL.test(s))),
      );
      if (!fits) out.push(`${n.raw} in "${s.trim()}" is not a figure the lookups gave${about.length ? ` for ${about.join(" or ")}` : ""}${kind || way || holders[i] ? ", as this sentence puts it" : ""}.`);
    });
  }
  return [...new Set(out)];
}
