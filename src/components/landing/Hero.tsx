import Link from "next/link";
import { HeroSearch } from "@/components/HeroSearch";
import { SignedOutOnly } from "@/components/SignedOutOnly";
import { SignupLink } from "@/components/SignupLink";
import { HIDE_WHEN_HINTED_IN } from "@/lib/auth-hint";
import type { SessionUser } from "@/lib/auth-session";
import { heroQuestions } from "@/lib/landing/hero";
import type { Hue } from "@/lib/section-colour";
import { SITE_HEADLINE } from "@/lib/site";
import { HeroMaps } from "./HeroMaps";

type Props = {
  /** The industry the buttons and "Jump to" links open. */
  slug: string;
  /** Staging's skip-login test user, always signed in there. */
  staging?: SessionUser | null;
};

// The three example questions, a colour each.
const QUESTION_HUES: Hue[] = ["sky", "lavender", "brand"];

const CTA = "inline-flex items-center justify-center rounded-lg border border-btn px-5 py-3 text-base font-semibold";

export function Hero({ slug, staging = null }: Props) {
  const jump = [
    { label: "3D maps", href: `/sector/${slug}/explore?maps=1` },
    { label: "Stock heatmaps", href: `/sector/${slug}?view=heatmap&pick=1` },
    { label: "Industry pools", href: `/sector/${slug}?view=pools&pick=1` },
    { label: "Deep dives", href: "/docs" },
    { label: "Reports", href: "/docs?view=reports" },
  ];
  return (
    <div className="mx-auto grid max-w-page grid-cols-1 items-center gap-8 px-5 py-5 sm:py-8 lg:grid-cols-2 lg:gap-10 lg:py-10 xl:gap-12">
      <div className="min-w-0">
        {/* Phones, first visit (not signed in): the three steps above the headline; pick an industry
            from the market tiles just below. The headline itself is the same at every width. */}
        <ol aria-label="How to start" className={"mb-4 grid grid-cols-3 gap-1.5 text-[11px] md:hidden " + HIDE_WHEN_HINTED_IN}>
          <li className="border-t-[3px] border-accent pt-1 font-semibold text-ink">1 · Pick an industry</li>
          <li className="border-t-[3px] border-line pt-1 text-ink-soft">2 · See suppliers</li>
          <li className="border-t-[3px] border-line pt-1 text-ink-soft">3 · Track</li>
        </ol>
        {/* Two lines at every width: on phones the size follows the screen, so "when India builds?" fits a 320px one. */}
        <h1 className="max-w-xl font-display text-[clamp(1.9rem,9.6vw,2.375rem)] font-bold leading-[1.05] tracking-tight text-balance text-ink sm:text-5xl xl:text-[4rem]">{SITE_HEADLINE}</h1>
        <p className="mt-3 text-base leading-normal text-ink-soft md:hidden">See the listed companies that earn at each step, industry by industry.</p>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft max-md:hidden">
          Pick an industry or policy and see the listed companies that earn at each step. Shortlist them, then track them as a basket.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3 max-md:hidden">
          <Link href={`/sector/${slug}/explore?maps=1`} className={`${CTA} bg-accent text-bg hover:opacity-90`}>
            Explore an industry
          </Link>
          <Link href="/#how" className={`${CTA} text-ink hover:bg-accent/10`}>
            See how it works
          </Link>
        </div>
        <SignedOutOnly staging={staging} className="mt-3 text-sm text-ink-soft max-md:hidden">
          Free to explore, no sign-up needed.
        </SignedOutOnly>
        <div className="mt-4 md:mt-6">
          <HeroSearch />
        </div>
        {/* Phones: one row that scrolls sideways, to the edge of the screen. */}
        <nav aria-label="Example questions" className="scrollbar-none -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
          {heroQuestions().map((q, i) => (
            <Link key={q.href} href={q.href} data-hue={QUESTION_HUES[i % QUESTION_HUES.length]} className="inline-flex min-h-11 flex-none items-center rounded-full border border-btn bg-accent/10 px-3.5 text-sm font-medium text-ink hover:bg-accent/20 md:min-h-9">
              {q.text}
            </Link>
          ))}
        </nav>
        <nav aria-label="Jump to" className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 text-sm max-md:hidden lg:max-xl:gap-x-3 lg:max-xl:text-[13px]">
          <span aria-hidden className="text-ink-soft">
            Jump to
          </span>
          {jump.map((j) => (
            <Link key={j.label} href={j.href} className="tap-y font-semibold text-ink underline decoration-accent underline-offset-4 hover:text-accent">
              {j.label}
            </Link>
          ))}
        </nav>
        <SignedOutOnly staging={staging} className="mt-3 text-[13px] leading-normal text-ink-soft md:hidden">
          Free to explore, no sign-up needed.
          <br />
          <SignupLink from="landing_hero" className="tap-y font-semibold text-accent underline underline-offset-2">
            Sign up free
          </SignupLink>{" "}
          for the 8 am weekday email.
        </SignedOutOnly>
      </div>
      <div className="min-w-0 max-md:hidden">
        <HeroMaps />
      </div>
    </div>
  );
}
