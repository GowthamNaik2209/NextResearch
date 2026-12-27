import { stagingSessionUser } from "@/lib/staging-user";
import { MobileMenu } from "./MobileMenu";
import { HeaderSearch } from "./HeaderSearch";
import { ShortcutLink } from "./KeyboardShortcuts";
import { SectionTabs } from "./NavPill";
import { HeaderAccount } from "./AccountSlot";
import { dailyEnabled } from "@/lib/daily/enabled";

// No request-time reads here (cookies, headers): the header is on every page, and one such read would
// make every page render per request instead of being served as a cached page. The signed-in parts (watchlist count, Sign up, account menu) are
// filled in the browser by HeaderAccount.
export function SiteHeader() {
  // The Daily's switch is server config (an env var, not a request-time read), passed to the client nav.
  const daily = dailyEnabled();
  // data-hue: the header keeps the brand colour on every page.
  return (
    <header data-hue="brand" className="sticky top-0 z-40 border-b border-line bg-bg">
      {/* md+: wordmark | centred section tabs | actions. The equal 1fr side columns keep the tabs on
          the page's centre line whatever the width of the account chip. */}
      <div className="mx-auto flex max-w-page items-center justify-between gap-2 px-4 py-2 max-[374px]:px-3 sm:gap-4 sm:px-5 sm:py-2.5 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-3 lg:gap-6 lg:py-3.5">
        <ShortcutLink href="/" shortcut="H" label="Home" className="flex min-h-10 items-center justify-self-start">
          {/* The wordmark: the name in the heading face, then a small gold square on its baseline. */}
          <span className="flex items-baseline gap-1.5 font-display text-[19px] font-semibold leading-none tracking-tight text-ink sm:text-[20px] xl:text-2xl">
            NextResearch
            <span aria-hidden="true" className="h-[7px] w-[7px] flex-none bg-gold" />
          </span>
        </ShortcutLink>
        {/* Analysis holds the industries (Deep dive), reports and charts; it replaced Themes. */}
        <SectionTabs daily={daily} />
        {/* Phones: search + ☰ (the sections without a tab) + Sign up + account; the watchlist is a bottom
            tab there (PhoneTabBar), so HeaderAccount hides its link below md. The light/dark switch is
            in the account menu at every width. */}
        <div className="flex items-center gap-1.5 justify-self-end max-[374px]:gap-1 sm:gap-2 md:gap-3 xl:gap-[18px]">
          <HeaderSearch />
          <MobileMenu daily={daily} />
          <HeaderAccount staging={stagingSessionUser()} />
        </div>
      </div>
    </header>
  );
}
