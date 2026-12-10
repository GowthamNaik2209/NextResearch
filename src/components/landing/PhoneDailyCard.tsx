import Link from "next/link";

// Phones only (the Daily is a tab there, and wider screens have the What's new section): one card
// pointing at today's edition, so the short phone home still says the Daily exists.
export function PhoneDailyCard() {
  return (
    <section aria-labelledby="phone-daily-h" className="mx-auto max-w-page px-5 pb-16 md:hidden">
      <div className="rounded-2xl border border-line bg-panel p-5">
        <p className="text-xs font-semibold text-ink-soft">NextResearch Daily</p>
        <h2 id="phone-daily-h" className="mt-1 font-display text-xl font-bold leading-tight tracking-tight text-ink">
          Yesterday in Indian markets, in one edition
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">Out at midnight: the market, flows, results and what&rsquo;s ahead for covered companies.</p>
        <Link
          href="/daily"
          className="tap-target mt-4 inline-flex items-center justify-center rounded-full border border-btn px-4 py-2 text-sm font-semibold text-ink hover:bg-accent/10"
        >
          Read today&rsquo;s edition
        </Link>
      </div>
    </section>
  );
}
