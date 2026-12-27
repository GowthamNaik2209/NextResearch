import type { CSSProperties } from "react";
import Link from "next/link";
import { HeroSearch } from "@/components/HeroSearch";
import { SITE_HEADLINE } from "@/lib/site";
import { HeroMaps } from "./HeroMaps";
import { OPENING_RISE } from "./Opening";

/** The order the parts rise in as the opening screen settles (Opening.tsx). */
const rise = (delay: string) => ({ "--op-d": delay }) as CSSProperties;

/**
 * The top of the home page, on the deep green band: the question, what the site does in one line, the
 * way in, the search box (names, or a question for NextResearch Intel Beta) and a look at a 3D map. `slug` is the industry "Explore an industry" opens.
 */
export function Hero({ slug }: { slug: string }) {
  return (
    <section className="on-deep">
      <div className="mx-auto grid max-w-page grid-cols-1 items-center gap-x-14 gap-y-10 px-5 pt-9 pb-11 sm:pt-12 sm:pb-14 lg:grid-cols-2 lg:py-14">
        <div className="flex min-w-0 flex-col gap-5">
          {/* The small line above the headline (owner, 27 Dec 2026); it rises in after the typed opening. */}
          <p style={rise(".1s")} className={`${OPENING_RISE} -mb-2 text-[15px] font-semibold tracking-wide text-accent`}>A research-first way to study Indian stocks</p>
          {/* Two lines at every width: on phones the size follows the screen, so the longer line fits a 320px one. */}
          <h1 className="font-display text-[clamp(1.9rem,9.6vw,2.375rem)] leading-[1.04] font-semibold tracking-tight text-balance text-ink sm:text-5xl lg:text-[clamp(2.75rem,4.6vw,4.15rem)] lg:leading-[1.02]">
            {SITE_HEADLINE}
          </h1>
          <p style={rise(".15s")} className={`${OPENING_RISE} max-w-xl text-lg leading-normal text-ink-soft sm:text-[1.1875rem]`}>
            Pick an industry or policy and see the listed companies that earn at each step. Shortlist them, then track them as a basket.
          </p>
          <div style={rise(".25s")} className={`${OPENING_RISE} flex flex-wrap items-center gap-x-5 gap-y-3`}>
            <Link href={`/sector/${slug}/explore?maps=1`} className="inline-flex min-h-12 items-center rounded-sm bg-gold px-[22px] font-semibold text-black transition-colors hover:bg-gold/85">
              Explore an industry
            </Link>
            <Link href="/#how" className="tap-y font-medium text-ink underline underline-offset-4 hover:text-accent">
              See how it works
            </Link>
          </div>
          {/* The box brings its own label above and its line about NextResearch Intel Beta below. */}
          <div style={rise(".35s")} className={`${OPENING_RISE} mt-1.5`}>
            <HeroSearch onDeep />
          </div>
        </div>
        <div style={rise(".25s")} className={`${OPENING_RISE} min-w-0`}>
          <HeroMaps />
        </div>
      </div>
    </section>
  );
}
