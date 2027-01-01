import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BackLink } from "@/components/BackLink";
import { OpenReportButton, ReportCover } from "@/components/research/OpenReport";
import { DECK_PARTS } from "@/components/research/deck-outline";
import { getSector, listSectorSlugs } from "@/lib/sector-content";
import { getResearchForSector } from "@/lib/sector-content/docs";
import { buildDeck } from "@/lib/sector-content/reports";
import { NOT_FOUND_METADATA, SITE_URL, metaDescription, midSentence, shareMeta } from "@/lib/site";
import { ensureFinancials } from "@/lib/financials/load";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/JsonLd";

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
  const deck = buildDeck(slug);
  const title = `${deck?.report.title ?? sector.name}: research report`;
  return {
    title,
    description: metaDescription(`Curated research on ${midSentence(sector.name)} in India: a 10-slide report plus the primary sources behind it. ${sector.tagline}.`),
    alternates: { canonical: `/docs/${slug}` },
    ...shareMeta({ title: `${sector.name}: research report`, line: "A 10-slide report, with its sources.", path: `/docs/${slug}`, type: "article", image: null }),
  };
}

export default async function SectorDocsPage({ params }: { params: Promise<{ slug: string }> }) {
  await ensureFinancials();
  const { slug } = await params;
  const sector = getSector(slug);
  if (!sector) notFound();
  const deck = buildDeck(slug);
  // An index without a deck (the Nifty 50) has no report page; its reading list is on its overview.
  if (!deck && sector.category === "index") notFound();
  // The deck's own reading list first, then any hub links it does not already include.
  const seen = new Set(deck?.report.reading.map((l) => l.url));
  const links = [...(deck?.report.reading ?? []), ...getResearchForSector(slug).filter((l) => !seen.has(l.url))];
  const isPolicy = sector.category === "policy";

  return (
    <>
      <SiteHeader />
      {/* The page-wide container keeps the left edge in line with the header. From lg up the report's cover
          and contents sit beside the reading column and stay in view; below that they follow the title. */}
      <main
        className={
          "mx-auto grid w-full max-w-page flex-1 grid-cols-[minmax(0,1fr)] content-start gap-10 px-5 pt-6 pb-14 sm:py-14 " +
          (deck ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] lg:gap-x-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] xl:gap-x-20" : "[&>*]:max-w-3xl")
        }
      >
        <div className="flex flex-col gap-3">
          <BackLink scope="docs" href="/docs" label="All reports" className="tap-target self-start text-sm text-ink-soft underline-offset-4 hover:text-accent hover:underline" />
          <p className="eyebrow mt-2">{sector.name}</p>
          <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight text-ink sm:text-5xl">{deck?.report.title ?? sector.name}</h1>
          <p className="text-lg leading-relaxed text-ink-soft">{deck ? deck.report.subtitle : `Curated research and reporting on ${midSentence(sector.name)}.`}</p>
        </div>

        {deck && (
          <aside aria-label="The report" className="min-w-0 max-w-xl lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:max-w-none">
            <div className="flex flex-col gap-5 lg:sticky lg:top-24">
              <ReportCover slug={deck.slug} kind={isPolicy ? "policy" : "industry"} title={deck.report.title} subtitle={deck.report.subtitle} asOf={deck.report.asOf} stance={deck.report.stance.label} />
              <p className="text-base leading-relaxed text-ink-soft">{deck.report.stance.line}</p>
              {/* The slide list is for the wide layout; on a phone the cover already says "10 slides". */}
              <div className="hidden lg:block">
                <h2 className="border-b border-ink pb-2 text-[13px] font-semibold text-ink-soft">In the report</h2>
                <ol className="grid grid-cols-2 gap-x-6 text-[15px] text-ink">
                  {DECK_PARTS.map((part, n) => (
                    <li key={part} className="flex items-baseline gap-2.5 border-b border-line py-2">
                      <span className="num w-5 flex-none text-[13px] text-ink-soft">{String(n + 1).padStart(2, "0")}</span>
                      <span className="min-w-0 leading-snug first-letter:uppercase">{part}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <OpenReportButton slug={deck.slug} className="btn btn-solid self-start whitespace-nowrap">
                Read curated report
              </OpenReportButton>
            </div>
          </aside>
        )}

        {/* The report in brief, as text: the slides open in a viewer, so without this the page's HTML
            held only the title and links, with nothing for search engines or AI assistants to read. */}
        {deck && (
          <section aria-labelledby="brief-h" className="flex min-w-0 flex-col gap-6">
            <h2 id="brief-h" className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              The report in brief
            </h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-ink border-b border-b-line py-5 sm:grid-cols-4">
              {deck.report.keyStats.map((k) => (
                <div key={k.label} className="flex min-w-0 flex-col gap-1">
                  <dt className="order-2 text-sm leading-snug text-ink">{k.label}</dt>
                  <dd className="num order-1 text-2xl leading-tight font-semibold text-ink [overflow-wrap:anywhere]">{k.value}</dd>
                  {k.sub && <dd className="order-3 text-[13px] leading-snug text-ink-soft">{k.sub}</dd>}
                </div>
              ))}
            </dl>
            <ol className="flex list-decimal flex-col gap-3 pl-5 text-base leading-relaxed text-ink marker:font-semibold">
              {deck.report.thesis.map((t) => (
                <li key={t.title}>
                  <h3 className="inline font-semibold">{t.title}.</h3> <span className="text-ink-soft">{t.body}</span>
                </li>
              ))}
            </ol>
            <details className="group border-y border-line">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-base font-semibold text-ink hover:text-accent [&::-webkit-details-marker]:hidden">
                Drivers, risks and outlook
                <span aria-hidden className="text-xl leading-none font-semibold text-accent transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="flex flex-col gap-6 pt-2 pb-5 text-[15px] leading-relaxed">
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">Growth drivers</h3>
                  <ul className="mt-2 flex flex-col gap-3">
                    {deck.report.drivers.map((d) => (
                      <li key={d.title}>
                        <span className="font-semibold text-ink">{d.title}</span> <span className="num text-sm font-semibold text-accent">{d.metric}</span>
                        <span className="block text-ink-soft">{d.body}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">Risks</h3>
                  <ul className="mt-2 flex flex-col gap-3">
                    {deck.report.risks.map((r) => (
                      <li key={r.risk}>
                        <span className="font-semibold text-ink">{r.risk}</span>
                        <span className="block text-ink-soft">Mitigant: {r.mitigant}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-ink">Outlook</h3>
                  <dl className="mt-2 grid gap-x-3 gap-y-1 sm:grid-cols-[4rem_minmax(0,1fr)]">
                    <dt className="font-semibold text-pos">Bull</dt>
                    <dd className="text-ink-soft max-sm:mb-2">{deck.report.outlook.bull}</dd>
                    <dt className="font-semibold text-ink">Base</dt>
                    <dd className="text-ink-soft max-sm:mb-2">{deck.report.outlook.base}</dd>
                    <dt className="font-semibold text-danger">Bear</dt>
                    <dd className="text-ink-soft">{deck.report.outlook.bear}</dd>
                  </dl>
                </div>
              </div>
            </details>
          </section>
        )}

        <section aria-labelledby="reading-h" className="min-w-0">
          <h2 id="reading-h" className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Further reading
          </h2>
          {links.length === 0 ? (
            <p className="mt-4 border-t border-ink pt-4 text-[15px] text-ink-soft">No curated links for this theme yet.</p>
          ) : (
            <ul className="mt-4 border-t border-ink">
              {links.map((link) => (
                <li key={link.url} className="border-b border-line">
                  <a href={link.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col gap-0.5 py-3">
                    <span className="text-base font-semibold text-ink underline-offset-4 group-hover:text-accent group-hover:underline">{link.title}</span>
                    <span className="text-sm text-ink-soft">{link.source} &#8599;</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
        <JsonLd
          graph={[
            breadcrumbLd([
              ["Analysis", "/docs"],
              [`${sector.name}: research report`, `/docs/${slug}`],
            ]),
            deck
              ? {
                  "@type": "Report",
                  headline: deck.report.title,
                  alternativeHeadline: deck.report.subtitle,
                  abstract: deck.report.thesis.map((t) => `${t.title}. ${t.body}`).join(" "),
                  url: `${SITE_URL}/docs/${slug}`,
                  about: { "@type": "Thing", name: sector.name, url: `${SITE_URL}/sector/${slug}` },
                  inLanguage: "en-IN",
                  author: { "@id": `${SITE_URL}/#org` },
                  publisher: { "@id": `${SITE_URL}/#org` },
                  isPartOf: { "@id": `${SITE_URL}/#website` },
                  citation: links.map((l) => ({ "@type": "CreativeWork", name: l.title, url: l.url, publisher: { "@type": "Organization", name: l.source } })),
                }
              : webPageLd({ path: `/docs/${slug}`, name: `${sector.name}: further reading` }),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
