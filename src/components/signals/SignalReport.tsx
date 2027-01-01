"use client";

import { isMixTarget } from "@/lib/mix/mix";
import { createPortal } from "react-dom";
import { FEW_TRADES, type Figures, type Trade } from "@/lib/signals/engine";
import { describeStrategy, verdict } from "@/lib/signals/describe";
import { CHECKS, rebalanceOf, type Strategy } from "@/lib/signals/strategy";
import { SCHEME_SHORT } from "@/lib/baskets/strategy";
import { REBALANCE_BUTTON } from "@/components/baskets/labels";
import { fmtDay, NA, signedPct } from "@/lib/format";
import type { Hindsight } from "@/lib/signals/hindsight";
import { yearRows } from "@/lib/signals/years";
import { heldUp, NO_PRIOR } from "./HindsightNote";
import { KIND, yearDates, YEARS_PRINT } from "./YearTable";
import { REASON, num, type Answer } from "./ui";

// The Strategy tester's results as a short report for paper or PDF ("Download PDF" opens the
// browser's print dialog, where Save as PDF is a destination). It is drawn only when printing, as a
// child of <body> with everything else hidden, on white whatever the site's theme: the settings, the
// rules in words, the verdict, the figures against holding and the Nifty 50, growth of ₹100 as a
// drawn (SVG) chart so it prints sharp, what the rules hold now, and the latest trades.
// Colours are fixed here on purpose: paper is white in both themes.

/** Trades listed in the report, newest first; the rest are counted. */
export const REPORT_TRADES = 25;
/** Fewer when the yearly table is printed too, so the report stays at two pages. */
export const REPORT_TRADES_WITH_YEARS = 18;
/** Stocks listed under "What the rules hold now", largest slot first; the rest are counted. */
export const REPORT_HELD = 24;

export const REPORT_CSS = `
.signal-report { display: none; }
@media print {
  @page { size: A4; margin: 13mm 12mm 15mm; @bottom-right { content: "Page " counter(page) " of " counter(pages); font: 9pt sans-serif; color: #555; } @bottom-left { content: "NextResearch strategy test"; font: 9pt sans-serif; color: #555; } }
  :root { color-scheme: light !important; }
  html, body { background: #fff !important; height: auto !important; min-height: 0 !important; }
  body { display: block !important; margin: 0 !important; padding: 0 !important; }
  body > *:not(.signal-report) { display: none !important; }
  .signal-report { display: block; color: #111; background: #fff; font: 10pt/1.4 var(--font-sans), Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .signal-report * { box-sizing: border-box; }
  .signal-report .sr-top { display: flex; align-items: baseline; justify-content: space-between; border-bottom: 1.5pt solid #111; padding-bottom: 4pt; }
  .signal-report .sr-mark { font: 600 15pt var(--font-display); letter-spacing: -0.01em; }
  .signal-report .sr-soft { color: #555; }
  .signal-report h1 { font: 600 19pt/1.2 var(--font-display); margin: 10pt 0 2pt; }
  .signal-report h2 { font: 600 10pt/1.3 var(--font-sans), Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.06em; color: #555; margin: 12pt 0 3pt; border-bottom: 0.5pt solid #bbb; padding-bottom: 2pt; break-after: avoid; }
  .signal-report p { margin: 0 0 3pt; }
  .signal-report .sr-lead { font-size: 11.5pt; line-height: 1.35; margin: 4pt 0; }
  .signal-report table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  .signal-report th { text-align: left; font-weight: 600; color: #555; border-bottom: 0.75pt solid #111; padding: 2pt 4pt 2pt 0; }
  .signal-report td { border-bottom: 0.5pt solid #ddd; padding: 2pt 4pt 2pt 0; vertical-align: top; }
  .signal-report tr { break-inside: avoid; }
  .signal-report .r { text-align: right; padding-right: 12pt; padding-left: 4pt; }
  .signal-report .r:last-child { padding-right: 0; }
  .signal-report .sr-key { color: #555; white-space: nowrap; width: 1%; padding-right: 12pt; }
  .signal-report .pos { color: #0f6b3c; }
  .signal-report .neg { color: #b3261e; }
  .signal-report .sr-two { display: flex; gap: 14pt; align-items: flex-start; }
  .signal-report .sr-two > * { flex: 1 1 0; min-width: 0; }
  .signal-report .sr-keep { break-inside: avoid; }
  .signal-report .sr-foot { margin-top: 12pt; border-top: 0.75pt solid #111; padding-top: 4pt; color: #444; }
  .signal-report svg { display: block; width: 100%; height: auto; }
}
`;

const cls = (v: number | null | undefined) => (v == null ? "r" : v > 0 ? "r pos" : v < 0 ? "r neg" : "r");
const px = (v: number) => `₹${v.toLocaleString("en-IN", { minimumFractionDigits: v < 100 ? 2 : 1, maximumFractionDigits: v < 100 ? 2 : 1 })}`;

type Line = { label: string; color: string; dash?: string; width: number; points: { t: string; v: number }[] };

/** At most `max` points of a line, evenly spaced, the last one kept. */
function thin<T>(xs: T[], max: number): T[] {
  if (xs.length <= max) return xs;
  const step = (xs.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => xs[Math.round(i * step)]);
}

/** Round steps (1, 2, 2.5, 5 × a power of ten) giving about `n` grid lines between lo and hi. */
function gridSteps(lo: number, hi: number, n = 4): number[] {
  const span = hi - lo || 1;
  const raw = span / n;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/** Growth of ₹100 drawn as SVG: one shared day axis (the first line's), a labelled grid and each line's last value. */
function GrowthChart({ lines, height: H = 250 }: { lines: Line[]; height?: number }) {
  const W = 720, L = 34, R = 96, T = 8, B = 20;
  const days = lines[0].points.map((p) => p.t);
  const at = new Map(days.map((t, i) => [t, i]));
  const all = lines.flatMap((l) => l.points.map((p) => p.v));
  const lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo || 1) * 0.05;
  const y0 = lo - pad, y1 = hi + pad;
  const x = (i: number) => L + (i / Math.max(1, days.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  // A tick at each new year; a range of about a year gets one each quarter instead.
  const years = days.flatMap((t, i) => (i > 0 && t.slice(0, 4) !== days[i - 1].slice(0, 4) ? [{ i, label: t.slice(0, 4) }] : []));
  const quarter = (t: string) => Math.floor((Number(t.slice(5, 7)) - 1) / 3);
  const ticks = years.length >= 2 ? years : days.flatMap((t, i) => (i > 0 && quarter(t) !== quarter(days[i - 1]) ? [{ i, label: fmtDay(t, { short: true }).replace(/^\d+ /, "") }] : []));
  // End labels pushed apart so two lines ending close together stay readable.
  const ends = lines
    .map((l) => ({ l, v: l.points[l.points.length - 1].v, at: y(l.points[l.points.length - 1].v) }))
    .sort((a, b) => a.at - b.at);
  for (let i = 1; i < ends.length; i++) if (ends[i].at - ends[i - 1].at < 11) ends[i].at = ends[i - 1].at + 11;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Growth of 100 rupees">
      {gridSteps(y0, y1).map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#ddd" strokeWidth="0.6" />
          <text x={L - 4} y={y(v) + 3} textAnchor="end" fontSize="9" fill="#555">
            {v}
          </text>
        </g>
      ))}
      {ticks.map((k) => (
        <text key={k.i} x={x(k.i)} y={H - 6} textAnchor="middle" fontSize="9" fill="#555">
          {k.label}
        </text>
      ))}
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#111" strokeWidth="0.8" />
      {lines.map((l) => (
        <polyline
          key={l.label}
          fill="none"
          stroke={l.color}
          strokeWidth={l.width}
          strokeDasharray={l.dash}
          strokeLinejoin="round"
          points={thin(l.points, 360)
            .map((p) => `${x(at.get(p.t) ?? 0).toFixed(1)},${y(p.v).toFixed(1)}`)
            .join(" ")}
        />
      ))}
      {ends.map((e) => (
        <text key={e.l.label} x={W - R + 5} y={e.at + 3} fontSize="9.5" fontWeight="600" fill={e.l.color}>
          {e.l.label} {e.v.toFixed(1)}
        </text>
      ))}
    </svg>
  );
}

type ReportProps = { answer: Answer; strategy: Strategy; printedOn: string; siteUrl: string; /** The search that found these rules, when it ran on this visit. */ search?: Hindsight | null };

/** The report's content (SignalReport puts it on the page for printing). */
export function ReportBody({ answer, strategy, printedOn, siteUrl, search }: ReportProps) {
  const r = answer.result;
  const basket = answer.kind === "basket" ? answer : null;
  const last = r.curve[r.curve.length - 1];
  const words = describeStrategy(strategy);
  const v = verdict(last.rules, last.hold, { rules: r.rules, hold: r.hold });
  const niftyLast = last.nifty;
  const reb = basket?.rebalance ?? rebalanceOf({});
  const size = basket?.result.stats.size ?? 1;
  const held = basket ? "The basket held" : "Simply holding";
  const cols: { label: string; f: Figures; end: number | null }[] = [
    { label: "The rules", f: r.rules, end: last.rules },
    { label: held, f: r.hold, end: last.hold },
    { label: "Nifty 50", f: r.nifty, end: niftyLast },
  ];
  const nifty = r.curve.filter((p) => p.nifty != null).map((p) => ({ t: p.t, v: p.nifty as number }));
  const lines: Line[] = [
    { label: "Rules", color: "#0f5c3a", width: 1.8, points: r.curve.map((p) => ({ t: p.t, v: p.rules })) },
    { label: "Held", color: "#444", width: 1, points: r.curve.map((p) => ({ t: p.t, v: p.hold })) },
    ...(nifty.length === r.curve.length ? [{ label: "Nifty 50", color: "#8a6d1a", width: 1, dash: "4 3", points: nifty }] : []),
  ];
  const trades: (Trade & { ticker?: string })[] = [...r.trades].sort((a, b) => (b.exitT ?? "9999").localeCompare(a.exitT ?? "9999") || b.entryT.localeCompare(a.entryT));
  const inNow = basket ? basket.result.stocks.filter((s) => s.in).sort((a, b) => b.shareNow - a.shareNow) : [];
  const target = new Map(basket?.result.weights.map((w) => [w.ticker, w.share]));
  const heldRows = inNow.slice(0, REPORT_HELD);
  const half = Math.ceil(heldRows.length / 2);
  const pending = basket ? basket.result.stocks.filter((s) => s.pending) : [];
  const stock = answer.kind === "stock" ? answer : null;
  const years = stock && strategy.found ? yearRows(stock.result, strategy.found, strategy.range) : null;
  const shown = trades.slice(0, years ? REPORT_TRADES_WITH_YEARS : REPORT_TRADES);
  const subject = basket ? basket.name : `${stock!.name} (${stock!.ticker})`;

  const heldTable = (rows: typeof heldRows) => (
    <table>
      <thead>
        <tr>
          <th>Stock</th>
          <th className="r">Share now</th>
          <th className="r">Target</th>
          <th>In since</th>
          <th className="r">Trade so far</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s) => (
          <tr key={s.ticker}>
            <td>{s.ticker}</td>
            <td className="r">{num(s.shareNow)}%</td>
            <td className="r">{num(target.get(s.ticker))}%</td>
            <td>{s.since ? fmtDay(s.since, { short: true }) : NA}</td>
            <td className={cls(s.openRet)}>{signedPct(s.openRet, 1)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <>
      <div className="sr-top">
        <span className="sr-mark">NextResearch</span>
        <span className="sr-soft">Strategy test · {fmtDay(printedOn)}</span>
      </div>
      <h1>Strategy test: {subject}</h1>
      <p className="sr-soft">
        {basket ? `A basket of ${size} covered companies, every stock on the same rules. ` : ""}
        Tested on prices from {fmtDay(r.from)} to {fmtDay(r.to)}. Data as of the {fmtDay(answer.lastDay)} close. Report made {fmtDay(printedOn)}.
      </p>

      <div className="sr-two">
        <div>
          <h2>Settings</h2>
          <table>
            <tbody>
              <tr>
                <td className="sr-key">Range</td>
                <td>{strategy.range}</td>
              </tr>
              <tr>
                <td className="sr-key">Rules checked</td>
                <td>{CHECKS.find((c) => c.id === strategy.check)?.label}</td>
              </tr>
              <tr>
                <td className="sr-key">Costs</td>
                <td>{strategy.cost === 0 ? "None" : `${strategy.cost}% a round trip`}</td>
              </tr>
              {basket && (
                <>
                  <tr>
                    <td className="sr-key">Weighting</td>
                    <td>
                      {SCHEME_SHORT[basket.weighting]}
                      {basket.weighting === basket.savedWeighting && !isMixTarget(basket.target) ? (basket.target.startsWith("industry:") ? " (the industry basket's)" : " (saved with the basket)") : ""}
                    </td>
                  </tr>
                  <tr>
                    <td className="sr-key">Rebalancing</td>
                    <td>
                      {REBALANCE_BUTTON[reb.rule]}
                      {reb.rule === "drift" ? `, ${reb.band} pt band` : ""}
                      {reb.rule !== "never" ? ` (${basket.result.rebalances.length} in this range, no cost taken)` : ""}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
        <div>
          <h2>The rules</h2>
          <p>{words.entry}</p>
          <p>{words.exit}</p>
          <p className="sr-soft">A rule met on a close trades at the next close.</p>
        </div>
      </div>

      <h2>Result</h2>
      <p className="sr-lead">{v.text}</p>
      {strategy.found && (
        <p>
          <b>Found in hindsight:</b> these rules had the highest return over up to a year ending {fmtDay(strategy.found)}, found by trying a long list of combinations on those same prices. They may not work again.
        </p>
      )}
      {strategy.found && search && (
        <p>
          <b>Did it hold up?</b> {search.prior ? heldUp(search.prior) : NO_PRIOR}
        </p>
      )}
      {r.stats.closed < FEW_TRADES && <p>Only {r.stats.closed} closed trades: too few for these figures to mean much.</p>}
      <table>
        <thead>
          <tr>
            <th />
            {cols.map((c) => (
              <th key={c.label} className="r">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>₹100 became</td>
            {cols.map((c) => (
              <td key={c.label} className="r">
                {c.end != null ? `₹${num(c.end)}` : NA}
              </td>
            ))}
          </tr>
          <tr>
            <td>Return over the range</td>
            {cols.map((c) => (
              <td key={c.label} className={cls(c.end != null ? c.end - 100 : null)}>
                {signedPct(c.end != null ? c.end - 100 : null, 1)}
              </td>
            ))}
          </tr>
          {r.rules.cagr != null && (
            <tr>
              <td>A year (CAGR)</td>
              {cols.map((c) => (
                <td key={c.label} className={cls(c.f.cagr)}>
                  {signedPct(c.f.cagr, 1)}
                </td>
              ))}
            </tr>
          )}
          <tr>
            <td>Largest fall</td>
            {cols.map((c) => (
              <td key={c.label} className="r">
                {c.f.maxDd != null ? `${num(c.f.maxDd)}%` : NA}
              </td>
            ))}
          </tr>
          <tr>
            <td>Sharpe · Sortino</td>
            {cols.map((c) => (
              <td key={c.label} className="r">
                {num(c.f.sharpe, 2)} · {num(c.f.sortino, 2)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p style={{ marginTop: "4pt" }}>
        {r.stats.closed} closed trades{basket ? ` across ${size} stocks` : ""}
        {r.stats.winRate != null ? ` · ${Math.round(r.stats.winRate)}% won` : ""}
        {r.stats.payoff != null ? ` · payoff ${r.stats.payoff.toFixed(1)}×` : ""}
        {r.stats.avgDays != null ? ` · ${Math.round(r.stats.avgDays)} days held on average` : ""} · {Math.round(r.stats.timeIn)}% of the money invested on an average day
      </p>

      <div className="sr-keep">
        <h2>Growth of ₹100 · {fmtDay(r.from)} to {fmtDay(r.to)}</h2>
        <GrowthChart lines={lines} height={years ? 205 : 250} />
      </div>

      {years && (
        <div className="sr-keep">
          <h2>Year by year</h2>
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th />
                <th className="r">The rules</th>
                <th className="r">{held}</th>
                <th className="r">Nifty 50</th>
                <th className="r">Trades</th>
              </tr>
            </thead>
            <tbody>
              {years.rows.map((x) => (
                <tr key={x.from}>
                  <td>{yearDates(x)}</td>
                  <td>{x.kind === "earlier" ? KIND.earlier : <b>{KIND[x.kind]}</b>}</td>
                  <td className={cls(x.rules)}>{signedPct(x.rules, 1)}</td>
                  <td className={cls(x.hold)}>{signedPct(x.hold, 1)}</td>
                  <td className={cls(x.nifty)}>{signedPct(x.nifty, 1)}</td>
                  <td className="r">{x.trades}</td>
                </tr>
              ))}
              <tr style={{ fontWeight: 600 }}>
                <td>Whole range</td>
                <td />
                <td className={cls(years.total.rules)}>{signedPct(years.total.rules, 1)}</td>
                <td className={cls(years.total.hold)}>{signedPct(years.total.hold, 1)}</td>
                <td className={cls(years.total.nifty)}>{signedPct(years.total.nifty, 1)}</td>
                <td className="r">{years.total.trades}</td>
              </tr>
            </tbody>
          </table>
          <p className="sr-soft" style={{ marginTop: "4pt" }}>
            {YEARS_PRINT}
          </p>
        </div>
      )}

      <div className="sr-keep">
        <h2>What the rules hold now · {fmtDay(answer.lastDay)} close</h2>
        {stock ? (
          <p>
            {stock.result.now.in
              ? `The rules hold ${stock.ticker} since ${fmtDay(stock.result.now.since!)} (${signedPct(stock.result.now.ret, 1)} on the trade so far).`
              : `The rules are out of ${stock.ticker}${stock.result.now.since ? ` since ${fmtDay(stock.result.now.since)}` : ""}.`}
            {stock.result.pending ? ` ${stock.result.pending === "entry" ? "The entry rules were" : "An exit was"} met on the last close: the rules would trade at the next close.` : ""}
          </p>
        ) : (
          <>
            <p>
              The rules hold {inNow.length} of {size} stocks; the other slots are in cash.
              {pending.length ? ` A rule was met on the last close for ${pending.map((s) => s.ticker).join(", ")}: those trade at the next close.` : ""}
            </p>
            {heldRows.length > 0 &&
              (heldRows.length > 8 ? (
                <div className="sr-two">
                  {heldTable(heldRows.slice(0, half))}
                  {heldTable(heldRows.slice(half))}
                </div>
              ) : (
                heldTable(heldRows)
              ))}
            {inNow.length > heldRows.length && <p className="sr-soft">And {inNow.length - heldRows.length} more with smaller shares.</p>}
          </>
        )}
      </div>

      <h2>
        Trades · {shown.length === trades.length ? `all ${trades.length}` : `latest ${shown.length} of ${trades.length}`}
      </h2>
      {shown.length ? (
        <table>
          <thead>
            <tr>
              {basket && <th>Stock</th>}
              <th>In</th>
              <th className="r">At</th>
              <th>Out</th>
              <th className="r">At</th>
              <th>Why it got out</th>
              <th className="r">Days</th>
              <th className="r">Return</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((t, i) => (
              <tr key={i}>
                {basket && <td>{t.ticker}</td>}
                <td>{fmtDay(t.entryT, { short: true })}</td>
                <td className="r">{px(t.entryPx)}</td>
                <td>{t.exitT ? fmtDay(t.exitT, { short: true }) : "Open"}</td>
                <td className="r">{px(t.exitPx)}</td>
                <td>{REASON[t.reason]}</td>
                <td className="r">{t.days}</td>
                <td className={cls(t.ret)}>{signedPct(t.ret, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>The rules made no trade in this range.</p>
      )}
      {trades.length > shown.length && <p className="sr-soft">{trades.length - shown.length} earlier trades are not listed here.</p>}

      <div className="sr-foot sr-keep">
        <p>
          How the tester works: {siteUrl}/signals/indicators. Prices only: dividends are not added and no taxes are taken; costs as set above
          {basket && reb.rule !== "never" ? ", with none taken for rebalancing" : ""}.
        </p>
        <p>Past performance of a rule on past prices. Not investment advice. NextResearch is not registered with SEBI as a research analyst or investment adviser.</p>
      </div>
    </>
  );
}

/** The report for the result on screen: nothing shows until the page is printed. */
export function SignalReport(props: ReportProps) {
  return createPortal(
    <div className="signal-report">
      <style>{REPORT_CSS}</style>
      <ReportBody {...props} />
    </div>,
    document.body,
  );
}
