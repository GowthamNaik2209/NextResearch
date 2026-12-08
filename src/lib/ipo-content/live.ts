// Builds a dated deck's moving parts from its `live` block (types.ts): the anchor / open / close /
// allotment / listing timeline rows and the status sentence. Pure and cheap, so it runs per request
// with the day (`today`, IST midnight as UTC) - the sentence's tense follows the dates, like the chip
// in status.ts. A deck without `live` passes through unchanged.
import type { IpoLive, IpoReport } from "./types";
import { parseDay } from "./status";
import { priceBandTop } from "./band";
import { signedPct } from "@/lib/format";

type Row = { date: string; event: string; done: boolean };
type Expandable = Pick<IpoReport, "status" | "timeline" | "issue"> & { live?: IpoLive };

const n2 = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0$/, ""));
const cr = (x: number) => `₹${x.toLocaleString("en-IN", { maximumFractionDigits: 2 })} Cr`;
const rs = (x: number) => `₹${x.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
/** "11 Dec 2026" -> "11 Dec". */
const dm = (d: string) => d.replace(/ \d{4}$/, "");
const where = (exchanges: string) => (/nse/i.test(exchanges) && /bse/i.test(exchanges) ? "NSE and BSE" : exchanges);

/** " (QIB 166.19x, NII 527.15x, retail 115.63x)", or "" when no category is known. */
function categories(s: NonNullable<IpoLive["subscription"]>): string {
  const parts = ([["QIB", s.qib], ["NII", s.nii], ["retail", s.retail], ["employees", s.employee]] as const)
    .filter(([, v]) => v != null)
    .map(([k, v]) => `${k} ${n2(v as number)}x`);
  return parts.length ? ` (${parts.join(", ")})` : "";
}

/** "218.26x (QIB 166.19x, NII 527.15x, retail 115.63x)". */
export function subscriptionText(s: NonNullable<IpoLive["subscription"]>): string {
  return `${n2(s.overall)}x${categories(s)}`;
}

/** The issue in a phrase: "all-fresh ₹3,350 Cr issue", "₹2,830.79 Cr offer for sale", "₹1,112.6 Cr issue (₹600 Cr fresh + ₹512.6 Cr offer for sale)". */
function issuePhrase(issue: IpoReport["issue"]): string {
  const { totalCr, freshCr, ofsCr } = issue;
  if (totalCr == null) return `issue (${issue.size})`;
  if (!ofsCr) return `all-fresh ${cr(totalCr)} issue`;
  if (!freshCr) return `${cr(totalCr)} offer for sale`;
  return `${cr(totalCr)} issue (${cr(freshCr)} fresh + ${cr(ofsCr)} offer for sale)`;
}

/** The listing row / clause: "at ₹192 on NSE (+0.5%) and ₹192.15 on BSE". */
function listingText(l: NonNullable<IpoLive["listing"]>, base: number | null): string {
  const one = (p: number, ex: string) => `${rs(p)} on ${ex}${base ? ` (${signedPct((p / base - 1) * 100)})` : ""}`;
  if (l.nse != null && l.nse === l.bse) return `at ${one(l.nse, "NSE and BSE")}`;
  const parts = [l.nse != null ? one(l.nse, "NSE") : null, l.bse != null ? one(l.bse, "BSE") : null].filter(Boolean);
  return parts.length ? `at ${parts.join(" and ")}` : "";
}

/** The generated rows, in date order. */
export function liveRows(live: IpoLive, issue: IpoReport["issue"]): Row[] {
  const d = live.dates;
  const sub = live.subscription;
  const base = issue.issuePrice ?? priceBandTop(issue.priceBand);
  const rows: Row[] = [];
  if (d.anchor) {
    const a = live.anchor;
    rows.push({ date: d.anchor, done: false, event: a?.amountCr != null ? `Anchor book: ${cr(a.amountCr)}${a.investors ? ` from ${a.investors} investors` : ""}` : "Anchor book bidding" });
  }
  rows.push({ date: d.open, done: false, event: "Issue opens" });
  rows.push({ date: d.close, done: false, event: sub?.final ? `Issue closes: ${n2(sub.overall)}x subscribed${categories(sub)}` : "Issue closes" });
  if (d.allotment) rows.push({ date: d.allotment, done: false, event: "Basis of allotment" });
  if (d.listing) {
    const at = live.listing ? listingText(live.listing, base) : "";
    rows.push({ date: d.listing, done: false, event: at ? `Listed ${at}` : `Listing on ${where(issue.exchanges)}` });
  }
  return rows;
}

/** The status sentence for `today`. */
export function liveDetail(live: IpoLive, issue: IpoReport["issue"], today: number): string {
  const d = live.dates;
  const at = (s?: string) => (s ? parseDay(s) : null);
  const past = (s?: string) => { const t = at(s); return t != null && t < today; };
  const reached = (s?: string) => { const t = at(s); return t != null && t <= today; };
  const sub = live.subscription;
  const base = issue.issuePrice ?? priceBandTop(issue.priceBand);
  const ex = where(issue.exchanges);
  const out: string[] = [];

  out.push(`Price band ${issue.priceBand ?? "not set"} for the ${issuePhrase(issue)}${issue.lotSize ? `; lot of ${issue.lotSize}` : ""}.`);

  const anchor = live.anchor?.amountCr != null
    ? `${cr(live.anchor.amountCr)} from ${live.anchor.investors ? `${live.anchor.investors} ` : ""}anchor investors${d.anchor ? ` on ${dm(d.anchor)}` : ""}`
    : null;
  const allot = d.allotment ? `allotment ${past(d.allotment) ? "was" : "is"} on ${dm(d.allotment)}` : null;
  const listing = d.listing ? `listing on ${ex} ${reached(d.listing) ? "was" : "is"} on ${dm(d.listing)}` : null;
  const tail = [allot, listing].filter(Boolean).join(" and ");

  if (live.listing && reached(d.listing)) {
    const priced = issue.issuePrice ? `, priced at ${rs(issue.issuePrice)},` : "";
    out.push(`The issue${priced} closed${sub ? ` at ${subscriptionText(sub)}` : ""} and listed on ${dm(d.listing!)} ${listingText(live.listing, base)}.`);
  } else if (past(d.close)) {
    const how = sub?.final ? ` at ${subscriptionText(sub)}` : "";
    const last = sub && !sub.final ? ` The last count was ${subscriptionText(sub)} by ${sub.asOf}; the final figure is awaited.` : "";
    out.push(`Bidding closed on ${dm(d.close)}${how}${anchor ? `, after ${anchor}` : ""}.${last}${tail ? ` ${tail[0].toUpperCase()}${tail.slice(1)}.` : ""}`);
  } else if (reached(d.open)) {
    out.push(`Open for bids from ${dm(d.open)} to ${dm(d.close)}${anchor ? ` after ${anchor}` : ""}${sub ? `; subscribed ${subscriptionText(sub)} by ${sub.asOf}` : ""}.${tail ? ` ${tail[0].toUpperCase()}${tail.slice(1)}.` : ""}`);
  } else {
    out.push(`${d.anchor ? `Anchor bids ${anchor ? `brought in ${anchor}` : `on ${dm(d.anchor)}`}; the` : "The"} issue opens on ${dm(d.open)} and closes on ${dm(d.close)}${tail ? `, ${tail}` : ""}.`);
  }
  if (live.note) out.push(live.note);
  return out.join(" ");
}

/** The deck with its timeline and status sentence built from `live`, as of `today`. */
export function expandLive<T extends Expandable>(r: T, today: number): T {
  if (!r.live) return r;
  return {
    ...r,
    timeline: [...r.timeline, ...liveRows(r.live, r.issue)],
    status: { ...r.status, detail: liveDetail(r.live, r.issue, today) },
  };
}
