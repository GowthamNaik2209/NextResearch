// Each part of the site has its own colour (globals.css "Section colours"): on that section's pages the
// buttons, links, page title and card tints take it. Colours that carry data never follow it: gains and
// losses, FII and DII, and the chart line and bars (--chart) stay the same on every page.
export type Hue = "gold" | "lavender" | "sky" | "pink" | "sand" | "mint" | "brand";

// Mint (How it works, on the home page) and gold's neighbours green and red are never a section with
// returns on it: a mint or coral page would read as a gain or a loss.
const SECTION_HUES: { hue: Hue; match: string[] }[] = [
  { hue: "gold", match: ["/docs", "/sector", "/ipos", "/companies", "/company"] },
  { hue: "lavender", match: ["/baskets", "/signals"] },
  { hue: "sky", match: ["/connections"] },
  { hue: "pink", match: ["/updates"] },
  { hue: "sand", match: ["/daily"] },
];

/** The colour of the section a path belongs to; null for pages outside them (home, watchlist, blog, login), which keep the brand colour. */
export function sectionHue(path: string): Hue | null {
  const p = path.split(/[?#]/)[0];
  return SECTION_HUES.find((s) => s.match.some((m) => p === m || p.startsWith(`${m}/`)))?.hue ?? null;
}

/** The colour of a link in the header, the ☰ menu or the phone tab bar. */
export const navHue = (href: string): Hue => sectionHue(href) ?? "brand";
