"use client";

import { usePathname } from "next/navigation";
import { ShortcutLink } from "./KeyboardShortcuts";

// The main sections, centred in the header (md and up) as text tabs; MobileMenu lists the
// same ones on phones. `match` lists the path prefixes that light a section up: Analysis also owns
// the sector pages and IPOs (reached from its IPOs tab). How it works, a section of the home page, is in the
// account menu (UserMenu), signed in or not.
export const SECTIONS: { href: string; shortcut: string; label: string; match: string[] }[] = [
  { href: "/docs", shortcut: "A", label: "Analysis", match: ["/docs", "/sector", "/ipos"] },
  { href: "/baskets", shortcut: "B", label: "Baskets", match: ["/baskets"] },
  { href: "/connections", shortcut: "C", label: "Connections", match: ["/connections"] },
  { href: "/updates", shortcut: "U", label: "Updates", match: ["/updates"] },
  { href: "/daily", shortcut: "D", label: "Daily", match: ["/daily"] },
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

/** The ☰ menu on phones: the sections without a tab (Connections, Updates). */
export function phoneMenuFor(daily: boolean) {
  const tabbed = new Set(PHONE_TABS.map((t) => t.href).concat("/docs"));
  return sectionsFor(daily).filter((s) => !tabbed.has(s.href));
}

export function isSectionActive(match: string[], pathname: string) {
  return match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}

export function SectionTabs({ daily }: { daily: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Sections" className="hidden items-center gap-3.5 md:flex lg:gap-5 xl:gap-[26px]">
      {sectionsFor(daily).map((s) => (
        // Text tabs: the open section carries the gold underline (the `tab` style reads aria-current).
        // Smaller type and gaps below lg so the tabs, wordmark and actions fit in 768px.
        <ShortcutLink
          key={s.href}
          href={s.href}
          shortcut={s.shortcut}
          label={s.label}
          aria-current={isSectionActive(s.match, pathname) ? "page" : undefined}
          className="tab text-sm text-ink hover:text-accent lg:text-[15px]"
        />
      ))}
    </nav>
  );
}
