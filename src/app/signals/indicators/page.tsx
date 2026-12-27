import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { GROUPS, GROUP_QUESTION, METRICS } from "@/lib/signals/metrics";
import { GUIDE, GUIDE_INTRO } from "@/lib/signals/guide";
import { SignalsPhoneNote } from "@/components/signals/SignalsGate";
import { SITE_URL, jsonLd, shareMeta } from "@/lib/site";

// The indicators guide (docs/SIGNALS.md section 4): every indicator the signal backtest offers, grouped
// by the question it answers, with what it measures, how it is worked out here, how people commonly
// use it, its usual trap and an example rule. Each one has an anchor (#rsi14) that the rule builder's
// and readings' "i" notes link to. Part of Signals, so phones get the tablet-or-computer note; the
// text is still in the page's HTML (hidden by CSS on a phone) so search engines and AI assistants can
// read and cite it.
const PATH = "/signals/indicators";
const TITLE = "Technical indicators guide: RSI, MACD, moving averages, Bollinger Bands and more";

export const metadata = {
  title: TITLE,
  description: `What ${METRICS.length} technical indicators measure (RSI, MACD, SMA and EMA, ADX, Supertrend, Ichimoku, Bollinger Bands, ATR, volume and more), how each is worked out on daily NSE prices, how traders use it and where it misleads.`,
  alternates: { canonical: PATH },
  ...shareMeta({ title: "Technical indicators guide", line: "What each indicator measures, and where it misleads.", path: PATH, type: "article" }),
};

const NOTE_WHAT = "read the indicators guide";

export default function IndicatorsGuidePage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full min-w-0 max-w-4xl flex-1 flex-col gap-5 px-4 pt-5 pb-14 sm:px-5">
        <nav aria-label="Back" className="-my-1 flex flex-wrap items-center gap-x-5 text-sm text-ink-soft">
          <Link href="/signals" className="inline-flex min-h-8 items-center underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
            &larr; Strategy tester
          </Link>
        </nav>
        <header className="flex flex-col gap-1.5">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Indicators guide</h1>
          <p className="text-base leading-relaxed text-ink-soft md:hidden">What each indicator measures, how traders use it and where it misleads.</p>
          <p className="max-w-3xl text-base leading-relaxed text-ink-soft max-md:hidden">{GUIDE_INTRO}</p>
        </header>
        <SignalsPhoneNote what={NOTE_WHAT} className="sm:hidden" />
        <div className="hidden flex-col gap-6 sm:flex">
          <nav aria-label="Jump to" className="scrollbar-none sticky top-14 z-10 flex gap-5 overflow-x-auto border-b border-line bg-bg">
            {GROUPS.map((g) => (
              <a key={g} href={`#group-${g.toLowerCase()}`} title={GROUP_QUESTION[g]} className="tab flex-none">
                {g}
              </a>
            ))}
          </nav>
          {GROUPS.map((g) => (
            <section key={g} id={`group-${g.toLowerCase()}`} className="flex scroll-mt-36 flex-col">
              <h2 className="border-b border-ink pb-2 font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {GROUP_QUESTION[g]} <span className="font-sans text-sm font-normal tracking-normal text-ink-soft">· {g}</span>
              </h2>
              {METRICS.filter((m) => m.group === g).map((m) => {
                const e = GUIDE[m.id];
                return (
                  <article key={m.id} id={m.id} className="scroll-mt-36 border-b border-line py-4 target:bg-panel target:px-3">
                    <h3 className="num text-base font-semibold text-ink">{m.label}</h3>
                    {e ? (
                      <dl className="mt-2 grid gap-x-4 gap-y-1.5 text-sm leading-relaxed sm:grid-cols-[9rem_minmax(0,1fr)]">
                        <dt className="text-[13px] font-semibold text-ink-soft sm:pt-px">What it is</dt>
                        <dd className="text-ink">{e.what}</dd>
                        <dt className="text-[13px] font-semibold text-ink-soft sm:pt-px">How it&rsquo;s worked out</dt>
                        <dd className="num text-ink">{e.how}</dd>
                        <dt className="text-[13px] font-semibold text-ink-soft sm:pt-px">How it&rsquo;s used</dt>
                        <dd className="text-ink">{e.use}</dd>
                        <dt className="text-[13px] font-semibold text-ink-soft sm:pt-px">Watch out</dt>
                        <dd className="text-ink">{e.trap}</dd>
                        <dt className="text-[13px] font-semibold text-ink-soft sm:pt-px">Example rule</dt>
                        <dd className="num font-medium text-ink">{e.example}</dd>
                      </dl>
                    ) : (
                      <p className="mt-1 text-sm text-ink-soft">{m.note}</p>
                    )}
                  </article>
                );
              })}
            </section>
          ))}
          <p className="text-[13px] leading-relaxed text-ink-soft">Common practice described, not advice. Rules describe what prices did; they are not buy or sell calls.</p>
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "TechArticle",
                  headline: TITLE,
                  description: GUIDE_INTRO,
                  url: `${SITE_URL}${PATH}`,
                  inLanguage: "en-IN",
                  publisher: { "@id": `${SITE_URL}/#org` },
                  isPartOf: { "@id": `${SITE_URL}/#website` },
                },
                {
                  "@type": "DefinedTermSet",
                  name: "Technical indicators",
                  url: `${SITE_URL}${PATH}`,
                  hasDefinedTerm: METRICS.map((m) => ({
                    "@type": "DefinedTerm",
                    name: m.label,
                    description: GUIDE[m.id]?.what ?? m.note,
                    url: `${SITE_URL}${PATH}#${m.id}`,
                  })),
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
