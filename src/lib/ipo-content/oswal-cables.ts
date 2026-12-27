import type { IpoReport } from "./types";

// Oswal Cables Ltd. Figures from the RHP dated 21 Dec 2026 (company website copy; restated statements,
// with the Frost & Sullivan industry report it commissioned) and its corrigendum of 23 Dec 2026, which
// changes no amounts, unless a field names another source. Price band, lot, share counts at the band,
// allotment and listing dates from Chittorgarh, cross-checked with News24 (23 Dec 2026). Net worth and
// borrowings by year from Chittorgarh's restated table, which matches the RHP's debt-to-equity ratios.
// Status as of 28 Dec 2026.
export const oswalCables: IpoReport = {
  slug: "oswal-cables",
  name: "Oswal Cables",
  legalName: "Oswal Cables Limited",
  icon: "OCL",
  sectorLabel: "Power conductors and cables",
  sectorSlug: "transmission",
  tagline: "A 55-year-old Jaipur maker of overhead power conductors and cables raising ₹435 Cr (₹300 Cr fresh) at a ~₹2,303 Cr valuation, as US exports lift its sales",
  asOf: "Dec 2026",

  status: {
    stage: "upcoming",
    label: "Opens 28 Dec",
    detail: "",
  },
  timeline: [
    { date: "30 Sep 2025", event: "DRHP filed with SEBI", done: true },
    { date: "19 Jan 2026", event: "SEBI final observation letter", done: true },
    { date: "21 Dec 2026", event: "RHP filed: ₹300 Cr fresh issue + 1,27,36,000-share OFS; price band later set at ₹100-106, lot of 141 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "24 Dec 2026", open: "28 Dec 2026", close: "30 Dec 2026", allotment: "31 Dec 2026", listing: "4 Jan 2027" },
  },

  issue: {
    size: "₹435 Cr at the ₹106 upper band (about 4.10 crore shares)",
    totalCr: 435,
    freshCr: 300,
    ofsCr: 135,
    ofsShares: "1,27,36,000 shares",
    priceBand: "₹100 - 106",
    lotSize: "141 shares (₹14,946 at the upper band)",
    faceValue: "₹5",
    valuation: "~₹2,303 Cr post-issue market cap at the ₹106 upper band (21,73,01,886 shares)",
    valuationCr: 2303,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35%",
    exchanges: "BSE, NSE",
    leadManagers: ["Pantomath Capital Advisors"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "Grid build-out supplier, leaning on US orders",
    tone: "neutral",
    line: "Sales in the six months to Sep 2026 (₹646.8 Cr) already beat all of FY26 because exports to North America jumped, and the fresh money builds a cable plant five times today's capacity. But FY26 itself was flat, cash flow was negative, debt is 1.7x equity and the price is ~80x FY26 earnings.",
  },
  keyStats: [
    { label: "Issue size", value: "₹435 Cr", sub: "₹300 Cr fresh + ₹135 Cr offer for sale by four promoter-group members" },
    { label: "Valuation at upper band", value: "~₹2,303 Cr", sub: "~80x FY26 PAT; ~26x if the Apr-Sep 2026 profit is doubled, post-issue" },
    { label: "Revenue, Apr-Sep 2026", value: "₹646.8 Cr", sub: "More than FY26's ₹614.8 Cr; PAT ₹44.2 Cr vs ₹28.9 Cr for FY26" },
    { label: "Exports, Apr-Sep 2026", value: "66.9% of revenue", sub: "40.6% in FY26; North America was 71.3% of exports" },
  ],
  thesis: [
    {
      title: "A conductor maker for the grid build-out",
      body: "Oswal makes the bare aluminium conductors strung on transmission towers (up to 765 kV) and low-voltage cables, at Jaipur and Medak. Over 80% of revenue comes from power transmission and distribution. The RHP cites plans to grow India's transmission lines from 5.09 lakh to 6.48 lakh circuit km by FY2032 with ₹9.15 L Cr of spending.",
    },
    {
      title: "The recent jump is an export story",
      body: "FY26 revenue fell 2% and PAT 3%. Then April to September 2026 brought ₹646.8 Cr of sales and ₹44.2 Cr of profit, as North America rose to 71% of exports from 1% in FY24. The same shift pushed up receivables and stock, so FY26 operating cash flow was ₹-52.5 Cr.",
    },
    {
      title: "Fresh money builds a much larger cable plant",
      body: "₹178.7 Cr of the ₹300 Cr fresh issue goes to Jaipur Unit II at Mahindra World City, a ₹200.7 Cr project for medium- and low-voltage power cables, building wires and solar cables. It would take cable capacity from 28,200 km to 1,46,200 km a year. ₹48 Cr repays debt.",
    },
  ],

  business: {
    narrative: [
      "Oswal Cables was incorporated in Jaipur in 1971 and is run by the third generation of the Talera family; Puneet and Gaurav Talera are the promoters. It started with aluminium conductors, began exporting in 1992 (to Bangladesh), added a unit near Hyderabad in 2005 and began turnkey line and substation work in 2008. More than 50 utilities and contractors have approved it as a supplier, a process the RHP says takes 6 to 12 months each.",
      "Products are standard conductors (AAC, AAAC, ACSR), advanced high-temperature conductors (HTLS, ACSS, ACFR), aerial bunched cables, low-voltage aluminium and copper cables, railway signalling cables approved by the railways' standards body RDSO, and service and concentric cables. Buyers named in the RHP include KEC International, Vindhya Telelinks, Amara Raja Power Systems, Texmaco Rail, Ducab's Indian arm and Champion Wire & Cable. Raw material suppliers include Vedanta and APAR Industries.",
      "It exported to 24 countries over the last three and a half years. The US and Canada are now the largest market, and it is a key supplier to government projects in Mozambique. It also owns 4 MW of windmills and 7.5 MW of solar plants that sell power to utilities, and has won a contract to build and run a 100 MW / 200 MWh battery storage system at Bikaner, a business it has not done before.",
    ],
    segments: [
      { title: "Manufactured conductors and cables", metric: "84.5% of FY26 revenue (₹519.7 Cr)", body: "Made at Jaipur Unit I (80.4% of FY26 revenue) and Medak, Telangana. Capacity at Sep 2026: 28,000 tonnes of conductors and 28,200 km of cables a year." },
      { title: "Traded goods", metric: "10.9% of FY26 revenue (₹67.3 Cr)", body: "Products bought and resold to complete customer orders; ₹90.1 Cr in FY25 and ₹40.3 Cr in the six months to Sep 2026." },
      { title: "Turnkey (EPC) projects", metric: "2.5% of FY26 revenue (₹15.3 Cr)", body: "Transmission lines, substations, underground cabling and solar evacuation works using its own products; ₹32.5 Cr in the six months to Sep 2026." },
      { title: "Exports", metric: "40.6% of FY26 revenue; 66.9% in Apr-Sep 2026", body: "24 countries across five continents. North America was 45.4% of exports in FY26 and 71.3% (₹308.9 Cr) in April to September 2026; other large markets are Mozambique, Benin, Paraguay and Rwanda." },
      { title: "Jaipur Unit II (being built)", metric: "+1,18,000 km of cable capacity a year", body: "At Mahindra World City: 18,000 km of medium- and low-voltage power cables and 1,00,000 km of building wires and solar cables. Partial production of existing products has started." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations, by market",
      source: "RHP (21 Dec 2026), Our Business - domestic and international revenue",
      slices: [
        { label: "Exports", value: 40.56 },
        { label: "Southern India", value: 27.76 },
        { label: "Northern India", value: 26.11 },
        { label: "Western India", value: 3.54 },
        { label: "Scrap, export incentives and power sales", value: 2.03 },
      ],
    },
  },

  industry: {
    narrative: [
      "The Frost & Sullivan report commissioned for the IPO values India's transmission and distribution conductor market at ₹16,907 Cr in FY26 and expects ₹21,116 Cr by FY30, growth of 5.7% a year. The wider Indian wires and cables market is far larger and faster growing: ₹99,000 Cr in FY26, forecast at ₹1,88,100 Cr by FY30 (17.4% a year), which is the market the new Jaipur plant is aimed at.",
      "Demand comes from new transmission lines to carry renewable power out of states such as Rajasthan and Gujarat, the distribution upgrade scheme (RDSS), railway electrification, and replacing old lines with high-temperature conductors that carry more current on the same towers. The RHP names Dynamic Cables, Universal Cables, Diamond Power Infrastructure, APAR Industries and KEI Industries as key competitors. Orders from utilities are won by tender, usually by the lowest qualified bidder.",
    ],
    chart: {
      title: "India transmission and distribution conductor market",
      unit: "₹ thousand Cr",
      source: "Frost & Sullivan report (Dec 2026) in the Oswal Cables RHP; FY27 to FY30 are estimates and forecasts",
      points: [
        { label: "FY24", value: 15.0 },
        { label: "FY25", value: 15.94 },
        { label: "FY26", value: 16.91 },
        { label: "FY27F", value: 17.91, projected: true },
        { label: "FY28F", value: 18.94, projected: true },
        { label: "FY29F", value: 20.01, projected: true },
        { label: "FY30F", value: 21.12, projected: true },
      ],
    },
    snapshot: [
      { label: "Conductor market, FY26 (F&S)", value: "₹16,907 Cr, growing 5.7% a year to FY30", tone: "neutral" },
      { label: "Wires and cables market, FY26 (F&S)", value: "₹99,000 Cr, growing 17.4% a year to FY30", tone: "pos" },
      { label: "Transmission lines planned (CEA, in the RHP)", value: "5.09 lakh circuit km (Jun 2026) to 6.48 lakh by FY2032", tone: "pos" },
      { label: "Planned transmission spending to FY2032", value: "₹9.15 L Cr", tone: "pos" },
      { label: "Renewable capacity, FY26", value: "274.68 GW (76.38 GW in FY2014)", tone: "pos" },
      { label: "How utility orders are won", value: "Tenders, lowest qualified bidder", tone: "neutral" },
    ],
  },

  financials: {
    source: "RHP restated statements (21 Dec 2026); cross-checked with Chittorgarh",
    years: [
      { label: "FY24", revenue: 487.8, ebitda: 34.3, pat: 26.7 },
      { label: "FY25", revenue: 630.4, ebitda: 53.6, pat: 29.8 },
      { label: "FY26", revenue: 614.8, ebitda: 57.0, pat: 28.9 },
      { label: "H1 FY27", revenue: 646.8, ebitda: 67.4, pat: 44.2, partial: true },
    ],
    note: "H1 FY27 is the six months to 30 Sep 2026, not annualised. EBITDA excludes other income, as the RHP defines it. FY26 revenue dipped 2% while margins widened; the half-year jump came from exports, mainly to North America. The auditors' reports carried emphasis-of-matter paragraphs in each period.",
  },

  kpi: {
    title: "Conductors produced (Jaipur Unit I and Medak)",
    unit: "tonnes",
    source: "RHP capacity utilisation table (chartered engineer certificate, 21 Dec 2026); H1 FY27 is six months",
    points: [
      { label: "FY24", value: 13181 },
      { label: "FY25", value: 18212 },
      { label: "FY26", value: 16564 },
      { label: "H1 FY27", value: 11570 },
    ],
  },
  ratios: [
    { label: "EBITDA margin", value: "9.3% in FY26, 10.4% in H1 FY27 (7.0% in FY24)", tone: "pos" },
    { label: "PAT margin", value: "4.6% in FY26, 6.7% in H1 FY27", tone: "neutral" },
    { label: "Return on equity, FY26", value: "21.1% (27.4% in FY25, 33.9% in FY24)", tone: "neutral" },
    { label: "Net worth, Sep 2026", value: "₹181.8 Cr", tone: "neutral" },
    { label: "Total borrowings, Sep 2026", value: "₹314.1 Cr (debt / equity 1.73x; 1.09x in FY25)", tone: "neg" },
    { label: "Cash from operations, FY26", value: "₹-52.5 Cr (receivables up ₹98.3 Cr, stock up ₹45.3 Cr)", tone: "neg" },
    { label: "Top 10 customers", value: "57.8% of FY26 revenue; 78.8% in H1 FY27", tone: "neg" },
    { label: "EPS, FY26 (pre-issue shares)", value: "₹1.53 (~69x at the upper band)", tone: "neutral" },
  ],

  useOfProceeds: [
    { label: "New plant at Mahindra World City, Jaipur (Jaipur Unit II)", valueCr: 178.74 },
    { label: "Repay or prepay certain borrowings", valueCr: 48 },
  ],
  proceedsNote:
    "Of the ₹300 Cr fresh issue, ₹226.74 Cr has named uses; the RHP leaves general corporate purposes and issue expenses blank until pricing, with general corporate purposes capped at 25% of gross proceeds. The plant costs ₹200.72 Cr in all, part already spent from internal funds and a Yes Bank bridge loan that the issue money repays. The uses have not been appraised by a bank. The ₹135 Cr OFS goes to four promoter-group members, and promoter and promoter-group holding falls from 93.0% to about 75.0%.",
  shareholding: [
    { holder: "Puneet Talera (promoter)", pct: 30.37 },
    { holder: "Gaurav Talera (promoter)", pct: 30.37 },
    { holder: "Manak Chand Talera (promoter group)", pct: 8.33 },
    { holder: "Surendra Talera (promoter group)", pct: 8.33 },
    { holder: "Shakuntala and Madhu Talera (promoter group, 5.00% each)", pct: 10.0 },
    { holder: "Divya and Aarti Talera (promoter group, 2.80% each)", pct: 5.6 },
    { holder: "ValueQuest funds (bought Dec 2026)", pct: 4.0 },
    { holder: "Malabar funds (bought Dec 2026)", pct: 3.0 },
  ],
  sellers: [
    { name: "Manak Chand Talera (promoter group)", detail: "49,33,766 shares, ~₹52.30 Cr at the upper band, of his 1,57,50,000." },
    { name: "Surendra Talera (promoter group)", detail: "49,33,766 shares, ~₹52.30 Cr, of his 1,57,50,000." },
    { name: "Shakuntala Talera (promoter group)", detail: "14,34,234 shares, ~₹15.20 Cr, of her 94,50,000." },
    { name: "Madhu Talera (promoter group)", detail: "14,34,234 shares, ~₹15.20 Cr, of her 94,50,000." },
  ],

  peers: [
    { name: "Universal Cables", ticker: "UNIVCABLES", note: "In the RHP's listed peer table: an MP Birla group maker of power cables, larger than Oswal." },
    { name: "Diamond Power Infrastructure", ticker: "DIACABS", note: "In the RHP's peer set: makes both conductors and cables, the closest product overlap." },
    { name: "APAR Industries", ticker: "APARINDS", note: "In the RHP's listed peer table, and also one of Oswal's suppliers; a much larger maker of conductors, cables and speciality oils." },
    { name: "KEI Industries", ticker: "KEI", note: "In the RHP's listed peer table; a large maker of the power cables Oswal's new plant will produce." },
    { name: "Dynamic Cables", note: "In the RHP's listed peer table and also Jaipur-based: conductors and power cables for utilities. Not a covered company, so no figures are shown." },
  ],
  valuationNote:
    "At the ₹106 upper band Oswal is valued at ~80x FY26 earnings after the issue, or ~26x if the April to September 2026 profit is simply doubled (Chittorgarh's method), and ~3.7x FY26 revenue. Compare both with the listed cable and conductor makers in the table: which is the fairer yardstick depends on whether the export-led half year lasts. The promoters sold 7% to two funds at the same ₹106 in December 2026.",

  strengths: [
    { title: "Wide range up to 765 kV", body: "Eight types of conductors up to 765 kV and six categories of cables, customised by an in-house design team, with type tests at labs such as CPRI, ERDA and Kinectrics and a UL-audited Jaipur unit for the US market." },
    { title: "Approvals that are slow to win", body: "Approved and enlisted by more than 50 customers and by RDSO for railway cables. Each supplier registration needs audits and type tests, which the RHP argues keeps new entrants out and makes customers slow to switch." },
    { title: "Spread across markets and buyers", body: "Sells in 20 Indian states and union territories and 24 countries, to private contractors (85% of FY26 revenue) and public utilities, with repeat customers giving 78-84% of revenue." },
    { title: "Long customer and supplier ties", body: "Over 200 customers in the last three and a half years an average relationship of more than seven years with key customers, and over ten years with major suppliers such as Vedanta." },
  ],
  risks: [
    { risk: "Customer and market concentration: the top 10 customers gave 78.8% of revenue in April to September 2026 (the largest 21.6%), and North America alone was 71.3% of exports, so one country's demand, duties or credit terms can swing results", mitigant: "The top 10 were 57.8% in FY26, and the company plans more markets in the Middle East, Africa and South America", severity: "high" },
    { risk: "Cash and debt: operating cash flow was ₹-52.5 Cr in FY26 as export receivables with longer credit and stock built up, and borrowings rose from ₹118.4 Cr to ₹314.1 Cr in 18 months (1.73x equity)", mitigant: "₹48 Cr of the issue repays debt, and the ₹300 Cr fresh issue adds to a net worth of ₹181.8 Cr", severity: "high" },
    { risk: "Project risk: the new Jaipur plant multiplies cable capacity about five times and adds products Oswal has not sold before (medium-voltage cables, building wires, solar cables); some machinery is not yet ordered", mitigant: "Partial production of existing products has started, and ₹21.98 Cr had been spent from internal funds by Nov 2026", severity: "medium" },
    { risk: "Tender dependence and one plant: sales to public utilities swing between 12.7% and 40.9% of revenue with tender wins (success rate 14.5% in FY26), and Jaipur Unit I makes over 80% of revenue", mitigant: "Private customers were 85.3% of FY26 revenue, and Medak and the new Jaipur unit add locations", severity: "medium" },
    { risk: "New business and records: the 100 MW / 200 MWh Bikaner battery storage project is a first for the company and needs heavy capital, and the RHP notes some old corporate records and filings are untraceable or have discrepancies", mitigant: "The storage contract has a fixed tariff with payment security, and the company had an independent company secretary inspect the records", severity: "low" },
  ],

  outlook: {
    bull: "US and other export orders hold at the half-year pace, the Jaipur cable plant fills up as India's wires and cables market grows 17% a year, and debt falls, so earnings grow into the price quickly.",
    base: "Exports stay higher than before but uneven, domestic utility orders follow tenders, the new plant takes two to three years to fill, and margins stay near 9-10%, so the stock tracks delivery against the half-year run rate.",
    bear: "North American orders slow or face trade barriers, receivables stay stretched, the new plant runs well below capacity in a crowded cable market, and earnings fall back toward FY26's level, leaving a very high multiple.",
  },
  sources: [
    { title: "Oswal Cables Limited - Red Herring Prospectus (21 Dec 2026)", source: "Oswal Cables", url: "https://oswalcables.com/wp-content/uploads/2026/12/RHP.pdf", year: "2026" },
    { title: "Oswal Cables Limited - RHP filing and abridged prospectus", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/oswal-cables-limited-rhp_106412.html", year: "2026" },
    { title: "Oswal Cables Limited - Corrigendum to the Red Herring Prospectus (23 Dec 2026)", source: "Oswal Cables", url: "https://oswalcables.com/wp-content/uploads/2026/12/Corrigendum-to-RHP.pdf", year: "2026" },
    { title: "Oswal Cables IPO dates, price band, issue size and financials", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/oswal-cables-ipo/2677/", year: "2026" },
    { title: "Oswal Cables IPO opens on December 28, price band set at Rs 100-106; company aims to raise Rs 435 crore", source: "News24", url: "https://news24online.com/business/ipo/oswal-cables-ipo-opens-on-december-28-price-band-set-at-rs-100-106-company-aims-to-raise-rs-435-crore/965230/", year: "2026" },
    { title: "Oswal Cables files RHP for IPO with Rs 300 crore fresh issue, opens 28 Dec", source: "Oquilia", url: "https://www.oquilia.com/news/oswal-cables-ipo-rhp-filed-issue-opens-28-december/llms.txt", year: "2026" },
  ],
};
