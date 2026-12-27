import Link from "next/link";
import type { SectorSupplier } from "@/lib/sector-content/core";
import type { StockApi, StockTab } from "./types";
import { fmtNum, fmtPrice, fmtSigned, fmtYield, freshQuote, mergeStats, pctTone, rangePlace, REIT_NOTE, revenueSeries } from "./merge";
import { croreShort, fmtDay, NA, pct } from "@/lib/format";
import { NewsTime } from "./NewsTime";
import { quoteTiming } from "@/lib/live/freshness";
import { InfoTip } from "@/components/InfoTip";
import { TREND_NOTE, trendLabel } from "@/lib/financials/trend";
import { KEY_STATS_NOTE, missingRatioReason } from "@/lib/financials/key-ratios";
import { connectionRowId } from "@/lib/connections-search";
import { ratioTiles } from "./ratio-tiles";
import { PeContextLoader } from "./PeContextLoader";
import { ScrollX } from "@/components/ScrollX";
import { MethodLink } from "./MethodLink";
import { companyKind, notMeaningfulNote } from "@/lib/financials/kinds";
import { LenderBlock } from "./LenderBlock";
import { InsurerBlock } from "./InsurerBlock";
import { chainRows } from "./chains";
import { KeyFigures, RangeBar, SectionHead, ShareMarks, SourceLine, type FigureRow } from "./parts";

// The ratio tiles' short names (ratio-tiles.ts, shared with the tests of the figures) as the table's row names.
const ROW_NAME: Record<string, string> = { "P/B": "Price to book (P/B)", "1Y vs Nifty 50": "1 year against the Nifty 50" };

function BulletList({ title, items, small }: { title: string; items: string[]; small?: boolean }) {
  return (
    <section className="flex flex-col gap-2.5">
      <SectionHead small={small}>{title}</SectionHead>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-ink sm:text-base">
        {items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </section>
  );
}

/** A link out to another site, as underlined text with the arrow that says it leaves. */
export function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="tap-y text-ink underline underline-offset-2 hover:text-accent">
      {children}&nbsp;<span aria-hidden>&#8599;</span>
    </a>
  );
}

// The company "Summary": what works for it and what to watch, P/E against its own history, the
// 52-week range, key figures, revenue by year, price return, the supply chains it earns in, recent
// news and where the figures come from. Used as the pop-up's Summary tab (two columns where the
// sheet is wide enough) and inline in the explorer's side panel (`compact`: one narrow column,
// without the strengths and risks the panel already shows above it).
export function SummaryView({
  ticker,
  supplier,
  api,
  loading,
  showNarrative,
  onOpenTab,
  compact,
  chainsId,
  bleed,
}: {
  ticker: string;
  supplier: SectorSupplier;
  api: StockApi | null;
  loading: boolean;
  showNarrative?: boolean;
  onOpenTab?: (tab: StockTab) => void;
  // Inline side-panel use: on phones keep only the key figures (the tabs hold the rest).
  compact?: boolean;
  /** The id of the supply-chains section, for a link that scrolls to it. */
  chainsId?: string;
  /** The sources band runs to the pop-up sheet's edges (the sheet's own side padding is taken back). */
  bleed?: boolean;
}) {
  const phoneHide = compact ? "max-[700px]:hidden" : "";
  const f = supplier.f;
  const s = mergeStats(f, api);
  const quote = freshQuote(api?.quote);
  // REITs: P/E, ROE and dividend yield are shown as "n/m" (not meaningful) with REIT_NOTE below.
  const nm = (v: string) => (s.reit ? "n/m" : v);
  const rev = revenueSeries(f);
  // Supply chains the company sits in, and the indices it belongs to (the Nifty 50), listed apart.
  const { chains, indices } = chainRows(api?.footprint);
  const asOf = s.asOf ? `as of ${s.asOf}` : "snapshot";
  // The price figures' own day (the price store's last close for every stock); before the first
  // stored figures the returns are still the company table's, dated as the snapshot.
  const pricesTo = s.pricesAsOf ? `to ${fmtDay(s.pricesAsOf)}` : asOf;
  const maxRev = Math.max(1, ...rev.map((r) => r.revenue ?? 0));
  const tl = f?.tl;
  // Lenders and insurers: ROCE and net margin read as a note, and their own block follows the key figures.
  const kind = f ? (f.kind ?? companyKind(f.ticker)) : "operating";
  const kindNote = notMeaningfulNote(kind);

  // No snapshot "Price" row: beside the live price in the header it read as a second, conflicting
  // price. No 52-week row: the range bar shows it with the last close on it. A missing figure is a
  // dash with its reason under the row's name, never a bare dash.
  const soft = (v: string) => (v === "n/m" ? "text-ink-soft" : undefined);
  const figures: FigureRow[] = [
    { label: "Market value", value: croreShort(s.marketCapCr) },
    s.reit || s.pe != null
      ? { label: "Price to earnings (P/E)", value: nm(s.pe != null ? `${s.pe.toFixed(1)}x` : NA), tone: soft(nm("")) }
      : { label: "Price to earnings (P/E)", value: NA, sub: missingRatioReason(f, "pe") },
    { label: "Dividend yield", value: nm(fmtYield(s.divYield)), tone: soft(nm("")) },
    kindNote
      ? { label: "Return on capital (ROCE)", value: kindNote, note: true }
      : s.roce != null
        ? { label: "Return on capital (ROCE)", value: pct(s.roce) }
        : { label: "Return on capital (ROCE)", value: NA, sub: missingRatioReason(f, "roce") },
    s.reit || s.roe != null
      ? { label: "Return on equity (ROE)", value: nm(pct(s.roe)), tone: soft(nm("")) }
      : { label: "Return on equity (ROE)", value: NA, sub: missingRatioReason(f, "roe") },
    ...ratioTiles(f, s.reit).map(
      ({ label, value, tone, sub, title, muted }): FigureRow => ({
        label: ROW_NAME[label] ?? label,
        value: value.replace(/ pts$/, " points"),
        sub,
        title,
        note: muted,
        tone: value === "n/m" ? "text-ink-soft" : tone !== undefined ? pctTone(tone, 1) : undefined,
      }),
    ),
  ];
  // The range marker and the distance from the high use the last stored close, never the live
  // price: the range runs to that close's day, and a live price set against it mixed two days.
  const place = rangePlace(s.close, s.low52w, s.high52w);
  const below52 = place?.belowHigh ?? null;
  const returns = (
    [
      // The price store's figures to the last close, the same on every page.
      ["1 year", s.cagr1y],
      ["3 years, a year", s.cagr3y],
      ["5 years, a year", s.cagr5y],
    ] as const
  ).filter(([, v]) => v != null);

  const narrative = showNarrative && (
    <>
      {supplier.strengths && supplier.strengths.length > 0 && <BulletList title="What works for it" items={supplier.strengths} small={compact} />}
      {supplier.risks && supplier.risks.length > 0 && <BulletList title="What to watch" items={supplier.risks} small={compact} />}
    </>
  );

  const keyFigures = (
    <section className="flex flex-col gap-3">
      <SectionHead small={compact} info={<InfoTip label="About key figures">{KEY_STATS_NOTE}</InfoTip>} sub={`Company snapshot ${asOf}`}>
        Key figures
      </SectionHead>
      <KeyFigures rows={figures} />
      {s.reit && <p className="text-[13px] leading-snug text-ink-soft sm:text-sm">n/m = not meaningful for a REIT. {REIT_NOTE}</p>}
    </section>
  );

  const kindBlock = f && kind === "lender" ? <LenderBlock f={f} compact={compact} className={phoneHide} /> : f && kind === "insurer" ? <InsurerBlock f={f} compact={compact} className={phoneHide} /> : null;

  const peBlock = !s.reit && s.pe != null && <PeContextLoader key={ticker} ticker={ticker} small={compact} className={phoneHide} />;

  const range52 = s.low52w != null && s.high52w != null && (
    <section className={"flex flex-col gap-3 " + phoneHide}>
      <SectionHead small={compact}>52-week price range</SectionHead>
      {/* Before the first stored figures there is no last close to mark: say so rather than mark a live price. */}
      <p className="num text-[15px] font-semibold text-ink">{place && s.closeDay ? `Last close ${fmtPrice(s.close)}` : "Last close updating"}</p>
      <RangeBar
        pos={place ? place.pos : null}
        low={fmtPrice(s.low52w)}
        high={fmtPrice(s.high52w)}
        label={`52-week low ${fmtPrice(s.low52w)}, high ${fmtPrice(s.high52w)}${place ? `, last close ${fmtPrice(s.close)}` : ""}`}
      />
      {below52 != null && s.closeDay && (
        <p className="text-sm text-ink-soft sm:text-[15px]">
          {below52 < 0.5 ? "At its 52-week high" : `${below52.toFixed(below52 < 10 ? 1 : 0)}% below its 52-week high`}, on the close of {fmtDay(s.closeDay)}.
        </p>
      )}
    </section>
  );

  const revenue = rev.some((r) => r.revenue != null) && (
    <section className={"flex flex-col gap-3 " + phoneHide}>
      <SectionHead small={compact}>Revenue, ₹ crore</SectionHead>
      <div role="img" aria-label={`Revenue by year, in crore rupees: ${rev.map((r) => `${r.label} ${r.revenue != null ? fmtNum(r.revenue, 0) : "not available"}`).join(", ")}`}>
        <div className="flex items-end gap-2.5 border-b border-ink">
          {rev.map((r, i) => (
            <div key={r.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="num text-[13px] font-semibold text-ink sm:text-sm">{r.revenue != null ? fmtNum(r.revenue, 0) : "n/a"}</span>
              <span className={"block w-[56%] max-w-16 " + (i === rev.length - 1 ? "bg-chart" : "bg-chart/40")} style={{ height: `${r.revenue != null ? Math.max(4, (r.revenue / maxRev) * 120) : 4}px` }} />
            </div>
          ))}
        </div>
        <div className="flex gap-2.5 pt-1.5">
          {rev.map((r) => (
            <span key={r.label} className="num flex-1 text-center text-[13px] text-ink-soft sm:text-sm">
              {r.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );

  // Always shown, so a recent listing still reads its Trend ("Not enough history"); the returns only where there is one.
  const priceReturn = (
    <section className={"flex flex-col gap-3 " + phoneHide}>
      <SectionHead
        small={compact}
        info={
          <InfoTip label="About Trend">
            {TREND_NOTE}
            <MethodLink ticker={ticker} />
          </InfoTip>
        }
      >
        Price return {pricesTo}
      </SectionHead>
      <dl className="flex flex-wrap gap-x-9 gap-y-3">
        {returns.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-ink-soft">{k}</dt>
            <dd className={"num text-xl font-semibold " + pctTone(v, 1)}>{fmtSigned(v, v != null && Number.isInteger(v) ? 0 : 1)}</dd>
          </div>
        ))}
        <div>
          <dt className="text-sm text-ink-soft">Trend</dt>
          <dd className={"num text-xl font-semibold " + (s.trend == null ? "text-ink-soft" : "text-ink")}>{trendLabel(s.trend)}</dd>
        </div>
      </dl>
    </section>
  );

  return (
    <div className={"flex flex-col " + (compact ? "gap-7" : "gap-9")}>
      {compact ? (
        <>
          {narrative}
          {keyFigures}
          {kindBlock}
          {peBlock}
        </>
      ) : (
        // Two columns where the sheet has room for them (about 340px each), else one.
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] gap-x-14 gap-y-9">
          <div className="flex min-w-0 flex-col gap-8">
            {narrative}
            {peBlock}
            {range52}
          </div>
          <div className="flex min-w-0 flex-col gap-8">
            {keyFigures}
            {kindBlock}
            {revenue}
            {priceReturn}
          </div>
        </div>
      )}

      {(chains.length > 0 || indices.length > 0) && (
        <section id={chainsId} className="flex scroll-mt-16 flex-col gap-3">
          {chains.length > 0 && (
            <>
              <SectionHead
                small={compact}
                aside={
                  // The Connections page lists companies in two or more chains.
                  chains.length > 1 && (
                    <Link href={`/connections#${connectionRowId(ticker)}`} className="tap-y text-[15px] font-semibold text-ink underline underline-offset-2 hover:text-accent">
                      See it in Connections
                    </Link>
                  )
                }
              >
                Earns in {chains.length} supply chain{chains.length > 1 ? "s" : ""}
              </SectionHead>
              {/* Phones and the explorer's side panel: one chain a row, its steps, role and share under its name. */}
              <ul className={"border-t-2 border-ink" + (compact ? "" : " sm:hidden")}>
                {chains.map((c) => (
                  <li key={c.slug} className="flex flex-col gap-1 border-b border-line py-3 text-[15px]">
                    <Link href={c.href} className="tap-y self-start font-semibold text-ink underline underline-offset-2 hover:text-accent">
                      {c.name}
                    </Link>
                    <span className="leading-snug text-ink">{c.steps.join(", ")}</span>
                    {(c.roles.length > 0 || c.strength) && (
                      <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
                        {c.roles.length > 0 && <span>{c.roles.join(", ")}</span>}
                        {c.strength && (
                          <span className="inline-flex items-center gap-2">
                            Share of its business <ShareMarks strength={c.strength} />
                          </span>
                        )}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {!compact && (
                // The table scrolls sideways inside its own box where the sheet is narrower than it.
                <ScrollX fade="from-bg" className="max-sm:hidden">
                  <table className="ruled min-w-[600px] border-t-2 border-ink">
                    <thead>
                      <tr>
                        <th scope="col">Industry or policy</th>
                        <th scope="col">Steps</th>
                        <th scope="col">Role</th>
                        <th scope="col" className="r">
                          Share of its business
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {chains.map((c) => (
                        <tr key={c.slug}>
                          <td className="min-w-[13rem] font-semibold">
                            <Link href={c.href} className="tap-y text-ink underline underline-offset-2 hover:text-accent">
                              {c.name}
                            </Link>
                          </td>
                          <td>{c.steps.join(", ")}</td>
                          <td className="text-ink-soft">{c.roles.length > 0 ? c.roles.join(", ") : NA}</td>
                          <td className="r">{c.strength ? <ShareMarks strength={c.strength} /> : NA}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollX>
              )}
            </>
          )}
          {/* Index membership (the Nifty 50), with the index's own industry for the stock. */}
          {indices.length > 0 && (
            <p className="text-[15px] leading-relaxed text-ink-soft">
              In the index:{" "}
              {indices.map((x, i) => (
                <span key={x.slug}>
                  {i > 0 && " · "}
                  <Link href={x.href} className="tap-y font-medium text-ink underline underline-offset-2 hover:text-accent">
                    {x.name}
                  </Link>{" "}
                  ({x.steps.join(", ")})
                </span>
              ))}
            </p>
          )}
        </section>
      )}

      {compact && (
        <>
          {revenue}
          {priceReturn}
          {range52}
        </>
      )}

      {loading && !api && (
        <section className={"flex flex-col gap-3 " + phoneHide} aria-busy="true">
          <SectionHead small={compact}>Recent news</SectionHead>
          <div className="border-t-2 border-ink">
            {[0, 1].map((i) => (
              <div key={i} className="border-b border-line py-3">
                <div className="h-5 w-3/4 animate-pulse bg-panel-2" />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className={"flex flex-col gap-3 " + phoneHide}>
        {(api?.news.length ?? 0) > 0 && (
          <>
            <SectionHead small={compact}>Recent news</SectionHead>
            <ul className="border-t-2 border-ink">
              {api!.news.slice(0, 3).map((n) => (
                // The whole row is the link's tap area (the headline alone is one line).
                <li key={n.url + n.headline} className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 border-b border-line py-3">
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="min-w-0 text-[15px] font-medium leading-snug text-ink after:absolute after:inset-0 after:content-[''] hover:text-accent sm:text-base">
                    {n.headline}
                  </a>
                  <span className="text-[13px] text-ink-soft sm:text-sm">
                    {n.source} &middot; <NewsTime label={n.date} ts={n.ts} />
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          {onOpenTab && (api?.news.length ?? 0) > 0 && (
            <button type="button" onClick={() => onOpenTab("news")} className="tap-y font-semibold text-ink underline underline-offset-2 hover:text-accent">
              All news and links
            </button>
          )}
          {api?.fundamentals?.basis === "standalone" ? (
            <ExtLink href={`https://www.screener.in/company/${encodeURIComponent(ticker)}/`}>Standalone financials on Screener.in</ExtLink>
          ) : (
            <ExtLink href={`https://www.screener.in/company/${encodeURIComponent(ticker)}/consolidated/`}>Consolidated financials on Screener.in</ExtLink>
          )}
          {tl && (
            <>
              <ExtLink href={`https://trendlyne.com/research-reports/stock/${tl[0]}/${encodeURIComponent(ticker)}/${tl[1]}/`}>Broker reports on Trendlyne</ExtLink>
              <ExtLink href={`https://trendlyne.com/equity/consensus-estimates/${tl[0]}/${encodeURIComponent(ticker)}/${tl[1]}/`}>Analyst ratings and target prices</ExtLink>
            </>
          )}
        </p>
      </section>

      {f?.note && <p className={"text-sm text-ink-soft " + phoneHide}>Note: {f.note}</p>}
      <SourceLine className={phoneHide} bleed={bleed}>
        Market value, ratios and revenue: company table snapshot {asOf}, the same figures on every page.
        {s.pricesAsOf ? ` Returns, trend, 52-week range and 1 year against the Nifty 50: stored daily closes to ${fmtDay(s.pricesAsOf)}.` : ""} Price:{" "}
        {quote ? `Yahoo Finance (${quote.exchange}), ${quoteTiming(quote)}` : s.closeDay ? `last stored close, ${fmtDay(s.closeDay)}` : "updating"}. For research only, not investment advice.
      </SourceLine>
    </div>
  );
}
