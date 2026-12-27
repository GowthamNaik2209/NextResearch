import type { IpoReport } from "./types";

// Transline Technologies Ltd. Figures from the RHP dated 17 Dec 2026 (company website copy; restated
// standalone statements, with the Frost & Sullivan industry report it commissioned) unless a field names
// another source. Price band, lot, rupee issue size, allotment and listing dates from Chittorgarh,
// cross-checked with PL Capital (band, lot, dates) and Ventura (issue size). Status as of 28 Dec 2026.
export const translineTechnologies: IpoReport = {
  slug: "transline-technologies",
  name: "Transline Technologies",
  legalName: "Transline Technologies Limited",
  icon: "TTL",
  sectorLabel: "Video surveillance and biometric systems",
  tagline: "A New Delhi integrator of CCTV, biometric and IT systems whose promoters are selling ₹429 Cr of shares at a ~₹2,376 Cr valuation; the company gets none of the money",
  asOf: "Dec 2026",

  status: {
    stage: "upcoming",
    label: "Opens 28 Dec",
    detail: "",
  },
  timeline: [
    { date: "7 Aug 2025", event: "DRHP filed with SEBI: offer for sale of up to 1.62 crore shares, no fresh issue", done: true },
    { date: "23 Jan 2026", event: "SEBI final observation letter", done: true },
    { date: "17 Dec 2026", event: "RHP filed: offer for sale of 1,61,91,500 shares; price band later set at ₹252-265, lot of 56 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "24 Dec 2026", open: "28 Dec 2026", close: "30 Dec 2026", allotment: "31 Dec 2026", listing: "4 Jan 2027" },
  },

  issue: {
    size: "₹429.07 Cr at the ₹265 upper band (1,61,91,500 shares, all offer for sale)",
    totalCr: 429.07,
    freshCr: 0,
    ofsCr: 429.07,
    ofsShares: "1,61,91,500 shares",
    priceBand: "₹252 - 265",
    lotSize: "56 shares (₹14,840 at the upper band)",
    faceValue: "₹2",
    valuation: "~₹2,376 Cr market cap at the ₹265 upper band (8,96,75,000 shares; no new shares are issued)",
    valuationCr: 2376,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Motilal Oswal Investment Advisors"],
    registrar: "Bigshare Services",
  },

  stance: {
    label: "Fast growth, thin cash, a promoter exit",
    tone: "neutral",
    line: "Revenue more than doubled in two years to ₹488.5 Cr with a 22% EBITDA margin, but operating cash flow was negative in all three years, the order book has shrunk to ₹140 Cr, the June 2026 quarter was a loss, and every rupee raised goes to the sellers.",
  },
  keyStats: [
    { label: "Issue size", value: "₹429.07 Cr", sub: "All offer for sale by two promoters, a promoter-group HUF and one other holder" },
    { label: "Valuation at upper band", value: "~₹2,376 Cr", sub: "~33.8x FY26 earnings and ~4.9x FY26 revenue" },
    { label: "Revenue, FY26", value: "₹488.5 Cr", sub: "+31.6% YoY; PAT ₹70.3 Cr. Q1 FY27: revenue ₹46.9 Cr, loss ₹2.3 Cr" },
    { label: "Order book, Sep 2026", value: "₹140.0 Cr", sub: "Down from ₹255.3 Cr in Mar 2024; one customer is 33% of it" },
  ],
  thesis: [
    {
      title: "A surveillance and identity integrator",
      body: "Transline designs and installs CCTV networks, command centres and Aadhaar-linked biometric systems, and supplies IT hardware and support staff. Its marquee job is a video surveillance command system for 151 railway stations. The Frost & Sullivan report in the RHP sizes the Indian market at ₹43,111 Cr in FY26, growing 18.3% a year to FY31.",
    },
    {
      title: "Growth came with a changing customer base",
      body: "Government and PSU buyers gave 66% of revenue in FY25 but 27% in FY26, when IT-sector customers gave 61%. In the June 2026 quarter quick and e-commerce buyers were 47% of a much smaller ₹46.9 Cr revenue, and the top 10 customers were 94%.",
    },
    {
      title: "Profit on paper, cash still to come",
      body: "Reported PAT rose from ₹35.5 Cr to ₹70.3 Cr in two years, yet cash from operations was negative every year (₹-7.6 Cr in FY26, ₹-80.2 Cr in FY25) as receivables and unbilled work piled up. The working capital cycle stretched from 117 to 175 days.",
    },
  ],

  business: {
    narrative: [
      "Transline Technologies was incorporated in 2001 and is led by founder and managing director Arun Gupta, who has over 25 years in technology and IT services. It began with IT infrastructure support and surveillance for enterprises and government departments, then added biometric systems, smart-city Internet of Things work and AI video analytics. It had 464 employees in Sep 2026, including a 66-person R&D team.",
      "Most revenue is project work: Transline buys cameras, biometric devices, servers and software from vendors, then designs, installs and maintains the system. It served 317 customers in FY26 (183 in FY24). Projects named in the RHP include the railway command system across more than 8 states, over 2,200 biometric kits for police and law-enforcement bodies, and a number-plate recognition system for a private company under the highways authority's free-flow tolling plan.",
      "It also sells its own software, StorePulse (video analytics for shops), CamStore (video compression), CheckCam (camera health checks), IDOne (biometric attendance and payroll) and CamPulse (video management), on subscription. These are tiny so far: 0.04% of FY26 revenue.",
    ],
    segments: [
      { title: "Video surveillance", metric: "30.9% of FY26 revenue (₹150.7 Cr)", body: "IP cameras, AI analytics, facial recognition, command and control centres and smart-city monitoring. 25,640 cameras were under annual maintenance contracts in FY26." },
      { title: "IT infrastructure", metric: "25.7% of FY26 revenue (₹125.7 Cr)", body: "Data centre equipment, networks and secure IT set-ups. It fell to 7.9% of revenue in the June 2026 quarter, which shows how lumpy this line is." },
      { title: "Services", metric: "22.6% of FY26 revenue (₹110.5 Cr)", body: "Technical staff placed with customers, field support and annual maintenance contracts of two to five years, mostly for government customers." },
      { title: "Biometric solutions", metric: "20.8% of FY26 revenue (₹101.3 Cr)", body: "Aadhaar-enabled iris, fingerprint, palm-vein and face recognition for identity checks, attendance and e-KYC. It was the largest line (37.6%) in the June 2026 quarter." },
      { title: "Own software (SaaS)", metric: "0.04% of FY26 revenue (₹0.2 Cr)", body: "Subscription products built in-house. Revenue was ₹2.5 Cr in FY25 and ₹0.2 Cr in FY26, so this is an option for the future, not a business line yet." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations",
      source: "RHP (17 Dec 2026), Our Business - revenue from operations by category",
      slices: [
        { label: "Video surveillance", value: 30.85 },
        { label: "IT infrastructure", value: 25.74 },
        { label: "Services", value: 22.62 },
        { label: "Biometric solutions", value: 20.75 },
        { label: "Own software (SaaS)", value: 0.04 },
      ],
    },
  },

  industry: {
    narrative: [
      "The Frost & Sullivan report commissioned for the IPO sizes India's video surveillance and biometrics solutions and services market at ₹43,111 Cr in FY26: ₹25,414 Cr for video surveillance and ₹17,697 Cr for biometrics. It forecasts ₹99,798 Cr by FY31, with surveillance growing 20.4% a year and biometrics 15.0%. Demand comes from the Smart Cities Mission, railways, police and banking rules, and Aadhaar-based identity checks.",
      "FY26 was flat overall because the surveillance part shrank 7.6%. The report puts this down to a new government certification rule (STQC) for IP cameras: several vendors, mainly Chinese-linked brands, could not get certified, so supply was disrupted and projects were delayed. It says demand at the end-user level still grew and that the market has largely normalised.",
    ],
    chart: {
      title: "India video surveillance and biometrics solutions and services market",
      unit: "₹ thousand Cr",
      source: "Frost & Sullivan report (Nov 2026) in the Transline Technologies RHP; FY27 to FY31 are forecasts",
      points: [
        { label: "FY24", value: 38.4 },
        { label: "FY25", value: 43.1 },
        { label: "FY26", value: 43.1 },
        { label: "FY27F", value: 51.5, projected: true },
        { label: "FY28F", value: 61.1, projected: true },
        { label: "FY29F", value: 72.1, projected: true },
        { label: "FY30F", value: 84.9, projected: true },
        { label: "FY31F", value: 99.8, projected: true },
      ],
    },
    snapshot: [
      { label: "Market size, FY26 (F&S)", value: "₹43,111 Cr", tone: "neutral" },
      { label: "Forecast, FY31 (F&S)", value: "₹99,798 Cr (18.3% a year)", tone: "pos" },
      { label: "Video surveillance, FY26 (F&S)", value: "₹25,414 Cr, down 7.6% on FY25", tone: "neg" },
      { label: "Biometrics, FY26 (F&S)", value: "₹17,697 Cr, growing 15.0% a year to FY31", tone: "pos" },
      { label: "Government and PSU share of surveillance spend, FY26 (F&S)", value: "₹10,450 Cr of ₹25,414 Cr", tone: "neutral" },
      { label: "Why FY26 dipped (F&S)", value: "STQC certification rule disrupted IP camera supply", tone: "neutral" },
    ],
  },

  financials: {
    source: "RHP restated standalone statements (17 Dec 2026); cross-checked with Chittorgarh",
    years: [
      { label: "FY24", revenue: 225.9, ebitda: 52.3, pat: 35.5 },
      { label: "FY25", revenue: 371.1, ebitda: 79.4, pat: 48.3 },
      { label: "FY26", revenue: 488.5, ebitda: 109.2, pat: 70.3 },
      { label: "Q1 FY27", revenue: 46.9, ebitda: 2.3, pat: -2.3, partial: true },
    ],
    note: "EBITDA is as the RHP defines it (profit before tax plus depreciation and finance cost, so it includes other income). The June 2026 quarter was a loss because few projects were executed while salaries and interest continued.",
  },

  kpi: {
    title: "Order book (unexecuted customer orders)",
    unit: "₹ Cr",
    source: "RHP key performance indicators; year-end figures for FY24 to FY26 and 30 Jun 2026 for Q1 FY27",
    points: [
      { label: "FY24", value: 255.3 },
      { label: "FY25", value: 198.7 },
      { label: "FY26", value: 137.1 },
      { label: "Q1 FY27", value: 153.6 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "22.4% (21.4% in FY25; 5.0% in Q1 FY27)", tone: "neutral" },
    { label: "PAT margin, FY26", value: "14.4% (13.0% in FY25; loss in Q1 FY27)", tone: "neutral" },
    { label: "Return on equity, FY26", value: "32.9% (36.9% in FY25, 62.4% in FY24)", tone: "pos" },
    { label: "Net worth, Jun 2026", value: "₹246.8 Cr", tone: "neutral" },
    { label: "Total borrowings, Jun 2026", value: "₹113.7 Cr, mostly short term (debt / equity 0.46x)", tone: "neutral" },
    { label: "Cash from operations", value: "₹-7.6 Cr in FY26, ₹-80.2 Cr in FY25, ₹-37.7 Cr in FY24", tone: "neg" },
    { label: "Net working capital cycle", value: "175 days in FY26 (165 in FY25, 117 in FY24)", tone: "neg" },
    { label: "EPS, FY26", value: "₹7.84 (~33.8x at the upper band)", tone: "neutral" },
  ],

  useOfProceeds: [],
  proceedsNote:
    "The issue is entirely an offer for sale, so the company receives nothing and there are no objects to fund. The ₹429.07 Cr, less the sellers' share of issue costs, goes to the four selling shareholders. Promoter and promoter-group holding falls from 70.81% to 52.81%.",
  shareholding: [
    { holder: "RKG Enterprises Private Limited (promoter)", pct: 41.58 },
    { holder: "Amita Gupta (promoter)", pct: 16.22 },
    { holder: "Arun Gupta (promoter, MD)", pct: 9.5 },
    { holder: "Drishti Gupta (promoter)", pct: 0.11 },
    { holder: "Promoter group (Arun Gupta HUF and two relatives)", pct: 3.4 },
    { holder: "Akhil, Radha and Ram Bilas Mittal", pct: 13.33 },
    { holder: "Other public shareholders (about 1,400)", pct: 15.86 },
  ],
  sellers: [
    { name: "RKG Enterprises Private Limited (promoter)", detail: "79,82,800 shares, ~₹211.54 Cr at the upper band; average cost ₹2.49 a share." },
    { name: "Amita Gupta (promoter)", detail: "55,00,000 shares, ~₹145.75 Cr; average cost ₹1.03." },
    { name: "Arun Gupta HUF (promoter group)", detail: "26,58,700 shares, ~₹70.46 Cr, its whole holding; average cost ₹0.97." },
    { name: "Rahul Jain (other shareholder)", detail: "50,000 shares, ~₹1.33 Cr; average cost ₹54.00." },
  ],

  peers: [
    { name: "Allied Digital Services", ticker: "ADSL", note: "Named in the RHP's peer set: an IT services and smart-city integrator that also runs city surveillance projects." },
    { name: "Nelco", note: "Named in the RHP's peer set: a Tata group satellite communication and network services company. Not a covered company, so no figures are shown." },
    { name: "Orient Technologies", note: "Named in the RHP's peer set: an IT infrastructure and managed services provider. Not a covered company, so no figures are shown." },
  ],
  valuationNote:
    "At the ₹265 upper band Transline is valued at ~33.8x FY26 earnings and ~4.9x FY26 revenue; no new shares are issued, so the multiple is the same before and after. In the RHP's own peer table two of the three listed peers sit on far higher earnings multiples and one on a lower multiple, and all three earn much lower returns on net worth, so the peer average says little. The table here carries current figures for Allied Digital only.",

  strengths: [
    { title: "Present in growing markets", body: "Works across video surveillance, biometrics and Internet of Things projects, a market Frost & Sullivan expects to grow 18.3% a year to FY31, and the report calls it one of the prominent players." },
    { title: "Customers across many sectors", body: "Has served railways, police, prisons, oil and gas PSUs, city bodies and private firms in IT, manufacturing and quick commerce; customer count rose from 183 in FY24 to 317 in FY26." },
    { title: "In-house software", body: "A 66-person R&D team has built five products (StorePulse, CamStore, CheckCam, IDOne, CamPulse) that can be sold alone on subscription or inside larger projects." },
    { title: "Vendor network and experienced founder", body: "Long relationships with hardware and software vendors for cameras, biometric devices and servers, under a founder with over 25 years in the trade." },
  ],
  risks: [
    { risk: "Customer concentration: the top 10 customers gave 71.2% of FY26 revenue and 94.4% in the June 2026 quarter, when the largest alone was 34.9%; most contracts are project by project", mitigant: "317 customers in FY26, up from 183 in FY24, and repeat work from public-sector buyers", severity: "high" },
    { risk: "Cash and working capital: operating cash flow was negative in FY24, FY25 and FY26, and trade receivables plus unbilled contract work stood at ₹363.6 Cr in Mar 2026 against ₹488.5 Cr of revenue", mitigant: "Receivables fell by ₹104.8 Cr in the June 2026 quarter, and debt is 0.46x equity", severity: "high" },
    { risk: "Shrinking order book and a loss-making quarter: orders in hand fell from ₹255.3 Cr (Mar 2024) to ₹140.0 Cr (Sep 2026), one customer is 33.2% of it, and Q1 FY27 revenue was ₹46.9 Cr with a ₹2.3 Cr loss", mitigant: "The RHP says project revenue is lumpy and the quarter reflects low execution, not lost contracts", severity: "high" },
    { risk: "Government tenders: 93.3% of the June 2026 order book is from government customers, won by bidding on standard-form contracts with penalties, guarantees and slow payment", mitigant: "Private customers were 72.5% of FY26 revenue, which spreads the payment risk", severity: "medium" },
    { risk: "Governance flags: an anonymous whistleblower complaint against the company and promoters went to SEBI in Sep 2025 (the company denied it), and the RHP notes past filing lapses, delayed statutory dues and pending legal cases", mitigant: "The company replied to SEBI in Oct 2025 and says it has heard nothing further from the complainant", severity: "medium" },
  ],

  outlook: {
    bull: "Railway, police and smart-city orders refill the book, receivables are collected so cash flow turns positive, and the software products start to earn, so FY26's margins hold on a larger base.",
    base: "Revenue stays lumpy from quarter to quarter, private IT and quick-commerce orders offset slower government work, margins stay near 20% over a full year, and working capital keeps absorbing most of the profit.",
    bear: "The order book keeps shrinking, a large customer pays late or leaves, the June 2026 quarter's loss repeats, and the market stops paying ~34x earnings for profit that has not turned into cash.",
  },
  sources: [
    { title: "Transline Technologies Limited - Red Herring Prospectus (17 Dec 2026)", source: "Transline Technologies", url: "https://translineindia.com/documents/ipo-documents/rhp.pdf", year: "2026" },
    { title: "Transline Technologies IPO dates, price band, issue size and financials", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/transline-technologies-ipo/", year: "2026" },
    { title: "Transline Technologies Limited IPO", source: "PL Capital", url: "https://www.plindia.com/ipo/transline-technologies-limited-ipo/", year: "2026" },
    { title: "Transline Technologies IPO: key strengths and risks investors should know", source: "Ventura Securities", url: "https://www.venturasecurities.com/blog/transline-technologies-ipo-key-strengths-and-risks-investors-should-know/", year: "2026" },
  ],
};
