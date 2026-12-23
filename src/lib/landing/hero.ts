// The landing hero's hand-picked links: three maps to look at and the questions to start from, three a day.
// Also which thesis is featured today. hero.test.ts holds each link to a live industry, scenario or page.
import { istDayUtc } from "../ist";
import type { SectorWithSlug } from "../sector-content";

export type HeroMapSlug = "datacenter" | "defenceproc" | "railways";

/** The pictures are hero-map-<slug>-<theme>.jpg in src/components/landing/ (scripts/capture-hero-maps.mjs retakes them). */
export const HERO_MAPS: { slug: HeroMapSlug; label: string; line: string }[] = [
  { slug: "datacenter", label: "Data centers", line: "Servers, cooling, backup power, switchgear, cabling, fibre and operators." },
  { slug: "defenceproc", label: "Defence", line: "Missiles, warships, drones, radars, engines, alloys and more." },
  { slug: "railways", label: "Railways", line: "Coaches, traction, signalling, braking, bogies, track and financing." },
];

type HeroQuestion = { text: string; href: string };
const whatIf = (text: string, slug: string, scenario: string): HeroQuestion => ({ text, href: `/sector/${slug}/explore?scenario=${scenario}` });
/**
 * The questions under the search box, one from each list a day. No industry is in both of the first two, so a
 * day never asks about the same one twice.
 */
export const HERO_QUESTION_LISTS: HeroQuestion[][] = [
  [
    { text: "Who gets paid for AI data centers?", href: "/sector/datacenter" },
    { text: "Who gets paid when India builds warships?", href: "/sector/naval" },
    { text: "Who gets paid when you buy an electric car?", href: "/sector/ev4w" },
    { text: "Who gets paid for solar panels made in India?", href: "/sector/solarmodules" },
    { text: "Who gets paid when you order dinner online?", href: "/sector/consumerinternet" },
    { text: "Who gets paid when a chip plant comes up?", href: "/sector/semiconductors" },
    { text: "Who gets paid when you book a hotel?", href: "/sector/hotels" },
    { text: "Who gets paid for India's medicines?", href: "/sector/pharma" },
    { text: "Who gets paid when a plane is serviced?", href: "/sector/aerospace" },
    { text: "Who gets paid for 5G?", href: "/sector/telecom5g" },
    { text: "Who gets paid when you buy a motorbike?", href: "/sector/autos" },
  ],
  [
    whatIf("Who is exposed if China curbs rare earths?", "rareearth", "china-curbs-return"),
    whatIf("Who gains if Vande Bharat orders scale up?", "railways", "vande-bharat-scale"),
    whatIf("Who gains if defence exports surge?", "defenceproc", "export-surge"),
    whatIf("Who gains if power grid orders speed up?", "transmission", "tbcb-award-surge"),
    whatIf("Who gains if phone exports keep surging?", "ecms", "phone-export-boom"),
    whatIf("Who gains if the IPO boom continues?", "capmarkets", "ipo-supercycle"),
    whatIf("Who gains if global firms lease more offices?", "realestate", "gcc-office-boom"),
    whatIf("Who gains if grid batteries take off?", "pliacc", "pliacc-bess-boom"),
    whatIf("Who gains if steel demand outruns supply?", "metals", "steel-demand-outruns-capacity"),
  ],
  [
    { text: "Which companies supply several industries?", href: "/connections" },
    { text: "What are FIIs and DIIs buying?", href: "/updates?view=flows" },
    { text: "What do the newest IPO companies do?", href: "/ipos" },
    { text: "What are companies telling the exchanges?", href: "/updates?view=filings" },
  ],
];

/** Counts up by one at each midnight in India. */
const dayNumber = (now: number) => istDayUtc(now) / 86_400_000;

/** Today's three questions. */
export const heroQuestions = (now = Date.now()): HeroQuestion[] => HERO_QUESTION_LISTS.map((l) => l[dayNumber(now) % l.length]);

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/**
 * Today's featured thesis: every live industry and policy that has one gets its day before any comes back
 * (a new industry reshuffles the order, so one may come back early after a release).
 * The step spreads them out, as neighbours in the list are often alike.
 */
export function featuredThesis<T extends Pick<SectorWithSlug, "category" | "muted" | "thesisSummary" | "whyNow">>(sectors: T[], now = Date.now()): T | undefined {
  const pool = sectors.filter((s) => s.category !== "index" && !s.muted && s.thesisSummary?.length && s.whyNow?.length);
  if (!pool.length) return undefined;
  let step = Math.max(1, Math.round(pool.length * 0.38));
  while (gcd(step, pool.length) > 1) step++;
  return pool[(dayNumber(now) * step) % pool.length];
}
