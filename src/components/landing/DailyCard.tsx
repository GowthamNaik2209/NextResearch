import Image from "next/image";
import Link from "next/link";
import sampleDark from "./daily-sample-dark.jpg";
import sampleLight from "./daily-sample-light.jpg";

// The home page's pointer to the Daily, at every width: what it is, Read today's edition, and a
// sample edition (the top of one: masthead, market tiles, "In 30 seconds") so a visitor sees what
// they'd get before tapping. The sample is a fixed picture in each theme, not today's figures.
export function DailyCard() {
  return (
    <section aria-labelledby="daily-card-h" className="mx-auto max-w-page px-5 pb-16">
      <div className="grid grid-cols-1 items-center gap-5 overflow-hidden rounded-2xl border border-line bg-panel p-5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10 md:p-8">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-soft">NextResearch Daily</p>
          <h2 id="daily-card-h" className="mt-1 font-display text-xl font-bold leading-tight tracking-tight text-ink md:text-3xl">
            Yesterday in Indian markets, in one edition
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft md:text-base">
            Out at midnight: the market, flows, results and what&rsquo;s ahead for covered companies.
          </p>
          <Link
            href="/daily"
            className="tap-target mt-4 inline-flex items-center justify-center rounded-full border border-btn px-4 py-2 text-sm font-semibold text-ink hover:bg-accent/10"
          >
            Read today&rsquo;s edition
          </Link>
        </div>
        {/* The whole sample at phone size, framed like a phone screen; it opens today's edition too. */}
        <Link
          href="/daily"
          tabIndex={-1}
          aria-hidden
          className="mx-auto block w-[220px] overflow-hidden rounded-2xl border-4 border-line bg-bg shadow-[0_18px_40px_-20px_rgba(0,0,0,0.6)] transition hover:border-accent md:w-[240px]"
        >
          <Image src={sampleDark} alt="" sizes="240px" className="w-full [[data-theme=light]_&]:hidden" />
          <Image src={sampleLight} alt="" sizes="240px" className="hidden w-full [[data-theme=light]_&]:block" />
        </Link>
      </div>
    </section>
  );
}
