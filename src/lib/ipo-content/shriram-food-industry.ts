import type { IpoReport } from "./types";

// Shriram Food Industry Ltd. Figures from the abridged prospectus on SEBI's site (23 Dec 2026), which
// summarises the RHP dated 19 Dec 2026: business, restated financials, KPIs, objects, shareholding, top
// risks, litigation and auditor observations. The full RHP could not be opened (file too large to load),
// so background that the abridged prospectus does not carry (the Greta Group, the 2023 export curbs,
// FY23 figures, the listed peer set) is from the DRHP dated 11 Sep 2025 and is marked as such in the
// text. Price band, lot, rupee sizes, allotment and listing dates from Chittorgarh, cross-checked with
// the Free Press Journal. Status as of 28 Dec 2026.
export const shriramFoodIndustry: IpoReport = {
  slug: "shriram-food-industry",
  name: "Shriram Food Industry",
  legalName: "Shriram Food Industry Limited",
  icon: "SFI",
  sectorLabel: "Rice processing and export",
  tagline: "A Nagpur rice exporter that mostly buys processed rice and ships it abroad, raising about ₹150 Cr (₹121 Cr fresh, mainly to repay debt) at a ~₹600 Cr valuation",
  asOf: "Dec 2026",

  status: {
    stage: "upcoming",
    label: "Opens 28 Dec",
    detail: "",
  },
  timeline: [
    { date: "11 Sep 2025", event: "DRHP filed with SEBI", done: true },
    { date: "Mar 2026", event: "China's customs authority suspended the company's registration to export rice to China", done: true },
    { date: "19 Dec 2026", event: "RHP filed (on SEBI's site 23 Dec): 2.12 crore fresh shares + 52 lakh-share OFS; price band later set at ₹52-57, lot of 260 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { open: "28 Dec 2026", close: "30 Dec 2026", allotment: "31 Dec 2026", listing: "4 Jan 2027" },
    note: "The issue has no anchor portion, and at most 1% of it is kept for institutional buyers.",
  },

  issue: {
    size: "~₹150.5 Cr at the ₹57 upper band (2.64 crore shares; a little less after the employee discount)",
    totalCr: 150.48,
    freshCr: 120.84,
    ofsCr: 29.64,
    ofsShares: "52,00,000 shares",
    priceBand: "₹52 - 57",
    lotSize: "260 shares (₹14,820 at the upper band)",
    faceValue: "₹10",
    valuation: "~₹600 Cr post-issue market cap at the ₹57 upper band (10,52,00,070 shares)",
    valuationCr: 600,
    reservation: "Retail at least 70% · NII at least 29% · QIB up to 1% of the net offer; a portion is kept for eligible employees",
    exchanges: "BSE, NSE",
    leadManagers: ["Choice Capital Advisors"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "A rice trader on thin margins and export rules",
    tone: "neutral",
    line: "Revenue doubled to about ₹1,350 Cr after India lifted its rice export curbs, but four-fifths of it is trading at a 4% EBITDA margin, borrowings rose to ₹254.5 Cr by June 2026, customers now take about 90 days to pay, and the issue has no anchor investors to test the price.",
  },
  keyStats: [
    { label: "Issue size", value: "~₹150.5 Cr", sub: "~₹120.8 Cr fresh + ~₹29.6 Cr offer for sale by two promoter companies" },
    { label: "Valuation at upper band", value: "~₹600 Cr", sub: "~18.5x FY26 PAT and ~0.45x FY26 revenue, post-issue" },
    { label: "Revenue, FY26", value: "₹1,346.1 Cr", sub: "-1% YoY; PAT ₹32.4 Cr (₹42.8 Cr in FY25)" },
    { label: "Exports, FY26", value: "87.1% of product sales", sub: "21 countries; parboiled rice was 71.5% of revenue" },
  ],
  thesis: [
    {
      title: "Mostly a trader, partly a miller",
      body: "Shriram sells non-basmati rice in bulk to overseas buyers under their labels. 82.8% of FY26 revenue was trading: buying processed rice from other mills and shipping it. Only 16.8% came from rice processed at its own plants in Nagpur and, since FY26, Kachchh near Kandla port.",
    },
    {
      title: "Results move with India's export rules",
      body: "The DRHP says the July 2023 ban on white rice exports and a 20% duty on parboiled rice cut FY24 revenue to ₹666 Cr from ₹1,260 Cr. Most curbs were lifted by October 2024 and revenue returned to about ₹1,350 Cr. In March 2026 China suspended the company's registration to export rice there.",
    },
    {
      title: "The fresh money mainly repays lenders",
      body: "₹70 Cr of the roughly ₹121 Cr fresh issue repays bank loans; borrowings were ₹254.5 Cr in June 2026 against a net worth of ₹191.4 Cr. Two promoter companies sell 52 lakh shares that cost them ₹2.86 each. The promoters hold 100% today and about 75% after the issue.",
    },
  ],

  business: {
    narrative: [
      "Shriram Food Industry was incorporated in 2014 and is based in Nagpur. Chairman and managing director Anup Goyal has run it since the start; Aman Goyal, a promoter, is chief executive. The DRHP describes it as the rice arm of the Greta Group, which works in steel, scrap recycling, power and minerals across more than eight countries. Singapore-based Greta Industries Pte holds 58.46% and Orient Dealtrade, a trading company, 34.96%.",
      "It sells parboiled rice, white rice and 100% broken rice to importers and bulk buyers, mostly in Asia, Africa, Russia and the Middle East, packed under the buyers' own labels. It served 242 customers in FY26 (125 in FY24) and shipped to 21 countries. Rice is bought through procurement agents and brokers, either fully processed for direct export or as paddy and raw rice for its own mills.",
      "The Nagpur plant can process 1,63,200 tonnes a year and store about 50,000 tonnes, including 23 silos. The Kachchh plant, near Kandla port, started in FY26 with 1,80,000 tonnes of capacity and 49,600 tonnes of storage. A Singapore subsidiary, Greta Food Industry Pte, was added in FY26, so FY26 and later figures are consolidated while FY24 and FY25 are standalone.",
    ],
    segments: [
      { title: "Export trading", metric: "82.8% of FY26 revenue", body: "Processed rice bought from third-party mills and sold straight to overseas buyers. It was 85.1% of revenue in FY25 and 78.6% in FY24." },
      { title: "Own processing", metric: "16.8% of FY26 revenue", body: "Paddy or raw rice milled, sorted and packed at its own plants to a buyer's grain size and packing needs; 17.7% in the June 2026 quarter." },
      { title: "Nagpur plant", metric: "1,63,200 tonnes a year", body: "An integrated rice milling and processing facility with about 50,000 tonnes of warehousing, including 23 silos. The RHP flags dependence on this plant as a risk." },
      { title: "Kachchh plant", metric: "1,80,000 tonnes a year", body: "A rice processing facility at Bhimasar, near Kandla port, which began commercial operations in FY26; raising its output is one of the company's stated strategies." },
      { title: "Export markets", metric: "87.1% of FY26 product sales", body: "Exports were 94.5% of sales in FY24 and 75.2% in FY25, when government-agency tenders lifted domestic sales (DRHP). 22 countries were served in the June 2026 quarter." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations, by product",
      source: "Abridged prospectus of the RHP (19 Dec 2026), revenue from operations by product category",
      slices: [
        { label: "Parboiled rice", value: 71.46 },
        { label: "White rice", value: 13.61 },
        { label: "100% broken rice", value: 9.53 },
        { label: "Export incentive scrips and by-products", value: 5.4 },
      ],
    },
  },

  industry: {
    narrative: [
      "The CARE Analytics report commissioned for the IPO puts the Indian rice market at US$55.78 billion in 2026 and US$64.10 billion by 2033, growth of 2.0% a year. Non-basmati rice, Shriram's field, is the larger part at about US$33.4 billion and the slower one (1.6% a year). India is the world's largest rice exporter and, with China, grows over 55% of the world's rice.",
      "India exported 15.01 million tonnes of non-basmati rice worth ₹51,892 Cr in 2025-26, mainly to West Africa and nearby Asian countries: Benin took 11.5%, Bangladesh 9.3%, Guinea and Togo 6.6% each. The report notes these exports are sensitive to export policy, trade barriers, rival exporters and freight costs. This is a volume market with low growth, so an exporter's results depend on tonnage, spreads and rules more than on market expansion.",
    ],
    chart: {
      title: "Indian rice market",
      unit: "US$ billion",
      source: "CARE Analytics rice industry report (Dec 2026), as summarised in the abridged prospectus; 2033 is a forecast",
      points: [
        { label: "CY25", value: 55.1 },
        { label: "CY26", value: 55.78 },
        { label: "CY33F", value: 64.1, projected: true },
      ],
    },
    snapshot: [
      { label: "Indian rice market, 2026 (CARE)", value: "US$55.78 billion, growing 2.0% a year to 2033", tone: "neutral" },
      { label: "Non-basmati segment, 2026 (CARE)", value: "~US$33.4 billion, growing 1.6% a year", tone: "neutral" },
      { label: "India's non-basmati exports, 2025-26", value: "15.01 million tonnes, ₹51,892 Cr", tone: "pos" },
      { label: "India's rice production, 2025-26 season", value: "~155.15 million tonnes", tone: "neutral" },
      { label: "Largest buyers of Indian non-basmati rice", value: "Benin 11.5%, Bangladesh 9.3%, Guinea 6.6%, Togo 6.6%", tone: "neutral" },
      { label: "What moves exports (CARE)", value: "Export policy, trade barriers, freight costs", tone: "neg" },
    ],
  },

  financials: {
    source: "Abridged prospectus of the RHP (19 Dec 2026), restated financial information; cross-checked with Chittorgarh",
    years: [
      { label: "FY24", revenue: 666.0, ebitda: 27.8, pat: 14.5 },
      { label: "FY25", revenue: 1359.4, ebitda: 73.6, pat: 42.8 },
      { label: "FY26", revenue: 1346.1, ebitda: 57.2, pat: 32.4 },
      { label: "Q1 FY27", revenue: 507.2, ebitda: 22.7, pat: 13.8, partial: true },
    ],
    note: "FY24 and FY25 are standalone; FY26 and Q1 FY27 are consolidated with the Singapore subsidiary, so the RHP warns they may not be comparable. EBITDA includes other income, as the RHP defines it. FY24 was hit by India's 2023 export curbs (DRHP). Cash from operations swings widely: ₹-155.3 Cr in FY25, ₹88.7 Cr in FY26 and ₹-69.8 Cr in Q1 FY27.",
  },

  kpi: {
    title: "Debtor days (how long customers take to pay)",
    unit: "days",
    source: "Abridged prospectus of the RHP, key performance indicators; Q1 FY27 is for the June 2026 quarter",
    points: [
      { label: "FY24", value: 41 },
      { label: "FY25", value: 32 },
      { label: "FY26", value: 90 },
      { label: "Q1 FY27", value: 98 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "4.25% (5.41% in FY25; 4.47% in Q1 FY27)", tone: "neutral" },
    { label: "Net profit margin, FY26", value: "2.40% (3.15% in FY25)", tone: "neutral" },
    { label: "Return on net worth, FY26", value: "20.0% (34.4% in FY25)", tone: "neutral" },
    { label: "Net worth, Jun 2026", value: "₹191.4 Cr", tone: "neutral" },
    { label: "Total borrowings", value: "₹254.5 Cr in Jun 2026 (₹162.8 Cr in Mar 2026; ₹24.0 Cr in Mar 2024)", tone: "neg" },
    { label: "Debt / equity", value: "1.33x in Jun 2026 (0.92x in Mar 2026)", tone: "neg" },
    { label: "Working capital days", value: "67 in FY26 (46 in FY24)", tone: "neutral" },
    { label: "EPS, FY26 (pre-issue shares)", value: "₹3.85 (~14.8x at the upper band)", tone: "neutral" },
  ],

  useOfProceeds: [{ label: "Repay or prepay certain bank and financial institution borrowings", valueCr: 70 }],
  proceedsNote:
    "Of the roughly ₹120.8 Cr fresh issue, ₹70 Cr repays borrowings; the rest, after issue expenses, is for general corporate purposes, which the RHP leaves blank until pricing and caps at 25% of gross proceeds. The roughly ₹29.6 Cr OFS goes to the two selling promoter companies, and promoter and promoter-group holding falls from 100% to about 74.9%.",
  shareholding: [
    { holder: "Greta Industries Pte Limited, Singapore (promoter)", pct: 58.46 },
    { holder: "Orient Dealtrade Private Limited (promoter)", pct: 34.96 },
    { holder: "Narottamka Trade and Vyapaar Private Limited (promoter group)", pct: 6.54 },
    { holder: "Anup Goyal and other individuals (promoters and promoter group)", pct: 0.04 },
  ],
  sellers: [
    { name: "Greta Industries Pte Limited (promoter)", detail: "47,00,000 shares, ~₹26.79 Cr at the upper band; average cost ₹2.86 a share." },
    { name: "Orient Dealtrade Private Limited (promoter)", detail: "5,00,000 shares, ~₹2.85 Cr; average cost ₹2.86." },
  ],

  peers: [
    { name: "KRBL", ticker: "KRBL", note: "Named in the CARE report as one of India's large rice companies; a branded basmati business with much higher margins, so not like for like." },
    { name: "LT Foods", ticker: "LTFOODS", note: "Named in the CARE report among the large rice companies; branded basmati and non-basmati rice sold worldwide." },
    { name: "Chaman Lal Setia Exports", note: "In the DRHP's listed peer set: a rice miller and exporter of similar revenue. Not a covered company, so no figures are shown." },
    { name: "GRM Overseas", note: "In the DRHP's listed peer set: a rice exporter of similar revenue. Not a covered company, so no figures are shown." },
    { name: "Sarveshwar Foods", note: "In the DRHP's listed peer set: a rice processor and exporter. Not a covered company, so no figures are shown." },
  ],
  valuationNote:
    "At the ₹57 upper band Shriram is valued at ~18.5x FY26 earnings after the issue (~14.8x on pre-issue shares) and under half its FY26 revenue. The two branded rice companies in the table earn far higher margins, so their multiples are not a direct guide for a bulk exporter; the closer peers named in the DRHP are not covered companies, so the table has no figures for them.",

  strengths: [
    { title: "Plants near the crop and the port", body: "An integrated mill at Nagpur and a newer processing plant near Kandla port, together about 3.4 lakh tonnes of yearly capacity and roughly 1 lakh tonnes of storage, with room to expand." },
    { title: "Trading and processing together", body: "It can ship rice bought ready from other mills or process paddy and raw rice itself, which lets it meet different grain, quality and packing needs without owning all the capacity." },
    { title: "Third-party labels and repeat buyers", body: "Exports are packed under customers' own brands in several bag formats, and the RHP cites long-standing customer relationships with a high retention rate." },
    { title: "Track record of growth", body: "Revenue rose from ₹666 Cr in FY24 to ₹1,346 Cr in FY26 and customers from 125 to 242, supported by a network of procurement agents and brokers." },
  ],
  risks: [
    { risk: "Export and policy dependence: 87% of sales are exports of a few non-basmati rice types, India's 2023 ban and duty halved FY24 revenue (DRHP), and China suspended the company's export registration in March 2026", mitigant: "India removed the export duty and minimum export price in October 2024, and the company shipped to 21 countries in FY26", severity: "high" },
    { risk: "Thin margins and rising debt: the EBITDA margin is about 4%, borrowings rose from ₹162.8 Cr to ₹254.5 Cr in the June 2026 quarter, and cash from operations was ₹-69.8 Cr in that quarter", mitigant: "₹70 Cr of the fresh issue repays borrowings, and lowering debt is a stated strategy", severity: "high" },
    { risk: "Customer concentration and slower collections: the top 10 customers gave 76.9% of June 2026 quarter revenue (the largest 14.0%), and debtor days rose from 32 in FY25 to 98", mitigant: "Customer count rose to 242 in FY26 from 165 in FY25", severity: "high" },
    { risk: "No institutional price check: there is no anchor portion and at most 1% of the net offer is for institutional buyers, which the RHP itself says may make the share price more volatile after listing", mitigant: "None in the structure; at least 70% of the net offer is for retail investors and 29% for non-institutional bidders", severity: "medium" },
    { risk: "Group and controls: the RHP flags risks from its association with the Greta Group, the auditors noted mismatches between statements filed with banks and the books in FY25 and FY26 and a weak internal audit system, and there are 142 tax proceedings involving ₹10.6 Cr", mitigant: "The FY26 mismatches were described as non-material, and the RHP reports no criminal or regulatory proceedings against the company", severity: "medium" },
  ],

  outlook: {
    bull: "Export rules stay open, the Kachchh plant raises the share of own-processed rice and with it the margin, debt falls after the issue, and customers pay faster, so earnings grow from a low multiple.",
    base: "Volumes hold near FY26 levels, margins stay around 4%, borrowings move with the rice buying season, and profit tracks tonnage and spreads from year to year.",
    bear: "A new export curb, a large buyer country closing its door or a customer default hits a business with little margin to absorb it, as FY24 showed, and debt rises again.",
  },
  sources: [
    { title: "Shriram Food Industry Limited - Red Herring Prospectus filing (23 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/shriram-food-industry-limited-red-herring-prospectus_106436.html", year: "2026" },
    { title: "Shriram Food Industry Limited - Abridged Prospectus of the RHP dated 19 Dec 2026", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/Shriram%20Food%20Industry%20Limited%20%20-%20AP_p.pdf", year: "2026" },
    { title: "Shriram Food Industry Limited - Draft Red Herring Prospectus (11 Sep 2025)", source: "Shriram Food Industry", url: "https://www.shriramfood.com/wp-content/uploads/2025/09/SFIL_DRHP_11092025_compressed.pdf", year: "2025" },
    { title: "Shriram Food Industry IPO dates, price band, issue size and financials", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/shriram-food-industry-ipo/2613/", year: "2026" },
    { title: "Rice exporter Shriram Food Industry gears up for ₹150.5 crore IPO, price band set at ₹52-57", source: "Free Press Journal", url: "https://freepressjournal.in/business/rice-exporter-shriram-food-industry-gears-up-for-1505-crore-ipo-price-band-set-at-52-57", year: "2026" },
  ],
};
