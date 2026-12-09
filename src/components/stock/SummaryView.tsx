import Link from "next/link";
import { EXPOSURE_STRENGTH_LABEL, EXPOSURE_TYPE_LABEL, type SectorSupplier } from "@/lib/sector-content/core";
import type { StockApi, StockTab } from "./types";
import { fmtNum, fmtSigned, fmtYield, freshQuote, mergeStats, pctTone, rangePlace, REIT_NOTE, revenueSeries } from "./merge";
import { croreShort, fmtDay, inr, NA, pct } from "@/lib/format";
import { NewsTime } from "./NewsTime";
import { quoteTiming } from "@/lib/live/freshness";
import { InfoTip } from "@/components/InfoTip";
import { TREND_NOTE, trendLabel } from "@/lib/financials/trend";
import { KEY_STATS_NOTE, missingRatioReason } from "@/lib/financials/key-ratios";
import { ratioTiles } from "./ratio-tiles";
import { PeContextLoader } from "./PeContextLoader";
import { MethodLink } from "./MethodLink";
import { companyKind, notMeaningfulNote } from "@/lib/financials/kinds";
import { LenderBlock } from "./LenderBlock";
import { InsurerBlock } from "./InsurerBlock";

/** A tile's value that is a short note ("Not meaningful for lenders"): small, soft, wrapping. */
const NoteValue = ({ children }: { children: string }) => <span className="block font-sans text-[11px] font-normal leading-snug text-ink-soft">{children}</span>;
// A missing figure: the dash, and why under it (as the ratio tiles' second line).
const Missing = ({ why }: { why: string }) => (
  <span>
    <span className="block">{NA}</span>
    <span className="block text-[10.5px] font-normal text-ink-soft">{why}</span>
  </span>
);

const Label = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-soft">{children}</div>
);

function BulletList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <Label>{title}</Label>
      <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed text-ink">
        {items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </div>
  );
}

export function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-2 rounded-lg border border-btn bg-panel-2 px-3 py-2 text-xs text-ink transition-colors hover:bg-accent/10 pointer-coarse:min-h-9"
    >
      <span>{children}</span>
      <span className="font-mono text-accent">&rarr;</span>
    </a>
  );
}

// The company "Summary": key stats, revenue trend, price CAGR, 52-week range and
// research links. Used both inline in the explorer's side panel and as the
// pop-up's Summary tab (`showNarrative` adds the strengths/risks the panel
// already renders above its tab strip).
export function SummaryView({
  ticker,
  supplier,
  api,
  loading,
  showNarrative,
  onOpenTab,
  compact,
}: {
  ticker: string;
  supplier: SectorSupplier;
  api: StockApi | null;
  loading: boolean;
  showNarrative?: boolean;
  onOpenTab?: (tab: StockTab) => void;
  // Inline side-panel use: on phones keep only the headline stats (the tabs hold the rest).
  compact?: boolean;
}) {
  const phoneHide = compact ? " max-[700px]:hidden" : "";
  const f = supplier.f;
  const s = mergeStats(f, api);
  const quote = freshQuote(api?.quote);
  // REITs: P/E, ROE and dividend yield are shown as "n/m" (not meaningful) with REIT_NOTE below.
  const nm = (v: string) => (s.reit ? "n/m" : v);
  const rev = revenueSeries(f);
  // Supply chains the company sits in, and the indices it belongs to (the Nifty 50), listed apart.
  const chains = api?.footprint?.sectors.filter((x) => !x.isIndex) ?? [];
  const indices = api?.footprint?.sectors.filter((x) => x.isIndex) ?? [];
  const asOf = s.asOf ? `as of ${s.asOf}` : "snapshot";
  // The price figures' own day (the price store's last close for every stock); before the first
  // stored figures the returns are still the company table's, dated as the snapshot.
  const pricesTo = s.pricesAsOf ? `to ${fmtDay(s.pricesAsOf)}` : asOf;
  const maxRev = Math.max(1, ...rev.map((r) => r.revenue ?? 0));
  const tl = f?.tl;
  // Lenders and insurers: ROCE and net margin read as a note, and their own block follows Key stats.
  const kind = f ? (f.kind ?? companyKind(f.ticker)) : "operating";
  const kindNote = notMeaningfulNote(kind);

  // [label, value, optional] - optional chips are hidden on phones (and in the narrow side panel) to
  // keep whole rows. No snapshot "Price" tile: beside the live price in the header it read as a
  // second, conflicting price. No 52-week tile: the range bar below shows it with the last close on it.
  // Face value and book value per share gave way to ratios an investor reads (P/B, growth, margin).
  const chips: [string, React.ReactNode, boolean?][] = [
    ["Mkt Cap", croreShort(s.marketCapCr)],
    ["Stock P/E", s.reit || s.pe != null ? nm(s.pe != null ? `${s.pe.toFixed(1)}x` : NA) : <Missing key="pe" why={missingRatioReason(f, "pe")} />],
    ["Div Yield", nm(fmtYield(s.divYield)), true],
    ["ROCE", kindNote ? <NoteValue key="roce">{kindNote}</NoteValue> : s.roce != null ? pct(s.roce) : <Missing key="roce" why={missingRatioReason(f, "roce")} />],
    ["ROE", s.reit || s.roe != null ? nm(pct(s.roe)) : <Missing key="roe" why={missingRatioReason(f, "roe")} />],
    ...ratioTiles(f, s.reit).map(({ label, value, tone, sub, title, muted }): [string, React.ReactNode] => [
      label,
      muted ? (
        <NoteValue key={label}>{value}</NoteValue>
      ) : (
      <span key={label} title={title}>
        <span className={"block " + (value === "n/m" ? "text-ink-soft" : tone !== undefined ? pctTone(tone, 1) : "")}>{value}</span>
        {sub && <span className="block text-[10.5px] font-normal text-ink-soft">{sub}</span>}
      </span>
      ),
    ]),
  ];
  // The range marker and the distance from the high use the last stored close, never the live
  // price: the range runs to that close's day, and a live price set against it mixed two days.
  const place = rangePlace(s.close, s.low52w, s.high52w);
  const below52 = place?.belowHigh ?? null;

  return (
    <div className="flex flex-col gap-4">
      {showNarrative && supplier.strengths && supplier.strengths.length > 0 && <BulletList title="Strengths" items={supplier.strengths} />}
      {showNarrative && supplier.risks && supplier.risks.length > 0 && <BulletList title="Risks" items={supplier.risks} />}

      <div>
        <div className="flex items-center gap-1.5">
          <Label>
            Key stats <span className="font-normal normal-case tracking-normal">— company snapshot {asOf}</span>
          </Label>
          <InfoTip label="About Key stats">{KEY_STATS_NOTE}</InfoTip>
        </div>
        {/* The explorer's side panel is ~400px wide at any viewport, so it keeps three columns. */}
        <div className={"mt-2 grid grid-cols-3 gap-1.5" + (compact ? "" : " sm:grid-cols-5")}>
          {chips.map(([k, v, opt]) => (
            <div key={k} className={"rounded-lg border border-line bg-panel-2 px-2.5 py-2" + (opt ? (compact ? " hidden" : " max-[640px]:hidden") : "")}>
              <div className="text-[9px] uppercase tracking-wide text-ink-soft">{k}</div>
              <div className={"mt-0.5 font-mono text-[13px] font-semibold leading-snug break-words " + (v === "n/m" ? "text-ink-soft" : "text-ink")} title={v === "n/m" ? "Not meaningful for a REIT" : undefined}>
                {v}
              </div>
            </div>
          ))}
        </div>
        {s.reit && <p className="mt-2 text-[11px] leading-snug text-ink-soft">n/m = not meaningful for a REIT. {REIT_NOTE}</p>}
      </div>

      {f && kind === "lender" && <LenderBlock f={f} compact={compact} className={phoneHide.trim()} />}
      {f && kind === "insurer" && <InsurerBlock f={f} compact={compact} className={phoneHide.trim()} />}

      {!s.reit && s.pe != null && <PeContextLoader key={ticker} ticker={ticker} className={phoneHide.trim()} />}

      {/* A company in one chain shows it here too when it is also in an index (the block below);
          otherwise one chain is already the pop-up's own description. */}
      {(chains.length > 1 || (chains.length === 1 && indices.length > 0)) && (
        <div>
          {/* The pop-up doesn't know which sector page opened it, so count and list all of them
              (an "N other" heading over a list that included the current sector disagreed). */}
          <Label>Appears in {chains.length} supply chain{chains.length > 1 ? "s" : ""}</Label>
          <ul className="mt-2 flex flex-col gap-1.5">
            {chains.map((fs) => (
              <li key={fs.sectorSlug}>
                <Link href={fs.href} className="block rounded-lg border border-line bg-panel-2 px-3 py-2 transition-colors hover:border-accent">
                  <div className="text-[12.5px] font-semibold text-ink">{fs.sectorName}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-ink-soft">
                    {fs.zones
                      .map((z) => {
                        const t = z.exposureType ? EXPOSURE_TYPE_LABEL[z.exposureType] : null;
                        const st = z.exposureStrength ? EXPOSURE_STRENGTH_LABEL[z.exposureStrength].toLowerCase() : null;
                        return `${z.label}${t || st ? ` (${[t, st && `${st} exposure`].filter(Boolean).join(", ")})` : ""}`;
                      })
                      .join(" · ")}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Index membership (the Nifty 50), with the index's own industry for the stock. */}
      {indices.length > 0 && (
        <div>
          <Label>In the index</Label>
          <ul className="mt-2 flex flex-col gap-1.5">
            {indices.map((fs) => (
              <li key={fs.sectorSlug}>
                <Link href={fs.href} className="block rounded-lg border border-line bg-panel-2 px-3 py-2 transition-colors hover:border-accent">
                  <div className="text-[12.5px] font-semibold text-ink">{fs.sectorName}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-ink-soft">{fs.zones.map((z) => z.label).join(" · ")}</div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {rev.some((r) => r.revenue != null) && (
        <div className={phoneHide.trim()}>
          <Label>
            Revenue, ₹ Cr (5-yr) <span className="font-normal normal-case tracking-normal">— company table</span>
          </Label>
          <div className="mt-2 flex h-28 items-end gap-2">
            {rev.map((r, i) => (
              <div key={r.label} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="font-mono text-[9px] font-semibold text-ink">{r.revenue != null ? fmtNum(r.revenue, 0) : "n/a"}</span>
                <div
                  className={"w-full rounded-t " + (i === rev.length - 1 ? "bg-amber" : "bg-accent")}
                  style={{ height: `${r.revenue != null ? Math.max(4, (r.revenue / maxRev) * 72) : 4}px` }}
                />
                <span className="font-mono text-[9px] text-ink-soft">{r.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Always shown, so a recent listing still reads its Trend ("Not enough history"); the tiles only with a return. */}
      {(
        <div className={phoneHide.trim()}>
          <Label>
            Stock price return <span className="font-normal normal-case tracking-normal">· {pricesTo}</span>
          </Label>
          {(s.cagr1y != null || s.cagr3y != null || s.cagr5y != null) && (
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(
              [
                // The price store's figures to the last close, the same on every page.
                ["1Y price return", s.cagr1y],
                ["3Y CAGR", s.cagr3y],
                ["5Y CAGR", s.cagr5y],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-lg border border-line bg-panel-2 px-2 py-2.5 text-center">
                <div className="text-[9.5px] uppercase tracking-wide text-ink-soft">{k}</div>
                <div className={"mt-1 font-mono text-base font-bold " + pctTone(v, 1)}>
                  {fmtSigned(v, v != null && Number.isInteger(v) ? 0 : 1)}
                </div>
              </div>
            ))}
          </div>
          )}
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span className="text-ink-soft">Trend</span>
            <span className={"font-semibold " + (s.trend == null ? "text-ink-soft" : "text-ink")}>{trendLabel(s.trend)}</span>
            <InfoTip label="About Trend">
              {TREND_NOTE}
              <MethodLink ticker={ticker} />
            </InfoTip>
          </div>
        </div>
      )}

      {s.low52w != null && s.high52w != null && (
        <div className={phoneHide.trim()}>
          <Label>
            52-week range{" "}
            <span className="font-normal normal-case tracking-normal">
              {/* Before the first stored figures there is no last close to mark: say so rather than mark a live price. */}
              {place && s.closeDay ? `· last close ${fmtDay(s.closeDay)}` : "· last close updating"}
              {below52 != null && <> · {below52 < 0.5 ? "at its 52-week high" : `${below52.toFixed(below52 < 10 ? 1 : 0)}% below its high`}</>}
            </span>
          </Label>
          <div className="relative mt-3 h-2 rounded-full bg-gradient-to-r from-danger/50 via-line to-pos/50">
            {place && (
              <div
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-panel bg-accent ring-1 ring-line"
                style={{ left: `${place.pos * 100}%` }}
              />
            )}
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-soft">
            <span>₹{inr(s.low52w)}</span>
            {place && <span>₹{inr(s.close)}</span>}
            <span>₹{inr(s.high52w)}</span>
          </div>
        </div>
      )}

      {loading && !api && (
        <div className={phoneHide.trim()} aria-busy="true">
          <Label>Recent news</Label>
          <div className="mt-2 flex flex-col gap-1.5">
            {[0, 1].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg border border-line bg-panel-2" />
            ))}
          </div>
        </div>
      )}

      {(api?.news.length ?? 0) > 0 && (
        <div className={phoneHide.trim()}>
          <Label>Recent news</Label>
          <ul className="mt-2 flex flex-col gap-1.5">
            {api!.news.slice(0, 3).map((n) => (
              // The whole card is the link's tap area (the headline alone is one 17px line).
              <li key={n.url + n.headline} className="relative rounded-lg border border-line bg-panel-2 px-3 py-2">
                <a href={n.url} target="_blank" rel="noopener noreferrer" className="text-[12.5px] font-semibold leading-snug text-ink after:absolute after:inset-0 after:content-[''] hover:text-accent">
                  {n.headline}
                </a>
                <div className="mt-0.5 font-mono text-[10.5px] text-ink-soft">
                  {n.source} · <NewsTime label={n.date} ts={n.ts} />
                </div>
              </li>
            ))}
          </ul>
          {onOpenTab && (
            <button type="button" onClick={() => onOpenTab("news")} className="tap-y mt-2 text-xs font-semibold text-accent hover:underline">
              All news &amp; links &rarr;
            </button>
          )}
        </div>
      )}

      <div className={"flex flex-col gap-1.5" + phoneHide}>
        {api?.fundamentals?.basis === "standalone" ? (
          <ExtLink href={`https://www.screener.in/company/${encodeURIComponent(ticker)}/`}>View on Screener.in (standalone financials)</ExtLink>
        ) : (
          <ExtLink href={`https://www.screener.in/company/${encodeURIComponent(ticker)}/consolidated/`}>View on Screener.in (consolidated financials)</ExtLink>
        )}
        {tl && (
          <>
            <ExtLink href={`https://trendlyne.com/research-reports/stock/${tl[0]}/${encodeURIComponent(ticker)}/${tl[1]}/`}>All broker / research reports (Trendlyne)</ExtLink>
            <ExtLink href={`https://trendlyne.com/equity/consensus-estimates/${tl[0]}/${encodeURIComponent(ticker)}/${tl[1]}/`}>Analyst ratings &amp; target price consensus</ExtLink>
          </>
        )}
      </div>
      {f?.note && <p className={"text-[11px] text-ink-soft" + phoneHide}>Note: {f.note}</p>}
      <p className={"border-t border-dashed border-line pt-2 text-[10.5px] text-ink-soft" + phoneHide}>
        Market cap, ratios and revenue: company table snapshot {asOf} (the same figures on every page).
        {s.pricesAsOf ? ` Returns, trend, 52-week range and 1Y vs Nifty: stored daily closes to ${fmtDay(s.pricesAsOf)}.` : ""} Price tag:{" "}
        {quote ? (
          <>
            <span className="text-pos">live</span>, Yahoo Finance ({quote.exchange}), {quoteTiming(quote)}
          </>
        ) : s.closeDay ? (
          `last stored close, ${fmtDay(s.closeDay)}`
        ) : (
          "updating"
        )}
        . Not investment advice.
      </p>
    </div>
  );
}
