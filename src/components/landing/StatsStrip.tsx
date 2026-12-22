import { SignedOutOnly } from "@/components/SignedOutOnly";
import { SignupLink } from "@/components/SignupLink";
import type { SessionUser } from "@/lib/auth-session";
import type { getPlatformStats } from "@/lib/sector-content/stats";

/** The line under the hero: what is covered, computed from the sector content (never hand-typed - see
 *  getPlatformStats), and the 8 am email as the reason to sign up. `staging`: staging's test user. */
export function StatsStrip({ stats, staging = null }: { stats: ReturnType<typeof getPlatformStats>; staging?: SessionUser | null }) {
  return (
    <div className="border-t border-line bg-panel">
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-3.5 text-[15px]">
        <p className="text-ink-soft">
          <strong className="text-ink">{stats.listed}</strong> listed companies across <strong className="text-ink">{stats.sectors}</strong> industries and policies
        </p>
        <SignedOutOnly staging={staging} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-ink">
          Get the market brief by email at 8 am on weekdays.
          <SignupLink from="landing_strip" className="rounded-lg border border-btn px-4 py-2 text-sm font-semibold text-ink hover:bg-accent/10">
            Sign up free
          </SignupLink>
        </SignedOutOnly>
      </div>
    </div>
  );
}
