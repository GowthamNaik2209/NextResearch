import { SEMICON2_DOCS } from "./policies/semicon2.extras";
import { RAREEARTH_DOCS } from "./policies/rareearth.extras";
import { DEFENCEPROC_DOCS } from "./policies/defenceproc.extras";
import { ECMS_DOCS } from "./policies/ecms.extras";
import { PLIACC_DOCS } from "./policies/pliacc.extras";
import { GREENH2_DOCS } from "./policies/greenh2.extras";
import { HOSPITALS_DOCS } from "./sectors/hospitals.extras";
import { CAPMARKETS_DOCS } from "./sectors/capmarkets.extras";
import { TRANSMISSION_DOCS } from "./sectors/transmission.extras";
import { CONSUMERINTERNET_DOCS } from "./sectors/consumerinternet.extras";
import { BANKS_DOCS } from "./sectors/banks.extras";
import { INSURANCE_DOCS } from "./sectors/insurance.extras";
import { HOTELS_DOCS } from "./sectors/hotels.extras";
import { ITSERVICES_DOCS } from "./sectors/itservices.extras";
import { AUTOS_DOCS } from "./sectors/autos.extras";
import { CHEMICALS_DOCS } from "./sectors/chemicals.extras";
import { FMCG_DOCS } from "./sectors/fmcg.extras";
import { CONSUMERBRANDS_DOCS } from "./sectors/consumerbrands.extras";
import { MACHINERY_DOCS } from "./sectors/machinery.extras";
import { METALS_DOCS } from "./sectors/metals.extras";
import { NIFTY50_DOCS } from "./indices/nifty50.extras";

// Curated external reading list per sector — first-class industry/research
// sources (McKinsey, IEA, trade bodies, etc.) for people who want to read
// beyond this app's own 3D maps and financials. Kept as its own small content
// file (keyed by the same slugs as `products.ts`) rather than bolted onto
// `SectorDef`, so it can be edited/extended without touching the large
// untyped 3D content file.
export type ResearchLink = {
  title: string;
  source: string;
  url: string;
};

// Starter set: one or two stable, top-level hub pages per sector from
// well-known organizations' own sites (McKinsey's industry insight hubs, IEA,
// IRENA, GSMA, SIA, UIC). These are topic/industry hubs, not specific report
// deep-links — swap in or add specific report URLs as you curate them.
export const SECTOR_DOCS: Record<string, ResearchLink[]> = {
  ev4w: [
    { title: "Automotive & Assembly insights", source: "McKinsey & Company", url: "https://www.mckinsey.com/industries/automotive-and-assembly/our-insights" },
    { title: "PM E-DRIVE scheme: guidelines, notifications and eligible EV models", source: "Ministry of Heavy Industries", url: "https://pmedrive.heavyindustries.gov.in/" },
    { title: "Shifting gears: India's EV ecosystem moves from adoption to scale (Oct 2026)", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7189" },
  ],
  semiconductors: [
    { title: "Semiconductors insights", source: "McKinsey & Company", url: "https://www.mckinsey.com/industries/semiconductors/our-insights" },
    { title: "Industry data & research", source: "Semiconductor Industry Association (SIA)", url: "https://www.semiconductors.org" },
  ],
  datacenter: [
    { title: "Technology, Media & Telecommunications insights", source: "McKinsey & Company", url: "https://www.mckinsey.com/industries/technology-media-and-telecommunications/our-insights" },
  ],
  railways: [
    { title: "Infrastructure insights", source: "McKinsey & Company", url: "https://www.mckinsey.com/industries/infrastructure/our-insights" },
    { title: "Statistics & research", source: "International Union of Railways (UIC)", url: "https://uic.org" },
  ],
  naval: [
    { title: "Aerospace & Defense insights", source: "McKinsey & Company", url: "https://www.mckinsey.com/industries/aerospace-and-defense/our-insights" },
    { title: "Policy support and rising investments to accelerate India's shipbuilding growth (Dec 2026)", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7245" },
  ],
  aerospace: [
    { title: "Aerospace & Defense insights", source: "McKinsey & Company", url: "https://www.mckinsey.com/industries/aerospace-and-defense/our-insights" },
  ],
  telecom5g: [
    { title: "Technology, Media & Telecommunications insights", source: "McKinsey & Company", url: "https://www.mckinsey.com/industries/technology-media-and-telecommunications/our-insights" },
    { title: "Industry data & research", source: "GSMA", url: "https://www.gsma.com" },
    { title: "Telecom services: revenue growth to stay healthy as data use and 4G upgrades lift ARPU (Nov 2026)", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7218" },
  ],
  solarmodules: [
    { title: "Renewable energy: 20.2 GW added in 5M FY2027; rising costs reshape solar and battery project economics (Sep 2026)", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7138" },
    { title: "Publications", source: "International Renewable Energy Agency (IRENA)", url: "https://www.irena.org" },
  ],
  energy: [
    { title: "Electric Power & Natural Gas insights", source: "McKinsey & Company", url: "https://www.mckinsey.com/industries/electric-power-and-natural-gas/our-insights" },
    { title: "Reports & analysis", source: "International Energy Agency (IEA)", url: "https://www.iea.org" },
    { title: "Solar generation expected to improve while wind may moderate in FY2027 (Nov 2026)", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7197" },
  ],
  realestate: [
    { title: "Residential, office, warehousing & investment research", source: "Knight Frank India", url: "https://www.knightfrank.co.in/research" },
    { title: "Research reports (housing sales, city viewpoints, homebuyer surveys)", source: "ANAROCK Research", url: "https://www.anarock.com/research/research-reports" },
    { title: "REIT distributions, AUM and investor data", source: "Indian REITs Association", url: "https://indianreitsassociation.com/" },
    { title: "RESIDEX housing price index", source: "National Housing Bank", url: "https://residex.nhbonline.org.in/" },
    { title: "Commercial real estate: office and mall occupancies edge closer to 90% by March 2027 (Sep 2026)", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7141" },
  ],
  pharma: [
    { title: "Annual reports", source: "Department of Pharmaceuticals, Government of India", url: "https://pharma-dept.gov.in/annual-report" },
    { title: "Indian Pharmaceutical Alliance", source: "IPA", url: "https://www.ipa-india.org/" },
    { title: "Export data and publications", source: "Pharmexcil", url: "https://pharmexcil.com/" },
    { title: "Reports and publications", source: "IQVIA Institute for Human Data Science", url: "https://www.iqvia.com/insights/the-iqvia-institute/reports-and-publications" },
    { title: "Pharmaceuticals: margins to stay resilient at 22-23% in FY2027 despite product mix and cost inflation (Sep 2026)", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7151" },
  ],
  hospitals: HOSPITALS_DOCS,
  capmarkets: CAPMARKETS_DOCS,
  transmission: TRANSMISSION_DOCS,
  consumerinternet: CONSUMERINTERNET_DOCS,
  banks: BANKS_DOCS,
  insurance: INSURANCE_DOCS,
  hotels: HOTELS_DOCS,
  itservices: ITSERVICES_DOCS,
  autos: AUTOS_DOCS,
  chemicals: CHEMICALS_DOCS,
  fmcg: FMCG_DOCS,
  consumerbrands: CONSUMERBRANDS_DOCS,
  machinery: MACHINERY_DOCS,
  metals: METALS_DOCS,
  semicon2: SEMICON2_DOCS,
  rareearth: RAREEARTH_DOCS,
  defenceproc: DEFENCEPROC_DOCS,
  ecms: ECMS_DOCS,
  pliacc: PLIACC_DOCS,
  greenh2: GREENH2_DOCS,
  nifty50: NIFTY50_DOCS,
  nifty500: [
    { title: "Nifty 500 index: constituents, returns and data", source: "NSE Indices", url: "https://www.niftyindices.com/indices/equity/broad-based-indices/nifty-500" },
    { title: "Nifty 500 factsheet (industry weights, top constituents)", source: "NSE Indices", url: "https://www.niftyindices.com/Factsheet/ind_nifty_500.pdf" },
    { title: "Nifty 500 white paper (how the index represents the market)", source: "NSE Indices", url: "https://www.niftyindices.com/docs/default-source/indices/nifty-500/nifty-500-whitepaper_2025.pdf" },
    { title: "Methodology for NIFTY equity indices", source: "NSE Indices", url: "https://www.niftyindices.com/Methodology/Method_NIFTY_Equity_Indices.pdf" },
  ],
  niftymidcap150: [
    { title: "Nifty Midcap 150 index: constituents, returns and data", source: "NSE Indices", url: "https://www.niftyindices.com/indices/equity/broad-based-indices/nifty-midcap-150" },
    { title: "Nifty Midcap 150 factsheet (industry weights, top constituents)", source: "NSE Indices", url: "https://www.niftyindices.com/Factsheet/ind_Nifty_Midcap_150.pdf" },
    { title: "Categorisation of large, mid and small cap stocks (half-yearly list)", source: "Association of Mutual Funds in India (AMFI)", url: "https://www.amfiindia.com/otherdata/categorisation-of-stocks" },
    { title: "Categorization and rationalization of mutual fund schemes (defines large, mid and small caps), Oct 2017", source: "Securities and Exchange Board of India (SEBI)", url: "https://www.sebi.gov.in/legal/circulars/oct-2017/categorization-and-rationalization-of-mutual-fund-schemes_36199.html" },
  ],
  niftysmallcap250: [
    { title: "Nifty Smallcap 250 index: constituents, returns and data", source: "NSE Indices", url: "https://www.niftyindices.com/indices/equity/broad-based-indices/niftysmallcap250" },
    { title: "Nifty Smallcap 250 factsheet (industry weights, top constituents)", source: "NSE Indices", url: "https://www.niftyindices.com/Factsheet/ind_Nifty_Smallcap_250.pdf" },
    { title: "Categorisation of large, mid and small cap stocks (half-yearly list)", source: "Association of Mutual Funds in India (AMFI)", url: "https://www.amfiindia.com/otherdata/categorisation-of-stocks" },
    { title: "Categorization and rationalization of mutual fund schemes (defines large, mid and small caps), Oct 2017", source: "Securities and Exchange Board of India (SEBI)", url: "https://www.sebi.gov.in/legal/circulars/oct-2017/categorization-and-rationalization-of-mutual-fund-schemes_36199.html" },
  ],
};

export function getResearchForSector(slug: string): ResearchLink[] {
  return Object.hasOwn(SECTOR_DOCS, slug) ? SECTOR_DOCS[slug] : [];
}
