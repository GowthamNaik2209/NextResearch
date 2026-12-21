// Old stories that Google News dates as new (Dec 2026: Q1 results, August AGMs and July earnings calls,
// dated to a December Sunday). The date the feed gives can't be trusted, so the headline is checked
// against it: a story about a quarter whose results season ended long before, or an event dated months
// earlier, is an old story. Pure, so it runs where news is fetched and where stored headlines are read.

const DAY_MS = 86_400_000;

// Results season: SEBI gives 45 days after a quarter (60 after the year's last), and the coverage trails
// on for a couple of weeks. A results story later than this is a repost.
const SEASON_DAYS = 60;
const YEAR_END_SEASON_DAYS = 75;

// An event (AGM, earnings call, record date, board meeting) dated this long before the story's date:
// the story is that old too.
const PAST_EVENT_DAYS = 60;

// Covered companies whose year does not end in March: their "Q4 FY2026" is a different quarter.
const NON_MARCH_YEAR = new Set(["ABB", "CASTROLIND", "SCHAEFFLER", "CRISIL", "KSB", "VESUVIUS", "SIEMENS", "ENRIN", "GILLETTE", "PGHH"]);

// "Q2FY27", "Q1 FY 27", "Q4 FY2026", "H1 FY27", "FY27 Q2".
const QUARTER = /\b(?:([QH])([1-4])\s?-?\s?FY\s?'?(20\d{2}|\d{2})|FY\s?'?(20\d{2}|\d{2})\s?-?\s?([QH])([1-4]))(?!\d)/gi;

const fullYear = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));

/** When a quarter's results season ends, for a year that ends in March: FY27 runs Apr 2026 - Mar 2027. */
function seasonEnd(kind: string, n: number, fy: number): number | null {
  const q = kind.toUpperCase() === "H" ? (n === 1 ? 2 : n === 2 ? 4 : 0) : n;
  if (q < 1 || q > 4) return null;
  // Quarter ends: Q1 30 Jun, Q2 30 Sep, Q3 31 Dec (of the year before), Q4 31 Mar.
  const end = q === 4 ? Date.UTC(fy, 2, 31) : Date.UTC(fy - 1, [5, 8, 11][q - 1], [30, 30, 31][q - 1]);
  return end + (q === 4 ? YEAR_END_SEASON_DAYS : SEASON_DAYS) * DAY_MS;
}

// A fine or a delay over an old quarter's results is news when it happens ("Fined for Q2 FY27 Results Delay").
const LATE_RESULTS = /\b(?:delay(?:ed|s)?|late|fine[ds]?|penalt(?:y|ies))\b/i;

function staleQuarter(headline: string, ts: number): boolean {
  if (LATE_RESULTS.test(headline)) return false;
  let latest = -Infinity;
  for (const m of headline.matchAll(QUARTER)) {
    const end = m[1] ? seasonEnd(m[1], Number(m[2]), fullYear(m[3])) : seasonEnd(m[5], Number(m[6]), fullYear(m[4]));
    if (end !== null) latest = Math.max(latest, end);
  }
  return latest > -Infinity && ts > latest;
}

const MONTH = "(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const DAY = "(\\d{1,2})(?:st|nd|rd|th)?(?![\\d%])";
const YEAR = "(?:,?\\s+(20\\d{2}))?";
// "Aug 28", "Sept 29", "January 18, 2027", "30 Jul 2026", "23 Jul". A date after "since" or "from" looks back
// ("up 40% since Aug 28") and says nothing about when the story ran.
// Case matters: "shares may 10x" is not 10 May.
const DATE = new RegExp(`(\\b(?:[Ss]ince|[Ff]rom|SINCE|FROM)\\s+)?\\b(?:${MONTH}\\.?\\s+${DAY}${YEAR}|${DAY}\\s+${MONTH}\\b\\.?${YEAR})`, "g");
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function stalePastDate(headline: string, ts: number): boolean {
  const now = new Date(ts);
  for (const m of headline.matchAll(DATE)) {
    if (m[1]) continue;
    const [month, day, year] = m[2] ? [m[2], m[3], m[4]] : [m[6], m[5], m[7]];
    const mi = MONTHS.indexOf(month.slice(0, 3).toLowerCase());
    const d = Number(day);
    if (mi < 0 || d < 1 || d > 31) continue;
    // No year: the one that puts the date nearest the story ("January 18" in a December story is next month's).
    const years = year ? [Number(year)] : [now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1];
    const when = years.map((y) => Date.UTC(y, mi, d)).sort((a, b) => Math.abs(a - ts) - Math.abs(b - ts))[0];
    if (when < ts - PAST_EVENT_DAYS * DAY_MS) return true;
  }
  return false;
}

/** True when the headline says the story is older than the date it carries (`ts`, epoch ms). */
export function isStaleHeadline(headline: string, ts: number, ticker = ""): boolean {
  if (!NON_MARCH_YEAR.has(ticker) && staleQuarter(headline, ts)) return true;
  return stalePastDate(headline, ts);
}
