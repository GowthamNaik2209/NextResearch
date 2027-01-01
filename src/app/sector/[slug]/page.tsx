import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  categoryWord,
  companyLinkKey,
  getSector,
  integratorLinks,
  integratorZones,
  listSectorSlugs,
  tickerForSupplier,
  EXPOSURE_TYPE_LABEL,
  EXPOSURE_STRENGTH_LABEL,
} from "@/lib/sector-content";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WatchlistButton } from "@/components/sector-explorer/WatchlistButton";
import { OpenStockCard } from "@/components/stock/OpenStockCard";
import { StockLink } from "@/components/stock/StockLink";
import { OpenReportButton, ReportCover } from "@/components/research/OpenReport";
import { DECK_CONTENTS } from "@/components/research/deck-outline";
import { buildDeck } from "@/lib/sector-content/reports";
import { companySlug, sectorCompanies, sectorCompanyCounts, type SectorCompany } from "@/lib/sector-content/companies";
import { CONTACT_EMAIL, NOT_FOUND_METADATA, SITE_URL, jsonLd, metaDescription, midSentence, shareMeta } from "@/lib/site";
import { FaqSection } from "@/components/FaqSection";
import { BackLink } from "@/components/BackLink";
import { faqJsonLd, sectorFaq } from "@/lib/faq";
import { dataAsOf } from "@/lib/sector-content/insights";
import { isoDay } from "@/lib/financials/rows";
import type { Metadata } from "next";
import { IndustryActions } from "@/components/charts/IndustryHeatmap";
import { FollowIndustryButton } from "@/components/FollowIndustryButton";
import { industryViewData, industryViewOptions } from "@/lib/baskets/industry-views";
import { ensureFinancials } from "@/lib/financials/load";
import { NA, croreShort, pct, signedPct } from "@/lib/format";
import { ListedCompanies } from "./ListedCompanies";
import { OpenView } from "./OpenView";
import { Reveal } from "./Reveal";
import { MAP_PICTURES } from "./maps";
import { StepsTable } from "@/components/industry/StepsTable";
import { SHORT_LIST, bottleneckSplit, hasMore, headerStats, inShort, listedRows, sharedYear, stepGroups, stepPool, tableLayout, type ListedRow, type TableLayout } from "./industry-page";

// Rebuilt when the figures change (ensureFinancials links the page to them); this clock, 12 hours, is
// only the backstop (src/lib/backstop.ts).
export const revalidate = 43200;

export async function generateStaticParams() {
  await ensureFinancials();
  return listSectorSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  await ensureFinancials();
  const { slug } = await params;
  const sector = getSector(slug);
  if (!sector) return NOT_FOUND_METADATA;
  const { listed } = sectorCompanyCounts(sector);
  const title =
    sector.stage === "heatmap"
      ? `${sector.name} stocks by industry: macro what-ifs & ${listed} listed companies`
      : `${sector.name} stocks in India: supply chain map & ${listed} listed companies`;
  const description = metaDescription(`${sector.tagline}. ${sector.thesisSummary?.join(" ") ?? ""}`);
  return {
    title,
    description,
    alternates: { canonical: `/sector/${slug}` },
    ...shareMeta({
      title: sector.stage === "heatmap" ? `${sector.name}: stocks by industry` : `${sector.name}: supply chain map`,
      line: `${listed} listed companies across ${sector.zones.length} ${sector.stage === "heatmap" ? "industries" : "layers"}.`,
      path: `/sector/${slug}`,
      type: "article",
      image: null,
    }),
  };
}

export default async function SectorOverviewPage({ params }: { params: Promise<{ slug: string }> }) {
  await ensureFinancials();
  const { slug } = await params;
  const sector = getSector(slug);
  if (!sector) notFound();

  const isHeatmap = sector.stage === "heatmap";
  const word = categoryWord(sector.category);
  const mapHref = `/sector/${sector.slug}/explore`;
  const zoneHref = (zoneId: string, companyKey?: string) => `${mapHref}?zone=${encodeURIComponent(zoneId)}${companyKey ? `&company=${encodeURIComponent(companyKey)}` : ""}`;

  // One entry per company: a company listed under two keys for two roles in this sector (HAL as
  // prime and as MRO shop) is merged, with every step it sits in.
  const companies = sectorCompanies(sector);
  const listedCompanies = companies.filter((c) => c.supplier.listed && c.supplier.f?.ticker);

  // The zone representing final assembly/integration (e.g. ev4w's "oem" zone is Mahindra/Tata
  // Motors), with any extra zones the sector names (Insurance: LIC's beside the bank-promoted
  // insurers): its companies lead the full list, under the sector's own heading for them.
  const integratorZone = integratorZones(sector)[0];
  const integratorTickers = new Set(
    integratorLinks(sector).flatMap(({ link }) => {
      const sup = sector.suppliers[companyLinkKey(link)];
      return sup ? [tickerForSupplier(sup)] : [];
    }),
  );
  const integrators = integratorZone ? companies.filter((c) => integratorTickers.has(c.ticker)) : [];
  const otherCompanies = companies.filter((c) => !integrators.includes(c));

  const faqs = sectorFaq(sector);
  const asOf = dataAsOf();
  const updated = isoDay(asOf);
  const deck = buildDeck(sector.slug);
  // The full-screen Stock heatmap and Industry pools (industry-views.ts). A heatmap sector (the
  // Nifty 50) has no heatmap stocks here: its heatmap, with the what-ifs, is the explorer itself.
  const views = industryViewData(sector.slug)!;
  const viewOptions = industryViewOptions();
  const hasPro = !!viewOptions.find((o) => o.slug === sector.slug)?.pro;

  const short = inShort(sector);
  const stats = headerStats(sector, deck, asOf);
  const groups = stepGroups(sector);
  // The revenue bar above the steps: industries and policies only (an index has no steps to split).
  const pool = isHeatmap ? null : stepPool(sector);
  const rows = listedRows(sector);
  const layout = tableLayout(rows);
  const growthYear = sharedYear(rows.slice(0, SHORT_LIST));
  const bottlenecks = bottleneckSplit(sector);
  const hasBottlenecks = bottlenecks.top.length > 0;
  const picture = MAP_PICTURES[sector.slug];
  const status = sector.dataStatus === "demo" ? "From publicly available information" : sector.dataStatus ? `Status: ${sector.dataStatus.replace(/_/g, " ")}` : null;

  return (
    <>
      <SiteHeader />
      <main className="flex w-full flex-1 flex-col">
        <section>
          <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-14 gap-y-8 px-5 pt-7 pb-9 sm:pt-10 sm:pb-11">
            <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-4">
              {/* Back to the landing page or the Analysis page when the visitor came from there; else to /docs. */}
              <p className="text-[15px] text-ink-soft">
                <BackLink scope="sector" href="/docs" label="Analysis" className="tap-target underline decoration-1 underline-offset-4 hover:text-ink" />
                {" / "}
                {sector.category === "policy" ? "Policies" : sector.category === "index" ? "Indices" : "Industries"}
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4.8vw,4rem)] leading-[1.04] font-semibold tracking-tight text-balance text-ink">{sector.name}</h1>
              <p className="max-w-[600px] text-lg leading-[1.45] text-ink sm:text-[21px]">{sector.tagline}</p>
              <p className="text-sm text-ink-soft">
                {asOf && <>Company figures as of {asOf} · </>}
                {status && <>{status} · </>}
                <a href={`mailto:${CONTACT_EMAIL}`} className="tap-y underline decoration-1 underline-offset-4 hover:text-ink">
                  Report an error
                </a>
              </p>
              {/* The map is the main way in; the rest are this page's sections and the industry's
                  full-screen views. A heatmap sector (the Nifty 50) has no 3D model: its explorer is
                  the heatmap with the what-if and industry panels. A muted module can't be followed
                  and has no basket. */}
              <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-1">
                <Link href={mapHref} className="btn btn-solid btn-lg px-5">
                  {isHeatmap ? "Open the heatmap" : "Open the 3D map"}
                </Link>
                <a href="#companies" className={TEXT_LINK}>
                  Companies
                </a>
                {hasPro && (
                  <OpenView view="pro" slug={sector.slug} className={TEXT_LINK}>
                    Pro tables
                  </OpenView>
                )}
                <a href="#steps" className={TEXT_LINK}>
                  {isHeatmap ? "Industries" : "Steps"}
                </a>
                {views.stocks.length > 0 && (
                  <OpenView view="heatmap" slug={sector.slug} className={TEXT_LINK}>
                    Heatmap
                  </OpenView>
                )}
                {views.pools && (
                  <OpenView view="pools" slug={sector.slug} className={TEXT_LINK}>
                    Pools
                  </OpenView>
                )}
                {!sector.muted && (
                  <Link href={`/baskets/industry/${sector.slug}`} className={TEXT_LINK} aria-label={`Open ${word} basket`}>
                    Basket
                  </Link>
                )}
                {hasBottlenecks && (
                  <a href="#bottlenecks" className={TEXT_LINK}>
                    Bottlenecks
                  </a>
                )}
                {deck && (
                  <OpenReportButton slug={deck.slug} className={TEXT_LINK}>
                    Report
                  </OpenReportButton>
                )}
                {!sector.muted && <FollowIndustryButton slug={sector.slug} name={sector.name} word={word} look="link" />}
              </div>
            </div>
            {picture && (
              <figure className="flex min-w-0 flex-[1_1_440px] flex-col gap-2">
                {/* A still of the map, one per theme; they stay lazy so only the one on show is fetched. On phones it
                    runs edge to edge, and is the upright picture with larger labels when that has been taken.
                    The whole picture opens the map; "Open the 3D map" beside it is the link for keyboards and readers. */}
                <Link href={mapHref} tabIndex={-1} aria-hidden className="block overflow-hidden bg-panel max-md:-mx-5 max-md:border-y max-md:border-line md:aspect-4/3 md:rounded-sm md:border md:border-line">
                  {picture.phone && (
                    <span className="block md:hidden">
                      <Image src={picture.phone.dark} alt="" sizes="100vw" fetchPriority="high" placeholder="blur" className="block h-auto w-full [[data-theme=light]_&]:hidden" />
                      <Image src={picture.phone.light} alt="" sizes="100vw" fetchPriority="high" placeholder="blur" className="hidden h-auto w-full [[data-theme=light]_&]:block" />
                    </span>
                  )}
                  <span className={picture.phone ? "hidden h-full md:block" : "block h-full max-md:aspect-4/3"}>
                    <Image src={picture.dark} alt="" sizes={MAP_SIZES} fetchPriority="high" placeholder="blur" className="block h-full w-full object-cover [[data-theme=light]_&]:hidden" />
                    <Image src={picture.light} alt="" sizes={MAP_SIZES} fetchPriority="high" placeholder="blur" className="hidden h-full w-full object-cover [[data-theme=light]_&]:block" />
                  </span>
                </Link>
                <figcaption className="text-sm text-ink-soft">A picture of the 3D map. Tap it to open the map and see each step&rsquo;s companies.</figcaption>
              </figure>
            )}
          </div>
        </section>

        {stats.length > 0 && (
          <section aria-label="Key figures" className="border-t-2 border-b border-t-ink border-b-line">
            <div className="mx-auto grid max-w-page grid-cols-2 gap-x-6 gap-y-5 px-5 py-6 sm:gap-x-10 lg:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className="flex min-w-0 flex-col gap-0.5">
                  <p className={"num leading-[1.12] font-semibold tracking-tight text-pretty text-ink lg:flex lg:min-h-[38px] lg:items-end " + figureSize(s.value)}>{s.value}</p>
                  <p className="text-ink">{s.label}</p>
                  {s.source && <p className="text-[13px] text-ink-soft">{s.source}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="mx-auto flex max-w-page flex-wrap gap-x-[72px] gap-y-10 px-5 py-10 sm:py-12">
            <article className="flex min-w-0 max-w-[700px] flex-[999_1_540px] flex-col gap-4 text-[17px] leading-[1.65] text-ink sm:text-lg">
              <h2 className="font-display text-[28px] leading-[1.12] font-semibold tracking-tight sm:text-[32px]">In short</h2>
              {short.lead.length > 0 && (
                <p>
                  <span className="mk sr-mk">{short.lead[0]}</span>
                  {short.lead.length > 1 && ` ${short.lead.slice(1).join(" ")}`}
                </p>
              )}
              {hasMore(short) && (
                <Reveal wideOpen more="Read more" less="Show less" className="flex flex-col gap-4" buttonClassName={"min-h-11 text-base " + STRONG_LINK}>
                  {short.more.length > 0 && <p>{short.more.join(" ")}</p>}
                  {short.whyNow.length > 0 && (
                    <>
                      <h3 className="eyebrow -mb-2">Why now</h3>
                      <p>{short.whyNow.join(" ")}</p>
                    </>
                  )}
                  {short.watch.length > 0 && (
                    <>
                      <h3 className="eyebrow -mb-2">What to watch</h3>
                      <ul className="list-disc space-y-1 pl-5 text-base leading-normal marker:text-ink-soft">
                        {short.watch.map((signal) => (
                          <li key={signal}>{signal}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </Reveal>
              )}
              <p className="border-t border-line pt-3 text-sm leading-normal text-ink-soft">
                {status && <>{status}. </>}
                Spotted a mistake? Write to{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="tap-y underline decoration-1 underline-offset-4 hover:text-ink">
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </article>
            {deck && (
              <aside className="flex min-w-0 max-w-[460px] flex-[1_1_340px] flex-col gap-3.5 self-start">
                <h2 className="border-t-2 border-ink pt-3 font-display text-[22px] leading-tight font-semibold text-ink">{deck.category === "policy" ? "Policy report" : "Industry report"}</h2>
                <ReportCover slug={deck.slug} kind={deck.category === "policy" ? "policy" : "industry"} title={deck.report.title} subtitle={deck.report.subtitle} asOf={deck.report.asOf} stance={deck.report.stance.label} />
                <p className="text-sm text-ink-soft">{DECK_CONTENTS}</p>
              </aside>
            )}
          </div>
        </section>

        <section id="steps" className="band scroll-mt-20">
          <div className="mx-auto flex max-w-page flex-col gap-4 px-5 py-10 sm:py-14">
            <div className="sr flex flex-col gap-1">
              <h2 className={H2}>{isHeatmap ? "The index by industry" : "Who earns at each step"}</h2>
              <p className="text-ink-soft">
                {isHeatmap ? "The index's industries, grouped the way investors usually bucket them. Each one opens the heatmap there." : "Each step opens the 3D map there, with its companies and their figures."}
              </p>
            </div>
            <StepsTable
              pool={pool?.slices ?? null}
              year={pool?.year ?? null}
              head={
                <thead className="max-sm:sr-only">
                  <tr>
                    <th scope="col" className="w-[24%]">
                      {isHeatmap ? "Industry" : "Step"}
                    </th>
                    <th scope="col" className="w-[36%]">
                      {isHeatmap ? "What it covers" : "What happens there"}
                    </th>
                    <th scope="col">{isHeatmap ? "Companies" : "Companies, and how strongly tied"}</th>
                  </tr>
                </thead>
              }
              groups={groups.map((g) => ({
                id: g.id,
                heading: g.title ? (
                      <tr key="heading" className="max-sm:block">
                        <td colSpan={3} className="pt-5! max-sm:block">
                          <span className="eyebrow">{g.title}</span>
                          {g.description && <span className="block max-w-3xl text-sm text-ink-soft">{g.description}</span>}
                        </td>
                      </tr>
                ) : null,
                rows: g.steps.map((step) => ({
                  id: step.id,
                  node: (
                      <tr key={step.id} className="max-sm:block max-sm:border-b max-sm:border-line max-sm:py-3">
                        <td className={STACK}>
                          <Link href={zoneHref(step.id)} className="tap-y font-semibold text-ink hover:text-accent hover:underline max-sm:text-base">
                            {step.label}
                          </Link>
                        </td>
                        <td className={STACK + " text-ink-soft max-sm:pt-1!"}>{step.desc}</td>
                        <td className={STACK + " max-sm:pt-1.5! max-sm:leading-7"}>
                          {step.companies.length === 0 && <span className="text-ink-soft">None mapped yet.</span>}
                          {step.companies.map((c, i) => (
                            <span key={c.key}>
                              {i > 0 && ", "}
                              {c.ticker ? (
                                <StockLink ticker={c.ticker} className="hover:text-accent hover:underline">
                                  {c.name}
                                </StockLink>
                              ) : (
                                c.name
                              )}
                              {!c.listed ? <span className="text-ink-soft"> (unlisted)</span> : c.strength && !isHeatmap ? <span className="text-ink-soft"> ({c.strength})</span> : null}
                            </span>
                          ))}
                          {step.hidden > 0 && (
                            <>
                              {" "}
                              <Link href={zoneHref(step.id)} className="tap-y whitespace-nowrap text-ink-soft underline decoration-1 underline-offset-4 hover:text-accent">
                                and {step.hidden} more
                              </Link>
                            </>
                          )}
                        </td>
                      </tr>
                  ),
                })),
              }))}
            />
          </div>
        </section>

        <section id="companies" className="scroll-mt-20">
          <div className="mx-auto flex max-w-page flex-col gap-4 px-5 py-10 sm:py-14">
            {rows.length > 0 && (
              <ListedCompanies slug={sector.slug} name={sector.name} heading={isHeatmap ? "The companies in the index" : "The listed companies"} total={rows.length} shown={SHORT_LIST} pro={hasPro}>
                <div className="relative overflow-x-auto">
                  <table className="ruled num min-w-[600px] border-t-2 border-ink sm:min-w-[820px]">
                    <thead>
                      <tr>
                        <th scope="col" className="sm:w-[24%]">
                          Company
                        </th>
                        {/* The step is in the table above; a phone gives the room to the figures. */}
                        <th scope="col" className="w-[21%] max-sm:hidden">
                          {isHeatmap ? "Industry" : "Step"}
                        </th>
                        <th scope="col" className="r">
                          Market cap
                        </th>
                        {columnsFor(layout, growthYear).map((c) => (
                          <th key={c.id} scope="col" className="r">
                            {c.label}
                          </th>
                        ))}
                        <th scope="col" className="r">
                          1 year vs Nifty 50
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={r.ticker} data-extra={i >= SHORT_LIST || undefined} className={i >= SHORT_LIST ? "group-data-[all=false]/listed:hidden" : undefined}>
                          <td>
                            <StockLink ticker={r.ticker} className="font-semibold text-ink hover:text-accent hover:underline">
                              {r.name}
                            </StockLink>
                          </td>
                          <td className="text-ink-soft max-sm:hidden">{r.step}</td>
                          <td className="r whitespace-nowrap">{r.mcapCr != null ? croreShort(r.mcapCr) : <Missing why="No market value" />}</td>
                          {columnsFor(layout, growthYear).map((c) => (
                            <td key={c.id} className="r whitespace-nowrap">
                              {c.cell(r)}
                            </td>
                          ))}
                          <td className={"r font-semibold whitespace-nowrap " + toneOf(r.vsNifty)}>{r.vsNifty != null ? signedPct(r.vsNifty).replace(/%$/, " pts") : <Missing why={r.why.vsNifty} />}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-sm text-ink-soft">
                  {rows.length > SHORT_LIST ? (
                    <>
                      <span className="group-data-[all=true]/listed:hidden">
                        {SHORT_LIST} of the {rows.length} listed companies, largest first.
                      </span>
                      <span className="hidden group-data-[all=true]/listed:inline">All {rows.length} listed companies, largest first.</span>
                    </>
                  ) : (
                    <>The {rows.length === 1 ? "one listed company" : `${rows.length} listed companies, largest first`}.</>
                  )}{" "}
                  {asOf && <>Figures as of {asOf}, from public filings and market data. </>}
                  {layout === "lender" && "Return on assets and gross NPA are shown for lenders. "}A dash marks a figure that is not available or not meaningful for that company. Past returns say nothing about future ones.
                </p>
              </ListedCompanies>
            )}

            {/* Every company, listed or not, with its role here and where it sits on the map. Closed
                until asked for; the text stays in the page's HTML. */}
            <details className="group/all border-t border-line pt-4">
              <summary className="btn inline-flex cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="group-open/all:hidden">
                  What each of the {companies.length} companies does
                </span>
                <span className="hidden group-open/all:inline">Hide the companies&rsquo; roles</span>
              </summary>
              <p className="mt-4 text-sm text-ink-soft">
                {companies.length} companies, {listedCompanies.length} listed. Tap a company for its figures, price chart and news.
              </p>
              {integratorZone && integrators.length > 0 && (
                <div id="integrators" className="mt-5 scroll-mt-20">
                  <h3 className="font-display text-[22px] leading-tight font-semibold text-ink">{sector.integratorHeading ?? <>End manufacturers and integrators</>}</h3>
                  <p className="mt-1 max-w-3xl text-[15px] text-ink-soft">
                    {sector.integratorBlurb ?? <>The companies that assemble the finished product from everything else in this chain: {midSentence(integratorZone.label)}.</>}
                  </p>
                  <CompanyList companies={integrators} sectorSlug={sector.slug} zoneHref={zoneHref} showExposure={!isHeatmap} />
                </div>
              )}
              {otherCompanies.length > 0 && (
                <div className="mt-6">
                  {integrators.length > 0 && <h3 className="font-display text-[22px] leading-tight font-semibold text-ink">The rest of the {isHeatmap ? "index" : "chain"}</h3>}
                  <CompanyList companies={otherCompanies} sectorSlug={sector.slug} zoneHref={zoneHref} showExposure={!isHeatmap} />
                </div>
              )}
            </details>
          </div>
        </section>

        {hasBottlenecks && (
          <section id="bottlenecks" className="band scroll-mt-20">
            <div className="mx-auto flex max-w-page flex-col gap-5 px-5 py-10 sm:py-14">
              <div className="sr flex flex-col gap-1">
                <h2 className={H2}>Bottlenecks</h2>
                <p className="text-ink-soft">{isHeatmap ? "What can hold each industry in the index back." : "Where this chain can get stuck, step by step."}</p>
              </div>
              <div className="sr grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-x-10">
                {bottlenecks.top.map((b) => (
                  <Link key={b.zoneId} href={zoneHref(b.zoneId)} className="group/b flex flex-col gap-1.5 border-t border-ink pt-3.5 pb-6">
                    <span className="eyebrow">{b.step}</span>
                    <span className="font-display text-[21px] leading-[1.22] font-semibold text-pretty text-ink group-hover/b:text-accent sm:text-[22px]">{b.text}</span>
                  </Link>
                ))}
              </div>
              {bottlenecks.restCount > 0 ? (
                <Reveal
                  more={`More bottlenecks (${bottlenecks.restCount})`}
                  less="Fewer bottlenecks"
                  className="relative overflow-x-auto"
                  buttonClassName="btn btn-solid btn-lg px-5"
                  after={
                    <Link href={mapHref} className={"min-h-11 " + STRONG_LINK}>
                      {isHeatmap ? "See them on the heatmap" : "See them on the 3D map"}
                    </Link>
                  }
                >
                  <table className="ruled border-t-2 border-ink max-sm:block">
                    <thead className="max-sm:sr-only">
                      <tr>
                        <th scope="col" className="w-[26%]">
                          {isHeatmap ? "Industry" : "Step"}
                        </th>
                        <th scope="col">More bottlenecks</th>
                      </tr>
                    </thead>
                    <tbody className="max-sm:block">
                      {bottlenecks.rest.map((s) => (
                        <tr key={s.zoneId} className="max-sm:block max-sm:border-b max-sm:border-line max-sm:py-3">
                          <td className={STACK}>
                            <Link href={zoneHref(s.zoneId)} className="tap-y font-semibold text-ink hover:text-accent hover:underline max-sm:text-base">
                              {s.step}
                            </Link>
                          </td>
                          <td className={STACK + " max-sm:pt-1.5!"}>
                            <ul className="flex list-disc flex-col gap-1 pl-[18px] marker:text-ink-soft">
                              {s.items.map((t) => (
                                <li key={t}>{t}</li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Reveal>
              ) : (
                <Link href={mapHref} className={"min-h-11 self-start " + STRONG_LINK}>
                  {isHeatmap ? "See them on the heatmap" : "See them on the 3D map"}
                </Link>
              )}
            </div>
          </section>
        )}

        {faqs.length > 0 && (
          <div className="mx-auto w-full max-w-page px-5 py-10 sm:py-14">
            <FaqSection faqs={faqs} headingClassName={H2} />
          </div>
        )}

        {/* The Stock heatmap, Industry pools and Pro tables open full screen from ?view= (the links
            above, the 3D map's Compare companies, the landing page). The views' host lives in the
            charts' own button row; this page has its own links, so the row is mounted unseen. */}
        <div hidden>
          <IndustryActions data={views} options={viewOptions} lead={null}>
            {null}
          </IndustryActions>
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Analysis", item: `${SITE_URL}/docs` },
                    { "@type": "ListItem", position: 2, name: sector.name, item: `${SITE_URL}/sector/${sector.slug}` },
                  ],
                },
                {
                  "@type": "ItemList",
                  name: `Listed companies in India's ${sector.name} supply chain`,
                  itemListElement: listedCompanies.map((c, i) => ({
                    "@type": "ListItem",
                    position: i + 1,
                    name: c.supplier.name,
                    url: `${SITE_URL}/company/${companySlug(c.ticker)}`,
                  })),
                },
                {
                  "@type": "WebPage",
                  url: `${SITE_URL}/sector/${sector.slug}`,
                  name: sector.name,
                  ...(updated ? { dateModified: updated } : {}),
                  isPartOf: { "@id": `${SITE_URL}/#website` },
                },
                ...(faqs.length ? [faqJsonLd(faqs)] : []),
              ],
            }),
          }}
        />
      </main>
      <SiteFooter />
    </>
  );
}

const MAP_SIZES = "(min-width: 1024px) 600px, 100vw";
const H2 = "font-display text-[28px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[38px]";
// A table cell that stacks under the one before it on a phone, where the row is a block with its own rule.
const STACK = "max-sm:block max-sm:border-0! max-sm:p-0!";
const TEXT_LINK = "inline-flex min-h-10 items-center font-medium underline decoration-1 underline-offset-4 hover:text-accent";
const STRONG_LINK = "inline-flex items-center font-semibold underline decoration-1 underline-offset-4 hover:text-accent";

/** A header figure's size by its length: most are a number and a unit; a few are a short phrase. */
const figureSize = (value: string) => (value.length <= 12 ? "text-[25px] sm:text-[34px]" : value.length <= 21 ? "text-[20px] sm:text-[27px]" : "text-lg sm:text-[22px]");

/** Green above zero, red below, by the figure as it is shown (rounded to one decimal). */
const toneOf = (v: number | null) => {
  const r = v == null ? 0 : Number(v.toFixed(1));
  return r > 0 ? "text-pos" : r < 0 ? "text-danger" : "text-ink";
};

function Missing({ why }: { why?: string }) {
  return (
    <span className="relative text-ink-soft" title={why}>
      {NA}
      {why && <span className="sr-only"> ({why})</span>}
    </span>
  );
}

type Column = { id: string; label: string; cell: (r: ListedRow) => React.ReactNode };
const multiple = (v: number | null, why?: string) => (v != null ? `${v.toFixed(1)}x` : <Missing why={why} />);

/** The three figures between market cap and the Nifty comparison, by what the page's companies are (industry-page.ts tableLayout). */
function columnsFor(layout: TableLayout, growthYear: string | null): Column[] {
  const pe: Column = { id: "pe", label: "P/E", cell: (r) => multiple(r.pe, r.why.pe) };
  const growth: Column = {
    id: "growth",
    label: `Revenue growth, ${growthYear ?? "latest year"}`,
    cell: (r) => (r.revGrowth != null ? signedPct(r.revGrowth) : <Missing why={r.why.revGrowth} />),
  };
  if (layout === "lender")
    return [
      pe,
      { id: "roa", label: "Return on assets", cell: (r) => (r.roa != null ? pct(r.roa, 2) : <Missing why={r.why.roa} />) },
      { id: "gnpa", label: "Gross NPA", cell: (r) => (r.gnpa != null ? pct(r.gnpa, 2) : <Missing why={r.why.gnpa} />) },
    ];
  if (layout === "financial") return [pe, { id: "pb", label: "P/B", cell: (r) => multiple(r.pb, r.why.pb) }, growth];
  return [pe, { id: "roce", label: "ROCE", cell: (r) => (r.roce != null ? pct(r.roce) : <Missing why={r.why.roce} />) }, growth];
}

/**
 * Companies as ruled rows, two across from tablet width: the name with its watchlist heart, listed
 * or not, the role in this sector, the steps it sits in (each opening the map there) and, on its own
 * line, its company page. A tap anywhere on a row opens the stock pop-up with this sector's record of the company.
 */
function CompanyList({ companies, sectorSlug, zoneHref, showExposure }: { companies: SectorCompany[]; sectorSlug: string; zoneHref: (zoneId: string, companyKey?: string) => string; showExposure: boolean }) {
  return (
    <div className="mt-3 grid gap-x-10 border-b border-line sm:grid-cols-2">
      {companies.map(({ key, ticker: cardTicker, supplier: company, roles, zones }) => {
        const ticker = company.listed && company.f?.ticker ? cardTicker : null;
        return (
          <OpenStockCard key={key} ticker={cardTicker} sector={sectorSlug} supplierKey={key} listed={company.listed} className="flex flex-col gap-1 border-t border-line py-3.5 hover:bg-panel/60">
            <div className="flex items-start justify-between gap-3">
              <h4 className="text-base font-semibold text-ink">
                <NameWithHeart name={company.name} ticker={ticker} />
              </h4>
              <span className={"mt-0.5 flex-none rounded-sm border px-1.5 text-[13px] " + (company.listed ? "border-line text-ink-soft" : "border-amber/50 text-amber-ink")}>{company.listed ? "Listed" : "Unlisted"}</span>
            </div>
            {roles.map((role) => (
              <p key={role} className="text-[15px] leading-normal text-ink-soft">
                {role}
              </p>
            ))}
            <p className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-[13px] pointer-coarse:gap-y-3">
              {zones.map((z) => (
                <Link key={z.zoneId} href={zoneHref(z.zoneId, z.companyKey)} className="tap-y text-ink-soft underline decoration-1 underline-offset-4 hover:text-accent">
                  {z.zoneLabel}
                  {z.exposureType && showExposure && (
                    <>
                      {" · "}
                      {EXPOSURE_TYPE_LABEL[z.exposureType]}
                      {z.exposureStrength ? ` (${EXPOSURE_STRENGTH_LABEL[z.exposureStrength]})` : ""}
                    </>
                  )}
                </Link>
              ))}
            </p>
            {/* Always on a line of its own under the steps, however many steps a company sits in. */}
            {ticker && (
              <p className="text-[13px] pointer-coarse:pt-2">
                <Link href={`/company/${companySlug(ticker)}`} className="tap-y font-semibold text-ink underline decoration-1 underline-offset-4 hover:text-accent">
                  Company page
                </Link>
              </p>
            )}
          </OpenStockCard>
        );
      })}
    </div>
  );
}

/**
 * A card's company name with its watchlist heart. The heart is kept on the line of the name's last
 * word, so a long name that wraps never leaves it alone on a line of its own (a phone's heart is a
 * 40px tap target, which used to drop under names that just filled the line).
 */
function NameWithHeart({ name, ticker }: { name: string; ticker: string | null }) {
  if (!ticker) return <>{name}</>;
  const cut = name.lastIndexOf(" ");
  return (
    <>
      {cut > 0 ? name.slice(0, cut + 1) : ""}
      <span className="whitespace-nowrap">
        {name.slice(cut + 1)}
        <WatchlistButton ticker={ticker} name={name} />
      </span>
    </>
  );
}
