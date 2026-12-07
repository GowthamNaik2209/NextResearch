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

export function signedCr(v: number): string {
  if (!Number.isFinite(v)) return NOT_AVAILABLE;
  const s = grouped(Math.abs(v), 0);
  if (s === "0") return "₹0 cr";
  return `${v > 0 ? "+" : MINUS}₹${s} cr`;
}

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
