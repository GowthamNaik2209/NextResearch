// Number and time formats for the Daily newspaper. Indian grouping, true minus (U+2212).
const MINUS = "−";
const grouped = (v: number, d: number) =>
  new Intl.NumberFormat("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

/** What a figure that is not a finite number prints as. */
export const NOT_AVAILABLE = "not available";

/**
 * |v| rounded to `d` decimals without binary-float drift (0.865 -> "0.87", not "0.86"). A value whose
 * string form is already exponential (5e-7, 1e21) cannot take the "e<d>" shift, so it is scaled instead:
 * a value below display precision comes out as zero. Finite input only.
 */
export function roundFixed(v: number, d: number): string {
  const a = Math.abs(v);
  const shifted = Number(`${a}e${d}`);
  return ((Number.isFinite(shifted) ? Math.round(shifted) : Math.round(a * 10 ** d)) / 10 ** d).toFixed(d);
}

/** "+0.87%" / "−5.39%"; below display precision the unsigned zero ("0.00%"); "not available" when not a finite number. */
export function signedPct(v: number, decimals: 1 | 2): string {
  if (!Number.isFinite(v)) return NOT_AVAILABLE;
  const s = roundFixed(v, decimals);
  if (Number(s) === 0) return `${(0).toFixed(decimals)}%`;
  return `${v > 0 ? "+" : MINUS}${s}%`;
}

/** "+₹684 cr", as the stored "In 30 seconds" lines and the morning email write it. */
export function signedCr(v: number): string {
  if (!Number.isFinite(v)) return NOT_AVAILABLE;
  const s = grouped(Math.abs(v), 0);
  if (s === "0") return "₹0 cr";
  return `${v > 0 ? "+" : MINUS}₹${s} cr`;
}

/** "+₹684 Cr": the same figure as the site's pages write crore. */
export const signedCrore = (v: number): string => signedCr(v).replace(/ cr$/, " Cr");

export function inrPrice(v: number): string {
  if (!Number.isFinite(v)) return NOT_AVAILABLE;
  return `₹${grouped(v, 2)}`;
}

const IST_TIME = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** "9:07 pm", always in Asia/Kolkata. */
export function timeIst(ts: number): string {
  const p = Object.fromEntries(IST_TIME.formatToParts(ts).map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute} ${String(p.dayPeriod).toLowerCase()}`;
}

// Words that end in a full stop without ending the sentence ("Rs. 1,400", "Mr. Singh", "Pvt. Ltd.").
const NOT_AN_END = /(?:^|\s)(?:rs|mr|mrs|ms|dr|ltd|pvt|co|no|nos|inc|st|vs|viz|etc|approx|sr|jr|u\.s|i\.e|e\.g)\.$/i;

/**
 * A filing's summary cut to its first sentence and at most `max` characters (on a word, with "…"), for
 * rows that link to the full filing. Abbreviations ("Rs.", "Mr.", "Ltd.") and decimals don't end a sentence.
 */
export function brief(text: string, max = 180): string {
  const t = text.replace(/\s+/g, " ").trim();
  let end = t.length;
  for (const m of t.matchAll(/\.(?=\s+[A-Z(“"‘'])/g)) {
    const upto = t.slice(0, m.index + 1);
    if (!NOT_AN_END.test(upto)) {
      end = m.index + 1;
      break;
    }
  }
  const first = t.slice(0, end);
  if (first.length <= max) return first;
  const cut = first.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:–-]+$/, "")}…`;
}
