// The landing hero's hand-picked links: three maps to look at and three questions to start from.
// hero.test.ts holds each to a live industry, scenario or page.

export type HeroMapSlug = "datacenter" | "defenceproc" | "railways";

/** The pictures are hero-map-<slug>-<theme>.jpg in src/components/landing/ (scripts/capture-hero-maps.mjs retakes them). */
export const HERO_MAPS: { slug: HeroMapSlug; label: string; line: string }[] = [
  { slug: "datacenter", label: "Data centers", line: "Servers, cooling, backup power, switchgear, cabling, fibre and operators." },
  { slug: "defenceproc", label: "Defence", line: "Missiles, warships, drones, radars, engines, alloys and more." },
  { slug: "railways", label: "Railways", line: "Coaches, traction, signalling, braking, bogies, track and financing." },
];

export const HERO_QUESTIONS: { text: string; href: string }[] = [
  { text: "Who gets paid for AI data centers?", href: "/sector/datacenter" },
  { text: "Who is exposed if China curbs rare earths?", href: "/sector/rareearth/explore?scenario=china-curbs-return" },
  { text: "Which companies supply several industries?", href: "/connections" },
];
