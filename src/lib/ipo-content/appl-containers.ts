import type { IpoReport } from "./types";

// APPL Containers Ltd. Figures from the RHP dated 9 Dec 2026 (on SEBI's site 11 Dec; restated
// consolidated, with the ICRA Analytics industry report it commissioned) unless a field names another
// source. Price band, lot, rupee issue sizes, allotment and listing dates from Chittorgarh and Kotak Neo,
// cross-checked with the Free Press Journal (11 Dec 2026). The 2022 container order is from DeshGujarat;
// the container scheme from DD News (28 Oct 2026). Status as of 13 Dec 2026.
export const applContainers: IpoReport = {
  slug: "appl-containers",
  name: "APPL Containers",
  legalName: "APPL Containers Limited",
  icon: "APL",
  sectorLabel: "Shipping container manufacturing",
  sectorSlug: "railways",
  tagline: "A Bhavnagar maker of ISO shipping and specialised containers, which raised ₹306.7 Cr (two-thirds promoter sale) at a ~₹1,225 Cr valuation",
  asOf: "Dec 2026",
  ticker: "APPLCONTNR",

  status: {
    stage: "listed",
    label: "Listed 24 Dec",
    detail: "",
  },
  timeline: [
    { date: "25 Sep 2025", event: "DRHP filed with SEBI (addendum 23 Jan 2026): 12.5 lakh fresh shares + 25.6 lakh-share OFS", done: true },
    { date: "20 Feb 2026", event: "SEBI observation letter received", done: true },
    { date: "9 Dec 2026", event: "RHP filed: 12.3 lakh fresh shares + 25.15 lakh-share OFS; price band later set at ₹774-819, lot of 18 shares", done: true },
  ],
  live: {
    checked: "13 Dec 2026",
    dates: { anchor: "16 Dec 2026", open: "17 Dec 2026", close: "21 Dec 2026", allotment: "22 Dec 2026", listing: "24 Dec 2026" },
  },

  issue: {
    issuePrice: 819,
    size: "₹306.72 Cr at the ₹819 upper band (37.45 lakh shares)",
    totalCr: 306.72,
    freshCr: 100.74,
    ofsCr: 205.98,
    ofsShares: "25,15,000 shares",
    priceBand: "₹774 - 819",
    lotSize: "18 shares (₹14,742 at the upper band)",
    faceValue: "₹10",
    valuation: "~₹1,225 Cr post-issue market cap at the ₹819 upper band (1,49,58,570 shares)",
    valuationCr: 1225,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Cumulative Capital", "Shannon Advisors"],
    registrar: "Bigshare Services",
  },

  stance: {
    label: "Policy tailwind, priced for a rebound",
    tone: "neutral",
    line: "India buys most of its containers from China and a ₹10,000 Cr scheme now backs local makers, but APPL's FY26 revenue fell 64% after one large order ended, its plant ran at ~20% of capacity, and the price is ~78x FY26 earnings after the issue.",
  },
  keyStats: [
    { label: "Issue size", value: "₹306.72 Cr", sub: "₹100.74 Cr fresh + ₹205.98 Cr offer for sale by eight promoters" },
    { label: "Valuation at upper band", value: "~₹1,225 Cr", sub: "~78x FY26 PAT and ~10x FY26 revenue, post-issue" },
    { label: "Revenue, FY26", value: "₹117.6 Cr", sub: "-64% YoY after a large order ended; PAT ₹15.7 Cr" },
    { label: "Container order book, Oct 2026", value: "₹235.8 Cr", sub: "5,074 containers (420 delivered), plus a ₹51.5 Cr leasing book" },
  ],
  thesis: [
    {
      title: "A local maker in a market supplied by China",
      body: "APPL builds ISO shipping and specialised containers at one Bhavnagar plant that can make 15,000 a year; it has built 18,850 since 2021. The ICRA report in the RHP says India needs about 3.5 lakh containers a year and gets ~90% from China, and the Cabinet approved a ₹10,000 Cr scheme for local makers in Oct 2026.",
    },
    {
      title: "One finished order explains the swings",
      body: "One customer gave 81-82% of revenue in FY24 and FY25, from a 13,000-container tender won in the subsidiary's name. When it ended, FY26 revenue fell 64% to ₹117.6 Cr and plant use fell to 20.7%. In Q1 FY27, JSW Port Logistics alone was 60.6% of revenue.",
    },
    {
      title: "Mostly a promoter sale",
      body: "Two-thirds of the issue (₹206 Cr) goes to eight Viradiya family promoters, whose stake falls from 96.1% to 71.4%. The ₹100.7 Cr fresh issue funds ₹55 Cr of working capital and ₹16 Cr of debt repayment. Outside investors bought in Jun 2025 at ₹2,157 a share, about ₹431 after the 4:1 bonus.",
    },
  ],

  business: {
    narrative: [
      "APPL Containers was set up in Oct 2021 by the Viradiya family in Bhavnagar, Gujarat, which the government is developing as a container-making cluster. Its 59,115 sq m plant has 16 welding and cutting robots and makes 10 ft, 20 ft and 40 ft standard and high-cube boxes plus special types: side-door, coil, insulated, genset, cement tank, battery-storage (BESS) and container homes. It had 68 permanent staff in Sep 2026 and relies on contract labour.",
      "Being new, it could not qualify for large tenders on its own. Until FY25 its sister company Aawadkrupa Plastomech bid in its own name and paid APPL to build the containers (job work); a 10,000-container order from Container Corporation of India (CONCOR) was reported in Aug 2022. APPL bought Aawadkrupa in Aug 2025, which also brings a plastic-extrusion and rope-machinery business and lets APPL meet public tender rules.",
      "Since FY25 it sells containers directly, and in May 2025 it began leasing them out. Buyers named in the RHP include JSW Port Logistics (part of JSW Infrastructure), JWC Logistics Park and TCI Seaways; bank guarantees have been given to CONCOR, Adani Logistics, DP World Rail Logistics, Navkar and Central Warehousing Corporation.",
    ],
    segments: [
      { title: "Standard and high-cube containers", metric: "~39% of FY26 revenue", body: "20 ft high-cube (23.0%), 20 ft standard (6.1%) and 40 ft high-cube (9.8%) boxes. 20 ft high-cube alone was 78% of revenue in FY24 and FY25, the large tender order." },
      { title: "Specialised and custom containers", metric: "~29% of FY26 revenue", body: "Side- and centre-door 20 ft high-cubes (22.9% of FY26 revenue), coil, dwarf, insulated, frame and home containers; each new type needs a prototype first, which the RHP says slowed FY26 output." },
      { title: "Container leasing", metric: "₹51.5 Cr lease book, Oct 2026", body: "Started 14 May 2025 for short- and long-term hire within India. 500 of 2,200 containers on order had been leased by Oct 2026; leasing was 1.2% of FY26 revenue." },
      { title: "Aawadkrupa Plastomech (subsidiary)", metric: "₹54.3 Cr FY26 standalone revenue", body: "A 2005-founded maker of plastic extrusion plants, rope-making machines and spares next door to APPL's plant; it built containers only for the one tender. Machinery and other sales make up most of the ~30% of FY26 revenue that is not containers." },
      { title: "Order book", metric: "5,074 containers, Oct 2026", body: "27 orders worth ₹235.8 Cr, led by centre- and side-door high-cubes, 40 ft coil, cement tank and genset containers; only 420 (₹18.9 Cr) were delivered by Oct 2026." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations",
      source: "RHP (9 Dec 2026), Our Business - container-wise revenue; balance is machinery and other sales",
      slices: [
        { label: "20 ft high-cube containers", value: 23.03 },
        { label: "Side- and centre-door 20 ft high-cubes", value: 22.94 },
        { label: "40 ft high-cube containers", value: 9.83 },
        { label: "Other containers (standard, coil, dwarf and more) and leasing", value: 13.8 },
        { label: "Machinery and other sales (balance)", value: 30.4 },
      ],
    },
  },

  industry: {
    narrative: [
      "The ICRA Analytics report commissioned for the IPO puts India's container production at about 23,500 units in FY26, against demand of about 3.5 lakh a year, so roughly 90% comes from China. A 20 ft box made in India costs about 25-30% (~US$1,000) more, mainly because Corten steel is costly and plants are small. Local rivals include DCM Containers, Symcon Industries and Jupiter Wagons.",
      "On 28 Oct 2026 the Cabinet approved the ₹10,000 Cr Container Manufacturing Promotion Scheme, running to FY2039-40, with a target of 7.5 lakh TEU of yearly capacity (about ten times today's). Most of the money (₹8,891 Cr) is support per container sold, plus a 3% interest subsidy on new plants. ICRA calls the target aspirational and expects production support to start from FY2027-28.",
    ],
    chart: {
      title: "Shipping containers made in India per year",
      unit: "thousand units",
      source: "ICRA Analytics report (IMARC data) in the APPL Containers RHP; FY27 and FY28 are forecasts",
      points: [
        { label: "FY21", value: 4.3 },
        { label: "FY22", value: 5.8 },
        { label: "FY23", value: 9.9 },
        { label: "FY24", value: 14.0 },
        { label: "FY25", value: 18.3 },
        { label: "FY26", value: 23.5 },
        { label: "FY27F", value: 38.4, projected: true },
        { label: "FY28F", value: 67.0, projected: true },
      ],
    },
    snapshot: [
      { label: "India's container demand a year (ICRA)", value: "~3.5 lakh units", tone: "neutral" },
      { label: "Share of demand met from China (ICRA)", value: "~90%", tone: "neutral" },
      { label: "Domestic production growth, FY20-26 (ICRA)", value: "40.5% CAGR to ~23,500 units", tone: "pos" },
      { label: "Cost of a 20 ft box vs China (ICRA)", value: "~25-30% higher (~US$1,000)", tone: "neg" },
      { label: "Container scheme outlay (Cabinet, 28 Oct 2026)", value: "₹10,000 Cr to FY2039-40", tone: "pos" },
      { label: "Scheme capacity target", value: "7.5 lakh TEU a year (~10x today)", tone: "neutral" },
    ],
  },

  financials: {
    source: "RHP restated consolidated statements (9 Dec 2026); cross-checked with Chittorgarh and Kotak Neo",
    years: [
      { label: "FY24", revenue: 243.9, ebitda: 39.9, pat: 26.2 },
      { label: "FY25", revenue: 325.8, ebitda: 71.5, pat: 51.9 },
      { label: "FY26", revenue: 117.6, ebitda: 22.8, pat: 15.7 },
      { label: "Q1 FY27", revenue: 27.5, ebitda: 4.3, pat: 3.3, partial: true },
    ],
    note: "FY24 and FY25 were driven by one tender order (81-82% of revenue). In FY26 it ended and new container types needed prototypes, so revenue fell 64% (the plant's ~2.5-month planned maintenance shutdown came earlier, in FY25, after the tender work); directors' pay also rose from ₹0.5 Cr to ₹5.2 Cr. Figures include Aawadkrupa for all years (common-control accounting), which is why FY24 net worth was negative.",
  },

  kpi: {
    title: "Containers produced at the Bhavnagar plant",
    unit: "containers",
    source: "RHP capacity utilisation table (chartered engineer certificate, 11 Jul 2026)",
    points: [
      { label: "FY24", value: 5250 },
      { label: "FY25", value: 7401 },
      { label: "FY26", value: 3109 },
      { label: "Q1 FY27", value: 745 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "19.4% (22.0% in FY25; 15.5% in Q1 FY27)", tone: "neutral" },
    { label: "PAT margin, FY26", value: "13.4% (12.0% in Q1 FY27)", tone: "neutral" },
    { label: "RoNW, FY26", value: "16.8% (3.4% in Q1 FY27, not annualised)", tone: "neutral" },
    { label: "Net worth, Jun 2026", value: "₹96.7 Cr (₹53 Cr raised privately in Jun-Jul 2025)", tone: "neutral" },
    { label: "Total borrowings, Jun 2026", value: "₹22.1 Cr (debt / equity 0.23x)", tone: "pos" },
    { label: "Net working capital days", value: "132 in FY26, 150 in Q1 FY27 (-5 in FY25)", tone: "neg" },
    { label: "Capacity utilisation", value: "20.7% in FY26, 19.9% in Q1 FY27 (49.3% in FY25)", tone: "neg" },
    { label: "EPS, FY26 (pre-issue shares)", value: "₹11.74 (~70x at the upper band)", tone: "neutral" },
  ],

  useOfProceeds: [
    { label: "Incremental working capital (₹5 Cr in FY27, ₹50 Cr in FY28)", valueCr: 55 },
    { label: "General corporate purposes and issue expenses (balance at the upper band)", valueCr: 29.74 },
    { label: "Repay or prepay certain borrowings", valueCr: 16 },
  ],
  proceedsNote:
    "Of the ₹100.74 Cr fresh issue, ₹71 Cr has named uses; the RHP leaves general corporate purposes and issue expenses blank until pricing, with general corporate purposes capped at 25% of gross proceeds. The uses have not been appraised by a bank. The ₹205.98 Cr OFS goes to the eight selling promoters, and promoter holding falls from 96.12% to 71.40%.",
  shareholding: [
    { holder: "Hasmukhbhai Viradiya (promoter, MD)", pct: 19.97 },
    { holder: "Manishaben Viradiya (promoter)", pct: 14.05 },
    { holder: "Tirthraj Viradiya (promoter)", pct: 14.05 },
    { holder: "Vallabhbhai Viradiya (promoter, whole-time director)", pct: 10.08 },
    { holder: "Vaibhav, Saritaben, Ektaben and Tejasbhai Viradiya (promoters, 9.49% each)", pct: 37.96 },
    { holder: "Private placement investors (Jun 2025)", pct: 3.88 },
  ],
  sellers: [
    { name: "Hasmukhbhai Viradiya (promoter, MD)", detail: "5,22,500 shares, ~₹42.79 Cr at the upper band; average cost ₹39.31 a share." },
    { name: "Manishaben Viradiya (promoter)", detail: "3,67,500 shares, ~₹30.10 Cr; average cost ₹13.87." },
    { name: "Tirthraj Viradiya (promoter)", detail: "3,67,500 shares, ~₹30.10 Cr; average cost ₹11.93." },
    { name: "Vallabhbhai Viradiya (promoter)", detail: "2,55,500 shares, ~₹20.93 Cr; average cost ₹43.70." },
    { name: "Vaibhav, Saritaben, Ektaben and Tejasbhai Viradiya (promoters)", detail: "2,50,500 shares each, ~₹20.52 Cr each; average cost ₹19.57." },
  ],

  peers: [
    { name: "Jupiter Wagons", ticker: "JWL", note: "Named in the RHP's peer set; a rail wagon maker that also builds containers, far larger and more diversified than APPL." },
    { name: "Container Corporation of India", ticker: "CONCOR", note: "Not a maker but a buyer: it was reported in 2022 to have ordered 10,000 containers through APPL's sister company, and it holds APPL bank guarantees (the RHP does not name the FY24-25 customer)." },
    { name: "JSW Infrastructure", ticker: "JSWINFRA", note: "Not a maker but a buyer: parent of JSW Port Logistics, APPL's largest customer in Q1 FY27 (60.6% of revenue)." },
  ],
  valuationNote:
    "At the ₹819 upper band APPL is valued at ~78x FY26 earnings after the issue (~92x on annualised Q1 FY27 profit, per Chittorgarh) and ~10x FY26 revenue; on FY25's peak profit it would be ~24x. That is well above Jupiter Wagons, the RHP's listed peer in the table, on both earnings and sales. The RHP's other listed peer, Kalyani Cast-Tech, is not in the table.",

  strengths: [
    { title: "Experienced promoters", body: "The founders, MD Hasmukhbhai Viradiya and whole-time director Vallabhbhai Viradiya, have over 20 years each in fabrication and machinery, and run the business day to day." },
    { title: "Placed for local and global demand", body: "It sits in the Bhavnagar container cluster backed by Make in India, as India tries to replace Chinese imports and the new container scheme pays support per box sold." },
    { title: "Automated plant with room to grow", body: "A 15,000-a-year plant with welding robots, laser cutting and shot blasting, on 59,115 sq m of owned land that leaves space to expand." },
    { title: "Wide range and new revenue lines", body: "Has supplied more than 15 container types with BIC code registration and Bureau Veritas and LRQA type approvals, and added leasing for recurring income." },
  ],
  risks: [
    { risk: "Customer concentration: one customer gave 81-82% of revenue in FY24-25 and JSW Port Logistics 60.6% in Q1 FY27; the top 10 were 90.4%, and sales are on purchase orders without long-term contracts", mitigant: "A ₹235.8 Cr order book spread over 27 orders and many container types, plus a ₹51.5 Cr leasing book", severity: "high" },
    { risk: "Idle capacity and cost: the plant ran at 20.7% of capacity in FY26 and 19.9% in Q1 FY27, and Indian containers cost ~25-30% more to make than Chinese ones", mitigant: "The ₹10,000 Cr container scheme pays support per box sold, expected from FY2027-28", severity: "high" },
    { risk: "Working capital: moving from job work to direct sales took working capital from -5 days in FY25 to 150 days in Q1 FY27, while ₹21.1 Cr was lent unsecured to outside parties at Jun 2026", mitigant: "₹55 Cr of the fresh issue funds working capital, and borrowings are low at 0.23x equity", severity: "medium" },
    { risk: "Governance: the subsidiary (₹2 lakh) and its four directors (₹50,000 each) were fined for container work outside its charter, there were past delays in statutory dues and filings, directors' pay rose to ₹5.2 Cr in FY26, and one family keeps 71.4%", mitigant: "Penalties paid in Jun 2026, the subsidiary's charter amended and a full-time company secretary appointed", severity: "medium" },
    { risk: "Raw materials: Corten steel is the key input, top 10 suppliers were 56% of FY26 purchases, and only one supplier deal runs to Mar 2027", mitigant: "No supply failure in the periods shown, per the RHP", severity: "low" },
  ],

  outlook: {
    bull: "Scheme support starts, the order book and leasing ramp up across many customers, plant use climbs back toward FY25's ~50%, and earnings recover toward FY25's level, making the price look reasonable.",
    base: "Revenue recovers from FY26's low as the order book is delivered, but plant use stays well below half and margins sit in the mid-to-high teens, so the stock trades on hopes for the scheme rather than earnings.",
    bear: "No new large order arrives, one or two buyers keep dominating revenue, working capital keeps rising, and Chinese price competition squeezes margins, so a ~78x multiple compresses fast.",
  },
  sources: [
    { title: "APPL Containers Limited - Red Herring Prospectus (9 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/attachdocs/dec-2026/1796980920845.pdf", year: "2026" },
    { title: "APPL Containers Limited - Draft Red Herring Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/oct-2025/appl-containers-limited_97026.html", year: "2025" },
    { title: "Appl Containers IPO dates, price band, issue size and financials", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/appl-containers-ipo/2643/", year: "2026" },
    { title: "APPL Containers IPO details", source: "Kotak Neo", url: "https://www.kotakneo.com/ipo/appl-containers-ltd-ipo/", year: "2026" },
    { title: "APPL Containers eyes ₹1,225 crore valuation, ₹307 crore IPO opens on December 17", source: "Free Press Journal", url: "https://freepressjournal.in/business/appl-containers-eyes-1225-crore-valuation-307-crore-ipo-set-to-hit-primary-market-on-december-17", year: "2026" },
    { title: "Make in India: Bhavnagar based company to manufacture 10,000 containers for CONCOR", source: "DeshGujarat", url: "https://deshgujarat.com/2022/08/24/make-in-india-bhavnagar-based-company-to-manufacture-10000-containers-for-concor/", year: "2022" },
    { title: "Cabinet approves ₹10,000 crore scheme to boost container manufacturing", source: "DD News", url: "https://ddindia.co.in/2026/10/cabinet-approves-rs-10000-crore-scheme-to-boost-container-manufacturing/", year: "2026" },
  ],
};
