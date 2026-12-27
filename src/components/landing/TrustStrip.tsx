import Link from "next/link";
import { fyLabel, latestFy } from "@/lib/fiscal-years";

// Three plain statements under the hero: where the numbers come from, what the site is not, and how
// often it is updated. Each is a fact of how the site works (the fiscal years are read from the company
// table's columns; the times are the price and Daily schedules), with one link to the page that says more.
export function TrustStrip({ daily }: { daily: boolean }) {
  const items = [
    {
      title: "Numbers you can trace",
      body: `Annual results from ${fyLabel(0)} to ${latestFy()} and five years of daily closing prices, all from public filings and market data.`,
      href: "/about#numbers",
      link: "How the numbers are made",
    },
    {
      title: "Research, not tips",
      body: "NextResearch makes no buy or sell calls. It shows who earns at each step, so you can do your own work.",
      href: "/about#disclaimer",
      link: "Read the disclaimer",
    },
    daily
      ? {
          title: "Updated every day",
          body: "Closing prices are read from 4:15 pm India time, and the Daily is out at midnight. Every figure carries its date.",
          href: "/daily",
          link: "Read today’s Daily",
        }
      : {
          title: "Updated every day",
          body: "Closing prices are read from 4:15 pm India time. The figures below carry the date of their close.",
          href: "/#market",
          link: "See the market by industry",
        },
  ];
  // Phones: the three headings alone, side by side, each a link to the page that says more; the sentences
  // under them show from tablet width up.
  return (
    <section aria-label="How NextResearch works" className="border-b border-line">
      <div className="mx-auto grid max-w-page grid-cols-3 gap-x-3 px-5 py-5 md:gap-x-12 md:py-8">
        {items.map((i) => (
          <div key={i.title} className="flex flex-col items-start gap-1.5 max-md:border-l max-md:border-line max-md:pl-3 max-md:first:border-l-0 max-md:first:pl-0">
            <h2 className="font-display text-[0.9375rem] leading-snug font-semibold text-ink md:text-[1.375rem] md:leading-tight">
              <Link href={i.href} className="tap-y max-md:underline max-md:decoration-line max-md:underline-offset-4 hover:text-accent">
                {i.title}
              </Link>
            </h2>
            <p className="text-ink-soft text-wrap max-md:hidden">{i.body}</p>
            <Link href={i.href} className="tap-y mt-auto font-semibold text-ink underline underline-offset-4 hover:text-accent max-md:hidden">
              {i.link}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
