// Nifty Smallcap 250 - index content: its constituents grouped by NSE industry, with header copy here and
// the zones, suppliers and views from the shared builder (./broad/define.ts) and the generated constituent
// file for this index (./broad/niftysmallcap250.generated.ts).
import { defineBroadIndex } from "./broad/define";
import { CONSTITUENTS } from "./broad/niftysmallcap250.generated";

export function defineNiftySmallcap250(h: { co: (symbol: string) => unknown; ASOF: string }) {
  return defineBroadIndex(h, {
    slug: "niftysmallcap250", icon: "250", name: "Nifty Smallcap 250", headerTitle: "NIFTY SMALLCAP 250",
    tagline: "India's smaller listed companies - the tier below the mid caps - grouped by industry",
    headerSub: ({ stocks, industries }) =>
      `NSE's small-cap index: ${stocks} smaller companies across ${industries} industries - more industrial firms, chemical makers and specialist lenders than the large-cap indices, and wider swings`,
    whyNow: [
      "Small caps are the most domestic part of the market: local demand, capex and credit.",
      "Retail investors and small-cap fund SIPs are big buyers here, so money flows matter.",
      "Earnings are less steady and trading thinner, so falls can be sharp and fast.",
    ],
    thesisSummary: [
      "A bet on smaller businesses growing into mid caps - some will, many won't.",
      "Returns come in bursts: long rallies and deep corrections, rarely a smooth ride.",
      "Valuation vs large caps matters more here: a high premium leaves little room for misses.",
    ],
    featuredSignals: [
      "Monthly SIP and small-cap fund flows (AMFI data)",
      "SEBI and exchange steps on small-cap froth, F&O trading and margins",
      "Small-cap valuations vs the Nifty 50",
      "RBI policy rate and system liquidity",
      "Retail participation: new demat accounts and cash-market volumes",
      "Quarterly earnings growth and misses",
    ],
    constituents: CONSTITUENTS,
  });
}
