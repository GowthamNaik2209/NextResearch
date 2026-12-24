import { stagingSessionUser } from "@/lib/staging-user";
import { MobileMenu } from "./MobileMenu";
import { HeaderSearch } from "./HeaderSearch";
import { ThemeToggle } from "./ThemeToggle";
import { ShortcutLink } from "./KeyboardShortcuts";
import { NavPill } from "./NavPill";
import { NrMark } from "./NrMark";
import { HeaderAccount } from "./AccountSlot";
import { dailyEnabled } from "@/lib/daily/enabled";

// No request-time reads here (cookies, headers): the header is on every page, and one such read would
// make every page render per request instead of being served as a cached page. The signed-in parts (watchlist count, Sign up, account menu) are
// filled in the browser by HeaderAccount.
export function SiteHeader() {
  // The Daily's switch is server config (an env var, not a request-time read), passed to the client nav.
  const daily = dailyEnabled();
  // data-hue: the logo, Sign up and the round buttons keep the brand colour on every page; each nav link has its own.
  return (
    <header data-hue="brand" className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur">
      {/* md+: logo | centred section links | actions. The equal 1fr side columns keep them on
          the page's centre line whatever the width of the account chip. */}
      <div className="mx-auto flex max-w-page items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-5 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-2 lg:gap-4">
        <ShortcutLink href="/" shortcut="H" label="Home" className="tap-target flex items-center gap-2 justify-self-start">
          <NrMark />
          <span className="font-display text-base font-bold tracking-tight text-ink">NextResearch</span>
        </ShortcutLink>
        {/* Analysis holds the industries (Deep dive), reports and charts; it replaced Themes. */}
        <NavPill daily={daily} />
        {/* Tighter spacing on phones so menu + watchlist + account (with the name chip on the
            landing page) still fit beside the logo at 375px; at md the tighter gaps keep logo + links +
            Sign up inside 768px. */}
        {/* Phones: search + ☰ (the sections without a tab) + account; the watchlist heart is a bottom
            tab there (PhoneTabBar), so HeaderAccount hides it below md. */}
        <div className="flex items-center gap-2 justify-self-end sm:gap-3 md:gap-2 lg:gap-3">
          {/* Search: before ☰ on phones; from lg beside the light/dark toggle (not at md, see HeaderSearch). */}
          <HeaderSearch />
          <MobileMenu daily={daily} />
          {/* Not on phones (logo + menu + heart + Sign up + account already fill 375px) nor at
              md, where the five text links take the room; the account menu still has it there. */}
          <span className="hidden sm:contents md:hidden lg:contents">
            <ThemeToggle variant="icon" />
          </span>
          <HeaderAccount staging={stagingSessionUser()} />
        </div>
      </div>
    </header>
  );
}
