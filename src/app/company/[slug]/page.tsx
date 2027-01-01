import Link from "next/link";
import { ScrollX } from "@/components/ScrollX";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { OpenStockCard } from "@/components/stock/OpenStockCard";
import { getCompanyPage, primaryAppearance, type CompanyPage } from "@/lib/sector-content/companies";
import { getSector } from "@/lib/sector-content";
import { NOT_FOUND_METADATA, SITE_URL, jsonLd, metaDescription, shareMeta } from "@/lib/site";
import { FaqSection } from "@/components/FaqSection";
import { companyFaq, companyWhere, faqJsonLd, listJoin as joinNames } from "@/lib/faq";
import { isoDay } from "@/lib/financials/rows";
import { dataAsOf } from "@/lib/sector-content/insights";
import { ensureFinancials } from "@/lib/financials/load";
import { FISCAL_YEARS } from "@/lib/financials/rows";
import { croreShort, fmtDay, inr, NA, pct } from "@/lib/format";
import { fmtPrice, fmtYield, mergeStats, pctTone, REIT_NOTE } from "@/components/stock/merge";
import { PriceTag } from "@/components/stock/PriceTag";
import { SaveToWatchlist } from "@/components/stock/SaveToWatchlist";
import { KeyFigures, SectionHead, type FigureRow } from "@/components/stock/parts";
import { KEY_STATS_NOTE, isCalendarReporter, missingRatioReason } from "@/lib/financials/key-ratios";
import { ratioTiles } from "@/components/stock/ratio-tiles";
import { InfoTip } from "@/components/InfoTip";
import { TREND_NOTE, trendLabel } from "@/lib/financials/trend";
import { peContext } from "@/lib/valuation/pe-data";
import { PeContextView } from "@/components/stock/PeContextView";
import { MethodLink } from "@/components/stock/MethodLink";
import { companyKind, notMeaningfulNote } from "@/lib/financials/kinds";
import { LenderBlock } from "@/components/stock/LenderBlock";
import { InsurerBlock } from "@/components/stock/InsurerBlock";

// Rebuilt when the figures change (ensureFinancials links the page to them); this clock, 12 hours, is
// only the backstop (src/lib/backstop.ts).
export const revalidate = 43200;

// One indexable, server-rendered page per listed company: where it sits in each sector's
// supply chain, who it sits next to, and the seed financials. The live numbers stay in the
// stock pop-up (opened from here); this page is the crawlable summary that links into it.

const FY_LABELS = FISCAL_YEARS.map((y) => `FY${String(y).slice(-2)}`);
// Table cells: Indian grouping with the typographic minus for a loss year.
const crCell = (v: number | null | undefined) => (v != null && v < 0 ? `−${inr(-v)}` : inr(v));
const listJoin = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

// The most supply-chain names an intro line spells out on a phone.
const LIST_ON_PHONES = 2;

/**
 * The line under the role: the supply chains (industries and policies) the company earns in, then the
 * indices it belongs to ("Earns in 2 supply chains: Banks and Insurance; in the Nifty 50 and Nifty 500 indices.").
 */
function earnsIn(chains: string[], indices: string[]) {
  const i = indices.length ? `${chains.length ? "; in" : "In"} the ${joinNames(indices)} ${indices.length > 1 ? "indices" : "index"}` : "";
  return (
    <>
      {chains.length > 0 && (
        <>
          Earns in {chains.length} supply chain{chains.length > 1 ? "s" : ""}
          {/* A long list of names is left to wider screens: on phones the count stands alone. */}
          <span className={chains.length > LIST_ON_PHONES ? "max-md:hidden" : undefined}>: {joinNames(chains)}</span>
        </>
      )}
      {i}.
    </>
  );
}
// An index (the Nifty 50) is membership, not a place in a supply chain: shown in its own section.
const inIndex = (a: { sectorSlug: string }) => getSector(a.sectorSlug)?.category === "index";

// None is built ahead (about 940 pages would add minutes to every build, which runs far from the
// database): each renders on its first visit and is then served from the cache.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await ensureFinancials();
  const { slug } = await params;
  const c = getCompanyPage(slug);
  if (!c) return NOT_FOUND_METADATA;
  const chains = c.appearances.filter((a) => !inIndex(a));
  const sectors = [...new Set(chains.map((a) => a.sectorName))];
  const layers = [...new Set(chains.map((a) => a.zoneLabel))];
  const indices = c.appearances.filter(inIndex);
  const title = chains.length ? `${c.name} (${c.ticker}): supply chain role, peers & financials` : `${c.name} (${c.ticker}): ${indices[0].sectorName} stock, peers & financials`;
  const description = metaDescription(
    chains.length
      ? `${c.name} in India's ${listJoin(sectors)} supply chain${sectors.length > 1 ? "s" : ""}: ${layers.slice(0, 2).join(", ")}. ${primaryAppearance(c).role}. Peers, revenue and profit trend.`
      : `${c.name} in the ${indices[0].sectorName}, under ${indices[0].zoneLabel}. ${primaryAppearance(c).role}. Peers, revenue and profit trend.`,
  );
  return {
    title,
    description,
    alternates: { canonical: `/company/${slug}` },
    ...shareMeta({
      title: `${c.name} (${c.ticker})`,
      line: companyWhere(c, primaryAppearance(c), inIndex),
      path: `/company/${slug}`,
      type: "article",
      image: null,
    }),
  };
}

export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  await ensureFinancials();
  const { slug } = await params;
  const c = getCompanyPage(slug);
  if (!c) notFound();
  const { supplier } = c;
  const appearances = c.appearances.filter((a) => !inIndex(a));
  const indexAppearances = c.appearances.filter(inIndex);
  const f = supplier.f;
  // The same snapshot figures, through the same reader, as the stock pop-up (mergeStats).
  const s0 = mergeStats(f, null);
  const pe = await peContext(c.ticker);
  const sectorNames = [...new Set(appearances.map((a) => a.sectorName))];
  const indexNames = [...new Set(indexAppearances.map((a) => a.sectorName))];
  const multiSector = sectorNames.length > 1;
  // The supplier record (role, strengths, risks) is the one from the company's strongest link
  // (companies.ts), and multi-sector companies get a line naming every sector they appear in.
  const primary = primaryAppearance(c);
  const asOf = f?.asOf ?? supplier.sourceDate ?? dataAsOf();
  // Lenders and insurers: ROCE and net margin read as a note, and their own block follows the tiles (as in the pop-up).
  const kind = f ? (f.kind ?? companyKind(f.ticker)) : "operating";
  const kindNote = notMeaningfulNote(kind);

  const stats = [
    { label: "Market cap", value: s0.marketCapCr != null ? croreShort(s0.marketCapCr) : undefined },
    // The last close in the price store (the day the returns, trend and 1Y vs Nifty run to), not
    // Screener's price string: that one is only the basis of P/E and market cap. Before the first
    // stored figures there is none, and the tile says it is updating.
    { label: "Price", value: s0.close != null ? fmtPrice(s0.close) : undefined },
    // REITs: P/E, ROE and dividend yield aren't meaningful for a trust; "n/m" as in the pop-up (REIT_NOTE).
    { label: "P/E", value: s0.reit ? "n/m" : s0.pe != null ? `${s0.pe.toFixed(1)}x` : undefined },
    { label: "ROCE", value: s0.roce != null ? pct(s0.roce) : undefined },
    { label: "ROE", value: s0.reit ? "n/m" : s0.roe != null ? pct(s0.roe) : undefined },
    { label: "Dividend yield", value: s0.reit ? "n/m" : s0.divYield != null ? fmtYield(s0.divYield) : undefined },
  ];
  // Every tile shows (a missing figure as "—", as in the pop-up) so the grid keeps whole rows; the FAQ gets only real figures.
  // A missing P/E or ROE says why under its dash (a loss, negative equity, none on Screener).
  const why = (label: string) =>
    label === "P/E"
      ? missingRatioReason(f, "pe")
      : label === "ROE"
        ? missingRatioReason(f, "roe")
        : label === "ROCE"
          ? missingRatioReason(f, "roce")
          : label === "Price"
            ? s0.snapshotPrice == null
              ? missingRatioReason(f, "price")
              : "Last close updating"
            : s0.snapshotPrice == null && (label === "Market cap" || label === "Dividend yield")
              ? missingRatioReason(f, "price")
              : undefined;
  // The price tile's line under it names the close's day, as the live card's tag does.
  const priceSub = s0.close != null && s0.closeDay ? `Close, ${fmtDay(s0.closeDay)}` : undefined;
  const tiles = stats.map((s) =>
    kindNote && s.label === "ROCE"
      ? { label: s.label, value: kindNote, muted: true }
      : { label: s.label, value: s.value ?? NA, muted: false, sub: s.value ? (s.label === "Price" ? priceSub : undefined) : why(s.label) },
  );
  // The ratios worked out from the same table, as in the pop-up; kept out of `stats`, which feeds the FAQ.
  const ratios = ratioTiles(f, s0.reit);

  const faqs = companyFaq(c, primary, { asOf, stats: stats.filter((s): s is { label: string; value: string } => !!s.value && s.value !== "n/m") }, inIndex);
  const rev = f?.rev ?? [];
  // A Jan-Dec reporter's FY22-FY26 columns hold calendar 2021-2025: the table says so, as the tiles do.
  const yearLabels = isCalendarReporter(f?.note) ? FISCAL_YEARS.map((y) => `CY${String(y - 1).slice(-2)}`) : FY_LABELS;
  const np = f?.np ?? [];

  // The key figures as one ruled table: the snapshot's figures, the ratios worked out from the same
  // table and the trend percentile. A missing figure is a dash with its reason under the row's name.
  const TILE_NAME: Record<string, string> = { "Market cap": "Market value", Price: "Last close", "P/E": "Price to earnings (P/E)", ROCE: "Return on capital (ROCE)", ROE: "Return on equity (ROE)" };
  const RATIO_NAME: Record<string, string> = { "P/B": "Price to book (P/B)", "1Y vs Nifty 50": "1 year against the Nifty 50" };
  const figures: FigureRow[] = [
    // The last close is the page's headline figure, so it is not repeated in the table.
    ...tiles.filter((t) => !(t.label === "Price" && s0.close != null)).map((t): FigureRow => ({ label: TILE_NAME[t.label] ?? t.label, value: t.value, sub: "sub" in t ? t.sub : undefined, note: t.muted, tone: t.value === "n/m" ? "text-ink-soft" : undefined })),
    ...ratios.map(
      (r): FigureRow => ({
        label: RATIO_NAME[r.label] ?? r.label,
        value: r.value.replace(/ pts$/, " points"),
        sub: r.sub,
        title: r.title,
        note: r.muted,
        tone: r.value === "n/m" ? "text-ink-soft" : r.tone !== undefined ? pctTone(r.tone, 1) : undefined,
      }),
    ),
    // The same percentile as the pop-up and baskets; kept out of `stats`, which also feeds the FAQ.
    { label: "Trend", value: trendLabel(s0.trend), tone: s0.trend == null ? "text-ink-soft" : undefined },
  ];
  const textLink = "tap-y text-ink underline underline-offset-2 hover:text-accent";

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-10 px-5 pt-6 pb-14 sm:gap-12 sm:py-12">
        <div className="flex flex-col gap-5">
          {/* Every company page: "Companies › <its primary theme>" (multi-theme companies used to
              drop the theme, so pages differed). */}
          <nav aria-label="Breadcrumb" className="text-sm text-ink-soft sm:text-[15px]">
            <Link href="/companies" className={textLink + " font-medium"}>
              Companies
            </Link>{" "}
            &rsaquo;{" "}
            <Link href={`/sector/${primary.sectorSlug}`} className={textLink + " font-medium"}>
              {primary.sectorName}
            </Link>
          </nav>
          <header className="flex flex-wrap justify-between gap-x-12 gap-y-6">
            <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-2.5">
              {/* The heading is the name and ticker only (search engines read a button's label as part of
                  an <h1> around it), so the watchlist control sits with the price. Long names wrap. */}
              <h1 className="break-words font-display text-[32px] font-semibold leading-[1.06] tracking-tight text-balance text-ink sm:text-[44px]">
                {c.name} <span className="num whitespace-nowrap text-lg font-semibold tracking-normal text-ink-soft">{c.ticker}</span>
              </h1>
              <p className="max-w-[640px] text-base leading-normal text-pretty text-ink sm:text-lg">{multiSector ? `${primary.sectorName}: ${primary.role}` : primary.role}</p>
              <p className="max-w-[640px] text-[15px] leading-relaxed text-ink-soft">{earnsIn(sectorNames, indexNames)}</p>
              {supplier.dataStatus &&
                (supplier.dataStatus === "demo" ? (
                  <p className="text-sm text-ink-soft">From publicly available information</p>
                ) : (
                  <p>
                    <span className="rounded-sm border border-line px-1.5 text-[13px] text-amber-ink">{supplier.dataStatus}</span>
                  </p>
                ))}
            </div>
            <div className="flex min-w-0 flex-[0_1_300px] flex-col gap-4">
              {/* The last close in the price store, with its day; the pop-up adds the live price. */}
              {s0.close != null && <PriceTag price={s0.close} quote={null} size="lg" closeDay={s0.closeDay} close1d={s0.close1d} />}
              <div className="flex flex-wrap gap-2.5">
                <SaveToWatchlist ticker={c.ticker} name={c.name} />
                {/* The way into the live price, chart, news and statements. */}
                <OpenStockCard button ticker={c.ticker} supplier={supplier} className="btn">
                  Live price, chart and news
                </OpenStockCard>
              </div>
            </div>
          </header>
        </div>

        {/* From desktop width: the story on the left, the figures in a side column. Phones keep one
            column, the figures first. */}
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
          <aside className="flex min-w-0 flex-col gap-9 lg:col-start-2 lg:row-start-1 lg:self-start">
            <section className="flex flex-col gap-3">
              <SectionHead
                as="h2"
                info={
                  <InfoTip label="About these figures">
                    {KEY_STATS_NOTE} Trend: {TREND_NOTE}
                    <MethodLink ticker={c.ticker} />
                  </InfoTip>
                }
                sub={`Company snapshot as of ${asOf}`}
              >
                Key figures
              </SectionHead>
              <KeyFigures rows={figures} />
              {s0.reit && <p className="text-[13px] leading-snug text-ink-soft sm:text-sm">n/m = not meaningful for a REIT. {REIT_NOTE}</p>}
              {/* These are dated figures, not live - say so, since the pop-up's price will differ. */}
              <p className="text-[13px] leading-relaxed text-ink-soft sm:text-sm">
                Fundamentals and valuation: snapshot as of {asOf}.
                {s0.pricesAsOf ? ` Last close, trend and 1 year against the Nifty 50: stored daily closes to ${fmtDay(s0.pricesAsOf)}.` : ""} The pop-up adds a live price.
              </p>
            </section>
            {f && kind === "lender" && <LenderBlock f={f} compact as="h2" />}
            {f && kind === "insurer" && <InsurerBlock f={f} compact as="h2" />}
            {pe && <PeContextView ctx={pe} ticker={c.ticker} small as="h2" />}
          </aside>

          <div className="flex min-w-0 flex-col gap-10 sm:gap-12 lg:col-start-1 lg:row-start-1">
            {((supplier.strengths?.length ?? 0) > 0 || (supplier.risks?.length ?? 0) > 0) && (
              <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
                {supplier.strengths && supplier.strengths.length > 0 && (
                  <section className="flex flex-col gap-2.5">
                    <SectionHead as="h2" sub={multiSector ? `In ${primary.sectorName}` : undefined}>
                      What works for it
                    </SectionHead>
                    <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-ink sm:text-base">
                      {supplier.strengths.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </section>
                )}
                {supplier.risks && supplier.risks.length > 0 && (
                  <section className="flex flex-col gap-2.5">
                    <SectionHead as="h2" sub={multiSector ? `In ${primary.sectorName}` : undefined}>
                      What to watch
                    </SectionHead>
                    <ul className="flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-ink sm:text-base">
                      {supplier.risks.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}

            {appearances.length > 0 && (
              <section className="flex flex-col gap-3">
                <SectionHead
                  as="h2"
                  sub={
                    <>
                      {c.name} appears in {appearances.length} step{appearances.length > 1 ? "s" : ""} {multiSector ? (
                        <>
                          across {sectorNames.length} supply chains
                          <span className={sectorNames.length > LIST_ON_PHONES ? "max-md:hidden" : undefined}>: {listJoin(sectorNames)}</span>
                        </>
                      ) : (
                        `of one supply chain, ${sectorNames[0]}`
                      )}
                      .
                    </>
                  }
                >
                  Where {c.name} sits in the supply chain
                </SectionHead>
                <ul className="border-t-2 border-ink">
                  {appearances.map((a) => (
                    <AppearanceRow key={`${a.sectorSlug}:${a.zoneId}`} a={a} showRole={a.role !== primary.role || multiSector} peersLabel="Other companies in this step" linkLabel="View in the 3D map" />
                  ))}
                </ul>
              </section>
            )}

            {indexAppearances.length > 0 && (
              <section className="flex flex-col gap-3">
                <SectionHead
                  as="h2"
                  sub={
                    <>
                      {c.name} is in the {listJoin(indexAppearances.map((a) => `${a.sectorName} (NSE industry: ${a.zoneLabel})`))}.
                    </>
                  }
                >
                  Index membership
                </SectionHead>
                <ul className="border-t-2 border-ink">
                  {indexAppearances.map((a) => (
                    <AppearanceRow key={`${a.sectorSlug}:${a.zoneId}`} a={a} showRole={false} peersLabel={`Other ${a.sectorName} stocks in this industry`} linkLabel="View on the heatmap" index />
                  ))}
                </ul>
              </section>
            )}

            {rev.length > 0 && (
              <section className="flex flex-col gap-3">
                <SectionHead as="h2">Revenue and profit, ₹ crore</SectionHead>
                {/* Every year on a phone too: the years scroll sideways in the box (opening on the latest)
                    while the row names stay put. */}
                <div className="border-t-2 border-ink">
                  <ScrollX fade="from-bg" startAtEnd heldWidth="left-[6.75rem] sm:left-0">
                  <table className="w-full border-collapse text-[15px]">
                    <thead>
                      <tr>
                        <th className="sticky left-0 z-[1] w-[6.75rem] min-w-[6.75rem] border-b border-ink bg-bg py-2.5 pr-3 text-left sm:static sm:w-auto sm:min-w-0" />
                        {yearLabels.map((y) => (
                          <th key={y} scope="col" className="num whitespace-nowrap border-b border-ink px-3 py-2.5 text-right text-[13px] font-semibold text-ink-soft last:pr-0">
                            {y}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { label: "Revenue", vals: rev },
                        { label: "Net profit", vals: np },
                      ].map((row) => (
                        <tr key={row.label}>
                          <th scope="row" className="sticky left-0 z-[1] whitespace-nowrap border-b border-line bg-bg py-2.5 pr-3 text-left font-normal text-ink sm:static">{row.label}</th>
                          {yearLabels.map((y, i) => (
                            <td key={y} className={"num whitespace-nowrap border-b border-line px-3 py-2.5 text-right last:pr-0 " + ((row.vals[i] ?? 0) < 0 ? "text-danger" : "text-ink")}>
                              {crCell(row.vals[i])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </ScrollX>
                </div>
                {rev[rev.length - 1] != null && (
                  <p className="text-sm text-ink-soft">
                    Latest-year revenue {croreShort(rev[rev.length - 1])} ({yearLabels[yearLabels.length - 1]}, company-wide).
                  </p>
                )}
                {f?.note && <p className="text-sm text-ink-soft">Note: {f.note.replace(/\.$/, "")}.</p>}
              </section>
            )}

            <FaqSection faqs={faqs} headingClassName="font-display text-xl font-semibold tracking-tight text-ink sm:text-[22px]" />
          </div>
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Corporation",
                  name: c.name,
                  tickerSymbol: c.ticker,
                  description: primary.role,
                  url: `${SITE_URL}/company/${slug}`,
                },
                {
                  "@type": "WebPage",
                  url: `${SITE_URL}/company/${slug}`,
                  name: `${c.name} (${c.ticker})`,
                  ...(isoDay(asOf) ? { dateModified: isoDay(asOf) } : {}),
                  isPartOf: { "@id": `${SITE_URL}/#website` },
                },
                ...(faqs.length ? [faqJsonLd(faqs)] : []),
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Companies", item: `${SITE_URL}/companies` },
                    { "@type": "ListItem", position: 2, name: primary.sectorName, item: `${SITE_URL}/sector/${primary.sectorSlug}` },
                    { "@type": "ListItem", position: 3, name: c.name, item: `${SITE_URL}/company/${slug}` },
                  ],
                },
              ],
            }),
          }}
        />
      </main>
      <SiteFooter />
    </>
  );
}

// One place a company appears: a supply-chain step (with its role there) or an index's industry (without).
function AppearanceRow({ a, showRole, peersLabel, linkLabel, index = false }: { a: CompanyPage["appearances"][number]; showRole: boolean; peersLabel: string; linkLabel: string; index?: boolean }) {
  const link = "tap-y text-ink underline underline-offset-2 hover:text-accent";
  return (
    <li className="flex flex-col gap-2 border-b border-line py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-base font-semibold text-ink">
          <Link href={`/sector/${a.sectorSlug}`} className={link}>
            {a.sectorName}
          </Link>{" "}
          <span className="font-normal text-ink-soft">&rsaquo; {a.zoneLabel}</span>
        </h3>
        {a.exposure && !index && <span className="text-sm text-ink-soft">{a.exposure}</span>}
      </div>
      {showRole && <p className="max-w-3xl text-[15px] leading-relaxed text-ink-soft">{a.role}</p>}
      {a.peers.length > 0 && (
        <div>
          <p className="text-sm text-ink-soft">{peersLabel}</p>
          <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1.5 text-[15px] pointer-coarse:gap-y-3.5">
            {a.peers.map((p) => (
              <li key={p.name}>
                {p.slug ? (
                  <Link href={`/company/${p.slug}`} className={link}>
                    {p.name}
                  </Link>
                ) : (
                  <span className="text-ink-soft">
                    {p.name}
                    {p.unlisted ? " (unlisted)" : ""}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="pointer-coarse:mt-1.5">
        <Link href={`/sector/${a.sectorSlug}/explore?zone=${encodeURIComponent(a.zoneId)}&company=${encodeURIComponent(a.companyKey)}`} className={link + " text-[15px] font-semibold"}>
          {linkLabel}
        </Link>
      </p>
    </li>
  );
}
