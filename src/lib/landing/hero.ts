// The landing hero's hand-picked maps: three to look at, each with the line that finishes the headline's
// question. hero.test.ts holds each to a live industry or policy with its pictures.

export type HeroMapSlug = "datacenter" | "defenceproc" | "railways";

/**
 * The pictures are hero-map-<slug>-<theme>.jpg in src/components/landing/ (scripts/capture-hero-maps.mjs
 * retakes them). Tablets and up only: phones don't show the hero's maps (the defence map's -phone pictures
 * are for "What you can do here").
 * Under the picture `lead` and `line` read as one sentence, after the headline's question.
 */
export const HERO_MAPS: { slug: HeroMapSlug; label: string; lead: string; line: string }[] = [
  { slug: "datacenter", label: "Data centres", lead: "When it builds data centres:", line: "servers, cooling, backup power, switchgear, cabling, fibre and operators." },
  { slug: "defenceproc", label: "Defence", lead: "When it buys defence equipment:", line: "missiles, warships, drones, radars, engines, alloys and more." },
  { slug: "railways", label: "Railways", lead: "When it builds railways:", line: "coaches, traction, signalling, braking, bogies, track and financing." },
];
