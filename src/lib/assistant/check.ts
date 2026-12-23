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
function formsOf(looked: Set<string>, covered: Record<string, string[]>, baskets: string[] = []): Form[] {
  const all = [...new Set([...looked, ...Object.keys(covered)])];
  const count = (f: (n: string) => string) => all.reduce((m, n) => m.set(f(n), (m.get(f(n)) ?? 0) + 1), new Map<string, number>());
  const first = (n: string) => parts(n)[0].toLowerCase();
  const firsts = count(first);
  const twos = count(two);
  const form = (name: string, text: string, src: string, anyCase: boolean): Form => ({ name, text: text.toLowerCase(), re: new RegExp(`(?<![\\w&])(?:${src})(?![\\w&])`, anyCase ? "gi" : "g") });
  const companies = all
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
    .concat(basketForms(baskets, covered, false));
  // A name said to be a basket's is the basket's, whatever company or industry it is called after.
  return [
    ...basketForms(baskets, covered, true),
    // The longest form claims its words first: "SBI Life Insurance" is not the State Bank.
    ...companies.sort((x, y) => y.text.length - x.text.length),
  ];
}

const OWN = "basket ";
const isBasket = (name: string) => name.startsWith(OWN);
/**
 * How a sentence names one of the reader's baskets. `said`: in quotes or with the word basket, in full, without
 * its "My ... basket", or by a word no other of them has ("your shipbuilding basket"). Otherwise by its bare name.
 */
function basketForms(baskets: string[], covered: Record<string, string[]>, said: boolean): Form[] {
  const own = [...new Set(baskets)];
  const core = (b: string) => b.replace(/^my\s+|\s*\bbasket$/gi, "").trim();
  const form = (b: string, text: string, src: string, flags: string): Form => ({ name: OWN + b, text: text.toLowerCase(), re: new RegExp(src, flags) });
  if (!said) {
    const taken = new Set(Object.entries(covered).flatMap(([n, others]) => [n, ...others]).map((x) => x.toLowerCase()));
    return own.filter((b) => !taken.has(b.toLowerCase())).map((b) => form(b, b, `(?<![\\w&])${escape(b)}(?![\\w&])`, "g"));
  }
  const full = own.flatMap((b) => [...new Set([b, core(b)])].filter(Boolean).map((v) => form(b, v, `["“'‘]${escape(v)}(?:\\s+basket)?["”'’](?:\\s+basket\\b)?|(?<![\\w&])${escape(v)}\\s+basket\\b`, "gi")));
  const words = (b: string): string[] => core(b).toLowerCase().match(/\p{L}{4,}/gu) ?? [];
  const part = own.flatMap((b) => [...new Set(words(b))].filter((w) => own.every((o) => o === b || !words(o).includes(w))).map((w) => form(b, w, `(?<![\\w&])${w}\\b[\\w\\s&'’-]{0,40}?\\bbasket\\b`, "gi")));
  const long = (x: Form, y: Form) => y.text.length - x.text.length;
  return [...full.sort(long), ...part.sort(long)];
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
const ANY_FALL = new RegExp(`\\b(?:${FELL}|falls?|falling|declin\\w+|drops?|below|under|behind|trail\\w*|lag\\w*|lower|lowest|weak\\w*|worst|negative|loss(?:es)?|selling|sales|outflows?|pulled|withdrew|exited|cuts?|cutting|reduc\\w*|trim\\w*|pared|lowered|decreas\\w*|narrow\\w*|dip\\w*|eased|easing|sellers?|shrink\\w*|off|underperform\\w*|drawdowns?|red)\\b`, "i");
// Said of institutions and of deals, nouns count too: "FII selling came to", "a ₹4,838 Cr buy", "was bought by".
const IN = `${ROSE}|buy|buys|buying|buyers?|purchas(?:e|es|ed|ing)|inflows?|put(?:ting)? in|poured in|picked up|came in|uptick|increase|rise|gain`;
const OUT = `${FELL}|sell|sells|selling|sellers?|sale|outflows?|pull(?:ed|ing) out|took out|withdrew|withdrawn|withdrawing|offload(?:ed|ing)|dump(?:ed|ing)|exit(?:ed|ing|s)?|cuts|reduction|decrease|fall|drop|decline|dip`;
const FLOW = new RegExp(`\\b(?:(${IN})|(${OUT}))\\b`, "gi");
// A clause that has moved on from the verb before it: "FIIs cut their stake, but the stock returned 12.9%".
const TURN = /;|\b(?:while|whereas|but|though|although|yet|even)\b/i;
const PAUSE = /,|\b(?:and|with|as|after|before)\b/i;
const STATES = /\b(?:return(?:ed|s)?|has|have|had|is|are|was|were|holds?|holdings?|owns?|trades?|reported|posted|reached|stood|stands|growth|revenue|profit|margins?|P\/?E|ROCE|ROE|price|deal|change|worth)\b/i;
const movedOn = (since: string) => TURN.test(since) || (PAUSE.test(since) && STATES.test(since));
/** Which way a sentence says a figure went: by its sign, or by the verb leading up to it. `flow`: it is money or a stake changing hands. */
function direction(r: Read, i: number, flow = false): -1 | 0 | 1 {
  if (r.nums[i].sign) return r.nums[i].sign;
  const after = r.text.slice(r.nums[i].end, r.nums[i + 1]?.at);
  if (AFTER_FALL.test(after)) return -1;
  if (AFTER_RISE.test(after)) return 1;
  const next = flow ? FLOW_AFTER.exec(after) : null;
  if (next) return next[1] ? 1 : -1;
  const before = gap(r, i);
  const last = [...before.matchAll(flow ? FLOW : DIRECTION)].at(-1);
  return !last || movedOn(before.slice(last.index + last[0].length)) ? 0 : last[1] ? 1 : -1;
}

// Foreign and domestic institutions' figures sit side by side on a line, so whose each one is counts too.
type Holder = "fii" | "dii";
const WHO = "(?=[- ]+(?:institution|investor|portfolio|mutual|fund|money|capital|hold|stake|own|buy|sell|inflow|outflow)|\\s*(?:[,.;)]|$|and\\b))";
const HOLDER = `(?:(FIIs?|FPIs?|(?:foreign|overseas|offshore)${WHO})|(DIIs?|mutual funds|insurers|insurance companies|(?:domestic|local)${WHO}))\\b`;
const HOLDERS = new RegExp(`\\b${HOLDER}`, "gi");
/** Named after its figure: "44.5% by domestic institutions", "39.4% foreign-owned", "₹25,190 Cr (FII)", "44.5% of it is held by DIIs", "the 44.5% that DIIs hold". */
const HOLDER_NEXT = new RegExp(
  `^(?:\\s(?:(?:held|owned|by|for|with|from)\\s)*|\\s*\\(\\s*|(?:(?!\\b(?:and|while|but)\\b)[^.,;])*?\\b(?:(?:held|owned|bought|sold|put in|buying|selling|inflows|outflows|is|are|was|were)\\s+(?:by|with|from)|that)\\s+)(?:the\\s+)?${HOLDER}`,
  "i",
);
/** "₹5,952 Cr of net buying", "a 1.9-point cut", "the ₹778 Cr FIIs sold", "₹25,190 Cr was bought". */
const FLOW_AFTER = new RegExp(`^(?:(?:-points?)?\\s+(?:(?:worth\\s+)?of\\s+)?(?:net\\s+)?(?:(?:that\\s+)?${HOLDER.replace(/\((?!\?)/g, "(?:")}\\s+)?|[^.,;]{0,40}?\\b(?:was|were|been)\\s+)(?:(${IN})|(${OUT}))\\b`, "i");
// Once a sentence or a table line turns to one of these, the figure is no institution's stake.
const NOT_A_STAKE = /\||\b(?:P\/?E|P\/?B|ROCE|ROE|RSI|beta|times|earnings|revenue|profit|margins?|market cap|return(?:ed|s)?|trades?|yield|price|deals?|valued?)\b/gi;
const kindsIn = (s: string) => new Set([...s.matchAll(HOLDERS)].map((m): Holder => (m[1] ? "fii" : "dii")));
const only = (k: Set<Holder>) => (k.size === 1 ? [...k][0] : null);
/** Whose holding each figure in a line is, or null where the line doesn't settle it ("FIIs and DIIs hold 38% and 44%"). */
function holdersOf(r: Read): (Holder | null)[] {
  const all = kindsIn(r.text);
  if (!all.size) return r.nums.map(() => null);
  const first = r.text.search(HOLDERS);
  let now: Holder | null = null;
  let off = false;
  let from = 0;
  return r.nums.map((n, i) => {
    const before = r.text.slice(Math.min(from, n.at), n.at);
    from = n.end;
    const who = [...before.matchAll(HOLDERS)].at(-1);
    if (who) {
      now = only(kindsIn(before));
      off = false;
    }
    if ([...before.matchAll(NOT_A_STAKE)].some((m) => m.index > (who?.index ?? -1))) off = true;
    const rest = r.text.slice(n.end, r.nums[i + 1]?.at);
    const next = HOLDER_NEXT.exec(rest);
    if (next) {
      // Spent on this figure: "38.0% is held by FIIs and 44.5% is ..." says nothing yet of the second.
      from = n.end + next[0].length;
      now = null;
      return next[1] ? "fii" : "dii";
    }
    if (off || /^\s?(?:x|times)\b/i.test(rest)) return null;
    return n.at < first ? (only(all) ?? only(kindsIn(rest))) : (now ?? only(all));
  });
}

// A basket's return, its lead over the Nifty 50, its deepest fall and a stock's move since it was added are all
// percentages on one line, so each keeps its own kind.
type Kind = "return" | "lead" | "fall" | "since";
const KINDS = /\blargest fall on the way\b|\bsince it was added to the basket\b/;
const LEADS = /\b(?:(ahead|beat(?:s|ing|en)?|outperform\w*|outpac\w*|more than|above|led)|(behind|trail\w*|lag\w*|underperform\w*|less than|below))\b/gi;
const FALL_BEFORE = /\b(?:drawdown|(?:largest|biggest|deepest|steepest|worst|maximum|max)\s+(?:fall|drop|decline|dip)|fall on the way|at (?:its|the) worst|from (?:its|a|the) peak)\b/i;
const FALL_AFTER = /^\s*(?:points?\s+)?(?:(?:largest|biggest|deepest|peak-to-trough|maximum|max)\s+)?(?:drawdown|fall|drop|dip)\b|^\s*(?:at (?:its|the) worst|on the way|at one point|from (?:its|a|the) peak)\b/i;
const SINCE_ADDED = /\bsince\b[^.;,\d]*\b(?:add(?:ed|ing)|put|includ\w+|joined)\b/i;
/** What each percentage in a sentence or line is of, for a basket or a stock in one. */
function basketKinds(r: Read): Kind[] {
  const opens = SINCE_ADDED.test(r.text.slice(0, r.nums[0]?.at ?? 0));
  let spent = false;
  return r.nums.map((n, i) => {
    const before = gap(r, i);
    const after = r.text.slice(n.end, r.nums[i + 1]?.at);
    const since = SINCE_ADDED.exec(after);
    const wasSpent = spent;
    spent = !!since;
    if (since && !/^\s*(?:over|in|across)\b/i.test(after)) return "since";
    if (FALL_AFTER.test(after) || FALL_BEFORE.test(before)) return "fall";
    if (/p(?:oin)?ts?\b/i.test(n.raw) || (/\bby\s*$/i.test(before) && before.search(LEADS) >= 0)) return "lead";
    if (opens && !/^\s*(?:over|in the (?:past|last))\b/i.test(after)) return "since";
    return !wasSpent && SINCE_ADDED.test(before) ? "since" : "return";
  });
}
/** Ahead of the index or behind it, by the word nearest the figure. */
function leadWay(r: Read, i: number): -1 | 0 | 1 {
  const m = [...gap(r, i).matchAll(LEADS)].at(-1) ?? [...r.text.slice(r.nums[i].end, r.nums[i + 1]?.at).matchAll(LEADS)][0];
  return !m ? 0 : m[1] ? 1 : -1;
}

// "FIIs cut their stakes in 4 of your 7 stocks": how many stocks, which is no percentage, and out of how many.
const COUNTED = /^\s+(?:out\s+)?(?:of\s+(?:your|the|those|these|them|all|\d)|(?:of\s+)?(?:(?:your|saved|watchlist|covered|listed)\s+)*(?:stocks?|companies|names|holdings|baskets)\b)/i;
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
  const before = direction(r, i, true);
  if (before) return before;
  const next = r.nums.findIndex((_, j) => j > i && !isTotal(r, j));
  const m = [...r.text.slice(r.nums[i].end, next < 0 ? undefined : r.nums[next].at).matchAll(FLOW)][0];
  return !m ? 0 : m[1] ? 1 : -1;
}
// Our own counts of the reader's stocks and baskets: "4 of the 6 saved stocks are up since being saved."
const OWN_COUNT = /^\d+ of the \d+ (?:saved )?(?:stocks?|baskets?) (?:is|are) (?:up|down)\b/;
const OWN_WAYS = new RegExp(`\\b(?:(${ROSE}|higher|green|above|positive|in profit)|(${FELL}|lower|red|below|negative|at a loss))\\b`, "gi");
/** Which way a count of the reader's stocks went: the first such word after it, or else the last before it. */
function ownWay(r: Read, i: number): -1 | 0 | 1 {
  if (isTotal(r, i)) return 0;
  const next = r.nums.findIndex((_, j) => j > i && !isTotal(r, j));
  const after = [...r.text.slice(r.nums[i].end, next < 0 ? undefined : r.nums[next].at).matchAll(OWN_WAYS)][0];
  const m = after ?? [...gap(r, i).matchAll(OWN_WAYS)].at(-1);
  return !m ? 0 : m[1] ? 1 : -1;
}
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const SOME = WORDS.slice(2).join("|");
const OF_THEM = `\\s+of\\s+(?:your|the|those|these|them|all|\\d|${SOME})\\b`;
const COUNT_WORD = new RegExp(`(?<!\\b(?:other|last|first|every)\\s)\\b(?:(?<=\\b(?:only|just)\\s)one|${SOME})\\b(?=${OF_THEM}|\\s+(?:saved\\s+)?(?:stocks|companies|names)\\b|\\s*(?:[.,;]|$)|\\s+(?:and|while|but)\\b)`, "gi");
const A_COUNT = new RegExp(`\\b(?:\\d+|one|${SOME})${OF_THEM}`, "i");
/** "four of your seven stocks" as "4 of your 7 stocks". Other small number words ("three stocks: X, Y and Z") are how a list is introduced, not a figure. */
const inDigits = (s: string) => (A_COUNT.test(s) && !/\bboth\b/i.test(s) ? s.replace(COUNT_WORD, (w) => String(WORDS.indexOf(w.toLowerCase()))) : s);

const DEAL = /\((?:bulk|block) deal\b/i;
const WHOLE_MARKET = /^Whole market\b/;
const THEIRS = /\bwatch-?\s?list\b|\byour\b[^.;,]{0,60}\bbaskets?\b|\b(?:your|saved) (?:saved )?(?:stocks|companies)\b/i;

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

/** "ahead of the Nifty 50 by +55.6 pts": the word and the sign both say which way. */
export const LEAD_BY = /\b(ahead|behind)\b([^.;,]{0,40}?\bby )([+\-−–])(?=\d)/gi;

// "NextResearch has no...", "I can't...", "isn't available", "there is no what-if for...": the site or its data falling short.
const FALLS_SHORT = "(?:ha(?:s|ve) no|covers? no|do(?:es)?(?:n['’]t| not)|can(?:['’]t|not| not)|could(?:n['’]t| not)|is(?:n['’]t| not)|am not|lacks?)";
const LACKS = new RegExp(
  [
    `\\b(?:NextResearch(?:['’]s(?: [\\w-]+){1,3})?|(?<!Tier )I|[Ww]e|[Tt]he (?:[\\w&-]+ ){1,5}page)(?: [\\w-]+){0,2}? ${FALLS_SHORT}\\b`,
    "\\b(?:[Tt]here(?: is|['’]s| are) no|[Nn]o)\\b[^.]*\\b(?:NextResearch|what-ifs?|scenarios?)\\b",
    `\\b${FALLS_SHORT} (?:one of|in|on|part of|covered by|available on) NextResearch\\b`,
    "\\b(?:data|figures?|information|scenario|what-if)\\b(?: [\\w-]+){0,2}? (?:is|are)(?:n['’]t| not) (?:available|covered|given|listed)\\b",
    "\\b[Tt]his is(?:n['’]t| not) (?:a |investment )?(?:forecast|advice)\\b",
  ].join("|"),
);
// Asked about the site, the assistant or its models, "it doesn't" is the answer.
const ABOUT_US = /\bnextresearch\b|\bintel\b|\b(?:do|can|are|will|could) you\b(?! (?:please )?(?:tell|explain|show|give|list|compare|rank|help|find|name|say))|\b(?:forecast|advice|predict\w*|what-if|scenarios?)\b/i;
/** An answer that opens on what NextResearch lacks rather than on the answer. True as it may be, it is worth one rewrite. */
export function opensOnALack(answer: string, question: string): string | null {
  const first = sentences(answer)[0]?.trim() ?? "";
  return LACKS.test(first) && !ABOUT_US.test(question) ? `It opens on what NextResearch lacks or can't do: "${first}" Open on the answer itself.` : null;
}

// Earlier replies go back to the model without the lookups behind them, so it can take one it wrote from a
// lookup for a guess and tell the reader to ignore it.
const TAKES_BACK = /\bmy (?:\w+ ){0,2}(?:reply|replies|answers?|response|message)\b|\bthe (?:earlier|previous|prior) (?:reply|answer)\b|\bI (?:said|told you|gave|wrote|mentioned)\b|\bplease (?:set|put|leave|ignore|disregard)\b|\bI(?: had| have| did|['’]ve|['’]d)(?: not|n['’]t| never) (?:actually |yet )?(?:check|verif|look)\w*/i;
const ASKS_ABOUT_IT = /\byour (?:\w+ ){0,2}(?:reply|answers?|response|message)\b|\b(?:earlier|previous|prior|last|first) (?:reply|answer|response|message)\b|\byou (?:said|say|told|just|sure|mean|meant|mention(?:ed)?|check(?:ed)?|get|got)\b|\bis that (?:right|true|correct)\b|\bdouble[- ]check\b|\bwrong\b|\bmistake|\bcorrect\b/i;
/** A reply that comments on or withdraws an earlier one the reader didn't ask about. */
export function takesBack(answer: string, question: string): string | null {
  return TAKES_BACK.test(answer) && !ASKS_ABOUT_IT.test(question)
    ? "It comments on an earlier reply. Earlier replies were checked against the lookups when they were shown: answer only the new question."
    : null;
}

// How things usually go comes from general knowledge, which may carry no figure: a number beside it would pass
// for one of ours. "52-week high" and "5G" are names, not figures.
const GENERAL = /\b(?:usually|typically|generally|normally|often|tends? to|in general|as a rule|historically)\b/i;
const A_SPAN = new RegExp(`\\b(?:\\d+|${SOME})[- ](?:days|weeks|months|quarters|years)\\b|\\b(?:halv|doubl|tripl)(?:e|es|ed|ing)\\b`, "i");

// Measures a nearby figure is easily passed off as. One may be stated only if a lookup spoke of it.
const ALSO = [
  "CASA", "capital adequacy|CRAR", "NPAs?|non-performing", "NIMs?|net interest margins?", "promoters?", "P\\/?S|price[- ]to[- ]sales", "order ?books?|order backlog|backlog",
  "EBITDA", "ARPU", "AUM|assets under management", "provision coverage", "cost[- ]to[- ]income", "cash flows?", "dividends?", "debt|D\\/E|leverage", "interest cover(?:age)?", "market share", "P\\/?B|price[- ]to[- ]book", "PEG",
].map((x) => ({ on: new RegExp(`\\b(?:${x})\\b`, "i"), next: new RegExp(`^\\s*(?:of\\s+)?(?:${x})\\b`, "i") }));
/** A measure the sentence puts on this figure that no lookup mentioned. */
function unheardOf(r: Read, i: number, facts: string): string | null {
  const clause = gap(r, i).split(/[;,]|\b(?:and|while|but)\b/i).at(-1)!;
  const after = r.text.slice(r.nums[i].end);
  const hit = ALSO.find((x) => (x.on.test(clause) || x.next.test(after)) && !x.on.test(facts));
  return hit ? (hit.on.exec(clause) ?? hit.next.exec(after))![0].trim() : null;
}

// "the September 2026 quarter", "the quarter ended 30 Sep 2026", as "sep 2026".
const MONTH = "(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*";
const QUARTERS = new RegExp(`\\b${MONTH}\\s+(\\d{4})\\s+quarter\\b|\\bquarter\\s+(?:ended|ending|to)\\s+(?:in\\s+)?(?:\\d{1,2}\\s+)?${MONTH}\\s+(\\d{4})`, "gi");
const MONTHS = new RegExp(`\\b${MONTH}\\s+(\\d{4})\\b`, "gi");
const monthsIn = (s: string) => new Set([...s.matchAll(MONTHS)].map((m) => `${m[1]} ${m[2]}`.toLowerCase()));

// "beat the Nifty 50 by 55.1 pts", "trails the Nifty 50 by 77.0 pts": which way, and where the figure starts.
const LED = /\b(?:(ahead|beat\w*|outperform\w*|outpac\w*)|behind|trail\w*|lag\w*|underperform\w*)\b[^.;,\d]{0,20}?\bnifty\s*50\b[^.;,\d]{0,20}?\bby\s+(?:about\s+)?[+\-−–]?(?=\d)/gi;

/** What is wrong with an answer, in words the model can act on; empty when it may be shown. */
export function problemsWith(answer: string, given: { facts: string[]; names: string[]; question: string; /** Every covered company, with what else it is called. */ covered?: Record<string, string[]>; /** The reader's baskets the facts are about, by name. */ baskets?: string[] }): string[] {
  const out: string[] = [];
  if (!answer.trim()) return ["The answer is empty."];
  if (answer.length > 1_200) out.push("The answer is too long: keep it under 120 words.");
  // Every covered company the answer or the facts name, not only the ones looked up: a figure pinned to
  // a company nobody looked up must fail.
  const everything = [answer, given.question, ...given.facts].join("\n").toLowerCase();
  const forms = formsOf(new Set(given.names), given.covered ?? {}, given.baskets).filter((f) => everything.includes(f.text));

  // Each fact as who it is about and what it says. A line pairing several companies with their own figures
  // counts for each company separately. Row numbers and "5 shown" are the list's, not figures.
  const lines = given.facts
    .flatMap((f) => f.split("\n"))
    .flatMap((raw) => {
      const r = read(raw.replace(/^\d+\.\s/, "").replace(/, \d+ shown/, ""), forms);
      const holders = holdersOf(r);
      const market = WHOLE_MARKET.test(raw);
      const kinds = KINDS.test(raw) ? basketKinds(r) : [];
      const mine = OWN_COUNT.test(raw);
      const nums = r.nums.flatMap((n, i) => {
        const count = isCount(r, i);
        // A deal's value has no sign; the line says who bought and who sold.
        const deal = DEAL.test(raw);
        const way = n.sign || (mine ? ownWay(r, i) : count ? countWay(r, i) : deal ? direction(r, i) : 0);
        const x = { n, measure: measure(r, i, true), owner: ownerOf(r, n), holder: holders[i], count, total: count && isTotal(r, i), way, deal, market, kind: kinds[i] ?? null, mine };
        // "Rs. 18,88,45,808" in a filing may be written as ₹18.9 crore.
        return n.unit === "rupee" && n.value >= 1_000_000 ? [x, { ...x, n: { ...n, unit: "money" as const, value: n.value / 1e7 } }] : [x];
      });
      if (!paired(r)) return [{ about: new Set(r.names.map((n) => n.name)), nums }];
      return [null, ...new Set(r.names.map((n) => n.name))].map((name) => ({ about: new Set(name ? [name] : []), nums: nums.filter((x) => x.owner === name) }));
    });
  const asked = read(given.question, forms).nums;
  // Stock counts are held to the lookup's own only when it gave some.
  const heldCounts = lines.some((l) => l.nums.some((g) => g.count && g.holder));
  // "4 of the 6 saved stocks are up": counts that are no institution's.
  const ownCounts = lines.some((l) => l.nums.some((g) => g.mine));
  const ownTotals = new Set(lines.flatMap((l) => l.nums.filter((g) => g.mine && g.total).map((g) => g.n.value)));
  const factText = given.facts.join("\n");
  const factMonths = monthsIn(factText);
  const allBaskets = [...new Set(given.baskets)].map((b) => OWN + b);
  const inBaskets = forms.filter((f) => isBasket(f.name));
  const counted = heldCounts || ownCounts;

  let before: string[] = [];
  for (const s of sentences(answer).map((x) => (counted ? inDigits(x) : x))) {
    const r = read(s, forms);
    const holders = holdersOf(r);
    const theirs = THEIRS.test(s) && !/\bmarket\b/i.test(s);
    for (const [hit, word, , sign] of s.matchAll(LEAD_BY)) if ((word.toLowerCase() === "ahead") !== (sign === "+")) out.push(`"${hit}" in "${s.trim()}" says one way in words and the other by its sign.`);
    // A basket called "Top buys" is a name, not advice.
    const bare = inBaskets.reduce((x, f) => x.replace(f.re, (hit) => "_".repeat(hit.length)), s);
    const advice = ADVICE.exec(bare) ?? FORECAST.exec(r.text);
    if (advice && !DECLINES.test(s.slice(0, advice.index))) out.push(`This reads as advice or a forecast, which NextResearch does not give: "${s.trim()}"`);
    if (GENERAL.test(s) && (r.nums.length || A_SPAN.test(s))) out.push(`"${s.trim()}" puts a figure on how things usually go. General knowledge goes in words alone, and a lookup's figure in a sentence of its own.`);
    if (factMonths.size) for (const m of s.matchAll(QUARTERS)) if (!factMonths.has(`${m[1] ?? m[3]} ${m[2] ?? m[4]}`.toLowerCase())) out.push(`"${m[0]}" is not a quarter the lookups gave.`);
    const led = [...s.matchAll(LED)].map((m) => ({ at: m.index + m[0].length, way: m[1] ? 1 : -1 }));
    const named = [...new Set(r.names.map((n) => n.name))];
    // "Its ROCE is 77.4%" is about whoever the sentence before named.
    const spoken = allBaskets.length && /\bbaskets?\b/i.test(s);
    const last = before.filter(isBasket);
    const whole = named.length ? named : spoken ? (/\bbasket\b/i.test(s) && last.length ? last : allBaskets) : IT.test(s) ? before : [];
    if (named.length) before = named;
    const kinds = basketKinds(r);
    const companies = whole.filter((x) => !isBasket(x));
    const each = paired(r) && r.nums.every((n) => n.at > r.names[0].at);
    r.nums.forEach((n, i) => {
      const owner = ownerOf(r, n);
      // "In your G1 basket, MTAR returned 197%": a stock's figure, and the basket's own only right after its name.
      const about = each ? [owner!] : companies.length && companies.length < whole.length && !(owner && isBasket(owner)) ? companies : whole;
      if (asked.some((g) => same({ ...n, unit: "plain" }, g, null)) && (!about.length || AS_A_BAR.test(s))) return;
      const strange = unheardOf(r, i, factText);
      if (strange) return void out.push(`The lookups gave no ${strange} figure, so ${n.raw} can't be one: "${s.trim()}"`);
      const lead = led.find((l) => l.at >= n.at && l.at <= n.end)?.way ?? 0;
      if (lead && n.sign && n.sign !== lead) return void out.push(`${n.raw} in "${s.trim()}" says one way in words and the other by its sign.`);
      const near = NEAR.exec(r.text.slice(0, n.at))?.[1] ?? null;
      const kind = measure(r, i, false);
      const count = (holders[i] ? heldCounts : ownCounts) && isCount(r, i);
      // A plain "(8 stocks)" says nothing of which way they went, so it fits a sentence that does.
      const mineWay = count && !holders[i] ? ownWay(r, i) : 0;
      const countFits = (g: { count: boolean; total: boolean; way: number }) => g.count && (holders[i] ? (total ? g.total : !flow || (flow === g.way && !g.total)) : total || !mineWay || (!g.total && (g.way ? mineWay === g.way : !ownTotals.has(n.value))));
      const ledBy = kinds[i] === "lead" ? leadWay(r, i) : 0;
      const total = count && isTotal(r, i);
      const flow = count ? countWay(r, i) : direction(r, i, true);
      const verb = count ? flow : direction(r, i);
      const wayFor = (deal: boolean) => (holders[i] || deal ? flow : verb);
      const fits = lines.some(
        (l) =>
          (!about.length || !l.about.size || about.some((x) => l.about.has(x))) &&
          l.nums.some((g) => same(n, g.n, near) && (!kind || !g.measure || kind === g.measure) && !(holders[i] && g.holder && holders[i] !== g.holder) && !(theirs && g.market) && !(lead && g.n.sign && g.n.sign !== lead) && !(g.kind && n.unit === "pct" && g.kind !== kinds[i]) && (!count || countFits(g)) && (g.kind === "lead" && ledBy ? (n.sign || ledBy) === g.way && ledBy === g.way : count && !holders[i] ? true : !(g.way && wayFor(g.deal) && wayFor(g.deal) !== g.way) && !(g.n.sign < 0 && !wayFor(g.deal) && !ANY_FALL.test(s)))),
      );
      if (!fits) out.push(`${n.raw} in "${s.trim()}" is not a figure the lookups gave${about.length ? ` for ${about.join(" or ")}` : ""}${kind || flow || holders[i] ? ", as this sentence puts it" : ""}.`);
    });
  }
  return [...new Set(out)];
}
