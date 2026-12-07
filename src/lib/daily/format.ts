// Number and time formats for the Daily newspaper. Indian grouping, true minus (U+2212).
const MINUS = "−";
const grouped = (v: number, d: number) =>
  new Intl.NumberFormat("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);

// Decimal rounding without binary-float drift (0.865 -> 0.87, not 0.86).
const roundFixed = (v: number, d: number) =>
  (Math.round(Number(`${Math.abs(v)}e${d}`)) / 10 ** d).toFixed(d);

export function signedPct(v: number, decimals: 1 | 2): string {
  const s = roundFixed(v, decimals);
  if (Number(s) === 0) return `${(0).toFixed(decimals)}%`;
  return `${v > 0 ? "+" : MINUS}${s}%`;
}

export function signedCr(v: number): string {
  const s = grouped(Math.abs(v), 0);
  if (s === "0") return "₹0 cr";
  return `${v > 0 ? "+" : MINUS}₹${s} cr`;
}

export function inrPrice(v: number): string {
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
