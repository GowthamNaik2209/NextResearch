// Nifty 500 - index content: its constituents grouped by NSE industry. Placeholder header copy for now;
// the zones, suppliers and views come from the shared builder (./broad/define.ts) and the generated
// constituent file for this index (./broad/nifty500.generated.ts).
import { defineBroadIndex } from "./broad/define";
import { CONSTITUENTS } from "./broad/nifty500.generated";

export function defineNifty500(h: { co: (symbol: string) => unknown; ASOF: string }) {
  return defineBroadIndex(h, {
    slug: "nifty500", icon: "500", name: "Nifty 500", headerTitle: "NIFTY 500",
    tagline: "NSE's broad index of the 500 largest listed companies, grouped by industry",
    headerSub: ({ stocks, industries }) => `Nifty 500: ${stocks} companies across ${industries} industries`,
    whyNow: ["Placeholder: why this index matters now."],
    thesisSummary: ["Placeholder: what the index is a bet on."],
    featuredSignals: ["RBI policy rate and system liquidity", "FPI flows and the rupee vs the US dollar"],
    constituents: CONSTITUENTS,
  });
}
