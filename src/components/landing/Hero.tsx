import Link from "next/link";
import { HeroSearch } from "@/components/HeroSearch";
import { HIDE_WHEN_HINTED_IN } from "@/lib/auth-hint";
import type { SectorWithSlug } from "@/lib/sector-content";
import { ThemeWindow, type ThemeRow } from "./ThemeWindow";
import type { ThemeTab } from "@/components/research/ThemeCards";

type Props = {
  /** The industry the quick-access buttons open (and listed first in the theme window). */
  featured: Pick<SectorWithSlug, "slug" | "name" | "zones"> | undefined;
  /** Rows for the theme window on the right (buildHeroThemeRows). */
  themeRows: Record<ThemeTab, ThemeRow[]>;
};

const QUICK = "items-center justify-center whitespace-nowrap rounded-lg border px-4 py-2.5 text-sm font-semibold";

export function Hero({ featured, themeRows }: Props) {
  const slug = featured?.slug ?? "datacenter";
  return (
    <div className="mx-auto grid max-w-page grid-cols-1 items-center gap-6 px-5 py-5 sm:gap-8 sm:py-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-10 lg:py-10">
      <div className="min-w-0">
        {/* Phones, first visit (not signed in): the three steps above the headline; pick an industry
            from the market tiles just below. The headline itself is the same at every width. */}
        <ol aria-label="How to start" className={"mb-4 grid grid-cols-3 gap-1.5 text-[11px] md:hidden " + HIDE_WHEN_HINTED_IN}>
          <li className="border-t-[3px] border-accent pt-1 font-semibold text-ink">1 · Pick an industry</li>
          <li className="border-t-[3px] border-line pt-1 text-ink-soft">2 · See suppliers</li>
          <li className="border-t-[3px] border-line pt-1 text-ink-soft">3 · Track</li>
        </ol>
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs font-semibold text-ink-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Supply-chain research for Indian equities
        </span>
        <h1 className="mt-3 font-display text-4xl font-bold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
          All your thematic research on India, in one place.
        </h1>
        {/* Not on phones: there the headline stands alone, above the search. */}
        <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-soft max-md:hidden">
          Industries mapped in 3D, policies by beneficiary, and every big IPO&rsquo;s prospectus in ten slides — with each listed
          company&rsquo;s financials, strengths and risks one click away.
        </p>
        <div className="mt-5">
          <HeroSearch />
        </div>
        {/* Quick access to each way into the research, all outlined alike (the 3D maps open on the map
            switcher). On phones the 3D maps button spans the row and the other four sit 2x2 below; one
            row from 640px up. */}
        <div className="max-md:hidden">
        <nav aria-label="Quick access" className="mt-4 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
          <Link href={`/sector/${slug}/explore?maps=1`} className={`${QUICK} col-span-2 inline-flex border-btn text-ink hover:bg-accent/10`}>
            3D maps
          </Link>
          <Link href={`/sector/${slug}?view=heatmap&pick=1`} className={`${QUICK} inline-flex border-btn text-ink hover:bg-accent/10`}>
            Stock heatmaps
          </Link>
          <Link href={`/sector/${slug}?view=pools&pick=1`} className={`${QUICK} inline-flex border-btn text-ink hover:bg-accent/10`}>
            Industry pools
          </Link>
          <Link href="/docs" className={`${QUICK} inline-flex border-btn text-ink hover:bg-accent/10`}>
            Deep dives
          </Link>
          <Link href="/docs?view=reports" className={`${QUICK} inline-flex border-btn text-ink hover:bg-accent/10`}>
            Reports
          </Link>
        </nav>
        </div>
      </div>
      <div className="min-w-0 max-md:hidden">
        <ThemeWindow rows={themeRows} />
      </div>
    </div>
  );
}
