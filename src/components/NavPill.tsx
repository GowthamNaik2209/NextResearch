"use client";

import { usePathname } from "next/navigation";
import { navHue } from "@/lib/section-colour";
import { ShortcutLink } from "./KeyboardShortcuts";

// The main sections, centred in the header (md and up), each link in its section's colour; MobileMenu lists the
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
 * only the sections that aren't tabs, so nothing is listed twice. Themes is the phone name of
 * Analysis (same page, same `match`).
 */
export type PhoneTab = { href: string; label: string; icon: "home" | "industries" | "baskets" | "watchlist" | "daily"; match: string[] };
export const PHONE_TABS: PhoneTab[] = [
  { href: "/", label: "Home", icon: "home", match: [] },
  { href: "/docs", label: "Themes", icon: "industries", match: ["/docs", "/sector", "/ipos"] },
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

export function NavPill({ daily }: { daily: boolean }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Sections" className="hidden items-center gap-1 md:flex lg:gap-1.5">
      {sectionsFor(daily).map((s) => {
        const active = isSectionActive(s.match, pathname);
        // nowrap, and tighter side padding below lg so the links, logo and actions fit in 768px. Touch tablets get
        // 40px-tall links; a mouse keeps the compact look.
        return (
          <ShortcutLink
            key={s.href}
            href={s.href}
            shortcut={s.shortcut}
            label={s.label}
            data-hue={navHue(s.href)}
            aria-current={active ? "page" : undefined}
            className={`tap-y whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition-colors lg:px-3.5 lg:text-sm pointer-coarse:py-2.5 ${
              active ? "bg-accent text-bg" : "bg-accent/10 text-accent ring-1 ring-accent ring-inset hover:bg-accent/20"
            }`}
          />
        );
      })}
    </nav>
  );
}
