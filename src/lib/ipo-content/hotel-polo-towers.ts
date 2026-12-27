import type { IpoReport } from "./types";

// Hotel Polo Towers Ltd. Figures from the abridged prospectus of the RHP dated 11 Dec 2026 (on SEBI's
// site; restated consolidated, with the Horwath HTL report it commissioned) unless a field names
// another source. Price band, lot, rupee issue sizes, share counts, anchor book and dates from
// Chittorgarh, cross-checked with Kotak Neo and Business Today; the NSE opening price from Chittorgarh
// and IPO Guru. Pipeline, lease and Rose Valley detail from Samco's and Multibagg's summaries of the
// RHP. Listed on 24 Dec 2026 as HOTELPOLO; the ticker is not in the company table yet, so `ticker`
// is left out and the stage is authored as "upcoming" (the dates roll it to listed).
// Status as of 28 Dec 2026.
export const hotelPoloTowers: IpoReport = {
  slug: "hotel-polo-towers",
  name: "Hotel Polo Towers",
  legalName: "Hotel Polo Towers Limited",
  icon: "HPT",
  sectorLabel: "Hotels & resorts",
  sectorSlug: "hotels",
  tagline: "A Shillong-based hotel group with eight hotels, five of them in Northeast India, which raised ₹418 Cr at a ~₹1,801 Cr valuation",
  asOf: "Dec 2026",
  ticker: "HOTELPOLO",

  status: {
    stage: "listed",
    label: "Listed 24 Dec",
    detail: "",
  },
  timeline: [
    { date: "Sep 2025", event: "DRHP filed with SEBI (reported 29 Sep 2025)", done: true },
    { date: "22 Dec 2025", event: "In-principle listing approvals from BSE and NSE", done: true },
    { date: "11 Dec 2026", event: "RHP filed: fresh issue up to ₹250 Cr + OFS of 62.69 lakh promoter shares; price band later set at ₹255-268, lot of 55 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "16 Dec 2026", open: "17 Dec 2026", close: "21 Dec 2026", allotment: "22 Dec 2026", listing: "24 Dec 2026" },
    anchor: { amountCr: 125.4 },
    listing: { nse: 240 },
  },

  issue: {
    issuePrice: 268,
    size: "₹418 Cr at the ₹268 upper band (1.56 crore shares)",
    totalCr: 418,
    freshCr: 250,
    ofsCr: 168,
    ofsShares: "62,68,652 shares",
    priceBand: "₹255 - 268",
    lotSize: "55 shares (₹14,740 at the upper band)",
    faceValue: "₹2",
    valuation: "~₹1,801 Cr post-issue market cap at the ₹268 issue price (6,72,01,358 shares)",
    valuationCr: 1801,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "NSE, BSE",
    leadManagers: ["Equirus Capital", "Motilal Oswal Investment Advisors"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "Northeast niche, small base, ~83x earnings",
    tone: "neutral",
    line: "Polo is the largest hotel group in the seven Northeast states by number of hotels and earns EBITDA margins above 40%, but it is small (459 rooms, ₹131 Cr of FY26 revenue), profit was flat in FY26, and the issue price was ~83x FY26 earnings after the issue.",
  },
  keyStats: [
    { label: "Issue size", value: "₹418 Cr", sub: "₹250 Cr fresh + ₹168 Cr offer for sale by the four promoters" },
    { label: "Valuation at issue price", value: "~₹1,801 Cr", sub: "~83x FY26 PAT and ~13.7x FY26 revenue, post-issue" },
    { label: "Revenue, FY26", value: "₹131.3 Cr", sub: "+11.3% YoY; PAT ₹21.7 Cr (₹22.1 Cr in FY25)" },
    { label: "Rooms, Sep 2026", value: "459 keys", sub: "eight hotels and resorts; plan to pass 1,200 keys" },
  ],
  thesis: [
    {
      title: "A hotel chain built where chains are scarce",
      body: "Five of its eight hotels are in Meghalaya, Tripura and Nagaland. The Horwath HTL report in the RHP says Northeast India has 8% of India's land area but 1.2% of its chain-affiliated rooms, and that tourist arrivals to the region grew 7.9% a year between 2019 and 2025.",
    },
    {
      title: "High margins on a small base",
      body: "FY26 EBITDA was ₹57.8 Cr on ₹137.1 Cr of total income, a 42% margin, with rooms 46% and food and beverage 40% of revenue. Occupancy was 68% and the average room rate ₹5,685. PAT, at ₹21.7 Cr, was slightly below FY25.",
    },
    {
      title: "Growth depends on building, mostly on leased land",
      body: "The company plans to grow from 459 to over 1,200 rooms. The fresh issue part-funds a 125-room hotel in Dimapur and interiors for one in Aizawl. Summaries of the RHP say every operating hotel stands on leased, sub-leased or licensed land and that Dimapur is scheduled to open in Jan 2030.",
    },
  ],

  business: {
    narrative: [
      "Hotel Polo Towers, incorporated in 1986 and run by the Tibrewalla family, develops, owns, operates and manages upscale and midscale hotels and resorts in Northeast, East and North India under the Polo and Max brands. Its eight properties are in Shillong and Cherrapunjee (Meghalaya), Agartala and Melaghar (Tripura), Kohima (Nagaland), Kolkata (a floating hotel on the Hooghly), Prayagraj and Jabalpur.",
      "It had 459 rooms at Sep 2026, with 16 cafes and restaurants inside the hotels and five standalone outlets. Guests are leisure and business travellers, companies, government officials and wedding and event organisers. It is also developing smaller upscale properties under a new brand, Chapter by Polo.",
      "Business is seasonal: the second half of the year, with holidays, festivals, weddings and conferences, is stronger. Multibagg's reading of the RHP puts occupancy at 74.3% in Oct 2025 to Mar 2026 against 62.5% in the six months before.",
    ],
    segments: [
      {
        title: "Rooms",
        metric: "₹60.0 Cr, FY26 (45.7% of revenue)",
        body: "Room nights across eight hotels; average room rate rose from ₹4,798 in FY24 to ₹5,685 in FY26 and ₹6,436 in Q1 FY27.",
      },
      {
        title: "Food and beverage",
        metric: "₹52.3 Cr, FY26 (39.8%)",
        body: "Restaurants, cafes, bars, banquets, weddings, conferences and outdoor catering; down slightly from ₹53.4 Cr in FY25.",
      },
      {
        title: "Other operating revenue",
        metric: "₹19.0 Cr, FY26 (14.4%)",
        body: "Rental income, spa services, tours and travel; nearly doubled from ₹9.7 Cr in FY25.",
      },
      {
        title: "Projects under development",
        metric: "Over 1,200 keys planned",
        body: "A 125-room hotel in Dimapur, a hotel in Aizawl, expansion of the Lakeside Resort at Melaghar and Chapter by Polo properties, in phases to 2030 (dates and room counts per Samco and Multibagg).",
      },
    ],
    mix: {
      title: "Revenue from operations by source, FY26",
      source: "RHP abridged prospectus (11 Dec 2026)",
      slices: [
        { label: "Rooms", value: 45.74 },
        { label: "Food and beverage", value: 39.81 },
        { label: "Other operating revenue", value: 14.44 },
      ],
    },
  },

  industry: {
    narrative: [
      "India had 2.24 lakh hotel rooms run by chains at the end of Aug 2026, per the Horwath HTL report in the RHP. Demand for chain hotels rose from 61,000 rooms a day in FY15 to 1.37 lakh in the year to Aug 2026. Travel and tourism added ₹23L Cr to the economy in 2025, 6.6% of GDP, and the World Travel & Tourism Council expects ₹45.9L Cr by 2036.",
      "The Northeast is the thinnest market: 8% of India's area, 1.2% of chain rooms. With 5,500 rooms announced, the report projects chain supply there to grow 27.7% a year to FY31, the fastest of any region, if the pipeline is delivered. That is both the opportunity for an early mover and new competition for it.",
    ],
    chart: {
      title: "Chain-affiliated hotel rooms in India",
      unit: "'000 rooms",
      source: "Horwath HTL report in the Hotel Polo Towers RHP (Aug 2026 figure from the abridged prospectus; FY15 and the FY31 projection, which assumes every announced hotel is built, are from a Multibagg article that does not name its source)",
      points: [
        { label: "FY15", value: 108 },
        { label: "Aug 2026", value: 224 },
        { label: "FY31P", value: 365, projected: true },
      ],
    },
    snapshot: [
      { label: "Chain hotel demand", value: "61,000 rooms a day in FY15; 1.37 lakh in the year to Aug 2026", tone: "pos" },
      { label: "Northeast share of chain rooms", value: "1.2%, on 8% of India's area", tone: "pos" },
      { label: "Northeast tourist arrivals, 2019-25", value: "7.9% CAGR", tone: "pos" },
      { label: "Northeast chain supply growth to FY31", value: "27.7% CAGR projected; 5,500 rooms in the pipeline", tone: "neutral" },
      { label: "Domestic travel visits, 2025", value: "429 crore" },
      { label: "Travel and tourism in GDP, 2025", value: "₹23L Cr (6.6%); ₹45.9L Cr forecast for 2036" },
    ],
  },

  financials: {
    source: "Restated consolidated financial information, RHP (11 Dec 2026); EBITDA includes other income",
    years: [
      { label: "FY24", revenue: 89.93, ebitda: 35.8, pat: 12.0 },
      { label: "FY25", revenue: 117.97, ebitda: 55.14, pat: 22.09 },
      { label: "FY26", revenue: 131.26, ebitda: 57.75, pat: 21.67 },
      { label: "Q1 FY27", revenue: 38.89, ebitda: 21.22, pat: 9.58, partial: true },
    ],
    note: "Revenue grew 31% in FY25 and 11% in FY26, while profit slipped slightly in FY26 as borrowings rose from ₹48.3 Cr to ₹71.2 Cr. Q1 FY27 is one quarter and is not annualised; the number of operating hotels in the KPIs moved between seven and nine over these periods, so years are not like for like.",
  },

  kpi: {
    title: "Average room rate",
    unit: "₹ per night",
    source: "RHP abridged prospectus KPIs (Q1 FY27: ₹6,436)",
    points: [
      { label: "FY24", value: 4798 },
      { label: "FY25", value: 5252 },
      { label: "FY26", value: 5685 },
    ],
  },
  ratios: [
    { label: "EBITDA margin (on total income)", value: "42.1% FY26 · 44.6% FY25 · 37.0% FY24", tone: "pos" },
    { label: "PAT margin (on total income)", value: "15.8% FY26 · 17.9% FY25" },
    { label: "Average occupancy", value: "68.3% FY26 · 79.1% Q1 FY27" },
    { label: "Total revenue per available room", value: "₹7,512 FY26 · ₹7,257 FY25", tone: "pos" },
    { label: "Return on net worth, FY26", value: "16.6% (19.7% in FY25)" },
    { label: "Return on capital employed, FY26", value: "15.0%" },
    { label: "Net debt", value: "₹63.6 Cr at Mar 2026 · ₹68.3 Cr at Jun 2026 (₹42.4 Cr at Mar 2025)", tone: "neutral" },
    { label: "EPS / net asset value per share, FY26", value: "₹3.40 / ₹22.55" },
  ],

  useOfProceeds: [
    { label: "Dimapur hotel project (part-financing)", valueCr: 54.38 },
    { label: "Repayment of the company's borrowings", valueCr: 29.3 },
    { label: "Hotel interiors for Polo Hotel, Aizawl", valueCr: 24.08 },
    { label: "Upgrades at three subsidiaries' properties (Woodstock, Manor Floatel, HPT Orchid Resort)", valueCr: 21.7 },
    { label: "Repayment of HPT Orchid Resort's borrowings", valueCr: 12.1 },
    { label: "Lakeside Resort project, Melaghar", valueCr: 8.5 },
    { label: "Room and public-area upgrade at Hotel Polo Towers, Shillong", valueCr: 4.33 },
  ],
  proceedsNote:
    "₹154.39 Cr of the ₹250 Cr fresh issue is earmarked above: ₹112.99 Cr for new and upgraded hotels and ₹41.4 Cr to repay loans. The rest, after the company's share of issue expenses, is for acquisitions not yet identified and general corporate purposes, together capped at 35% of the gross fresh proceeds. The ₹168 Cr offer for sale goes to the four promoters, not the company. Samco's summary of the RHP notes that Dimapur had no definitive agreements in place and no equipment on order.",
  shareholding: [
    { holder: "Kishan Tibrewalla (promoter, chairman)", pct: 31.29 },
    { holder: "Prem Tibrewalla (promoter)", pct: 24.15 },
    { holder: "Deval Tibrewalla (promoter, CEO)", pct: 23.3 },
    { holder: "Kishan Tibrewalla HUF (promoter)", pct: 21.26 },
  ],
  sellers: [
    { name: "Kishan Tibrewalla HUF (promoter)", detail: "27,38,470 shares, ~₹73.39 Cr at ₹268; average cost ₹0.35 a share" },
    { name: "Kishan Tibrewalla (promoter, chairman)", detail: "14,60,520 shares, ~₹39.14 Cr; average cost ₹0.16" },
    { name: "Prem Tibrewalla (promoter)", detail: "14,60,520 shares, ~₹39.14 Cr; average cost ₹0.21" },
    { name: "Deval Tibrewalla (promoter, CEO)", detail: "6,09,142 shares, ~₹16.33 Cr; average cost ₹0.14. The promoters' combined stake falls from 100% to 76.79%" },
  ],

  peers: [
    { name: "Indian Hotels Company", ticker: "INDHOTEL", note: "In the RHP's peer set as summarised by Samco; India's largest hotel company, many times Polo's size" },
    { name: "ITC Hotels", ticker: "ITCHOTELS", note: "In the RHP's peer set; a large luxury and upscale chain" },
    { name: "EIH (Oberoi)", ticker: "EIHOTEL", note: "In the RHP's peer set; luxury hotels" },
    { name: "Lemon Tree Hotels", ticker: "LEMONTREE", note: "In the RHP's peer set; the closest by price point, a midscale and upscale chain" },
    { name: "Apeejay Surrendra Park Hotels", ticker: "PARKHOTELS", note: "In the RHP's peer set; a Kolkata-based upscale chain with a large food and beverage business" },
  ],
  valuationNote:
    "At the ₹268 issue price Polo was valued at ~83x FY26 earnings after the issue (~47x on annualised Q1 FY27 profit, per Chittorgarh, though the first quarter was unusually strong) and ~13.7x FY26 revenue. Every listed hotel company in the table is far larger; compare their multiples there. Leela Palaces, also in the RHP's peer set, is not in the table. The shares opened at ₹240 on NSE on 24 Dec 2026, below the issue price.",

  strengths: [
    {
      title: "Largest hotel group in the seven Northeast states",
      body: "By number of hotels, per the RHP, in a region the Horwath HTL report says has few chain hotels and fast-growing tourist arrivals.",
    },
    {
      title: "Well-placed properties",
      body: "Hotels in state capitals and tourist centres such as Shillong, Cherrapunjee, Agartala and Kohima, plus a floating hotel in Kolkata, each sold as a distinct stay.",
    },
    {
      title: "Food and beverage as a second engine",
      body: "Restaurants, banquets and catering bring about 40% of revenue, from local residents and events as well as hotel guests.",
    },
    {
      title: "Profitable, with a visible pipeline",
      body: "EBITDA margins of 37-45% over FY24-26 and a pipeline of projects across the Northeast meant to take the portfolio past 1,200 rooms.",
    },
  ],
  risks: [
    {
      risk: "Rose Valley inquiries: the company and promoters sold Chocolate Hotels to a Rose Valley group entity for ₹92.02 Cr; the SFIO, the Enforcement Directorate and the CBI have since sent notices or summons, and ED restrictions on certain bank accounts are still under challenge",
      mitigant: "The RHP says no allegations have been brought or charges framed against the company, the promoters or the promoter group member",
      severity: "high",
    },
    {
      risk: "Concentration in Northeast India: five of eight hotels are there, exposing revenue to regional unrest, weather, infrastructure disruption and tourism restrictions",
      mitigant: "Three hotels are in Kolkata, Prayagraj and Jabalpur",
      severity: "high",
    },
    {
      risk: "Leased land and project execution: hotels and projects sit on leased, licensed or concession land, and new builds face land handover, approval, cost and timing risk",
      mitigant: "Lease terms run 10 to 60 years per summaries of the RHP, and ₹113 Cr of the fresh issue part-funds the projects",
      severity: "medium",
    },
    {
      risk: "Past SEBI action: a ₹5 lakh penalty in Jun 2019 for reversal trades in illiquid BSE stock options, which the company paid late, in Oct 2019, with interest",
      mitigant: "The penalty and the interest have been paid",
      severity: "low",
    },
    {
      risk: "Seasonal and small: demand peaks in the second half of the year, about 40% of revenue depends on food and beverage, and part of the bookings come through online travel agents who can raise commissions",
      mitigant: "Average room rate and revenue per available room rose in each of FY25 and FY26",
      severity: "medium",
    },
  ],

  outlook: {
    bull: "Northeast tourism keeps growing, room rates keep rising, the Lakeside, Aizawl and Dimapur projects open on time, and profit grows fast enough to make the issue multiple look reasonable.",
    base: "Existing hotels grow at high single digits, debt falls after the repayments, but new rooms arrive only gradually to 2030, so earnings stay small against a ~₹1,800 Cr valuation.",
    bear: "Projects on leased land are delayed or cost more, new chain supply in the Northeast competes on rates, the Rose Valley matter resurfaces, and the shares stay below the issue price.",
  },
  sources: [
    { title: "Hotel Polo Towers Limited - abridged prospectus of the RHP (11 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/Hotel%20Polo%20Towers%20Limited-p_p.pdf", year: "2026" },
    { title: "Hotel Polo Towers IPO details: dates, price band, issue size, anchor, listing", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/hotel-polo-towers-ipo/2649/", year: "2026" },
    { title: "Hotel Polo Towers IPO sets ₹255-268 price band for ₹418 crore issue", source: "Kotak Neo", url: "https://www.kotakneo.com/news/ipos/hotel-polo-towers-ipo-sets-255-268-price-band-for-418-crore-issue-opening-17-december-2026-valued-at-1801-crore/", year: "2026" },
    { title: "Hotel Polo Towers Ltd IPO: business overview, peers and risks", source: "Samco", url: "https://www.samco.in/knowledge-center/articles/hotel-polo-towers-ltd-ipo-date-price-gmp-review-details/", year: "2026" },
    { title: "Hotel Polo Towers IPO RHP analysis: Rs 250 crore fresh issue", source: "Multibagg", url: "https://www.multibagg.ai/market-pulse/articles/ipo/analyse-hotel-polo-towers-ipo-rhp-cmxk0bjmn0000ffo5mh0jefpd", year: "2026" },
    { title: "Private developers and investors own 77% of chain hotel rooms (Hotel Polo Towers RHP)", source: "Multibagg", url: "https://www.multibagg.ai/market-pulse/articles/ipo/private-developers-and-investors-own-rhp-cmxk0xzm0000fffo5yn48ynlp", year: "2026" },
    { title: "IPO listings this week (21-25 Dec 2026)", source: "IPO Guru", url: "https://www.ipoguru.in/news/ipo-listings-this-week-21-25-december-2026", year: "2026" },
    { title: "Hotel Polo Towers, Bombay Coated, APPL Containers file IPO papers with SEBI", source: "The Week (PTI)", url: "https://www.theweek.in/wire-updates/business/2025/09/29/dcm102-biz-ipo-hotel-polo.html", year: "2025" },
  ],
};
