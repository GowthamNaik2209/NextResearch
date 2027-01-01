"use client";

import type { ReactNode } from "react";
import type { IpoDeck, IpoPeer } from "@/lib/ipo-content";
import { useSegmentTip } from "@/components/charts/SegmentTip";
import type { Tone } from "@/lib/ipo-content/types";
import type { OpenableStock } from "@/components/research/Presentation";
import { BarChart, Chip, Figs, MixChart, Panel, ROW, ROW_BODY, ROW_TITLE, SUB, SlideHead, TONE_LABEL, TONE_TEXT, ToneBadge, ToneValueCell } from "@/components/research/slides";
import { NA, croreShort, inr, signedPct } from "@/lib/format";
import { StageChip } from "./StageChip";
import { companyKind, notMeaningfulNote } from "@/lib/financials/kinds";
import { businessTitle, financialsTitle, fmtCr, freshCrOf, freshUnsized, industryTitle, issueTitle, kpiTitle, peersTitle, proceedsTitle, revenueGrowth, risksTitle } from "./headlines";

// The ten slides of an IPO deck: a DRHP read the way an analyst would brief it - the issue,
// the business, its numbers, where the money goes, who sells, how it prices against listed
// peers, and what could go wrong. Same visual language as the industry research decks.

type SlideProps = { deck: IpoDeck; openStock: (s: OpenableStock) => void };
export type IpoSlideDef = { id: string; title: string; blurb: string; Component: (p: SlideProps) => ReactNode };

export const IPO_SLIDES: IpoSlideDef[] = [
  { id: "summary", title: "IPO summary", blurb: "Issue at a glance, headline numbers and why it matters", Component: SummarySlide },
  { id: "issue", title: "Issue structure & timeline", blurb: "Fresh issue vs offer for sale, terms and key dates", Component: IssueSlide },
  { id: "business", title: "Business model", blurb: "What the company does and where revenue comes from", Component: BusinessSlide },
  { id: "industry", title: "Industry & opportunity", blurb: "Market size, growth and the competitive set-up", Component: IndustrySlide },
  { id: "financials", title: "Financial performance", blurb: "Revenue, EBITDA and profit from the offer document", Component: FinancialsSlide },
  { id: "kpis", title: "Operating KPIs & balance sheet", blurb: "The operating metric that matters and key ratios", Component: KpiSlide },
  { id: "proceeds", title: "Use of proceeds & shareholding", blurb: "Where the money goes and who owns the company", Component: ProceedsSlide },
  { id: "peers", title: "Peer valuation", blurb: "Implied valuation against listed peers", Component: PeersSlide },
  { id: "risks", title: "Strengths & risk factors", blurb: "The DRHP's case and its key risk factors", Component: RisksSlide },
  { id: "outlook", title: "Outlook & sources", blurb: "Bull, base and bear cases and the documents behind them", Component: OutlookSlide },
];

// ---------- shared pieces ----------

function Foot({ deck, source }: { deck: IpoDeck; source?: string }) {
  return (
    <p className="mt-auto pt-5 text-[13px] leading-relaxed text-ink-soft">
      {source ? <>Source: {source}. </> : null}
      NextResearch summary of the offer document and public reporting, {deck.asOf}. Figures can change in the final prospectus. Not investment advice.
    </p>
  );
}

/** A panel's own heading (a chart's or a small table's name). */
const PANEL_TITLE = "text-[15px] font-semibold text-ink";
/** A small label over one figure. */
const LABEL = "text-[13px] leading-snug text-ink-soft";
/** A paragraph of the slide's commentary: ruled above, no box. */
const NOTE = "text-sm leading-relaxed text-ink " + ROW;
// Glues units to their number ("₹25,583 Cr", "10.3 lakh Cr") so a narrow card never wraps "Cr" alone.
const keepUnits = (t: string) => t.replace(/ (lakh|Cr|bn|mn)\b/g, "\u00a0$1");
const fmtPct = (n: number | null) => (n == null ? "—" : `${n.toFixed(1)}%`);
// Holder colours: four distinct hues, then the same hues lighter, then grey for the remainder.
const HOLDER_COLORS = [
  "var(--chart)",
  "var(--pos)",
  "var(--amber)",
  "var(--ink-soft)",
  "color-mix(in srgb, var(--chart) 45%, var(--panel-2))",
  "color-mix(in srgb, var(--pos) 45%, var(--panel-2))",
  "color-mix(in srgb, var(--amber) 45%, var(--panel-2))",
  "color-mix(in srgb, var(--ink-soft) 45%, var(--panel-2))",
];
const shade = (i: number) => HOLDER_COLORS[i] ?? "var(--line)";

// A listed deck's own figures today, from the company table (same source and date as the peers and
// every industry page), against the authored issue price. Nothing here is typed into the deck.
function NowListed({ deck, openStock, className = "" }: SlideProps & { className?: string }) {
  const n = deck.now;
  if (!n) return null;
  const tone: Tone = n.vsIssuePct == null ? "neutral" : n.vsIssuePct > 0 ? "pos" : n.vsIssuePct < 0 ? "neg" : "neutral";
  const cells: [string, ReactNode, string?][] = [
    ["Share price", n.price != null ? `₹${inr(n.price)}` : NA],
    n.vsBasis === "band-top"
      ? // No final issue price authored yet: measured against the band's top, and labelled so.
        ["vs top of price band", <span key="v" className={TONE_TEXT[tone]}>{signedPct(n.vsIssuePct)}</span>, `Top of price band ₹${inr(n.bandTop)}`]
      : ["vs issue price", <span key="v" className={TONE_TEXT[tone]}>{signedPct(n.vsIssuePct)}</span>, n.issuePrice != null ? `Issue price ₹${inr(n.issuePrice)}` : undefined],
    // The company table's figure as it stands; the offer document's valuation (its own share count,
    // at the band's top) is a different source, so it is named as such rather than reconciled.
    ["Market cap", keepUnits(croreShort(n.mcapCr)), deck.issue.valuationCr != null ? `${keepUnits(croreShort(deck.issue.valuationCr))} at the issue (offer document)` : undefined],
    ["P/E", n.pe != null ? `${n.pe.toFixed(1)}x` : NA, "Trailing earnings"],
  ];
  return (
    <Panel className={"p-4 " + className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="eyebrow">
          Now listed · <span className="num">{n.ticker}</span>
        </p>
        <p className="text-[13px] text-ink-soft">as of {n.asOf ?? deck.asOf}</p>
      </div>
      <dl className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">
        {cells.map(([k, v, sub]) => (
          <div key={k} className="min-w-0">
            <dt className={LABEL}>{k}</dt>
            <dd className="num mt-0.5 text-xl font-semibold leading-tight text-ink">{v}</dd>
            {sub && <dd className="text-[13px] leading-snug text-ink-soft">{sub}</dd>}
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">
        Price, market cap and P/E: Screener.in, as of {n.asOf ?? deck.asOf} - the same figures as the peer table and every industry page. {n.vsBasis === "band-top" ? "Price band" : "Issue price"} and valuation at the issue from the offer document, which can count shares differently.
        {n.supplier && (
          <>
            {" "}
            <button type="button" onClick={() => openStock({ ticker: n.ticker, supplier: n.supplier! })} className="tap-y font-semibold text-accent underline decoration-line underline-offset-4 hover:decoration-accent" aria-haspopup="dialog">
              Live price and news &rsaquo;
            </button>
          </>
        )}
      </p>
    </Panel>
  );
}

// ---------- 1. Summary ----------

function SummarySlide({ deck, openStock }: SlideProps) {
  const i = deck.issue;
  const glance: [string, string][] = [
    ["Price band", i.priceBand ?? "Not yet set"],
    ["Lot size", i.lotSize ?? "Not yet set"],
    ["Face value", i.faceValue ?? "Not disclosed"],
    ["Listing on", i.exchanges],
  ];
  return (
    <>
      <header className="border-b-2 border-ink pb-4">
        <p className="eyebrow">NextResearch IPO brief · {deck.asOf}</p>
        <h3 className="mt-1.5 font-display text-[1.75rem] font-semibold leading-[1.08] tracking-tight text-ink sm:text-[2.5rem]">
          <Figs>{`${deck.name} IPO`}</Figs>
        </h3>
        <p className="mt-1.5 text-[13px] text-ink-soft">{deck.legalName} · {deck.sectorLabel}</p>
        <p className="mt-2 max-w-3xl text-base leading-normal text-ink-soft sm:text-lg">{deck.tagline}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <StageChip deck={deck} />
          <ToneBadge tone={deck.stance.tone} label={deck.stance.label} />
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink sm:text-[15px]">{deck.stance.line}</p>
      </header>

      <ul className="mt-5 grid grid-cols-2 gap-x-8 gap-y-5 lg:grid-cols-4">
        {deck.keyStats.map((s) => (
          <li key={s.label} className="flex min-w-0 flex-col gap-0.5">
            <span className="num text-2xl font-semibold leading-tight text-ink [overflow-wrap:anywhere] sm:text-[1.75rem]">{keepUnits(s.value)}</span>
            <span className="text-sm leading-snug text-ink">{s.label}</span>
            {s.sub && <span className="text-[13px] leading-snug text-ink-soft">{s.sub}</span>}
          </li>
        ))}
      </ul>

      <dl className="mt-6 grid grid-cols-2 gap-x-8 lg:grid-cols-4">
        {glance.map(([k, v]) => (
          <div key={k} className="min-w-0 border-t border-line py-2.5">
            <dt className={LABEL}>{k}</dt>
            <dd className="mt-0.5 text-sm font-semibold leading-snug text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <NowListed deck={deck} openStock={openStock} className="mt-4" />

      <h4 className={"mt-7 " + SUB}>Why this IPO matters</h4>
      <ol className="mt-2 grid gap-x-10 lg:grid-cols-3">
        {deck.thesis.map((t, n) => (
          <li key={t.title} className={"flex flex-col gap-1 " + ROW}>
            <span className="num text-sm font-semibold text-accent">{n + 1}</span>
            <h5 className={ROW_TITLE}>
              <Figs>{t.title}</Figs>
            </h5>
            <p className={ROW_BODY}>{t.body}</p>
          </li>
        ))}
      </ol>
      <Foot deck={deck} source={deck.sources[0]?.source} />
    </>
  );
}

// ---------- 2. Issue structure & timeline ----------

function IssueSplit({ deck }: { deck: IpoDeck }) {
  const { ofsCr, ofsShares, totalCr } = deck.issue;
  const freshCr = freshCrOf(deck.issue);
  const parts = [
    { label: "Fresh issue", sub: "New shares; money goes to the company", value: freshCr, color: "var(--chart)" },
    { label: "Offer for sale", sub: "Existing holders sell; company gets nothing", value: ofsCr, color: "var(--amber)", text: ofsCr == null ? ofsShares : undefined },
  ].filter((p) => (p.value ?? 0) > 0 || p.text);
  const known = parts.reduce((a, p) => a + (p.value ?? 0), 0);
  const allKnown = parts.every((p) => p.value != null);
  const { tipFor, tipNode } = useSegmentTip();
  return (
    <figure>
      {tipNode}
      {allKnown && known > 0 ? (
        <div className="flex h-3 w-full gap-[2px] overflow-hidden" role="img" aria-label={parts.map((p) => `${p.label} ${fmtCr(p.value)}`).join(", ")}>
          {parts.map((p) => (
            <span key={p.label} {...tipFor(`${p.label}: ${fmtCr(p.value)}`)} style={{ width: `${((p.value ?? 0) / known) * 100}%`, background: p.color }} />
          ))}
        </div>
      ) : (
        <p className="border-l-2 border-line pl-3 text-sm leading-relaxed text-ink-soft">{freshUnsized(deck.issue) ? "All new shares, no offer for sale. The rupee amount comes with the price band." : "The rupee split is not fixed yet; it depends on the final price band."}</p>
      )}
      <ul className="mt-4 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
        {parts.map((p) => (
          <li key={p.label} className={"flex flex-col gap-0.5 " + ROW}>
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink-soft">
              <span className="h-2.5 w-2.5 flex-none" style={{ background: p.color }} />
              {p.label}
            </span>
            <span className="num text-2xl font-semibold leading-tight text-ink">{p.value != null ? fmtCr(p.value) : p.text}</span>
            {p.value != null && totalCr ? <span className="num text-[13px] text-ink-soft">{Math.round((p.value / totalCr) * 100)}% of the issue</span> : null}
            <p className="text-[13px] leading-snug text-ink-soft">{p.sub}</p>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function IssueSlide({ deck }: SlideProps) {
  const i = deck.issue;
  const rows: [string, string | null][] = [
    ["Total issue", i.size],
    ["Price band", i.priceBand],
    ["Lot size", i.lotSize],
    ["Face value", i.faceValue],
    ["Implied valuation", i.valuation],
    ["Reservation", i.reservation],
    ["Exchanges", i.exchanges],
    ["Registrar", i.registrar],
  ];
  return (
    <>
      <SlideHead n={2} eyebrow="Issue structure & timeline" title={issueTitle(deck)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-6">
          <Panel className="p-4 sm:p-5">
            <h4 className={"mb-3 " + PANEL_TITLE}>Where the money goes</h4>
            <IssueSplit deck={deck} />
          </Panel>
          <div>
            <table className="ruled">
              <thead>
                <tr>
                  <th scope="col" colSpan={2}>
                    Issue details
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([k, v]) => (
                  <tr key={k}>
                    <td className="text-ink-soft">{k}</td>
                    <td className={"r font-semibold " + (v ? "text-ink" : "text-ink-soft")}>{v ?? "Not yet disclosed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={"mt-3 " + SUB}>Book-running lead managers</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {i.leadManagers.map((m) => (
                <Chip key={m}>{m}</Chip>
              ))}
            </div>
          </div>
        </div>
        <Panel className="min-w-0 self-start p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h4 className={PANEL_TITLE}>Timeline</h4>
            <StageChip deck={deck} />
          </div>
          <p className={"mt-2 " + ROW_BODY}>{deck.status.detail}</p>
          <ol className="mt-4">
            {deck.timeline.map((t, n) => {
              const last = n === deck.timeline.length - 1;
              return (
                <li key={t.event + t.date} className="relative flex gap-3 pb-4 last:pb-0">
                  {!last && <span aria-hidden className={"absolute left-[5px] top-4 h-full w-px " + (t.done ? "bg-accent" : "border-l border-dashed border-line")} />}
                  <span aria-hidden className={"relative z-[1] mt-1.5 h-[11px] w-[11px] flex-none border " + (t.done ? "border-accent bg-accent" : "border-ink-soft bg-bg")} />
                  <div className="min-w-0">
                    <span className={"num text-[13px] font-semibold " + (t.done ? "text-accent" : "text-ink-soft")}>{t.date}</span>
                    <p className={"text-sm leading-snug " + (t.done ? "text-ink" : "text-ink-soft")}>
                      {t.event}
                      <span className="sr-only">{t.done ? " (done)" : " (upcoming)"}</span>
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>
      <Foot deck={deck} />
    </>
  );
}

// ---------- 3. Business ----------

function BusinessSlide({ deck }: SlideProps) {
  const b = deck.business;
  return (
    <>
      <SlideHead n={3} eyebrow="Business model" title={businessTitle(deck)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10">
        <ol className="grid content-start gap-x-8 sm:grid-cols-2">
          {b.segments.map((s, n) => (
            <li key={s.title} className={"flex flex-col gap-1 " + ROW + (b.segments.length % 2 && n === b.segments.length - 1 ? " sm:col-span-2" : "")}>
              <span className="num text-[13px] font-semibold text-ink-soft">Segment {n + 1}</span>
              <span className="num text-xl font-semibold leading-tight text-accent">{s.metric}</span>
              <h4 className={ROW_TITLE}>
                <Figs>{s.title}</Figs>
              </h4>
              <p className={ROW_BODY}>{s.body}</p>
            </li>
          ))}
        </ol>
        <Panel className="min-w-0 self-start p-4 sm:p-5">
          <h4 className={PANEL_TITLE}>{b.mix.title}</h4>
          <p className="mb-4 text-[13px] text-ink-soft">Share, %</p>
          <MixChart mix={b.mix} />
        </Panel>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-x-10 md:grid-cols-[repeat(var(--n),minmax(0,1fr))]" style={{ ["--n" as string]: b.narrative.length }}>
        {b.narrative.map((p, n) => (
          <p key={n} className={NOTE}>
            {p}
          </p>
        ))}
      </div>
      <Foot deck={deck} source={b.mix.source} />
    </>
  );
}

// ---------- 4. Industry ----------

function IndustrySlide({ deck }: SlideProps) {
  const o = deck.industry;
  return (
    <>
      <SlideHead n={4} eyebrow="Industry & opportunity" title={industryTitle(deck)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <Panel className="min-w-0 p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h4 className={"min-w-0 " + PANEL_TITLE}>{o.chart.title}</h4>
            <span className="flex-none text-[13px] text-ink-soft">{o.chart.unit}</span>
          </div>
          <div className="mt-4">
            <BarChart points={o.chart.points} unit={o.chart.unit} />
          </div>
        </Panel>
        <div className="min-w-0">
          <table className="ruled">
            <thead>
              <tr>
                <th scope="col" colSpan={2}>
                  Market snapshot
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
      <div className="mt-5 grid grid-cols-1 gap-x-10 md:grid-cols-[repeat(var(--n),minmax(0,1fr))]" style={{ ["--n" as string]: o.narrative.length }}>
        {o.narrative.map((p, n) => (
          <p key={n} className={NOTE}>
            {p}
          </p>
        ))}
      </div>
      <Foot deck={deck} source={o.chart.source} />
    </>
  );
}

// ---------- 5. Financials ----------

const SERIES = [
  { key: "revenue", label: "Revenue", color: "var(--chart)", loss: "var(--danger)" },
  { key: "ebitda", label: "EBITDA", color: "color-mix(in srgb, var(--chart) 45%, var(--panel-2))", loss: "color-mix(in srgb, var(--danger) 50%, var(--panel-2))" },
  { key: "pat", label: "PAT", color: "var(--series-3)", loss: "var(--danger)" },
] as const;

// A part-year period is drawn hatched (outlined, striped) in its series colour, so it never reads as another series.
const barFill = (color: string, partial?: boolean) =>
  partial ? { border: `1px solid ${color}`, background: `repeating-linear-gradient(135deg, ${color} 0 3px, transparent 3px 6px)` } : { background: color };

// Grouped bars with a shared zero line, so losses hang below it on the same scale.
function FinChart({ deck }: { deck: IpoDeck }) {
  const ys = deck.financials.years;
  const vals = ys.flatMap((y) => [y.revenue, y.ebitda ?? 0, y.pat ?? 0]);
  const maxPos = Math.max(...vals, 1);
  const maxNeg = Math.max(...vals.map((v) => -v), 0);
  const posShare = maxPos / (maxPos + maxNeg);
  // Every bar label in the unit of the largest value, so "1.1L" never sits next to "55k".
  const lakh = Math.max(maxPos, maxNeg) >= 100000;
  const compact = (v: number) => {
    const a = Math.abs(v);
    const s = lakh ? `${(a / 100000).toFixed(a >= 1000000 ? 0 : 1)}L` : a >= 10000 ? `${Math.round(a / 1000)}k` : a >= 1000 ? `${(a / 1000).toFixed(1)}k` : `${Math.round(a)}`;
    return (v < 0 ? "-" : "") + s;
  };
  const shown = SERIES.filter((s) => ys.some((y) => (y[s.key] ?? -1) >= 0));
  const anyLoss = ys.some((y) => (y.ebitda ?? 0) < 0 || (y.pat ?? 0) < 0);
  const label = ys.map((y) => `${y.label}: revenue ${fmtCr(y.revenue)}, EBITDA ${fmtCr(y.ebitda)}, PAT ${fmtCr(y.pat)}`).join("; ");
  return (
    <figure>
      {/* The padding holds the labels above the tallest bar and below the deepest loss (shown from sm up), and the
          bars never shrink: a label sharing a bar's box squeezed only the longest bars, so they drew out of scale. */}
      <div className={"h-52 sm:h-64 sm:pt-5 " + (anyLoss ? "sm:pb-5" : "")}>
        <div className="relative flex h-full gap-3 sm:gap-6" role="img" aria-label={label}>
          <span aria-hidden className="absolute inset-x-0 border-t border-line" style={{ top: `${posShare * 100}%` }} />
          {ys.map((y) => (
            <div key={y.label} className="flex h-full min-w-0 flex-1 justify-center gap-1 sm:gap-1.5">
              {SERIES.map((s) => {
                const v = y[s.key];
                const neg = v != null && v < 0;
                const color = neg ? s.loss : s.color;
                return (
                  <div key={s.key} className="group relative flex h-full w-full max-w-[34px] flex-col">
                    <div className="flex flex-col justify-end" style={{ height: `${posShare * 100}%` }}>
                      {v != null && v >= 0 && (
                        <>
                          <span className="num mb-0.5 hidden self-center whitespace-nowrap text-xs text-ink-soft sm:block">{compact(v)}</span>
                          <div className="flex-none" style={{ height: `${(v / maxPos) * 100}%`, minHeight: 2, ...barFill(color, y.partial) }} />
                        </>
                      )}
                    </div>
                    <div className="flex flex-col" style={{ height: `${(1 - posShare) * 100}%` }}>
                      {neg && (
                        <>
                          <div className="flex-none" style={{ height: `${(-v / Math.max(maxNeg, 1)) * 100}%`, minHeight: 2, ...barFill(color, y.partial) }} />
                          <span className="num mt-0.5 hidden self-center whitespace-nowrap text-xs text-danger sm:block">{compact(v)}</span>
                        </>
                      )}
                    </div>
                    {v == null && <span className="absolute inset-x-0 text-center text-xs text-ink-soft" style={{ top: `calc(${posShare * 100}% - 18px)` }}>n/a</span>}
                    <span className="pointer-events-none absolute -top-7 sm:-top-12 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-sm border border-btn bg-bg px-2 py-1 text-[13px] text-ink group-hover:block">
                      {y.label} {s.label}: {fmtCr(v)}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex gap-3 border-t border-line pt-1.5 sm:gap-6">
        {ys.map((y) => (
          <span key={y.label} className={"num min-w-0 flex-1 break-words text-center text-xs leading-tight " + (y.partial ? "text-ink-soft" : "text-ink")}>
            {y.label}
          </span>
        ))}
      </div>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-soft">
        {shown.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5" style={{ background: s.color }} /> {s.label}
          </span>
        ))}
        {anyLoss && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 bg-danger" /> Loss
          </span>
        )}
        {ys.some((y) => y.partial) && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5" style={barFill("var(--ink-soft)", true)} /> Part-year
          </span>
        )}
        <span>₹ Cr</span>
      </figcaption>
    </figure>
  );
}


function FinancialsSlide({ deck }: SlideProps) {
  const ys = deck.financials.years;
  const g = revenueGrowth(deck);
  return (
    <>
      <SlideHead n={5} eyebrow="Financial performance" title={financialsTitle(deck)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8">
        <Panel className="min-w-0 p-4 sm:p-5">
          <h4 className={"mb-8 " + PANEL_TITLE}>Revenue, EBITDA and profit</h4>
          <FinChart deck={deck} />
        </Panel>
        <div className="min-w-0">
          <div className="overflow-x-auto">
            <table className="ruled text-[13px]! sm:text-sm!">
              <thead>
                <tr>
                  <th scope="col">₹ Cr</th>
                  {ys.map((y) => (
                    <th key={y.label} scope="col" className="r">
                      {y.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Revenue", (y: (typeof ys)[number]) => fmtNum(y.revenue)],
                    ["EBITDA", (y: (typeof ys)[number]) => fmtNum(y.ebitda)],
                    ["EBITDA margin", (y: (typeof ys)[number]) => fmtPct(y.ebitda != null ? (y.ebitda / y.revenue) * 100 : null)],
                    ["PAT", (y: (typeof ys)[number]) => fmtNum(y.pat)],
                    ["PAT margin", (y: (typeof ys)[number]) => fmtPct(y.pat != null ? (y.pat / y.revenue) * 100 : null)],
                  ] as const
                ).map(([k, f]) => (
                  <tr key={k}>
                    <td className="text-ink-soft">{k}</td>
                    {ys.map((y) => {
                      const v = f(y);
                      return (
                        <td key={y.label} className={"r whitespace-nowrap " + (v.startsWith("-") ? "text-danger" : "text-ink")}>
                          {v}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {g && (
            <p className="mt-3 text-sm text-ink-soft">
              Revenue CAGR {g.a.label}-{g.b.label}: <b className="num font-semibold text-ink">{g.cagr.toFixed(1)}%</b>
            </p>
          )}
        </div>
      </div>
      <p className={"mt-5 " + NOTE}>{deck.financials.note}</p>
      <Foot deck={deck} source={deck.financials.source} />
    </>
  );
}

const fmtNum = (n: number | null) => (n == null ? "—" : Math.round(n).toLocaleString("en-IN"));

// ---------- 6. KPIs ----------

function KpiSlide({ deck }: SlideProps) {
  return (
    <>
      <SlideHead n={6} eyebrow="Operating KPIs & balance sheet" title={kpiTitle(deck)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-8">
        <Panel className="min-w-0 p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h4 className={"min-w-0 " + PANEL_TITLE}>{deck.kpi.title}</h4>
            <span className="flex-none text-[13px] text-ink-soft">{deck.kpi.unit}</span>
          </div>
          <div className="mt-4">
            <BarChart points={deck.kpi.points} unit={deck.kpi.unit} />
          </div>
        </Panel>
        <div className="min-w-0">
          <table className="ruled">
            <thead>
              <tr>
                <th scope="col" colSpan={2}>
                  Key ratios
                </th>
              </tr>
            </thead>
            <tbody>
              {deck.ratios.map((row) => (
                <tr key={row.label}>
                  <td className="break-words text-ink-soft">{row.label}</td>
                  <ToneValueCell tone={row.tone} value={row.value} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Foot deck={deck} source={deck.kpi.source} />
    </>
  );
}


// ---------- 7. Proceeds & shareholding ----------

function Donut({ slices }: { slices: { holder: string; pct: number }[] }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  // Each slice starts where the previous ones end.
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((a, s) => a + (s.pct / 100) * c, 0));
  return (
    <svg viewBox="0 0 140 140" className="h-36 w-36 flex-none -rotate-90" role="img" aria-label={slices.map((s) => `${s.holder} ${s.pct}%`).join(", ")}>
      <circle cx="70" cy="70" r={r} fill="none" stroke="var(--panel-2)" strokeWidth="22" />
      {slices.map((s, i) => (
        <circle key={s.holder} cx="70" cy="70" r={r} fill="none" stroke={shade(i)} strokeWidth="22" strokeDasharray={`${Math.max(0, (s.pct / 100) * c - 1.5)} ${c}`} strokeDashoffset={-starts[i]} />
      ))}
    </svg>
  );
}

function ProceedsSlide({ deck }: SlideProps) {
  const uses = deck.useOfProceeds;
  const fresh = freshCrOf(deck.issue);
  // Bars show each object's share of the fresh issue (the % beside it), not its size against the largest.
  const base = fresh || Math.max(...uses.map((u) => u.valueCr), 1);
  // Largest first, with the "Other ..." remainder always last.
  const isOther = (h: { holder: string }) => /^others?\b/i.test(h.holder);
  const holders = [...deck.shareholding].sort((a, b) => Number(isOther(a)) - Number(isOther(b)) || b.pct - a.pct);
  return (
    <>
      <SlideHead n={7} eyebrow="Use of proceeds & shareholding" title={proceedsTitle(deck)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2 lg:gap-8">
        <Panel className="min-w-0 p-4 sm:p-5">
          <h4 className={PANEL_TITLE}>{uses.length || freshUnsized(deck.issue) ? "Objects of the fresh issue" : "No fresh issue"}</h4>
          {uses.length ? <p className="mb-4 text-[13px] text-ink-soft">₹ Cr{fresh ? `, of a ${fmtCr(fresh)} fresh issue` : ""}</p> : null}
          {uses.length ? (
            <ul className="space-y-3">
              {uses.map((u) => (
                <li key={u.label}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 leading-snug text-ink">{u.label}</span>
                    <span className="num flex-none font-semibold text-ink">
                      {fmtNum(u.valueCr)}
                      {fresh ? <span className="ml-1.5 text-[13px] font-normal text-ink-soft">{Math.round((u.valueCr / fresh) * 100)}%</span> : null}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full bg-panel-2">
                    <div className="h-full bg-chart" style={{ width: `${Math.min(100, Math.max(2, (u.valueCr / base) * 100))}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          <p className={"mt-4 " + ROW_BODY}>{deck.proceedsNote}</p>
        </Panel>
        <Panel className="min-w-0 p-4 sm:p-5">
          <h4 className={PANEL_TITLE}>Pre-issue shareholding</h4>
          <p className="mb-4 text-[13px] text-ink-soft">% of equity, from the offer document</p>
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <Donut slices={holders} />
            <ul className="w-full min-w-0 space-y-2">
              {holders.map((h, i) => (
                <li key={h.holder} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="inline-flex min-w-0 items-baseline gap-2 leading-snug text-ink">
                    <span className="h-2.5 w-2.5 flex-none" style={{ background: shade(i) }} />
                    <span>{h.holder}</span>
                  </span>
                  <span className="num flex-none font-semibold text-ink">{h.pct.toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          </div>
          {deck.sellers.length > 0 && (
            <div className="mt-5 border-t border-line pt-3">
              <p className={SUB}>Selling in the offer for sale</p>
              <ul className="mt-2 space-y-1.5">
                {deck.sellers.map((s) => (
                  <li key={s.name} className="text-sm leading-snug">
                    <span className="font-semibold text-ink">{s.name}</span>
                    <span className="text-ink-soft"> · {s.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      </div>
      <Foot deck={deck} />
    </>
  );
}

// ---------- 8. Peers ----------

function PeerName({ p, openStock }: { p: IpoPeer; openStock: SlideProps["openStock"] }) {
  const inner = (
    <>
      <span className={"block font-display text-base font-semibold leading-snug text-ink " + (p.supplier ? "underline decoration-line decoration-dotted underline-offset-4 group-hover:text-accent group-hover:decoration-accent" : "")}>
        {p.name}
        {p.supplier && (
          <span aria-hidden className="ml-1 text-accent">
            &rsaquo;
          </span>
        )}
      </span>
      <span className="block font-mono text-[13px] text-ink-soft">{p.ticker ? `NSE: ${p.ticker}` : "Not NSE-listed"}</span>
    </>
  );
  return p.supplier && p.ticker ? (
    <button type="button" onClick={() => openStock({ ticker: p.ticker!, supplier: p.supplier! })} className="group text-left" aria-haspopup="dialog">
      {inner}
    </button>
  ) : (
    <div>{inner}</div>
  );
}

function PeersSlide({ deck, openStock }: SlideProps) {
  const v = deck.issue.valuationCr;
  const lastRev = deck.financials.years.filter((y) => !y.partial).at(-1);
  const rows = [...deck.peers].sort((a, b) => (b.mcapCr ?? -1) - (a.mcapCr ?? -1));
  // Market cap over latest-year revenue, worked out from the same figures shown in the row.
  // A lender's or an insurer's revenue is interest or premium, not sales: its market cap over it reads
  // as a note, like its net margin everywhere else.
  const ps = (p: IpoPeer): ReactNode => {
    const note = p.ticker ? notMeaningfulNote(p.supplier?.f?.kind ?? companyKind(p.ticker)) : null;
    if (note) return <span className="whitespace-normal font-sans text-[13px] font-normal leading-snug text-ink-soft">{note}</span>;
    return p.mcapCr != null && p.revenueCr ? `${(p.mcapCr / p.revenueCr).toFixed(1)}x` : "—";
  };
  const dates = [...new Set(rows.filter((p) => p.ticker).map((p) => p.asOf))];
  const max = Math.max(v ?? 0, ...rows.map((r) => r.mcapCr ?? 0), 1);
  const bar = (n: number | null, self = false) =>
    n == null ? (
      <span className="text-ink-soft">—</span>
    ) : (
      <div className="flex items-center gap-2">
        <div className="h-2 w-20 flex-none bg-panel-2 sm:w-32">
          <div className={"h-full " + (self ? "bg-chart" : "bg-ink-soft/60")} style={{ width: `${Math.max(2, (n / max) * 100)}%` }} />
        </div>
        <span className="num text-sm text-ink">{fmtCr(n)}</span>
      </div>
    );
  return (
    <>
      <SlideHead n={8} eyebrow="Peer valuation" title={peersTitle(deck)} />
      <Panel className="mb-4 flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow">{deck.name} at the IPO</p>
          <p className="mt-0.5 text-sm text-ink">{deck.issue.valuation ?? "Valuation not yet set"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
          {v != null && <span>{bar(v, true)}</span>}
          {v != null && lastRev && <span className="num text-ink-soft">{(v / lastRev.revenue).toFixed(1)}x {lastRev.label} sales</span>}
        </div>
      </Panel>
      <NowListed deck={deck} openStock={openStock} className="mb-4" />
      {/* Phone and tablet: one block per peer; lg up: a table (it needs ~760px). */}
      <ul className="grid grid-cols-1 gap-x-8 border-t border-ink md:grid-cols-2 lg:hidden">
        {rows.map((p) => (
          <li key={p.name} className="border-b border-line py-3.5">
            <PeerName p={p} openStock={openStock} />
            <div className="mt-2">{bar(p.mcapCr)}</div>
            <dl className="mt-2.5 grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className={LABEL}>Revenue FY26</dt>
                <dd className="num text-ink">{fmtCr(p.revenueCr)}</dd>
              </div>
              <div>
                <dt className={LABEL}>P/E</dt>
                <dd className="num text-ink">{p.pe != null ? p.pe.toFixed(1) : "—"}</dd>
              </div>
              <div>
                <dt className={LABEL}>Mcap / sales</dt>
                <dd className="num text-ink">{ps(p)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[13px] leading-snug text-ink-soft">{p.note}</p>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto lg:block">
        <table className="ruled min-w-[760px]">
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Market cap</th>
              <th scope="col" className="r">Revenue FY26</th>
              <th scope="col" className="r">P/E</th>
              <th scope="col" className="r">Mcap / sales</th>
              <th scope="col">Why it compares</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.name}>
                <td className="whitespace-nowrap">
                  <PeerName p={p} openStock={openStock} />
                </td>
                <td className="whitespace-nowrap">{bar(p.mcapCr)}</td>
                <td className="r whitespace-nowrap text-ink">{fmtCr(p.revenueCr)}</td>
                <td className="r text-ink">{p.pe != null ? p.pe.toFixed(1) : "—"}</td>
                <td className="r text-ink">{ps(p)}</td>
                <td className="text-[13px] leading-snug text-ink-soft">{p.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-ink">{deck.valuationNote}</p>
      <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
        NSE peers: Screener.in, as of {dates.join(" / ") || deck.asOf} - the same figures as their industry and policy pages; revenue is the latest full fiscal year (FY26), P/E on trailing earnings and blank for loss-making companies.{rows.some((p) => !p.ticker) ? ` Other peers as of ${deck.asOf}.` : ""}{rows.some((p) => p.supplier) ? " Peers marked › open their live price, financials and news, which can differ from the snapshot." : ""}
      </p>
      <Foot deck={deck} />
    </>
  );
}

// ---------- 9. Strengths & risks ----------

const SEVERITY = { high: "text-danger", medium: "text-amber-ink", low: "text-ink-soft" } as const;
const RISK_ORDER = { high: 0, medium: 1, low: 2 } as const;

function RisksSlide({ deck }: SlideProps) {
  return (
    <>
      <SlideHead n={9} eyebrow="Strengths & risk factors" title={risksTitle(deck)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 lg:gap-10">
        <section className="min-w-0">
          <h4 className={"border-b border-ink pb-2 " + SUB}>Strengths (as the offer document argues them)</h4>
          <ul>
            {deck.strengths.map((s) => (
              <li key={s.title} className="border-b border-line py-3">
                <h5 className="font-display text-base font-semibold leading-snug text-ink">
                  <Figs>{s.title}</Figs>
                </h5>
                <p className={"mt-1 " + ROW_BODY}>{s.body}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="min-w-0">
          <h4 className={"border-b border-ink pb-2 " + SUB}>Key risk factors</h4>
          <ul>
            {[...deck.risks].sort((a, b) => RISK_ORDER[a.severity] - RISK_ORDER[b.severity]).map((k) => (
              <li key={k.risk} className="border-b border-line py-3">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-display text-base font-semibold leading-snug text-ink">
                    <Figs>{k.risk}</Figs>
                  </span>
                  <span className={"flex-none text-sm font-semibold capitalize " + SEVERITY[k.severity]}>{k.severity}</span>
                </div>
                <p className={"mt-1 " + ROW_BODY}>
                  <span className="font-semibold text-ink">Mitigant: </span>
                  {k.mitigant}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <Foot deck={deck} source="Risk factors section of the offer document" />
    </>
  );
}

// ---------- 10. Outlook & sources ----------

function OutlookSlide({ deck }: SlideProps) {
  const cases: [string, string, Tone][] = [
    ["Bull", deck.outlook.bull, "pos"],
    ["Base", deck.outlook.base, "neutral"],
    ["Bear", deck.outlook.bear, "neg"],
  ];
  return (
    <>
      <SlideHead n={10} eyebrow="Outlook & sources" title={`What would have to go right, and wrong, for ${deck.name} after listing`} />
      <section>
        <h4 className={SUB}>Scenarios</h4>
        <div className="mt-2 grid gap-x-8 gap-y-4 md:grid-cols-3">
          {cases.map(([label, text, tone]) => (
            <div key={label} className={"border-t-2 pt-2.5 " + (tone === "pos" ? "border-pos" : tone === "neg" ? "border-danger" : "border-ink")}>
              <span className={"text-sm font-semibold " + (tone === "neutral" ? "text-ink" : TONE_TEXT[tone])}>
                {label} case
                <span className="sr-only"> ({TONE_LABEL[tone]})</span>
              </span>
              <p className="mt-1 text-sm leading-relaxed text-ink">{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-6">
        <h4 className={SUB}>Offer document & sources</h4>
        <ul className="mt-2 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {/* Each link once (a repeated URL also gave React a duplicate key). */}
          {deck.sources.filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i).map((l) => (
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
      <p className="mt-5 border-t border-line pt-3 text-[13px] leading-relaxed text-ink-soft">
        {deck.status.stage === "listed"
          ? "This is a summary for research, not a recommendation to buy or sell. The shares now trade on the exchange; read the prospectus and the company's filings since listing before investing."
          : deck.status.stage === "open" || deck.status.stage === "upcoming"
            ? "This is a summary for research, not a recommendation to apply. Read the red herring prospectus before investing; the issue size and allotment can still change until the final prospectus is filed."
            : "This is a summary for research, not a recommendation to apply. There is no red herring prospectus yet: price band, issue size and dates will only be fixed when one is filed."}
      </p>
      <Foot deck={deck} />
    </>
  );
}
