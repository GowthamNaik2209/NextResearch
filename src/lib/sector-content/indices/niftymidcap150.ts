// Nifty Midcap 150 - index content: its constituents grouped by NSE industry, with header copy here and
// the zones, suppliers and views from the shared builder (./broad/define.ts) and the generated constituent
// file for this index (./broad/niftymidcap150.generated.ts).
import { defineBroadIndex } from "./broad/define";
import { CONSTITUENTS } from "./broad/niftymidcap150.generated";

export function defineNiftyMidcap150(h: { co: (symbol: string) => unknown; ASOF: string }) {
  return defineBroadIndex(h, {
    slug: "niftymidcap150", icon: "150", name: "Nifty Midcap 150", headerTitle: "NIFTY MIDCAP 150",
    tagline: "India's mid-sized listed companies - the tier just below the large caps - grouped by industry",
    headerSub: ({ stocks, industries }) =>
      `NSE's mid-cap index: ${stocks} mid-sized companies across ${industries} industries - many are niche leaders or the next tier behind a large-cap leader`,
    whyNow: [
      "Mid caps lean towards domestic demand: lenders, consumer brands, real estate and capex.",
      "Monthly SIPs into mid-cap funds make domestic savers a steady buyer of these stocks.",
      "They often trade at a premium to large caps, which leaves less room for earnings misses.",
    ],
    thesisSummary: [
      "A bet on India's next tier of companies: past the small-cap stage, below the largest ones.",
      "Earnings swing more than large caps' do, and so do share prices - in both directions.",
      "Trading is thinner than in large caps, so fund inflows and outflows move prices faster.",
    ],
    featuredSignals: [
      "Monthly SIP and mid-cap fund flows (AMFI data)",
      "RBI policy rate and system liquidity",
      "Mid-cap valuations vs the Nifty 50",
      "Quarterly earnings growth vs large caps",
      "Domestic demand: bank credit, GST collections and auto sales",
      "FPI flows and the rupee vs the US dollar",
    ],
    constituents: CONSTITUENTS,
  });
}
