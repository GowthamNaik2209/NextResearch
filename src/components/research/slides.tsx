"use client";

import type { ReactNode } from "react";
import { croreShort } from "@/lib/format";
import { ScrollX } from "@/components/ScrollX";
import { notMeaningfulNote } from "@/lib/financials/kinds";
import { useSegmentTip } from "@/components/charts/SegmentTip";
import type { Deck, DeckCompany, Tone } from "@/lib/sector-content/reports";
import { chartKind, type PestleKey, type SeriesPoint } from "@/lib/sector-content/reports/types";
import {
  beneficiariesTitle,
  companyNewsTitle,
  developmentsTitle,
  driversTitle,
  growthLine,
  outlookTitle,
  pestleTitle,
  scorecardTitle,
  valueChainTitle,
  yearOf,
} from "./headlines";

// The ten slides of a research deck, in order. Each slide leads with an "action
// title" — the one-sentence takeaway — derived from the deck's data where it
// can be, the way consulting decks are written, then the evidence below it.

type SlideProps = { deck: Deck; openCompany: (c: DeckCompany) => void };
export type SlideDef = {
  id: string;
  title: string;
  blurb: string;
  Component: (p: SlideProps) => ReactNode;
  cta?: (deck: Deck) => { href: string; label: string };
  /** Optional second, outlined link next to the page button. */
  extra?: (deck: Deck) => { href: string; label: string };
};

const pageLabel = (d: Deck) => (d.category === "policy" ? "policy" : "industry");

export const SLIDES: SlideDef[] = [
  { id: "summary", title: "Investor summary", blurb: "Stance, headline numbers and the three-point thesis", Component: SummarySlide },
  { id: "developments", title: "Latest developments", blurb: "Dated policy, demand and supply-chain moves", Component: DevelopmentsSlide },
  { id: "overview", title: "Industry overview", blurb: "Market size, growth and the industry snapshot", Component: OverviewSlide },
  {
    id: "value-chain",
    title: "Value chain & profit pools",
    blurb: "Where margins and moats sit along the chain",
    Component: ValueChainSlide,
    extra: (d) => ({ href: `/sector/${d.slug}/explore`, label: "Explore in 3D" }),
  },
  { id: "drivers", title: "Growth drivers", blurb: "What pulls demand and how the market splits", Component: DriversSlide },
  { id: "pestle", title: "PESTLE analysis", blurb: "Political, economic, social, technological, legal, environmental", Component: PestleSlide },
  {
    id: "beneficiaries",
    title: "Key beneficiaries",
    blurb: "Listed companies best placed, by how directly they benefit",
    Component: BeneficiariesSlide,
    cta: (d) => ({ href: `/sector/${d.slug}#companies`, label: `See every company on the ${pageLabel(d)} page` }),
  },
  {
    id: "scorecard",
    title: "Financial scorecard",
    blurb: "Growth, margins and valuation of the beneficiaries",
    Component: ScorecardSlide,
    cta: (d) => ({ href: `/sector/${d.slug}#companies`, label: `Compare companies on the ${pageLabel(d)} page` }),
  },
  { id: "company-news", title: "Company developments", blurb: "What companies did and what it means for the industry", Component: CompanyNewsSlide },
  { id: "outlook", title: "Risks, outlook & further reading", blurb: "Key risks, bull/base/bear cases and reports to read next", Component: OutlookSlide },
];

// ---------- shared pieces ----------

export const TONE_TEXT: Record<Tone, string> = { pos: "text-pos", neg: "text-danger", neutral: "text-ink-soft" };
export const TONE_LABEL: Record<Tone, string> = { pos: "Tailwind", neg: "Headwind", neutral: "Neutral" };

/** The tone's mark. `ink` draws it in the text colour, for a fact that points up or down but is not a gain or a loss. */
export function ToneIcon({ tone, className = "", ink = false }: { tone: Tone; className?: string; ink?: boolean }) {
  return (
    <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden className={"flex-none " + (ink ? "text-ink" : TONE_TEXT[tone]) + " " + className} fill="currentColor">
      {tone === "pos" ? <path d="M6 1.5l4.5 7.5h-9z" /> : tone === "neg" ? <path d="M6 10.5L1.5 3h9z" /> : <circle cx="6" cy="6" r="3.2" />}
    </svg>
  );
}

// A snapshot/ratio table's value cell (in a `ruled` table). The arrow is inline text glued to the
// value's first word, so when a long value wraps on a phone the arrow stays beside it instead of
// floating at the cell's left edge (an inline-flex box put "▲" a column away from "38.9%" on the
// OYO deck). These are facts about a market or a company, not price moves: the arrow and the value
// stay in the text colour.
export function ToneValueCell({ tone, value }: { tone?: Tone; value: string }) {
  return <td className="r font-semibold text-ink">{tone && tone !== "neutral" ? <SnapshotValue tone={tone} value={value} /> : value}</td>;
}

// Figures in a serif heading are set in the sans face, each with what is glued to it: "₹25,583 Cr",
// "~12%", "2.1x", "FY26", "US$7bn", "5G".
const FIGURE = /((?:[₹~]|(?:US)?\$|\b[A-Z]{1,3})?\d[\d,.]*[A-Za-z%+]*(?:[ \u00a0](?:lakh[ \u00a0]Cr|Cr|bn|mn)\b)?)/;
export function Figs({ children }: { children: string }) {
  const parts = children.split(FIGURE);
  if (parts.length === 1) return <>{children}</>;
  return (
    <>
      {parts.map((t, i) =>
        i % 2 ? (
          <span key={i} className="num">
            {t}
          </span>
        ) : (
          t
        ),
      )}
    </>
  );
}

/** A tone as a small squared tag: the arrow and the word in the tone's colour. */
export function ToneBadge({ tone, label }: { tone: Tone; label?: string }) {
  return (
    <span className={"inline-flex items-center gap-1.5 rounded-sm border border-line px-1.5 py-0.5 text-[13px] font-semibold leading-snug " + TONE_TEXT[tone]}>
      <ToneIcon tone={tone} />
      {label ?? TONE_LABEL[tone]}
    </span>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-sm border border-line px-1.5 py-0.5 text-[13px] font-medium leading-snug text-ink-soft">{children}</span>;
}

export function SlideHead({ n, eyebrow, title }: { n: number; eyebrow: string; title: string }) {
  return (
    <header className="mb-5 border-b-2 border-ink pb-3.5 sm:mb-6">
      <p className="eyebrow">
        <span className="num">{String(n).padStart(2, "0")}</span> · {eyebrow}
      </p>
      <h3 className="mt-1.5 max-w-4xl font-display text-[1.375rem] font-semibold leading-tight tracking-tight text-ink sm:text-[1.75rem]">
        <Figs>{title}</Figs>
      </h3>
    </header>
  );
}

function SlideFoot({ deck, source }: { deck: Deck; source?: string }) {
  return (
    <p className="mt-auto pt-5 text-[13px] leading-relaxed text-ink-soft">
      {source ? <>Source: {source}. </> : null}
      NextResearch analysis, {deck.report.asOf}. Compiled from public reporting; industry figures are approximate. Not investment advice.
    </p>
  );
}

/** A boxed block on a slide (a chart, a small table): a hairline frame under an ink rule, no fill. */
export function Panel({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={"rounded-sm border border-line border-t-ink " + className}>{children}</div>;
}

/** The small label over a group of rows on a slide. */
export const SUB = "text-[13px] font-semibold text-ink-soft";
/** One ruled row of a list: a hairline above, no box. */
export const ROW = "border-t border-line py-3.5";
/** A row's title. */
export const ROW_TITLE = "font-display text-lg font-semibold leading-snug text-ink";
/** A row's body text. */
export const ROW_BODY = "text-sm leading-relaxed text-ink-soft";

export const inr = (n: number, digits = 0) => n.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: digits });
// Rupee crore in the site's one style ("₹8,420 Cr", "₹1.75L Cr"), as on every other page.
const fmtCr = (n: number | null) => croreShort(n);
const fmtPct = (n: number | null) => (n == null ? "—" : `${n.toFixed(1)}%`);
const shortTicker = (c: DeckCompany) => `NSE: ${c.ticker}`;

function CompanyButton({ c, open, className = "" }: { c: DeckCompany; open: (c: DeckCompany) => void; className?: string }) {
  return (
    <button type="button" onClick={() => open(c)} className={"group text-left " + className} aria-haspopup="dialog">
      <span className="block font-display text-base font-semibold leading-snug text-ink underline decoration-line decoration-dotted underline-offset-4 group-hover:text-accent group-hover:decoration-accent">{c.name}</span>
      <span className="block font-mono text-[13px] text-ink-soft">{shortTicker(c)}</span>
    </button>
  );
}

// ---------- 1. Investor summary ----------

function SummarySlide({ deck }: SlideProps) {
  const r = deck.report;
  return (
    <>
      <header className="border-b-2 border-ink pb-4">
        <p className="eyebrow">
          NextResearch {deck.category === "policy" ? "policy" : "industry"} report · {r.asOf}
        </p>
        <h3 className="mt-1.5 font-display text-[1.75rem] font-semibold leading-[1.08] tracking-tight text-ink sm:text-[2.5rem]"><Figs>{r.title}</Figs></h3>
        <p className="mt-2 max-w-3xl text-base leading-normal text-ink-soft sm:text-lg">{r.subtitle}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <ToneBadge tone={r.stance.tone} label={r.stance.label} />
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink sm:text-[15px]">{r.stance.line}</p>
      </header>

      <ul className="mt-5 grid grid-cols-2 gap-x-8 gap-y-5 lg:grid-cols-4">
        {r.keyStats.map((s) => (
          <li key={s.label} className="flex min-w-0 flex-col gap-0.5">
            <span className="num text-2xl font-semibold leading-tight text-ink [overflow-wrap:anywhere] sm:text-[1.75rem]">{s.value}</span>
            <span className="text-sm leading-snug text-ink">{s.label}</span>
            {s.sub && <span className="text-[13px] leading-snug text-ink-soft">{s.sub}</span>}
          </li>
        ))}
      </ul>

      <h4 className={"mt-7 " + SUB}>Investment thesis</h4>
      <ol className="mt-2 grid gap-x-10 lg:grid-cols-3">
        {r.thesis.map((t, i) => (
          <li key={t.title} className={"flex flex-col gap-1 " + ROW}>
            <span className="num text-sm font-semibold text-accent">{i + 1}</span>
            <h5 className={ROW_TITLE}><Figs>{t.title}</Figs></h5>
            <p className={ROW_BODY}>{t.body}</p>
          </li>
        ))}
      </ol>
      <SlideFoot deck={deck} source={r.overview.chart.source} />
    </>
  );
}

// ---------- 2. Latest developments ----------

function DevelopmentsSlide({ deck }: SlideProps) {
  const devs = deck.report.developments;
  return (
    <>
      <SlideHead n={2} eyebrow="Latest developments" title={developmentsTitle(deck)} />
      <ol className="grid gap-x-10 md:grid-cols-2">
        {devs.map((d) => (
          <li key={d.title} className={"flex flex-col gap-1.5 " + ROW}>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
              <span className="num text-sm font-semibold text-accent">{d.date}</span>
              <Chip>{d.tag}</Chip>
              <ToneBadge tone={d.impact} />
            </div>
            <h4 className={ROW_TITLE}><Figs>{d.title}</Figs></h4>
            <p className={ROW_BODY}>{d.body}</p>
          </li>
        ))}
      </ol>
      <SlideFoot deck={deck} />
    </>
  );
}

// ---------- 3. Industry overview ----------

// Missing periods inside an annual series ("FY20, FY24" skips FY21-23) as a visible break, so
// the bars never imply a straight run. Only for series that are otherwise annual (median step of
// one year) and only between actual points: projections are already marked as projected.
type BarCol = { kind: "bar"; p: SeriesPoint } | { kind: "gap"; label: string };
function barColumns(points: SeriesPoint[]): BarCol[] {
  const ys = points.map((p) => yearOf(p.label));
  const steps = ys.slice(1).map((y, i) => (y != null && ys[i] != null ? y - ys[i]! : null)).filter((x): x is number => x != null).sort((a, b) => a - b);
  const annual = steps.length > 0 && steps[Math.floor(steps.length / 2)] === 1;
  const out: BarCol[] = [];
  points.forEach((p, i) => {
    const prev = points[i - 1];
    const ya = ys[i - 1];
    const yb = ys[i];
    if (annual && prev && !prev.projected && !p.projected && ya != null && yb != null && yb - ya > 1) {
      const prefix = prev.label.match(/^[A-Za-z]*/)![0];
      const fmt = (y: number) => prefix + (/\d{4}/.test(prev.label) ? String(y) : String(y % 100).padStart(2, "0"));
      out.push({ kind: "gap", label: yb - ya === 2 ? fmt(ya + 1) : `${fmt(ya + 1)}-${String((yb - 1) % 100).padStart(2, "0")}` });
    }
    out.push({ kind: "bar", p });
  });
  return out;
}

function GapMark() {
  // Two slanted strokes on the axis: the usual "broken axis" sign.
  return (
    <svg viewBox="0 0 12 16" width="12" height="16" aria-hidden className="text-ink-soft">
      <path d="M2 12 L6 4 M6 12 L10 4" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function BarChart({ points, unit }: { points: SeriesPoint[]; unit: string }) {
  const max = Math.max(...points.map((p) => p.value), 1);
  const hasProj = points.some((p) => p.projected);
  // One decimal for every small value in the chart if any needs it ("4.4 / 7.0 / 7.7", not "4.4 / 7 / 7.7").
  const dec = points.some((p) => p.value < 100 && p.value % 1 !== 0);
  const cols = barColumns(points);
  const gaps = cols.filter((c): c is Extract<BarCol, { kind: "gap" }> => c.kind === "gap").map((c) => c.label);
  return (
    <figure className="min-w-0">
      {/* The top padding holds the label above the tallest bar, and the bars never shrink: sharing the bar's box,
          the label squeezed only the longest bars, so they drew out of scale with the rest. */}
      <div className="flex h-48 items-end gap-1.5 pt-6 sm:h-56 sm:gap-2.5" role="img" aria-label={points.map((p) => `${p.label}: ${p.value} ${unit}`).join(", ") + (gaps.length ? `; no data shown for ${gaps.join(", ")}` : "")}>
        {cols.map((c) =>
          c.kind === "gap" ? (
            <div key={"gap-" + c.label} className="flex h-full w-3 flex-none items-end justify-center pb-0.5" title={`${c.label}: no data shown`}>
              <GapMark />
            </div>
          ) : (
            <div key={c.p.label} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <span className="num mb-1 text-xs font-semibold text-ink sm:text-[13px]">{inr(c.p.value, c.p.value < 1000 && dec ? 1 : 0)}</span>
              <div
                className={
                  "w-full max-w-[56px] flex-none transition-opacity group-hover:opacity-80 " +
                  (c.p.projected ? "border border-dashed border-chart bg-[repeating-linear-gradient(135deg,transparent_0_4px,color-mix(in_srgb,var(--chart)_35%,transparent)_4px_6px)]" : "bg-chart")
                }
                style={{ height: `${(c.p.value / max) * 100}%`, minHeight: 2 }}
              />
              <span className="pointer-events-none absolute -top-14 z-10 hidden whitespace-nowrap rounded-sm border border-btn bg-bg px-2 py-1 text-[13px] text-ink group-hover:block">
                {c.p.label}: {inr(c.p.value, 1)} {unit}
                {c.p.projected ? " (projected)" : ""}
              </span>
            </div>
          ),
        )}
      </div>
      <div className="mt-1.5 flex items-start gap-1.5 border-t border-line pt-1.5 sm:gap-2.5">
        {cols.map((c) =>
          c.kind === "gap" ? (
            <span key={"gap-" + c.label} className="w-3 flex-none" aria-hidden />
          ) : (
            // Labels wrap (never truncate) so a long period like "Sep 26" or "FY26BE" stays whole.
            <span key={c.p.label} title={c.p.label} className={"num min-w-0 flex-1 break-words text-center text-xs leading-tight " + (c.p.projected ? "text-ink-soft" : "text-ink")}>
              {c.p.label}
            </span>
          ),
        )}
      </div>
      {(hasProj || gaps.length > 0) && (
        <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
          {hasProj && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 bg-chart" /> Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 border border-dashed border-chart" /> Projected (P)
              </span>
            </>
          )}
          {gaps.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <GapMark /> No sourced data for {listJoinPlain(gaps)}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}

const listJoinPlain = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

// A category comparison (schemes, segments, stages) as horizontal bars: each label gets a full
// line, so long names never truncate or push the chart wider than a phone.
export function CategoryBars({ points, unit }: { points: SeriesPoint[]; unit: string }) {
  const max = Math.max(...points.map((p) => p.value), 1);
  const hasProj = points.some((p) => p.projected);
  const dec = points.some((p) => p.value < 100 && p.value % 1 !== 0);
  return (
    <figure className="min-w-0">
      <ul className="space-y-3" aria-label={points.map((p) => `${p.label}: ${p.value} ${unit}`).join(", ")}>
        {points.map((p) => (
          <li key={p.label} className="group">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className={"min-w-0 break-words leading-snug " + (p.projected ? "text-ink-soft" : "text-ink")}>{p.label}</span>
              <span className="num flex-none font-semibold text-ink">{inr(p.value, p.value < 1000 && dec ? 1 : 0)}</span>
            </div>
            <div className="mt-1 h-2.5 w-full bg-panel-2">
              <div
                className={
                  "h-full transition-opacity group-hover:opacity-80 " +
                  (p.projected ? "border border-dashed border-chart bg-[repeating-linear-gradient(135deg,transparent_0_4px,color-mix(in_srgb,var(--chart)_35%,transparent)_4px_6px)]" : "bg-chart")
                }
                style={{ width: `${(p.value / max) * 100}%`, minWidth: 3 }}
              />
            </div>
          </li>
        ))}
      </ul>
      {hasProj && (
        <figcaption className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-chart" /> Actual
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 border border-dashed border-chart" /> Projection or target (whose: see source)
          </span>
        </figcaption>
      )}
    </figure>
  );
}

// Slide 3's action title. A growth rate only makes sense across periods, so a category chart
// gets the authored headline or a plain "largest" line; a time series gets its growth, with
// the sign written out ("down ~4% a year", never "~-4%").
export function overviewHeadline(deck: Deck) {
  const o = deck.report.overview;
  if (o.headline) return o.headline;
  const c = o.chart;
  if (chartKind(c) === "categories") {
    const top = [...c.points].sort((a, b) => b.value - a.value)[0];
    return top ? `${c.title}: ${top.label} is the largest of ${c.points.length}` : c.title;
  }
  const g = growthLine(c.points);
  if (!g) return c.title;
  const r = Math.round(g.cagr);
  // Very high CAGRs come from launch-year bases and read better as a multiple.
  const growth = g.cagr > 100 ? `~${Math.round(g.multiple)}x` : r === 0 ? "broadly flat" : r > 0 ? `~${r}% a year` : `down ~${-r}% a year`;
  const proj = g.end && Math.abs(g.end.value / g.b.value - 1) >= 0.15 ? `, with ${g.end.label} projected at ~${(g.end.value / g.b.value).toFixed(1)}x the ${g.b.label} level` : "";
  return `${c.title}: ${growth} from ${g.a.label} to ${g.b.label}${proj}`;
}

function OverviewSlide({ deck }: SlideProps) {
  const o = deck.report.overview;
  const title = overviewHeadline(deck);
  const categories = chartKind(o.chart) === "categories";
  return (
    <>
      <SlideHead n={3} eyebrow="Industry overview" title={title} />
      {/* minmax(0,…) tracks: an auto track grows to its widest unbreakable content, which let a
          chart with long labels push the slide 300px past a phone screen. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <Panel className="min-w-0 p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h4 className="min-w-0 text-[15px] font-semibold text-ink">{o.chart.title}</h4>
            <span className="flex-none text-[13px] text-ink-soft">{o.chart.unit}</span>
          </div>
          <div className="mt-4">{categories ? <CategoryBars points={o.chart.points} unit={o.chart.unit} /> : <BarChart points={o.chart.points} unit={o.chart.unit} />}</div>
        </Panel>
        <div className="min-w-0">
          <table className="ruled">
            <thead>
              <tr>
                <th scope="col" colSpan={2}>
                  Industry snapshot
                </th>
              </tr>
            </thead>
            <tbody>
              {o.snapshot.map((row) => (
                <tr key={row.label}>
                  <td className="break-words text-ink-soft">{row.label}</td>
                  <ToneValueCell tone={row.tone} value={row.value} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-5 grid gap-x-10 md:grid-cols-3">
        {o.narrative.map((p, i) => (
          <p key={i} className={"text-sm leading-relaxed text-ink " + ROW}>
            {p}
          </p>
        ))}
      </div>
      <SlideFoot deck={deck} source={o.chart.source} />
    </>
  );
}

// A snapshot value with its arrow glued to the first word, so a long value that wraps on a phone
// keeps the arrow beside it.
function SnapshotValue({ tone, value }: { tone: Tone; value: string }) {
  const sp = value.indexOf(" ");
  const [first, rest] = sp < 0 ? [value, ""] : [value.slice(0, sp), value.slice(sp)];
  return (
    <>
      <span className="whitespace-nowrap">
        <ToneIcon tone={tone} ink className="mr-1.5 inline-block align-[-0.05em]" />
        {first}
      </span>
      {rest}
    </>
  );
}

// ---------- 4. Value chain ----------

const MOAT_PIPS = { low: 1, medium: 2, high: 3 } as const;
// Stage, margin, moat, note: one row per stage from md up; stacked with its labels on a phone.
const CHAIN_COLS = "md:grid-cols-[minmax(0,1.5fr)_minmax(0,0.9fr)_7.5rem_minmax(0,1.8fr)]";

function ValueChainSlide({ deck }: SlideProps) {
  const chain = deck.report.valueChain;
  const title = valueChainTitle(deck);
  return (
    <>
      <SlideHead n={4} eyebrow="Value chain & profit pools" title={title} />
      <div className={"hidden gap-x-6 border-b border-ink pb-2 text-[13px] font-semibold text-ink-soft md:grid " + CHAIN_COLS} aria-hidden>
        <span>Stage and its map layers</span>
        <span>Typical margin</span>
        <span>Moat</span>
        <span>Note</span>
      </div>
      <ol>
        {chain.map((s, i) => (
          <li key={s.stage} className={"grid gap-x-6 gap-y-2 border-b border-line py-3.5 " + CHAIN_COLS}>
            <div className="min-w-0">
              <span className="num text-sm font-semibold text-accent">Stage {i + 1}</span>
              <h4 className={ROW_TITLE}><Figs>{s.stage}</Figs></h4>
              <p className="mt-1 text-[13px] leading-snug text-ink-soft">
                {s.zoneIds.map((z, k) => (
                  <span key={z}>
                    {k > 0 && ", "}
                    {deck.zoneLabels[z]?.label ?? z}
                    {/* The count stays glued to its label instead of wrapping onto its own line. */}
                    {deck.zoneLabels[z] ? <span className="num whitespace-nowrap text-ink"> ({deck.zoneLabels[z].companies})</span> : null}
                  </span>
                ))}
              </p>
            </div>
            <div className="min-w-0 text-sm">
              <span className={"mr-2 md:hidden " + SUB}>Margin</span>
              <span className="font-semibold text-ink">{s.margin}</span>
            </div>
            <div className="flex items-center gap-1 text-sm md:items-start md:pt-1.5" aria-label={`${s.moat} moat`}>
              <span className={"mr-1 md:hidden " + SUB}>Moat</span>
              <span className="flex items-center gap-1 md:h-[1lh]">
                {[1, 2, 3].map((k) => (
                  <span key={k} className={"h-1.5 w-3.5 " + (k <= MOAT_PIPS[s.moat] ? "bg-accent" : "bg-line")} />
                ))}
                <span className="ml-1 capitalize text-ink-soft">{s.moat}</span>
              </span>
            </div>
            <p className={"min-w-0 " + ROW_BODY}>{s.note}</p>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[13px] text-ink-soft">Under each stage: the layers of the 3D explorer in it, with the number of companies mapped to each.</p>
      <SlideFoot deck={deck} />
    </>
  );
}

// ---------- 5. Growth drivers ----------

export function MixChart({ mix }: { mix: { slices: { label: string; value: number }[] } }) {
  const total = mix.slices.reduce((a, s) => a + s.value, 0) || 1;
  const sorted = [...mix.slices];
  // One hue, stepped by share: parts of a single whole, already ranked by the author. Steps of 20%,
  // closer together past five slices, so the last never fades into the empty track (20% at least).
  const step = Math.min(20, 80 / Math.max(1, mix.slices.length - 1));
  const shade = (i: number) => `color-mix(in srgb, var(--chart) ${100 - i * step}%, var(--panel-2))`;
  const { tipFor, tipNode } = useSegmentTip();
  return (
    <figure>
      {tipNode}
      <div className="flex h-3 w-full gap-[2px] overflow-hidden">
        {sorted.map((s, i) => (
          <span key={s.label} {...tipFor(`${s.label}: ${s.value}%`)} style={{ width: `${(s.value / total) * 100}%`, background: shade(i) }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {sorted.map((s, i) => (
          <li key={s.label} className="group">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="inline-flex min-w-0 items-center gap-2 text-ink">
                <span className="h-2.5 w-2.5 flex-none" style={{ background: shade(i) }} />
                <span className="leading-snug">{s.label}</span>
              </span>
              <span className="num font-semibold text-ink">{s.value}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full bg-panel-2">
              <div className="h-full transition-opacity group-hover:opacity-80" style={{ width: `${(s.value / total) * 100}%`, background: shade(i) }} />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function DriversSlide({ deck }: SlideProps) {
  const r = deck.report;
  return (
    <>
      <SlideHead n={5} eyebrow="Growth drivers" title={driversTitle(deck)} />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
        <ol className="grid content-start gap-x-8 sm:grid-cols-2">
          {r.drivers.map((d) => (
            <li key={d.title} className={"flex flex-col gap-1 " + ROW}>
              <span className="num text-[15px] font-semibold leading-snug text-accent">{d.metric}</span>
              <h4 className={ROW_TITLE}><Figs>{d.title}</Figs></h4>
              <p className={ROW_BODY}>{d.body}</p>
            </li>
          ))}
        </ol>
        <Panel className="self-start p-4 sm:p-5">
          <h4 className="text-[15px] font-semibold text-ink">{r.mix.title}</h4>
          <p className="mb-4 text-[13px] text-ink-soft">Share, %</p>
          <MixChart mix={r.mix} />
        </Panel>
      </div>
      <SlideFoot deck={deck} source={r.mix.source} />
    </>
  );
}

// ---------- 6. PESTLE ----------

const PESTLE: { key: PestleKey; label: string }[] = [
  { key: "political", label: "Political" },
  { key: "economic", label: "Economic" },
  { key: "social", label: "Social" },
  { key: "technological", label: "Technological" },
  { key: "legal", label: "Legal" },
  { key: "environmental", label: "Environmental" },
];

function PestleSlide({ deck }: SlideProps) {
  return (
    <>
      <SlideHead n={6} eyebrow="PESTLE analysis" title={pestleTitle(deck)} />
      <div>
        {PESTLE.map((f) => (
          <section key={f.key} className={"grid gap-x-8 gap-y-2 md:grid-cols-[9.5rem_minmax(0,1fr)] first:border-t-0 first:pt-0 " + ROW}>
            <h4 className={ROW_TITLE}>{f.label}</h4>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {deck.report.pestle[f.key].map((p) => (
                <li key={p.point} className="text-sm leading-relaxed text-ink">
                  {p.point}{" "}
                  <span className={"whitespace-nowrap text-[13px] font-semibold " + TONE_TEXT[p.impact]}>
                    <ToneIcon tone={p.impact} className="mr-1 inline-block align-[-0.05em]" />
                    {TONE_LABEL[p.impact]}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <SlideFoot deck={deck} />
    </>
  );
}

// ---------- 7. Beneficiaries ----------

const TIERS = [
  { id: "core", label: "Core", desc: "Most direct exposure", cls: "text-accent" },
  { id: "direct", label: "Direct", desc: "Sells into the chain", cls: "text-ink" },
  { id: "indirect", label: "Indirect", desc: "Adjacent / enabling", cls: "text-ink-soft" },
] as const;
// Company, how directly, why, market cap: one row from md up; stacked on a phone.
const BEN_COLS = "md:grid-cols-[minmax(0,1.3fr)_5.5rem_minmax(0,2.4fr)_6.5rem]";

function BeneficiariesSlide({ deck, openCompany }: SlideProps) {
  const title = beneficiariesTitle(deck);
  return (
    <>
      <SlideHead n={7} eyebrow="Key beneficiaries" title={title} />
      <div className={"hidden gap-x-6 border-b border-ink pb-2 text-[13px] font-semibold text-ink-soft md:grid " + BEN_COLS} aria-hidden>
        <span>Company</span>
        <span>How directly</span>
        <span>Why</span>
        <span className="text-right">Market cap</span>
      </div>
      <ul>
        {TIERS.flatMap((t) =>
          deck.companies
            .filter((c) => c.tier === t.id)
            .map((c) => (
              <li key={c.key} className="min-w-0 border-b border-line">
                <button
                  type="button"
                  onClick={() => openCompany(c)}
                  aria-haspopup="dialog"
                  className={"group grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 py-3 text-left transition hover:bg-panel " + BEN_COLS}
                >
                  <span className="min-w-0">
                    <span className="block font-display text-base font-semibold leading-snug text-ink [overflow-wrap:anywhere] group-hover:text-accent">{c.name}</span>
                    <span className="block font-mono text-[13px] text-ink-soft">{shortTicker(c)}</span>
                  </span>
                  <span className={"text-sm font-semibold max-md:order-3 max-md:col-span-2 " + t.cls} title={t.desc}>
                    {t.label}
                  </span>
                  <span className={"max-md:order-4 max-md:col-span-2 " + ROW_BODY}>{c.why}</span>
                  <span className="num text-right text-sm text-ink max-md:order-2">{c.mcapCr != null ? fmtCr(c.mcapCr) : ""}</span>
                </button>
              </li>
            ))
        )}
      </ul>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft">
        {TIERS.map((t) => (
          <span key={t.id}>
            <b className="font-semibold text-ink">{t.label}</b>: {t.desc.toLowerCase()}
          </span>
        ))}
      </p>
      <p className="mt-2 text-[13px] text-ink-soft">Tap a company for its financials, price chart and news.{snapshotDate(deck) ? ` Market caps as of ${snapshotDate(deck)} (company table snapshot).` : ""}</p>
      <SlideFoot deck={deck} />
    </>
  );
}

// ---------- 8. Scorecard ----------

function MiniBar({ value, max, tone }: { value: number | null; max: number; tone: "accent" | "amber" }) {
  if (value == null) return <span className="text-ink-soft">—</span>;
  const neg = value < 0;
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-20 flex-none bg-panel-2 sm:w-28">
        <div
          className={"h-full " + (neg ? "bg-danger" : tone === "accent" ? "bg-chart" : "bg-amber")}
          style={{ width: `${Math.max(3, Math.min(100, (Math.abs(value) / max) * 100))}%` }}
        />
      </div>
      <span className={"num text-sm " + (neg ? "text-danger" : "text-ink")}>{value.toFixed(1)}%</span>
    </div>
  );
}

// P/E is on trailing-twelve-month earnings, net margin on the latest fiscal year: a recovery quarter
// can make the first positive while the second is negative, which needs flagging, not hiding.
// The date of the company-table snapshot behind the deck's figures (the latest of its companies').
function snapshotDate(deck: Deck): string | null {
  const dates = deck.companies.flatMap((c) => (c.supplier.f?.asOf ? [c.supplier.f.asOf] : []));
  return dates.sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
}

const ttmMismatch = (c: DeckCompany) => (c.npMargin ?? 0) < 0 && (c.pe ?? 0) > 0;

/** A lender's or an insurer's net margin and ROCE read as a short note, never a number or a bare dash. */
const NotMeaningful = ({ c }: { c: DeckCompany }) => <span className="whitespace-normal font-sans text-[13px] leading-snug text-ink-soft">{notMeaningfulNote(c.kind)}</span>;
const marginCell = (c: DeckCompany, max: number) => (notMeaningfulNote(c.kind) ? <NotMeaningful c={c} /> : <MiniBar value={c.npMargin} max={max} tone="amber" />);
const roceCell = (c: DeckCompany) => (notMeaningfulNote(c.kind) ? <NotMeaningful c={c} /> : fmtPct(c.roce));

function ScorecardSlide({ deck, openCompany }: SlideProps) {
  const rows = [...deck.companies].sort((a, b) => (b.revCagr ?? -999) - (a.revCagr ?? -999));
  // Bars are capped so one small-base outlier (e.g. 7 -> 430 Cr) does not flatten the rest.
  const maxCagr = Math.min(60, Math.max(...rows.map((r) => Math.abs(r.revCagr ?? 0)), 1));
  const maxMargin = Math.max(...rows.map((r) => Math.abs(r.npMargin ?? 0)), 1);
  const title = scorecardTitle(deck, rows);
  return (
    <>
      <SlideHead n={8} eyebrow="Financial scorecard" title={title} />
      {/* Phone: one compact block per company instead of a sideways-scrolling table. */}
      <ul className="md:hidden">
        {rows.map((c) => (
          <li key={c.key} className="border-b border-line py-3.5 first:pt-0">
            <div className="flex items-start justify-between gap-3">
              <CompanyButton c={c} open={openCompany} />
              <span className="num flex-none text-right text-sm text-ink">{c.mcapCr != null ? fmtCr(c.mcapCr) : "—"}</span>
            </div>
            <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              <div className="col-span-2">
                <dt className="text-[13px] text-ink-soft">Revenue CAGR {c.cagrSpan ? `(${c.cagrSpan})` : ""}{c.revStart != null && c.revStart < 100 ? " · small base" : ""}{c.cagrNote ? ` · ${c.cagrNote}` : ""}</dt>
                <dd className="mt-0.5"><MiniBar value={c.revCagr} max={maxCagr} tone="accent" /></dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[13px] text-ink-soft">Net margin {c.revYear ?? ""}</dt>
                <dd className="mt-0.5">{marginCell(c, maxMargin)}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-soft">Revenue {c.revYear ?? ""}</dt>
                <dd className="num text-ink">{fmtCr(c.revCr)}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-soft">P/E (TTM) · ROCE</dt>
                <dd className="num text-ink">{c.pe != null ? `${c.pe.toFixed(1)}x` : "—"}{ttmMismatch(c) ? "*" : ""} · {roceCell(c)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      {/* Tablet: the table scrolls sideways inside its own box, the right edge fading while columns sit off it. */}
      <div className="hidden md:block">
        <ScrollX fade="from-bg" hint={<>Scroll sideways for net margin, P/E and ROCE &rarr;</>}>
        <table className="ruled min-w-[760px] whitespace-nowrap">
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col" className="r">Market cap</th>
              <th scope="col" className="r">Revenue</th>
              <th scope="col">Revenue CAGR</th>
              <th scope="col">Net margin</th>
              <th scope="col" className="r">P/E (TTM)</th>
              <th scope="col" className="r">ROCE</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.key}>
                <td>
                  <CompanyButton c={c} open={openCompany} />
                </td>
                <td className="r text-ink">{c.mcapCr != null ? fmtCr(c.mcapCr) : "—"}</td>
                <td className="r text-ink">
                  {fmtCr(c.revCr)}
                  {c.revYear && <span className="block text-[13px] text-ink-soft">{c.revYear}</span>}
                </td>
                <td>
                  <MiniBar value={c.revCagr} max={maxCagr} tone="accent" />
                  {c.cagrSpan && (
                    <span className="text-[13px] text-ink-soft">
                      {c.cagrSpan}
                      {c.revStart != null && c.revStart < 100 ? " · small base" : ""}
                      {c.cagrNote ? ` · ${c.cagrNote}` : ""}
                    </span>
                  )}
                </td>
                <td>{marginCell(c, maxMargin)}</td>
                <td className="r text-ink">
                  {c.pe != null ? `${c.pe.toFixed(1)}x` : "—"}
                  {ttmMismatch(c) ? "*" : ""}
                </td>
                <td className="r text-ink">{roceCell(c)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </ScrollX>
      </div>
      <p className="mt-3 text-[13px] text-ink-soft">
        Sorted by revenue growth; &ldquo;small base&rdquo; = under ₹100 Cr. Company-wide figures; P/E on trailing profit{rows.some(ttmMismatch) ? " (* TTM profit positive after a loss year)" : ""}.
      </p>
      <SlideFoot deck={deck} source="Company filings via Screener.in seed data" />
    </>
  );
}

// ---------- 9. Company developments ----------

const NEWS_COLS = "md:grid-cols-[200px_minmax(0,1fr)_minmax(0,1fr)]";

function CompanyNewsSlide({ deck, openCompany }: SlideProps) {
  const title = companyNewsTitle(deck);
  return (
    <>
      <SlideHead n={9} eyebrow="Company developments" title={title} />
      <div className={"hidden gap-6 border-b border-ink pb-2 text-[13px] font-semibold text-ink-soft md:grid " + NEWS_COLS} aria-hidden>
        <span>Company</span>
        <span>Development</span>
        <span>Impact on the industry</span>
      </div>
      <ul>
        {deck.news.map((n) => (
          <li key={n.key + n.development} className={"grid gap-2 border-b border-line py-3.5 md:gap-6 " + NEWS_COLS}>
            <div className="flex items-start justify-between gap-2 md:block">
              <CompanyButton c={n.company} open={openCompany} />
              <span className="num text-sm font-semibold text-accent md:mt-1 md:block">{n.date}</span>
            </div>
            <p className="text-sm leading-relaxed text-ink">{n.development}</p>
            <p className={ROW_BODY}>
              <span className={"whitespace-nowrap font-semibold " + TONE_TEXT[n.tone]}>
                <ToneIcon tone={n.tone} className="mr-1 inline-block align-[-0.05em]" />
                {TONE_LABEL[n.tone]}:
              </span>{" "}
              {n.impact}
            </p>
          </li>
        ))}
      </ul>
      <SlideFoot deck={deck} />
    </>
  );
}

// ---------- 10. Risks, outlook, reading ----------

const SEVERITY = { high: "text-danger", medium: "text-amber-ink", low: "text-ink-soft" } as const;
const RISK_COLS = "md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)_5.5rem]";
// Each case's rule and label: gain, plain and loss, as the scenarios read.
const CASES = [
  ["Bull", "bull", "pos", "border-pos"],
  ["Base", "base", "neutral", "border-ink"],
  ["Bear", "bear", "neg", "border-danger"],
] as const;

function OutlookSlide({ deck }: SlideProps) {
  const r = deck.report;
  return (
    <>
      <SlideHead
        n={10}
        eyebrow="Risks, outlook & further reading"
        title={outlookTitle(deck)}
      />
      <section>
        <h4 className={"md:hidden " + SUB}>Key risks</h4>
        <div className={"hidden gap-x-6 border-b border-ink pb-2 text-[13px] font-semibold text-ink-soft md:grid " + RISK_COLS} aria-hidden>
          <span>Risk</span>
          <span>What offsets it</span>
          <span className="text-right">Severity</span>
        </div>
        <ul className="max-md:mt-2 max-md:border-t max-md:border-line">
          {r.risks.map((k) => (
            <li key={k.risk} className={"grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 border-b border-line py-3 " + RISK_COLS}>
              <span className="font-display text-base font-semibold leading-snug text-ink"><Figs>{k.risk}</Figs></span>
              <p className={"max-md:order-3 max-md:col-span-2 " + ROW_BODY}>
                <span className="font-semibold text-ink md:hidden">Offset: </span>
                {k.mitigant}
              </p>
              <span className={"text-right text-sm font-semibold capitalize max-md:order-2 " + SEVERITY[k.severity]}>{k.severity}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-6">
        <h4 className={SUB}>Scenarios</h4>
        <div className="mt-2 grid gap-x-8 gap-y-4 md:grid-cols-3">
          {CASES.map(([label, key, tone, rule]) => (
            <div key={label} className={"border-t-2 pt-2.5 " + rule}>
              <span className={"text-sm font-semibold " + (tone === "neutral" ? "text-ink" : TONE_TEXT[tone])}>{label} case</span>
              <p className="mt-1 text-sm leading-relaxed text-ink">{r.outlook[key]}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-6">
        <h4 className={SUB}>Further reading</h4>
        <ul className="mt-2 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {/* Each link once (a repeated URL also gave React a duplicate key). */}
          {r.reading.filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i).map((l) => (
            <li key={l.url} className="border-t border-line">
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="group flex h-full items-start gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug text-ink underline decoration-line underline-offset-4 group-hover:text-accent group-hover:decoration-accent">{l.title}</span>
                  <span className="mt-0.5 block text-[13px] text-ink-soft">
                    {l.source}
                    {l.year ? ` · ${l.year}` : ""}
                  </span>
                </span>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-1 flex-none text-ink-soft group-hover:text-accent" aria-hidden>
                  <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                </svg>
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <SlideFoot deck={deck} />
    </>
  );
}
