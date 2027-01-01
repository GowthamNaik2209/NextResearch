import Link from "next/link";
import { CONTACT_EMAIL, INSTAGRAM_URL } from "@/lib/site";
import { stagingSessionUser } from "@/lib/staging-user";
import { dailyEnabled } from "@/lib/daily/enabled";
import { FooterLoginLink } from "./AccountSlot";

// A footer link: white and underlined on the green band, gold on hover, with a finger-sized row on touch screens.
const LINK = "inline-flex items-center py-[5px] text-ink underline decoration-1 underline-offset-4 hover:text-accent pointer-coarse:min-h-10";
const HEAD = "pb-1 font-semibold text-ink";

/** Site-wide footer on the deep green band: who we are and how to write to us, the trust pages, the
 * site's sections, and the "information only, not advice" disclaimer. No request-time reads (like the
 * header), so the pages around it can be cached; "Log in" is settled in the browser. */
export function SiteFooter() {
  // The Daily's switch is server config (an env var, not a request-time read).
  const daily = dailyEnabled();
  return (
    <footer className="on-deep">
      <div className="mx-auto flex max-w-page flex-col gap-8 px-5 pb-10 pt-12">
        <div className="flex flex-wrap gap-x-[72px] gap-y-8">
          <div className="flex flex-[1_1_300px] flex-col gap-2 max-lg:basis-full">
            <span className="font-display text-[26px] font-semibold leading-tight tracking-tight text-ink">NextResearch</span>
            <p className="max-w-[360px] text-ink-soft">Supply-chain research for India&rsquo;s public markets.</p>
            <p className="text-ink-soft">
              Write to{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className={LINK + " [overflow-wrap:anywhere]"}>
                {CONTACT_EMAIL}
              </a>
            </p>
            <p>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={LINK + " gap-2"}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                Instagram
              </a>
            </p>
          </div>
          <nav aria-label="Trust" className="flex flex-col items-start gap-1">
            <span className={HEAD}>Trust</span>
            <Link href="/about" className={LINK}>About</Link>
            <Link href="/about#numbers" className={LINK}>How the numbers are made</Link>
            <Link href="/about#sources" className={LINK}>Sources</Link>
            <Link href="/about#corrections" className={LINK}>Corrections</Link>
            <Link href="/privacy" className={LINK}>Privacy policy</Link>
            <Link href="/terms" className={LINK}>Terms of use</Link>
          </nav>
          <nav aria-label="Site" className="flex flex-col items-start gap-1">
            <span className={HEAD}>Site</span>
            {/* Two columns, read down each: the sections first, then the rest. */}
            <div className="grid grid-flow-col grid-cols-2 grid-rows-6 sm:grid-rows-7 justify-items-start gap-x-10 gap-y-1">
              <Link href="/docs" className={LINK}>Analysis</Link>
              <Link href="/industry-pools" className={LINK}>Industry pools</Link>
              <Link href="/pro-tables" className={LINK}>Pro tables</Link>
              <Link href="/signals" prefetch={false} className={LINK + " max-sm:hidden"}>Strategy tester</Link>
              <Link href="/baskets" className={LINK}>Baskets</Link>
              <Link href="/connections" className={LINK}>Connections</Link>
              <Link href="/updates" className={LINK}>Updates</Link>
              {daily && <Link href="/daily" className={LINK}>Daily</Link>}
              <Link href="/blog" className={LINK}>Blog</Link>
              <Link href="/companies" className={LINK}>Companies A-Z</Link>
              <Link href="/watchlist" className={LINK}>Watchlist</Link>
              <Link href="/pricing" className={LINK}>Pricing</Link>
              {/* Signed in, the Watchlist and Baskets links above are the account's pages; "Log in" was a dead end. */}
              <FooterLoginLink staging={stagingSessionUser()} className={LINK} />
            </div>
          </nav>
        </div>
        <p className="max-w-[900px] border-t border-line pt-5 text-sm leading-relaxed text-ink-soft">
          NextResearch provides information for educational and research purposes only. It is not registered with SEBI as a research analyst or
          investment adviser. Nothing on this site is investment advice, a recommendation or an offer to buy or sell any security. Data is compiled
          from public sources and may be incomplete or out of date. Investments in securities are subject to market risk; do your own research or
          consult a registered investment adviser before making decisions.
        </p>
      </div>
    </footer>
  );
}
