"use client";

import { usePathname } from "next/navigation";
import { ShortcutLink } from "./KeyboardShortcuts";
import { NavMore } from "./NavMore";

// The main sections, centred in the header (md and up) as text tabs (the last ones under "More" below 1220px); MobileMenu lists the
// same ones on phones. `match` lists the path prefixes that light a section up: Analysis also owns
// the sector pages and IPOs (reached from its IPOs tab). "What you can do here", a section of the home page, is in the
// account menu (UserMenu), signed in or not.
// `late`: the first to go under "More" where the whole row doesn't fit. `phone: false`: not listed on
// phones, where the page doesn't work yet.
export type Section = { href: string; shortcut: string; label: string; match: string[]; late?: boolean; phone?: false };
export const SECTIONS: Section[] = [
  { href: "/docs", shortcut: "A", label: "Analysis", match: ["/docs", "/sector", "/ipos"] },
  { href: "/baskets", shortcut: "B", label: "Baskets", match: ["/baskets"] },
  { href: "/pro-tables", shortcut: "T", label: "Pro tables", match: ["/pro-tables"] },
  { href: "/signals", shortcut: "S", label: "Strategy tester", match: ["/signals"], phone: false },
  { href: "/connections", shortcut: "C", label: "Connections", match: ["/connections"], late: true },
  { href: "/updates", shortcut: "U", label: "Updates", match: ["/updates"], late: true },
  { href: "/daily", shortcut: "D", label: "Daily", match: ["/daily"], late: true },
];

/** The sections to show: the Daily's only while it is on (DAILY_ENABLED, read by the server and passed down as `daily`). */
export function sectionsFor(daily: boolean) {
  return daily ? SECTIONS : SECTIONS.filter((s) => s.href !== "/daily");
}

/**
 * Phones (below md) get a bottom tab bar (PhoneTabBar) for the main places; the ☰ menu there keeps
 * only the sections that aren't tabs, so nothing is listed twice. Analysis has the same name
 * there as in the header (same page, same `match`).
 */
export type PhoneTab = { href: string; label: string; icon: "home" | "industries" | "baskets" | "watchlist" | "daily"; match: string[] };
export const PHONE_TABS: PhoneTab[] = [
  { href: "/", label: "Home", icon: "home", match: [] },
  { href: "/docs", label: "Analysis", icon: "industries", match: ["/docs", "/sector", "/ipos"] },
  { href: "/baskets", label: "Baskets", icon: "baskets", match: ["/baskets", "/signals"] },
  { href: "/watchlist", label: "Watchlist", icon: "watchlist", match: ["/watchlist"] },
  { href: "/daily", label: "Daily", icon: "daily", match: ["/daily"] },
];
export function phoneTabsFor(daily: boolean) {
  return daily ? PHONE_TABS : PHONE_TABS.filter((t) => t.href !== "/daily");
}
export const phoneTabActive = (t: PhoneTab, pathname: string) => (t.href === "/" ? pathname === "/" : isSectionActive(t.match, pathname));

/** The ☰ menu below 768px: the sections without a tab. MobileMenu hides a `phone: false` one under 640px, where its page doesn't work. */
export function phoneMenuFor(daily: boolean) {
  const tabbed = new Set(PHONE_TABS.map((t) => t.href).concat("/docs"));
  return sectionsFor(daily).filter((s) => !tabbed.has(s.href));
}

export function isSectionActive(match: string[], pathname: string) {
  return match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}

export function SectionTabs({ daily }: { daily: boolean }) {
  const pathname = usePathname();
  const sections = sectionsFor(daily);
  return (
    <nav aria-label="Sections" className="hidden items-center gap-2.5 md:flex min-[820px]:gap-3.5 lg:gap-5 xl:gap-[26px]">
      {sections.map((s) => (
        // Text tabs: the open section carries the gold underline (the `tab` style reads aria-current).
        // Smaller type and gaps below lg so the tabs, wordmark and actions fit in 768px.
        <ShortcutLink
          key={s.href}
          href={s.href}
          // The tester is built per visit: loading it ahead on every page would cost a server call each time.
          prefetch={s.href === "/signals" ? false : undefined}
          shortcut={s.shortcut}
          label={s.label}
          aria-current={isSectionActive(s.match, pathname) ? "page" : undefined}
          className={"tab text-sm text-ink hover:text-accent lg:text-[15px]" + (s.late ? " max-[1219px]:hidden" : "")}
        />
      ))}
      <NavMore items={sections.filter((s) => s.late)} className="min-[1220px]:hidden" />
    </nav>
  );
}
