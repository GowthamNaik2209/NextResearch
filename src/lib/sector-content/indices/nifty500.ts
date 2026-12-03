// Nifty 500 - index content: its constituents grouped by NSE industry, with header copy here and the
// zones, suppliers and views from the shared builder (./broad/define.ts) and the generated constituent
// file for this index (./broad/nifty500.generated.ts).
import { defineBroadIndex } from "./broad/define";
import { CONSTITUENTS } from "./broad/nifty500.generated";

export function defineNifty500(h: { co: (symbol: string) => unknown; ASOF: string }) {
  return defineBroadIndex(h, {
    slug: "nifty500", icon: "500", name: "Nifty 500", headerTitle: "NIFTY 500",
    tagline: "The broad Indian market in one index - large, mid and small companies, grouped by industry",
    headerSub: ({ stocks, industries }) =>
      `NSE's broad market index: ${stocks} large, mid and small companies across ${industries} industries - large caps carry most of the weight, mid and small caps fill in the rest of the economy`,
    whyNow: [
      "It covers most of the listed market's value: the fairest single read on Indian shares.",
      "Flexi-cap and other diversified equity funds often measure themselves against it.",
      "Its mid and small caps add industries the Nifty 50 lacks: chemicals, realty, textiles, media.",
    ],
    thesisSummary: [
      "A bet on the whole listed economy - credit, capex and consumption - not just its leaders.",
      "Large caps set the direction; mid and small caps add faster growth and bigger swings.",
      "Weights follow free-float value, so lenders and the largest firms drive most of the return.",
    ],
    featuredSignals: [
      "RBI policy rate, liquidity and bank credit growth",
      "FPI flows, domestic mutual fund flows and the rupee vs the US dollar",
      "Brent crude and India's import bill",
      "Government capex and core-sector output",
      "Quarterly earnings growth across large, mid and small caps",
    ],
    constituents: CONSTITUENTS,
  });
}
