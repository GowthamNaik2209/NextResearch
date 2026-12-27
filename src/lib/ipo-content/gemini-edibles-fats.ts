import type { IpoReport } from "./types";

// Gemini Edibles & Fats India Ltd. Figures from the draft abridged prospectus on SEBI's site (the
// official summary of the DRHP dated 21 Aug 2026; restated, FY24 standalone, FY25 and FY26
// consolidated) unless a field names another source. DRHP details not in that summary (sunflower
// share of revenue, market share, import share, refining capacity) are from INDmoney's, IPO Guru's,
// Chittorgarh's and Chanakya Ni Pothi's pages on the DRHP and are named where used. The full DRHP was
// not opened, so its listed-peer table is not reproduced: the peers are listed edible-oil makers, two
// of them named in press coverage. Sources give 24 Nov, 30 Nov or 2 Dec 2026 for SEBI's observations.
// The 2021 attempt is from the Free Press Journal (PTI, 23 Aug 2021). Status as of 28 Dec 2026.
export const geminiEdiblesFats: IpoReport = {
  slug: "gemini-edibles-fats",
  name: "Gemini Edibles & Fats",
  legalName: "Gemini Edibles & Fats India Limited",
  icon: "GEF",
  sectorLabel: "Edible oils (Freedom brand)",
  sectorSlug: "fmcg",
  tagline: "Maker of Freedom sunflower oil with ₹12,650 Cr of revenue; four shareholders sell 20% and the company raises nothing",
  asOf: "Dec 2026",

  status: {
    stage: "approved",
    label: "SEBI approved",
    detail:
      "The DRHP is dated 21 Aug 2026 and SEBI's observations followed in late 2026: IPO trackers give 24 Nov, 30 Nov or 2 Dec, and news reports of the nod ran on 1 Dec. The company now has to file a red herring prospectus with a price band and dates; none had been announced by 28 Dec 2026. This is its second attempt: SEBI kept a 2021 filing for a ₹2,500 Cr offer for sale in abeyance.",
  },
  timeline: [
    { date: "Aug 2021", event: "First DRHP for a ~₹2,500 Cr offer for sale; SEBI kept its observations in abeyance", done: true },
    { date: "21 Aug 2026", event: "New DRHP filed: offer for sale of up to 4.12 crore shares, no fresh issue", done: true },
    { date: "Nov 2026", event: "SEBI observations (reported; sources give 24 Nov, 30 Nov or 2 Dec)", done: true },
    { date: "Late 2027", event: "Approval, valid for 12 months by rule, lapses if the issue has not opened", done: false },
  ],

  issue: {
    size: "Offer for sale of up to 4.12 crore shares (20% of the company); rupee size not yet set",
    totalCr: null,
    freshCr: 0,
    ofsCr: null,
    ofsShares: "4.12 crore shares (4,11,50,030), 20% of equity",
    priceBand: null,
    lotSize: null,
    faceValue: "₹1",
    valuation: null,
    valuationCr: null,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Motilal Oswal Investment Advisors", "IIFL Capital Services"],
    registrar: "KFin Technologies",
  },

  stance: {
    label: "Strong regional brand, thin and swinging margins",
    tone: "neutral",
    line: "Freedom is a leading sunflower oil brand in South India and the company is solidly profitable, but profit moves with imported crude oil prices (₹818 Cr in FY25, ₹597 Cr in FY26), volumes fell in FY26, and the whole issue is a sale by existing shareholders.",
  },
  keyStats: [
    { label: "Revenue from operations, FY26", value: "₹12,650 Cr", sub: "+18% YoY on higher prices; volume fell 5%" },
    { label: "Profit after tax, FY26", value: "₹597.0 Cr", sub: "-27% YoY; 4.7% margin (7.6% in FY25)" },
    { label: "Revenue from South India, FY26", value: "79.0%", sub: "84.1% in FY24; all three refineries are in Andhra Pradesh" },
    { label: "Offer for sale", value: "4.12 crore shares", sub: "20% of equity; three-quarters from investor Black River" },
  ],
  thesis: [
    {
      title: "A sunflower oil leader in the south",
      body: "Gemini refines and packs edible oils, mainly under the Freedom brand, at three port-side refineries in Andhra Pradesh. Sunflower oil gave 71.31% of FY26 revenue, and the DRHP claims an 18% share of India's branded sunflower oil market by revenue (INDmoney's summary). It sells through 1,600+ distributors in over 1,000 cities and towns.",
    },
    {
      title: "Margins follow the price of imported crude oil",
      body: "India imports almost all its crude sunflower oil, mainly from Russia, Ukraine and Argentina. Gross margin went from 9.7% in FY24 to 14.7% in FY25 and back to 11.4% in FY26, and profit swung from ₹362 Cr to ₹818 Cr to ₹597 Cr. FY26 revenue rose 18% even though volume sold fell 5%, so the growth was price.",
    },
    {
      title: "A sale by an investor and the promoters",
      body: "Black River Food 2, an investor, sells up to 3.09 crore shares (15% of the company) that cost it ₹124.42 each. Promoter Golden Agri's arm, co-promoter Alka Chowdhry and another investor sell the rest. The company itself receives nothing.",
    },
  ],

  business: {
    narrative: [
      "Gemini Edibles & Fats makes and sells edible oils and specialty fats. Its main brand is Freedom, sold as sunflower, rice bran, mustard, groundnut, soybean and palm oil; it also sells under Be-Rite and First Klass, and bought the Annapoorna spices business in FY25. It works in four lines: branded retail packs, supply to industrial users, bulk merchandising, and spices and convenience foods.",
      "It imports crude oil by ship and refines it at Krishnapatnam (one refinery) and Kakinada (two) in Andhra Pradesh, with a packing unit at Cuttack in Odisha. Trackers summarising the DRHP put refining capacity at 3,650 tonnes a day. It runs 62 warehouses. Imports were 67.61% of FY26 raw and packing material purchases (INDmoney's summary).",
      "The company is controlled by Singapore's Golden Agri group, which trades palm oil, through Golden Agri International Enterprises (56.27%), and is run by managing director Pradeep Kumar Chowdhry, who has over 35 years in edible oils. The top 10 suppliers gave 53.21% of FY26 purchases and the top five customers 15.62% of revenue.",
    ],
    segments: [
      {
        title: "Sunflower oil (Freedom)",
        metric: "71.31% of FY26 revenue",
        body: "The core product, sold mostly in South India. Almost all the crude oil is imported.",
      },
      {
        title: "Other edible oils and fats",
        metric: "About 28% of FY26 revenue",
        body: "Rice bran, mustard, groundnut, soybean and palm oil, plus specialty fats, industrial supply and bulk sales. The share is the balance of edible oil revenue after sunflower oil.",
      },
      {
        title: "Spices and convenience foods",
        metric: "₹35.9 Cr, FY26 (0.28%)",
        body: "The Annapoorna brand, bought in FY25, sold through about 270 distributors in roughly 370 towns. Small today; it uses the same shops as the oils.",
      },
      {
        title: "Distribution",
        metric: "1,600+ distributors, 62 warehouses",
        body: "Reaches over 1,000 cities and towns. Advertising and marketing spend was ₹154.9 Cr in FY26, 1.22% of revenue.",
      },
    ],
    mix: {
      title: "Revenue by region, FY26",
      source: "Draft abridged prospectus (DRHP dated 21 Aug 2026), risk factor on South India concentration; the rest is the balance",
      slices: [
        { label: "South India", value: 79.0 },
        { label: "Rest of revenue", value: 21.0 },
      ],
    },
  },

  industry: {
    narrative: [
      "The industry report in the DRHP (by TKC) puts India's edible oil consumption at 26.6 million tonnes in 2026, up from 22.0 million in 2020, and expects 31.0 million by 2031, about 3.1% a year. It is a slow-growing staple, so a maker grows mainly by taking share and adding regions.",
      "India depends on imports for most of its edible oil, and for about 97% of its crude sunflower oil (INDmoney's summary of the DRHP). Import duty changes, wars and shipping disruptions therefore move costs quickly. Listed rivals named in press coverage are AWL Agri Business and Patanjali Foods.",
    ],
    chart: {
      title: "India edible oil consumption",
      unit: "Million tonnes",
      source: "TKC industry report in the Gemini Edibles DRHP (draft abridged prospectus); 2031 is a projection",
      points: [
        { label: "2020", value: 22.0 },
        { label: "2025", value: 26.0 },
        { label: "2026", value: 26.6 },
        { label: "2031P", value: 31.0, projected: true },
      ],
    },
    snapshot: [
      { label: "India edible oil consumption, 2026", value: "26.6 million tonnes" },
      { label: "Growth, 2020 to 2025", value: "3.4% a year", tone: "neutral" },
      { label: "Projection, 2031", value: "31.0 million tonnes (3.1% a year)", tone: "neutral" },
      { label: "Crude sunflower oil imported", value: "~97%, mainly Russia, Ukraine, Argentina", tone: "neg" },
      { label: "Gemini's branded sunflower oil share, FY26", value: "18% by revenue (company claim in DRHP)", tone: "pos" },
    ],
  },

  financials: {
    source: "Restated financial information, draft abridged prospectus (DRHP dated 21 Aug 2026); FY24 is standalone, FY25 and FY26 consolidated",
    years: [
      { label: "FY24", revenue: 9053.8, ebitda: 462.8, pat: 361.6 },
      { label: "FY25", revenue: 10756.0, ebitda: 1084.0, pat: 818.0 },
      { label: "FY26", revenue: 12650.0, ebitda: 793.9, pat: 597.0 },
    ],
    note: "FY25 was an unusually good year: gross margin was 14.7% against 9.7% in FY24 and 11.4% in FY26. Volume sold was about 9.1 lakh tonnes in FY24 and FY25 and 8.7 lakh tonnes in FY26, so revenue growth came from higher oil prices. Borrowings of ₹6,013 Cr are all short term and fund imported crude oil and stock.",
  },

  kpi: {
    title: "Oil volume sold",
    unit: "Thousand tonnes",
    source: "Draft abridged prospectus, key performance indicators",
    points: [
      { label: "FY24", value: 911.1 },
      { label: "FY25", value: 914.6 },
      { label: "FY26", value: 868.8 },
    ],
  },
  ratios: [
    { label: "EBITDA margin", value: "6.3% FY26 · 10.1% FY25 · 5.1% FY24" },
    { label: "Gross margin", value: "11.4% FY26 · 14.7% FY25 · 9.7% FY24" },
    { label: "Return on net worth", value: "17.0% FY26 · 27.9% FY25 · 14.8% FY24", tone: "pos" },
    { label: "Net worth, Mar 2026", value: "₹3,530.8 Cr" },
    { label: "Borrowings, Mar 2026", value: "₹6,013.1 Cr, all short term", tone: "neg" },
    { label: "Working capital days", value: "51 FY26 · 58 FY25 · 51 FY24" },
    { label: "Earnings per share, FY26", value: "₹29.17 (face value ₹1)" },
    { label: "Cash from operations, FY26", value: "₹705.0 Cr", tone: "pos" },
  ],

  useOfProceeds: [],
  proceedsNote:
    "A pure offer for sale: the company receives nothing and the four selling shareholders get the proceeds after their share of costs. The stated objects are the sale itself and the benefits of listing.",
  shareholding: [
    { holder: "Golden Agri International Enterprises (promoter, Singapore)", pct: 56.27 },
    { holder: "Black River Food 2 (investor)", pct: 25.0 },
    { holder: "Alka Chowdhry (promoter)", pct: 11.55 },
    { holder: "Investment and Commercial Enterprise (investor)", pct: 6.6 },
    { holder: "Pradeep Kumar Chowdhry (promoter, MD)", pct: 0.57 },
  ],
  sellers: [
    { name: "Black River Food 2 Pte Ltd", detail: "Up to 3.09 crore shares, 15% of the company; average cost ₹124.42" },
    { name: "Investment and Commercial Enterprise Pte Ltd", detail: "Up to 61.73 lakh shares, 3%; average cost ₹1.26" },
    { name: "Alka Chowdhry (promoter)", detail: "Up to 20.58 lakh shares, 1%; cost nil" },
    { name: "Golden Agri International Enterprises Pte Ltd (promoter)", detail: "Up to 20.58 lakh shares, 1%; average cost ₹3.44" },
  ],

  peers: [
    { name: "AWL Agri Business (Fortune)", ticker: "AWL", note: "India's largest branded edible oil maker; the closest listed comparison" },
    { name: "Patanjali Foods", ticker: "PATANJALI", note: "Large edible oil refiner (Ruchi Gold, Mahakosh) with a growing foods business" },
    { name: "Marico (Saffola)", ticker: "MARICO", note: "Premium branded oils; shows what a strong consumer brand earns on oil" },
  ],
  valuationNote:
    "No price band is out, so there is no valuation to compare yet. Once it is, set the price against FY26 profit of ₹597.0 Cr (₹29.17 a share) and remember that FY25 profit of ₹818 Cr came in an unusually good year for margins. AWL Agri Business and Patanjali Foods are the listed rivals named in press coverage; the DRHP's own peer table was not read.",

  strengths: [
    {
      title: "A leading sunflower oil brand",
      body: "Freedom holds an 18% share of branded sunflower oil by revenue per the DRHP's claim, with a strong position in South India, and brand spend of about ₹155 Cr a year behind it.",
    },
    {
      title: "Refineries at the ports",
      body: "All three refineries sit at Krishnapatnam and Kakinada ports, so imported crude oil moves from ship to refinery with little inland freight.",
    },
    {
      title: "Wide distribution",
      body: "1,600+ distributors and 62 warehouses reach over 1,000 cities and towns, and the share of revenue from outside South India rose from 15.9% to 21.0% in two years.",
    },
    {
      title: "Profitable with a global parent",
      body: "Profit was positive in all three years with return on net worth between 14.8% and 27.9%, and the promoter is part of Singapore's Golden Agri group.",
    },
  ],
  risks: [
    {
      risk: "Most raw material is imported (67.61% of FY26 purchases), so wars, export curbs, duty changes and the rupee move costs; margins have swung widely year to year.",
      mitigant: "Port-side refineries and scale help buying, and the company passes price changes on over time, as FY26 revenue growth shows.",
      severity: "high",
    },
    {
      risk: "One product, one brand, one region: sunflower oil is 71.31% of revenue, South India 79.0%, and all refineries are in Andhra Pradesh.",
      mitigant: "It sells other oils under Freedom, added spices in FY25, and the share from outside the south is rising.",
      severity: "high",
    },
    {
      risk: "Short-term borrowings of ₹6,013 Cr are 1.7 times net worth and fund imports and stock; the top 10 suppliers are 53.21% of purchases.",
      mitigant: "Cash from operations was positive in all three years (₹705 Cr in FY26) and working capital has stayed near 51 to 58 days.",
      severity: "medium",
    },
    {
      risk: "Food safety and regulation: 44 food safety notices and 22 tax proceedings were pending against the company, involving ₹43.55 Cr.",
      mitigant: "The amount is small against ₹3,531 Cr of net worth.",
      severity: "low",
    },
    {
      risk: "The company gets no money from the issue, and a 2021 attempt to list did not go ahead after SEBI kept it in abeyance.",
      mitigant: "SEBI has issued observations on the 2026 draft, and promoters keep a majority after the sale.",
      severity: "low",
    },
  ],

  outlook: {
    bull: "Crude sunflower oil prices ease and margins move back toward FY25 levels, volumes recover, sales outside the south keep growing, and the issue prices near larger listed oil makers.",
    base: "A red herring prospectus follows in 2027 with FY27 numbers; margins sit between the FY24 and FY25 extremes and volume is roughly flat.",
    bear: "Import costs or duties rise faster than selling prices, volumes fall again as buyers switch to cheaper oils, and profit drops toward FY24 levels before pricing.",
  },
  sources: [
    { title: "Gemini Edibles & Fats India Limited - DRHP (draft abridged prospectus, 21 Aug 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/aug-2026/gemini-edibles-and-fats-india-limited-drhp_104032.html", year: "2026" },
    { title: "Gemini Edibles & Fats India IPO details", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/gemini-edibles-fats-india-ipo/3238/", year: "2026" },
    { title: "Gemini Edibles gets SEBI approval for IPO", source: "INDmoney (1 Dec 2026)", url: "https://www.indmoney.com/blog/ipo/gemini-edibles-sebi-approval-ipo", year: "2026" },
    { title: "Gemini Edibles & Fats IPO: SEBI nod for offer for sale", source: "IPO Guru (1 Dec 2026)", url: "https://www.ipoguru.in/news/gemini-edibles-fats-ipo-sebi-nod-ofs", year: "2026" },
    { title: "Gemini Edibles & Fats India IPO: DRHP summary", source: "IPO Guru", url: "https://www.ipoguru.in/ipo/gemini-edibles-fats-india-ipo", year: "2026" },
    { title: "Gemini Edibles IPO", source: "Chanakya Ni Pothi", url: "https://chanakyanipothi.com/gemini-edibles-ipo/", year: "2026" },
    { title: "Sebi puts Gemini Edibles and Fats India's Rs 2,500 cr IPO in abeyance", source: "Free Press Journal (PTI, 23 Aug 2021)", url: "https://www.freepressjournal.in/business/sebi-puts-gemini-edibles-and-fats-indias-rs-2500-cr-ipo-in-abeyance", year: "2021" },
  ],
};
