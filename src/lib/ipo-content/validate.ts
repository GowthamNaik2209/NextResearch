// Shape and sanity checks for an authored IPO deck - run by `scripts/check-ipo.ts` and the
// content test. Returns human-readable problems; an empty list means the deck is well formed.
import { companyFinancials } from "../sector-content";
import type { IpoReport } from "./types";
import { authoredStage, unexpandedIpo } from "./index";
import { parseDay } from "./status";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const near100 = (xs: number[]) => Math.abs(sum(xs) - 100) <= 2;

/** Every problem with a deck: its shape (`structural`) and prose the live facts have overtaken (`prose`). */
export function validateIpo(r: IpoReport): string[] {
  const { structural, prose } = validateIpoParts(r);
  return [...structural, ...prose];
}

/**
 * The same checks, split. `structural` problems make a deck wrong to show (the daily check refuses to
 * write facts that cause one); `prose` problems are written lines the facts now contradict ("no price
 * band yet" once a band is out), which wait for the deck to be rerun.
 */
export function validateIpoParts(r: IpoReport): { structural: string[]; prose: string[] } {
  // Source titles are other people's headlines, true on their day ("Day 1: 0.44x Subscribed"), not our prose.
  const lp = liveProblems(r, JSON.stringify({ ...r, sources: [] }));
  return { structural: [...shapeProblems(r), ...lp.structural], prose: lp.prose };
}

function shapeProblems(r: IpoReport): string[] {
  const p: string[] = [];
  const need = (ok: unknown, msg: string) => !ok && p.push(msg);

  need(/^[a-z0-9-]+$/.test(r.slug), `slug "${r.slug}" must be kebab-case`);
  need(r.icon.length >= 2 && r.icon.length <= 4, "icon must be 2-4 characters");
  need(r.timeline.length >= 3 && r.timeline.length <= 8, "timeline needs 3-8 milestones");
  need(r.keyStats.length === 4, "keyStats needs exactly 4");
  need(r.thesis.length === 3, "thesis needs exactly 3");
  need(r.business.narrative.length >= 1 && r.business.narrative.length <= 3, "business.narrative needs 1-3 paragraphs");
  need(r.business.segments.length >= 3 && r.business.segments.length <= 5, "business.segments needs 3-5");
  need(r.business.mix.slices.length >= 2 && r.business.mix.slices.length <= 6, "business.mix needs 2-6 slices");
  need(near100(r.business.mix.slices.map((s) => s.value)), `business.mix sums to ${sum(r.business.mix.slices.map((s) => s.value))}, not ~100`);
  need(r.industry.chart.points.length >= 3 && r.industry.chart.points.length <= 8, "industry.chart needs 3-8 points");
  need(r.industry.snapshot.length >= 4 && r.industry.snapshot.length <= 6, "industry.snapshot needs 4-6 rows");
  need(r.financials.years.length >= 3 && r.financials.years.length <= 4, "financials needs 3-4 periods");
  need(r.kpi.points.length >= 3 && r.kpi.points.length <= 8, "kpi needs 3-8 points");
  need(r.ratios.length >= 5 && r.ratios.length <= 8, "ratios needs 5-8 rows");
  need(r.shareholding.length >= 2, "shareholding needs at least 2 holder groups");
  need(near100(r.shareholding.map((s) => s.pct)), `shareholding sums to ${sum(r.shareholding.map((s) => s.pct)).toFixed(1)}%, not ~100`);
  need(r.peers.length >= 3 && r.peers.length <= 6, "peers needs 3-6");
  // One set of numbers per company: an NSE peer's figures come from the shared company table.
  for (const peer of r.peers) {
    if (!peer.ticker) continue;
    need(companyFinancials(peer.ticker), `peer ${peer.ticker} is not in the company table - run scripts/refresh-financials.ts --add=${peer.ticker}`);
    need(peer.mcapCr === undefined && peer.revenueCr === undefined && peer.pe === undefined, `peer ${peer.ticker}: leave out mcapCr/revenueCr/pe - they come from the company table`);
    need(!/\b(Screener|TTM|trailing)\b/i.test(peer.note), `peer ${peer.ticker}: note should say why it compares, not restate figures or their source`);
  }
  // A listed deck shows its own current figures from the same table, dated, beside the issue price.
  // Held to the authored stage: listing day rolls the chip forward before anyone can add the ticker.
  if ((authoredStage(r.slug) ?? r.status.stage) === "listed") {
    need(r.ticker, `a listed deck must name its ticker (the company table's, e.g. its NSE symbol) - add the company with scripts/refresh-financials.ts --add=TICKER`);
    need(r.issue.issuePrice != null && r.issue.issuePrice > 0, "a listed deck needs issue.issuePrice (the final issue price, ₹ per share)");
  }
  if (r.ticker) {
    need(companyFinancials(r.ticker), `${r.ticker} (the deck's own ticker) is not in the company table - run scripts/refresh-financials.ts --add=${r.ticker}`);
    need(!r.peers.some((p) => p.ticker === r.ticker), `${r.ticker} is the deck's own company; it cannot also be a peer`);
  }
  need(r.strengths.length === 4, "strengths needs exactly 4");
  need(r.risks.length >= 4 && r.risks.length <= 5, "risks needs 4-5");
  need(r.sources.length >= 3 && r.sources.length <= 8, "sources needs 3-8");
  need(r.useOfProceeds.length > 0 || (r.issue.freshCr ?? 0) === 0, "a fresh issue needs useOfProceeds");
  need(r.sellers.length === 0 || !!r.issue.ofsCr || !!r.issue.ofsShares, "sellers listed but the issue has no offer for sale");

  // Charts are read as time series (growth headlines): one point per period, in order.
  for (const [name, pts] of [["industry.chart", r.industry.chart.points], ["kpi", r.kpi.points]] as const) {
    const labels = pts.map((p) => p.label);
    need(new Set(labels).size === labels.length, `${name}: duplicate period labels (${labels.join(", ")})`);
    const years = labels.map((l) => l.match(/\d{4}|\d{2}/)?.[0]).map((y) => (y ? (y.length === 2 ? 2000 + +y : +y) : NaN));
    need(years.every((y, i) => Number.isFinite(y) && (i === 0 || y >= years[i - 1])), `${name}: labels must be periods in time order (${labels.join(", ")})`);
  }

  const { totalCr, freshCr, ofsCr } = r.issue;
  if (totalCr != null && freshCr != null && ofsCr != null) {
    need(Math.abs(totalCr - freshCr - ofsCr) <= Math.max(5, totalCr * 0.01), `issue: fresh ${freshCr} + OFS ${ofsCr} != total ${totalCr}`);
  }
  if (freshCr && r.useOfProceeds.length) {
    const used = sum(r.useOfProceeds.map((u) => u.valueCr));
    need(used <= freshCr * 1.01, `useOfProceeds adds to ${used}, more than the fresh issue ${freshCr}`);
  }
  for (const y of r.financials.years) need(y.revenue > 0, `financials ${y.label}: revenue must be positive`);
  for (const s of r.sources) need(/^https:\/\//.test(s.url), `source "${s.title}" needs an https URL`);
  // The deck lists sources by URL (also the React key), so one page is cited once.
  const urls = r.sources.map((s) => s.url);
  need(new Set(urls).size === urls.length, `sources: a URL is listed twice (${urls.filter((u, i) => urls.indexOf(u) !== i).join(", ")})`);
  const all = JSON.stringify(r);
  // Issue-price and listing-day facts are history and stay; a quoted current price or market cap
  // ("trades at ~₹84,500 Cr") goes stale in days. Listed peers' figures come from the table.
  const live = all.match(/\b(closed at|trades at|trading at|traded (near|at))\s+~?(?:Rs\s?|₹)[\d,.]+[^"]{0,40}\b20\d\d|\b(mid-|on \d{1,2} )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* 20\d\d\b[^".]{0,30}\b(trades|traded|closed) (at|near) ~?(?:Rs|₹)|\b(trades|traded|closed) (at|near) ~?(?:Rs|₹)[^".]{0,40}\bin (mid-|early |late )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* 20\d\d/);
  need(!live, `quotes a current price or market cap ("${live?.[0]}") - those go stale; point to the peer table instead`);
  need(!/P\/E[^"]{0,20}\((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* 20\d\d\)/.test(all), "quotes peers' P/E as of a month - the peer table carries their current figures");
  need(!/TODO|TBD|lorem|XXX/i.test(all), "placeholder text left in the deck");
  return p;
}

const NUM = String.raw`(\d[\d,]*(?:\.\d+)?)`;
const num = (x: string) => parseFloat(x.replace(/,/g, ""));
/** Wording that is only true before a price band is out. */
const PRE_BAND = /no price band|price band (?:is |has )?not (?:yet )?(?:been )?(?:set|out|announced)|band not yet set|price still unknown|an unknown price|once the price(?: band)? is set|until the price band|no RHP|RHP (?:with [^"]{0,40})?awaited|not yet confirmed by an RHP/i;
/** Timeline rows that `live` builds; with `live` they must not be authored by hand as well. */
const GENERATED_ROW = /^(anchor|issue opens|issue closes|basis of allotment|allotment|listing|listed)\b/i;

// Once the issue is dated, its moving facts live in one block (`live`, from code or the IpoLive
// table) and the prose must agree with them: the prose checks list the lines a rerun must rewrite.
function liveProblems(r: IpoReport, all: string): { structural: string[]; prose: string[] } {
  const p: string[] = [];
  const prose: string[] = [];
  const need = (ok: unknown, msg: string) => !ok && p.push(msg);
  const say = (ok: unknown, msg: string) => !ok && prose.push(msg);
  const raw = unexpandedIpo(r.slug) ?? r;
  const live = raw.live;

  if (r.issue.priceBand) {
    const pre = all.match(PRE_BAND);
    say(!pre, `the price band is out but the deck still says "${pre?.[0]}"`);
    const [lo, hi] = (r.issue.priceBand.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map(num);
    const bands = [
      ...all.matchAll(new RegExp(String.raw`(?:price band|band)\s+(?:of\s+|at\s+|is\s+)?₹\s?${NUM}\s?[-–]\s?₹?${NUM}`, "gi")),
      ...all.matchAll(new RegExp(String.raw`₹\s?${NUM}\s?[-–]\s?₹?${NUM}\s+(?:price\s+)?band`, "gi")),
    ];
    for (const m of bands) say(num(m[1]) === lo && num(m[2]) === hi, `mentions a ₹${m[1]}-${m[2]} band, but the price band is ${r.issue.priceBand}`);
  }

  if (!live) return { structural: p, prose };
  need(r.issue.priceBand, "a deck with `live` needs issue.priceBand");
  need(["upcoming", "open", "listed"].includes(raw.status.stage), `a deck with \`live\` is authored as "upcoming" (the dates move it on), not "${raw.status.stage}"`);
  need(typeof live.dates?.open === "string" && typeof live.dates?.close === "string", "live.dates needs open and close");
  need(parseDay(live.checked) != null, `live.checked "${live.checked}" must be a day like "7 Dec 2026"`);
  const order = (["anchor", "open", "close", "allotment", "listing"] as const).filter((k) => live.dates[k]);
  const days = order.map((k) => parseDay(live.dates[k]!));
  order.forEach((k, i) => need(days[i] != null, `live.dates.${k} "${live.dates[k]}" must be a day like "11 Dec 2026"`));
  need(days.every((t, i) => i === 0 || t == null || days[i - 1] == null || t >= days[i - 1]!), `live.dates are out of order (${order.join(" < ")})`);
  for (const t of raw.timeline) need(!GENERATED_ROW.test(t.event), `timeline row "${t.event}" is built from live.dates - remove it from the authored timeline`);
  need(!live.listing || live.dates.listing, "live.listing needs live.dates.listing");
  need(!live.listing || r.issue.issuePrice != null || r.issue.priceBand, "live.listing needs an issue price or band to compare with");

  const s = live.subscription;
  if (s) {
    need(s.overall > 0, "live.subscription.overall must be positive");
    // Every "subscribed Nx" / "Nx overall" in the prose must be today's figure (rounding allowed).
    const said = [
      ...all.matchAll(/(?:subscribed|booked|covered)\s+~?(\d[\d.]*)\s?(?:x|times)\b/gi),
      ...all.matchAll(/~?(\d[\d.]*)x (?:subscribed|overall)\b/gi),
    ].map((m) => parseFloat(m[1]));
    for (const x of said) say(Math.abs(x - s.overall) <= Math.max(0.01, s.overall * 0.01), `prose says ${x}x subscribed, but live.subscription.overall is ${s.overall}`);
  }
  return { structural: p, prose };
}
