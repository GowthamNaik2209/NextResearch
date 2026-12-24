import Image from "next/image";
import Link from "next/link";
import desktopDark from "./daily-sample-desktop-dark.jpg";
import desktopLight from "./daily-sample-desktop-light.jpg";
import phoneDark from "./daily-sample-phone-dark.jpg";
import phoneLight from "./daily-sample-phone-light.jpg";

// The home page's pointer to the Daily, kept short at every width: the headline, Read today's
// edition and a picture of a sample edition — the desktop page on tablets and up, the top half of
// the phone page beside the text on phones. Fixed pictures in each theme, not today's figures.
const THEMED = { dark: "block [[data-theme=light]_&]:hidden", light: "hidden [[data-theme=light]_&]:block" };

export function DailyCard() {
  return (
    <section data-section="sand" aria-labelledby="daily-card-h" className="mx-auto max-w-page px-5 pb-12 md:pb-16">
      <div className="grid grid-cols-[minmax(0,1fr)_120px] items-center gap-4 overflow-hidden rounded-2xl border border-line bg-panel p-4 min-[400px]:grid-cols-[minmax(0,1fr)_136px] md:grid-cols-[minmax(0,1fr)_340px] md:gap-8 md:p-6 lg:grid-cols-[minmax(0,1fr)_460px]">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-soft">NextResearch Daily</p>
          <h2 id="daily-card-h" className="mt-1 font-display text-lg font-bold leading-tight tracking-tight text-ink md:text-2xl">
            Be on top of the markets every day
          </h2>
          <p className="mt-2 hidden max-w-md text-sm leading-relaxed text-ink-soft md:block">
            Out at midnight: the market, flows, results and what&rsquo;s ahead for covered companies.
          </p>
          <Link
            href="/daily"
            className="tap-target mt-3 inline-flex items-center justify-center rounded-full border border-btn px-3 py-1.5 text-xs font-semibold text-ink hover:bg-accent/10 md:mt-4 md:px-4 md:py-2 md:text-sm"
          >
            Read today&rsquo;s edition
          </Link>
        </div>
        {/* The sample opens today's edition too; the text link above is the one for keyboards and readers. */}
        <Link
          href="/daily"
          tabIndex={-1}
          aria-hidden
          className="relative block overflow-hidden rounded-lg border border-line bg-bg shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] transition hover:border-accent"
        >
          <span className="md:hidden">
            <Image src={phoneDark} alt="" sizes="136px" className={"w-full " + THEMED.dark} />
            <Image src={phoneLight} alt="" sizes="136px" className={"w-full " + THEMED.light} />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-bg to-transparent" />
          </span>
          <span className="hidden md:block">
            <Image src={desktopDark} alt="" sizes="(min-width: 1024px) 460px, 340px" className={"w-full " + THEMED.dark} />
            <Image src={desktopLight} alt="" sizes="(min-width: 1024px) 460px, 340px" className={"w-full " + THEMED.light} />
          </span>
        </Link>
      </div>
    </section>
  );
}
