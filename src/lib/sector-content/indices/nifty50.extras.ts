// Nifty 50: its tweaks to the shared what-if scenarios and the curated reading list.
// The scenarios themselves live in ./broad/scenarios.ts (shared by every index page) and the
// company notes in ./broad/stock-notes.ts. The zone ids and stock keys below are what the
// scenario resolver keeps for the Nifty 50; a test checks them against the sector (./nifty50.ts).
import type { IndexTweaks } from "./broad/scenarios";
import type { ResearchLink } from "../docs";

/** The Nifty 50's 15 NSE industry zones, in display order. */
export const NIFTY50_ZONE_IDS: string[] = [
  "fin", "it", "oilgas", "auto", "fmcg", "telecom", "construction", "health", "metals", "power",
  "durables", "consvc", "constmat", "capgoods", "services",
];

/** The supplier keys of its 50 stocks. */
export const NIFTY50_KEYS: string[] = [
  "hdfcbank", "icicibank", "sbin", "bajfinance", "kotakbank", "axisbank", "bajajfinsv", "jiofin",
  "sbilife", "hdfclife", "shriramfin", "bse", "tcs", "infy", "hcltech", "techm", "reliance",
  "ongc", "coalindia", "maruti", "mm", "bajajauto", "eichermot", "tmpv", "itc", "hindunilvr",
  "nestleind", "tataconsum", "bhartiartl", "lt", "sunpharma", "cipla", "maxhealth", "apollohosp",
  "drreddy", "jswsteel", "tatasteel", "adanient", "hindalco", "ntpc", "powergrid", "titan",
  "asianpaint", "eternal", "trent", "ultracemco", "grasim", "bel", "adaniports", "indigo",
];

/**
 * Where the Nifty 50's own wording names its companies (JLR, ONGC, L&T, Adani Ports, its one
 * airline) or the index itself: the shared library says the same without them.
 */
export const NIFTY50_TWEAKS: IndexTweaks = {
  story: {
    "rupee-slide":
      "A sharp fall in the rupee raises the cost of imported oil, gold, electronics and dollar loans, and forces the RBI to defend it by tightening liquidity. Exporters earning in dollars gain: IT services, drugmakers and JLR. Importers and dollar borrowers, above all the airline, lose.",
    "us-tariffs-india":
      "High US tariffs on Indian goods hit labour-heavy exports first (textiles, gems, shrimp), most of which sit outside the Nifty. For the index the hit comes through a weaker rupee, foreign selling and doubts about export-led manufacturing. Services exports are not tariffed, but sentiment towards US-facing businesses sours.",
    "crude-spike":
      "India imports most of its oil, so a sharp rise in crude widens the trade deficit, weakens the rupee and lifts inflation, which delays rate cuts. Airlines, paint makers and carmakers face higher costs. ONGC earns more per barrel unless the government taxes the windfall, and IT and pharma exporters gain from a weaker rupee.",
    "crude-slump":
      "A collapse in crude is one of the best things that can happen to India's economy: the import bill shrinks, inflation falls, the rupee steadies and the government can raise fuel taxes. Airlines and paint makers widen margins, while ONGC's realisations drop.",
    "border-conflict":
      "A short military conflict raises demand for defence electronics and air defence, while airspace closures and travel cancellations hit the airline. Markets have usually treated such clashes as short-lived; the bigger risks are a long war or oil and rupee spillovers.",
    "middle-east-war":
      "A Gulf war threatens oil supply through the Strait of Hormuz, shipping routes and the remittances and projects India depends on. Crude spikes, the rupee weakens and airlines reroute around closed airspace. L&T's Gulf projects and Adani Ports' Haifa port are directly exposed; oil producers and defence makers gain.",
  },
  impacts: {
    "rupee-slide": { services: { why: "Dollar costs at the airline" } },
    "rupee-rebound": { services: { why: "Dollar costs fall at the airline" } },
    "us-tech-slowdown": { auto: { why: "JLR and export volumes exposed to US demand" } },
    "global-tariff-war": { auto: { why: "Exports and JLR exposed" } },
  },
};

export const NIFTY50_DOCS: ResearchLink[] = [
  { title: "Nifty 50 index: constituents, returns and data", source: "NSE Indices", url: "https://www.niftyindices.com/indices/equity/broad-based-indices/nifty--50" },
  { title: "Nifty 50 factsheet (sector weights, top constituents)", source: "NSE Indices", url: "https://www.niftyindices.com/Factsheet/ind_nifty50.pdf" },
  { title: "Methodology for NIFTY equity indices", source: "NSE Indices", url: "https://www.niftyindices.com/Methodology/Method_NIFTY_Equity_Indices.pdf" },
  { title: "Nifty 50 live market watch", source: "National Stock Exchange of India", url: "https://www.nseindia.com/products-services/indices-nifty50-index" },
];
