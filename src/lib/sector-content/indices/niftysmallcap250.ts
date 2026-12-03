// Nifty Smallcap 250 - index content: its constituents grouped by NSE industry. Placeholder header copy for now;
// the zones, suppliers and views come from the shared builder (./broad/define.ts) and the generated
// constituent file for this index (./broad/niftysmallcap250.generated.ts).
import { defineBroadIndex } from "./broad/define";
import { CONSTITUENTS } from "./broad/niftysmallcap250.generated";

export function defineNiftySmallcap250(h: { co: (symbol: string) => unknown; ASOF: string }) {
  return defineBroadIndex(h, {
    slug: "niftysmallcap250", icon: "250", name: "Nifty Smallcap 250", headerTitle: "NIFTY SMALLCAP 250",
    tagline: "NSE's index of 250 smaller listed companies, grouped by industry",
    headerSub: ({ stocks, industries }) => `Nifty Smallcap 250: ${stocks} companies across ${industries} industries`,
    whyNow: ["Placeholder: why this index matters now."],
    thesisSummary: ["Placeholder: what the index is a bet on."],
    featuredSignals: ["RBI policy rate and system liquidity", "FPI flows and the rupee vs the US dollar"],
    constituents: CONSTITUENTS,
  });
}
