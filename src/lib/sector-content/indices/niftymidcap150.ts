// Nifty Midcap 150 - index content: its constituents grouped by NSE industry. Placeholder header copy for now;
// the zones, suppliers and views come from the shared builder (./broad/define.ts) and the generated
// constituent file for this index (./broad/niftymidcap150.generated.ts).
import { defineBroadIndex } from "./broad/define";
import { CONSTITUENTS } from "./broad/niftymidcap150.generated";

export function defineNiftyMidcap150(h: { co: (symbol: string) => unknown; ASOF: string }) {
  return defineBroadIndex(h, {
    slug: "niftymidcap150", icon: "150", name: "Nifty Midcap 150", headerTitle: "NIFTY MIDCAP 150",
    tagline: "NSE's index of 150 mid-sized listed companies, grouped by industry",
    headerSub: ({ stocks, industries }) => `Nifty Midcap 150: ${stocks} companies across ${industries} industries`,
    whyNow: ["Placeholder: why this index matters now."],
    thesisSummary: ["Placeholder: what the index is a bet on."],
    featuredSignals: ["RBI policy rate and system liquidity", "FPI flows and the rupee vs the US dollar"],
    constituents: CONSTITUENTS,
  });
}
