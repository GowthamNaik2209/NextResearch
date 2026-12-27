import type { IpoReport } from "./types";

// Baanganga Gold & Diamond (I) Ltd. Figures from the draft abridged prospectus on SEBI's site (the
// company's own summary of its DRHP dated 25 Sep 2026; restated consolidated financial information and
// the CareEdge industry report it commissioned) unless a field names another source. Production,
// utilisation, staff, the plants and the firm's history are from Chittorgarh's summary of the DRHP; the
// wholesale market size, market share and organised share from the Free Press Journal (PTI) and Angel
// One; India's gold jewellery demand from the World Gold Council as reported by The Tribune (PTI).
// SEBI's observations (22-23 Dec 2026) per PTI, IPO Guru and Chittorgarh. Status as of 27 Dec 2026.
export const baangangaGoldDiamond: IpoReport = {
  slug: "baanganga-gold-diamond",
  name: "Baanganga Gold & Diamond",
  legalName: "Baanganga Gold & Diamond (I) Limited",
  icon: "BGD",
  sectorLabel: "Gold jewellery manufacturing (B2B)",
  sectorSlug: "consumerbrands",
  tagline: "A Mumbai maker of gold jewellery for the big retail chains, planning a ₹720 Cr issue mostly to fund working capital",
  asOf: "Dec 2026",

  status: {
    stage: "approved",
    label: "SEBI approved",
    detail:
      "The DRHP is dated 25 Sep 2026 and went up on SEBI's site on 5 Oct. SEBI issued its observations on 23 Dec 2026 (Chittorgarh and IPO Guru; PTI reported 22-23 Dec), which lets the company file a red herring prospectus within 12 months. No price band, lot size or dates have been announced, and a pre-IPO placement of up to ₹108 Cr may reduce the fresh issue.",
  },
  timeline: [
    { date: "25 Sep 2026", event: "DRHP dated: fresh issue up to ₹540 Cr + offer for sale up to ₹180 Cr", done: true },
    { date: "5 Oct 2026", event: "DRHP and draft abridged prospectus published on SEBI's site", done: true },
    { date: "23 Dec 2026", event: "SEBI observations issued (Chittorgarh, IPO Guru; PTI reports 22-23 Dec)", done: true },
    { date: "By 23 Dec 2027", event: "Red herring prospectus with price band and dates, within the 12-month window", done: false },
  ],

  issue: {
    size: "Up to ₹720 Cr (as filed)",
    totalCr: 720,
    freshCr: 540,
    ofsCr: 180,
    priceBand: null,
    lotSize: null,
    faceValue: "₹5",
    valuation: null,
    valuationCr: null,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["DAM Capital Advisors"],
    registrar: "KFin Technologies",
  },

  stance: {
    label: "Big sales, thin margins",
    tone: "neutral",
    line: "Revenue rose 79% in FY26 to ₹3,626 Cr and profit tripled, but this is a low-margin business (3.08% after tax) that sells almost only gold jewellery, gets half its revenue from five clients and needs ever more working capital as gold gets costlier.",
  },
  keyStats: [
    { label: "Issue size (as filed)", value: "₹720 Cr", sub: "₹540 Cr fresh + ₹180 Cr offer for sale by two promoters" },
    { label: "Revenue from operations, FY26", value: "₹3,626 Cr", sub: "+78.9% YoY; kilograms sold rose 8.9%" },
    { label: "Profit after tax, FY26", value: "₹111.8 Cr", sub: "3.08% margin; ₹35.6 Cr in FY25" },
    { label: "Top 5 clients' share of revenue, FY26", value: "50.58%", sub: "59.78% in FY25; top 10 clients 59.92%" },
  ],
  thesis: [
    {
      title: "The workshop behind the jewellery chains",
      body: "Baanganga designs and makes plain gold, studded gold and diamond jewellery and sells it to other businesses. The draft names Joyalukkas, Novel Jewels (Aditya Birla Group), Malabar Gold and Diamonds, Kalyan Jewellers, Bhima and P N Gadgil Jewellers as clients. CareEdge estimates its share of India's wholesale gold jewellery manufacturing market at about 1.9% in FY26.",
    },
    {
      title: "Rupee sales grew far faster than weight sold",
      body: "It sold 3,917 kg in FY26 against 3,596 kg in FY25, up 8.9%, while revenue rose 78.9% to ₹3,626 Cr. EBITDA margin moved from 3.09% to 4.57% and profit from ₹35.6 Cr to ₹111.8 Cr. Gold jewellery was 99.67% of revenue, so results move with gold.",
    },
    {
      title: "Three-quarters of the new money is working capital",
      body: "₹405 Cr of the ₹540 Cr fresh issue is to fund working capital over FY27 to FY29. The ₹180 Cr offer for sale goes to two of the three promoters, who with the third hold 99.99% of the company today at a share cost of nil after bonus shares and a split.",
    },
  ],

  business: {
    narrative: [
      "The business began as founder Navratanmal Jeetmal Ganna's proprietorship, Baanganga Jewellers, in Mumbai and became a partnership in 1997; the present company was incorporated in 2022 (Chittorgarh's summary of the DRHP). It makes necklaces, bangles, rings, earrings, pendants, bracelets and chains, mainly in 18-carat and 22-carat gold, and held a bank of over 5 lakh designs in Jul 2026.",
      "It has three units in Mumbai covering 23,994 sq ft, the main one at Marol MIDC in Andheri East, with capacity to make 7,500 kg a year. Production in FY26 was 3,629 kg, 48.39% of capacity, by 402 in-house karigars (craftsmen) and 91 designers among 743 employees (Chittorgarh). Two units sit in subsidiaries, MNM Jewels and Baanganga Diamond.",
      "Clients are jewellery retail chains, wholesalers, distributors and single stores: 579 in India across 18 states and four union territories and 25 abroad in seven countries at Jul 2026. Some clients hand over their own gold to be made into jewellery; that job work was 23.17% of FY26 production, down from 29.88% in FY24. For the rest, Baanganga buys the gold and hedges its price.",
    ],
    segments: [
      { title: "Gold jewellery", metric: "₹3,614.4 Cr, 99.67% of FY26 revenue", body: "Plain and studded gold jewellery for weddings, occasions and daily wear. It was 99.34% of revenue in FY25 and 99.83% in FY24." },
      { title: "Diamond jewellery", metric: "₹11.9 Cr, 0.33% of FY26 revenue", body: "Diamond-studded pieces and solitaires, made through the subsidiary Baanganga Diamond. The draft lists higher-margin products as a growth plan." },
      { title: "Large retail chains", metric: "Top 5 clients: ₹1,834.3 Cr, 50.58%", body: "Large corporate jewellery chains gave more than half of revenue in each of the last three years (Chittorgarh). There are no long-term or exclusive contracts with clients." },
      { title: "Exports", metric: "12.08% of FY26 revenue", body: "Sales to Australia, the UAE, Malaysia, Qatar, Singapore, the USA and Oman. The export share has fallen from 18.27% in FY24 as domestic sales grew faster." },
    ],
    mix: {
      title: "Revenue from operations by market, FY26",
      source: "Draft abridged prospectus KPIs (export share 12.08%; the rest is domestic)",
      slices: [
        { label: "India", value: 87.92 },
        { label: "Exports (seven countries)", value: 12.08 },
      ],
    },
  },

  industry: {
    narrative: [
      "The CareEdge report in the draft puts India's gems and jewellery market at about ₹10.0L Cr in 2025, having grown 11.2% a year, and expects about ₹18.3L Cr by 2030 (12.8% a year). The wholesale gold jewellery market, where Baanganga sells, was about ₹2.18L Cr in 2025 and is projected at about ₹4.02L Cr by 2030 (PTI, citing the report). Hallmarking, GST and a preference for branded jewellery are moving sales to organised chains, its main clients.",
      "Weight and value have parted ways. The World Gold Council counted 430.5 tonnes of gold jewellery bought in India in 2025, down from 563.4 tonnes in 2024, yet the rupee value rose from ₹4.05L Cr to ₹4.54L Cr as prices climbed. A maker's revenue therefore rises with the gold price even when the weight sold barely grows, and so does the money tied up in stock.",
    ],
    chart: {
      title: "Gold jewellery bought in India",
      unit: "tonnes",
      source: "World Gold Council, Gold Demand Trends, as reported by The Tribune (PTI), Feb 2025 and Jan 2026",
      points: [
        { label: "2023", value: 575.8 },
        { label: "2024", value: 563.4 },
        { label: "2025", value: 430.5 },
      ],
    },
    snapshot: [
      { label: "India gems and jewellery market, 2025 (CareEdge)", value: "~₹10.0L Cr; ~₹18.3L Cr projected for 2030", tone: "pos" },
      { label: "Wholesale gold jewellery market, 2025 (CareEdge)", value: "~₹2.18L Cr; ~₹4.02L Cr projected for 2030", tone: "pos" },
      { label: "Organised share of jewellery retail (CareEdge)", value: "36.7% in 2025; 41.1% projected for 2030", tone: "pos" },
      { label: "Baanganga's share of wholesale gold jewellery making", value: "~1.9% in FY26 (CareEdge)", tone: "neutral" },
      { label: "India gold jewellery demand, 2025 (WGC)", value: "430.5 tonnes (-24%); value ₹4.54L Cr (+12%)", tone: "neutral" },
      { label: "Global gems and jewellery market (CareEdge)", value: "US$254.5bn in 2025; US$332.1bn projected for 2030", tone: "neutral" },
    ],
  },

  financials: {
    source: "Restated consolidated financial information in the draft abridged prospectus (DRHP dated 25 Sep 2026)",
    years: [
      { label: "FY24", revenue: 1348.52, ebitda: 46.42, pat: 24.58 },
      { label: "FY25", revenue: 2026.95, ebitda: 62.72, pat: 35.55 },
      { label: "FY26", revenue: 3626.29, ebitda: 165.76, pat: 111.78 },
    ],
    note: "Revenue grew 50.3% in FY25 and 78.9% in FY26 while kilograms sold grew 8.7% and 8.9%, so most of the rise is value per kg. Margins are thin by nature: gross margin was 5.77% and EBITDA margin 4.57% in FY26. The draft also gives unaudited pro forma combined figures (FY26 revenue ₹3,927.9 Cr, profit ₹115.5 Cr).",
  },

  kpi: {
    title: "Gold and diamond jewellery sold",
    unit: "kg",
    source: "Draft abridged prospectus KPIs (restated consolidated basis)",
    points: [
      { label: "FY24", value: 3308.14 },
      { label: "FY25", value: 3595.79 },
      { label: "FY26", value: 3917.36 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "4.57% (3.09% in FY25, 3.44% in FY24)", tone: "neutral" },
    { label: "PAT margin, FY26", value: "3.08% (1.75% in FY25)", tone: "neutral" },
    { label: "Return on average equity, FY26", value: "84.39% (59.99% in FY25), on a small equity base", tone: "pos" },
    { label: "Return on average capital employed, FY26", value: "49.46% (24.89% in FY25)", tone: "pos" },
    { label: "Net worth, Mar 2026", value: "₹187.9 Cr (₹77.0 Cr a year earlier)", tone: "neutral" },
    { label: "Total borrowings, Mar 2026", value: "₹214.1 Cr; net debt 1.19x equity (4.81x in FY24)", tone: "neutral" },
    { label: "Working capital days, FY26", value: "33 (46 in FY25, 48 in FY24)", tone: "pos" },
    { label: "Cash from operations, FY26", value: "₹41.6 Cr (₹22.1 Cr in FY25)", tone: "pos" },
  ],

  useOfProceeds: [{ label: "Working capital, over FY27 to FY29", valueCr: 405 }],
  proceedsNote:
    "₹405 Cr of the ₹540 Cr fresh issue is for working capital; the rest, after issue expenses, is for general corporate purposes, capped at 25% of gross proceeds. The draft says no bank or independent agency has appraised these needs. A pre-IPO placement of up to ₹108 Cr, if done, comes off the fresh issue. The ₹180 Cr offer for sale goes to the two selling promoters, not the company.",
  shareholding: [
    { holder: "Navratanmal Jeetmal Ganna (promoter, chairman)", pct: 39.99 },
    { holder: "Jinesh Navratanmal Ganna (promoter, whole-time director)", pct: 30 },
    { holder: "Vikas Navratanmal Ganna (promoter, managing director)", pct: 30 },
    { holder: "Promoter group and one other shareholder (8 shares)", pct: 0.01 },
  ],
  sellers: [
    { name: "Navratanmal Jeetmal Ganna (promoter, chairman)", detail: "Up to ₹120 Cr of shares; average cost nil after bonus shares and a split." },
    { name: "Jinesh Navratanmal Ganna (promoter, whole-time director)", detail: "Up to ₹60 Cr of shares; average cost nil after bonus shares and a split." },
  ],

  peers: [
    { name: "Sky Gold and Diamonds", ticker: "SKYGOLD", note: "The closest listed match: a Mumbai-area maker of gold jewellery that also sells to retail chains. In the draft's peer set as reproduced by Chittorgarh and Angel One." },
    { name: "Shanti Gold International", note: "In the draft's peer set as reproduced by Chittorgarh and Angel One: a Mumbai maker of gold jewellery for the trade. Not a covered company, so no figures are shown." },
    { name: "Shringar House of Mangalsutra", note: "In the draft's peer set as reproduced by Chittorgarh and Angel One: a maker of mangalsutras for jewellery chains. Not a covered company, so no figures are shown." },
    { name: "Shankesh Jewellers", note: "In the draft's peer set as reproduced by Chittorgarh and Angel One: a gold jewellery maker. Not a covered company, so no figures are shown." },
  ],
  valuationNote:
    "There is no price band yet, so the issue cannot be compared on price. When the band comes, set its multiple of FY26 profit (₹111.8 Cr) against Sky Gold in the table, the nearest business. The other three jewellery makers in the draft's peer set (as reproduced by Chittorgarh and Angel One; the draft's own table was not read) are not covered companies, so the table has no figures for them.",

  strengths: [
    { title: "A deep design bank", body: "Over 5 lakh designs at Jul 2026 from a team of 91 in-house designers, across necklaces, bangles, rings, earrings, pendants and chains." },
    { title: "Its own workshops and craftsmen", body: "Three integrated units in Mumbai with 402 in-house karigars cover design, making and quality checks, rather than relying on outside workshops." },
    { title: "Well-known clients, also abroad", body: "Supplies national chains such as Joyalukkas, Malabar, Kalyan and Novel Jewels, with 579 clients in India and 25 in seven other countries." },
    { title: "Growth with better returns", body: "Profit rose from ₹24.6 Cr in FY24 to ₹111.8 Cr in FY26, net debt fell from 4.81x to 1.19x of equity and cash from operations was positive in all three years." },
  ],
  risks: [
    { risk: "One product: gold jewellery was 99.67% of FY26 revenue, so gold prices, import duties and gold supply drive results, and the hedging it uses may not always work", mitigant: "About a quarter of production (23.17%) used gold supplied by clients, and the draft plans more higher-margin studded and diamond pieces", severity: "high" },
    { risk: "Working capital: the business needs large and growing funds for gold and stock, borrowings were ₹214.1 Cr, and no bank or agency has appraised the planned use of proceeds", mitigant: "₹405 Cr of the fresh issue funds working capital, and working capital days fell from 48 to 33 in two years", severity: "high" },
    { risk: "Client concentration: the top five clients gave 50.58% of FY26 revenue and the top 10 gave 59.92%, with no long-term or exclusive agreements", mitigant: "The shares were 63.75% and 71.51% in FY24, and the number of clients sold to rose from 256 to 461", severity: "medium" },
    { risk: "Supplier concentration: three suppliers gave 57.25% of raw material cost in FY26 (76.00% in FY25), without long-term supply agreements", mitigant: "The share was 48.85% in FY24, so it moves year to year, and about a quarter of the gold worked comes from clients themselves", severity: "medium" },
    { risk: "Thin margins and fast growth: profit after tax is about 3% of sales, so small slips in quality, returns or pricing matter, and the draft warns FY24-26 growth may not continue", mitigant: "EBITDA margin improved from 3.44% in FY24 to 4.57% in FY26", severity: "medium" },
  ],

  outlook: {
    bull: "Organised chains keep taking share and buying more from large makers, the fresh working capital lets Baanganga use more of its idle capacity, and studded and diamond pieces lift margins.",
    base: "The red herring prospectus arrives in 2027, weight sold keeps growing in single digits, revenue follows the gold price and margins stay in the low single digits.",
    bear: "Gold falls or swings sharply, a large chain cuts orders or brings making in-house, and working capital needs outrun the money raised.",
  },
  sources: [
    { title: "Baanganga Gold & Diamond (I) Limited - DRHP filing page", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/oct-2026/baanganga-gold-and-diamond-i-limited-drhp_105025.html", year: "2026" },
    { title: "Baanganga Gold & Diamond (I) Limited - Draft Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/oct-2026/Baanganga%20Gold%20&%20Diamond%20(I)%20Limited-Draft%20Abridged%20Prospectus_p.pdf", year: "2026" },
    { title: "Baanganga Gold, Vardaan Biotech secure Sebi's nod to launch IPOs", source: "Daily Pioneer (PTI)", url: "https://dailypioneer.com/business/baanganga-gold-secure-sebis-nod-to-launch-ipos", year: "2026" },
    { title: "Baanganga Gold & Diamond files draft papers with SEBI for ₹720 crore IPO", source: "Free Press Journal (PTI)", url: "https://www.freepressjournal.in/business/baanganga-gold-diamond-sets-sights-on-720-crore-ipo-jewellery-firm-files-draft-papers-with-sebi", year: "2026" },
    { title: "Baanganga Gold & Diamond (I) IPO details", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/baanganga-gold-diamond-ipo/3294/", year: "2026" },
    { title: "Baanganga Gold & Diamond (I) IPO details", source: "Angel One", url: "https://www.angelone.in/ipo/baanganga-gold-diamond-i-ipo", year: "2026" },
    { title: "Record-high prices pull India gold demand down 11 pc in 2025: WGC", source: "The Tribune (PTI)", url: "https://www.tribuneindia.com/news/business/record-high-prices-pull-india-gold-demand-down-11-pc-in-2025-wgc/", year: "2026" },
    { title: "Jewellery demand down by 11 pc in 2024: WGC", source: "The Tribune (PTI)", url: "https://www.tribuneindia.com/news/business/buying-by-central-banks-leads-to-record-global-gold-demand-jewellery-demand-down-by-11-pc-in-2024-wgc/amp", year: "2025" },
  ],
};
