import type { IpoReport } from "./types";

// Krishna Buildspace Ltd. Business, financial, order book, shareholding, risk and litigation figures
// are from the abridged prospectus of the RHP dated 15 Dec 2026 (on SEBI's site 16 Dec; restated
// consolidated) and the ICRA Analytics industry report the company commissioned (on its own site).
// The full RHP and prospectus files were too large to open, so nothing here goes beyond those two
// documents. Price band, lot, rupee issue sizes, anchor book, post-issue holdings and dates are from
// Chittorgarh; subscription cross-checked with 5paisa. The final issue price is not confirmed, so
// valuations are at the ₹136 upper band. Status as of 28 Dec 2026: bidding closed 24 Dec, listing
// due 30 Dec.
export const krishnaBuildspace: IpoReport = {
  slug: "krishna-buildspace",
  name: "Krishna Buildspace",
  legalName: "Krishna Buildspace Limited",
  icon: "KBL",
  sectorLabel: "Building construction (EPC)",
  sectorSlug: "realestate",
  tagline: "An Ahmedabad building contractor for institutions, factories and housing, raising ₹134.6 Cr (mostly fresh) at a ~₹537 Cr valuation to fund working capital",
  asOf: "Dec 2026",

  status: {
    stage: "upcoming",
    label: "Closed · lists 30 Dec",
    detail: "",
  },
  timeline: [
    { date: "16 Mar 2026", event: "In-principle listing approvals from BSE and NSE", done: true },
    { date: "15 Dec 2026", event: "RHP filed: 90 lakh fresh shares + 9 lakh-share OFS; price band later set at ₹129-136, lot of 110 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "21 Dec 2026", open: "22 Dec 2026", close: "24 Dec 2026", allotment: "28 Dec 2026", listing: "30 Dec 2026" },
    anchor: { amountCr: 40.39 },
    subscription: { asOf: "24 Dec", final: true, overall: 6.52, qib: 1.9, nii: 10.03, retail: 7.65 },
  },

  issue: {
    size: "₹134.64 Cr at the ₹136 upper band (99 lakh shares)",
    totalCr: 134.64,
    freshCr: 122.4,
    ofsCr: 12.24,
    ofsShares: "9,00,000 shares",
    priceBand: "₹129 - 136",
    lotSize: "110 shares (₹14,960 at the upper band)",
    faceValue: "₹10",
    valuation: "~₹537 Cr post-issue market cap at the ₹136 upper band (3,94,50,621 shares)",
    valuationCr: 537,
    reservation: "QIB 50% · NII 15% · Retail 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Mefcom Capital Markets"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "Fast growth and a doubled order book, with cash and legal questions",
    tone: "neutral",
    line: "Revenue rose 40% in FY26 and the order book doubled to ₹652 Cr, but operating cash flow has been negative in three of the last four periods, five customers gave 86% of H1 FY27 revenue, the company's Gujarat 'AA' contractor registration is held in abeyance, and a cheque-bounce conviction of the managing director is under appeal.",
  },
  keyStats: [
    { label: "Issue size", value: "₹134.64 Cr", sub: "₹122.40 Cr fresh + ₹12.24 Cr offer for sale by two promoters" },
    { label: "Valuation at upper band", value: "~₹537 Cr", sub: "~21x FY26 PAT and ~2.1x FY26 revenue, post-issue" },
    { label: "Revenue, FY26", value: "₹255.8 Cr", sub: "+40% YoY; PAT ₹25.1 Cr, up 66%" },
    { label: "Order book, Sep 2026", value: "₹658.5 Cr", sub: "About 2.5x FY26 revenue; ₹308.6 Cr in Mar 2025" },
  ],
  thesis: [
    {
      title: "A building contractor with design done in-house",
      body: "Krishna Buildspace designs and builds institutional, industrial, residential, commercial, waste-management and healthcare projects on an EPC basis, mostly in Gujarat. It began in 1995 as a partnership, Krishna Developers, became a company in 2013, and has worked in 11 states and two union territories over the last decade.",
    },
    {
      title: "The work is shifting from government to private clients",
      body: "Public sector undertakings gave 73.2% of revenue in FY25, 51.5% in FY26 and 24.0% in H1 FY27. Industrial projects went from 7.1% of revenue in FY25 to 63.1% in H1 FY27. The order book doubled in FY26, but the top five customers were 86.2% of H1 FY27 revenue.",
    },
    {
      title: "Most of the money funds working capital",
      body: "₹80 Cr of the ₹122.4 Cr fresh issue goes to working capital and ₹5.2 Cr to equipment. The business ties up about 152 days of revenue in working capital and had ₹89.3 Cr of borrowings at Sep 2026, almost all short-term. Two promoters sell ₹12.2 Cr of shares that cost them ₹0.34 each.",
    },
  ],

  business: {
    narrative: [
      "Krishna Buildspace is an Ahmedabad engineering, procurement and construction (EPC) company. It says design and architecture, pre-construction planning, engineering, project management and execution are done by its own teams and subsidiaries rather than outside contractors. Customers are government bodies, public sector undertakings and private companies.",
      "Most projects are won through competitive bidding. The mix has moved quickly: institutional buildings were more than half of revenue in FY25, while industrial projects led in H1 FY27. Healthcare projects began to earn revenue only in FY26. The company reports one segment, EPC contracts and related work.",
      "Gujarat is the core market, with projects also in Uttar Pradesh, Uttarakhand, Madhya Pradesh, Delhi, Haryana and Goa. It owns its registered office, some land and commercial property, and sets up site offices project by project.",
    ],
    segments: [
      { title: "Institutional buildings", metric: "33.7% of FY26 revenue (₹86.3 Cr)", body: "The largest line in FY24-26 and 54.8% of revenue in FY25; fell to 7.8% in H1 FY27 as other work took over." },
      { title: "Industrial projects", metric: "27.2% of FY26 revenue (₹69.7 Cr)", body: "Factories and plants for private clients. Jumped to 63.1% of H1 FY27 revenue (₹99.6 Cr in six months)." },
      { title: "Residential", metric: "19.7% of FY26 revenue (₹50.3 Cr)", body: "Grew from 3.0% of revenue in FY24 to 22.0% in H1 FY27." },
      { title: "Commercial and waste management", metric: "15.9% of FY26 revenue (₹40.7 Cr)", body: "Commercial buildings were 8.5% and waste-management projects 7.4% in FY26; waste management was about 14-15% in FY24 and FY25 and 1.0% in H1 FY27." },
      { title: "Order book", metric: "₹658.5 Cr, Sep 2026", body: "The unexecuted value of contracts in hand: ₹307.3 Cr in Mar 2024, ₹308.6 Cr in Mar 2025 and ₹652.0 Cr in Mar 2026." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations by sector",
      source: "RHP (15 Dec 2026) abridged prospectus, revenue by sector",
      slices: [
        { label: "Institutional", value: 33.74 },
        { label: "Industrial", value: 27.24 },
        { label: "Residential", value: 19.67 },
        { label: "Commercial", value: 8.49 },
        { label: "Waste management", value: 7.43 },
        { label: "Healthcare and infrastructure", value: 3.43 },
      ],
    },
  },

  industry: {
    narrative: [
      "The ICRA Analytics report commissioned for the IPO values India's construction sector at ₹103.4 L Cr in FY26, after 14.3% yearly growth since FY21, and expects 8.0% a year to FY30. Within it, the EPC market was ₹4.88 L Cr in FY26 and is forecast at ₹7.25 L Cr by FY30.",
      "Government capital spending, urban housing schemes and private factory and warehouse building drive demand. The report also notes that tenders usually go to the lowest bidder, that the market is crowded below the largest groups, and that thin margins leave little room for cost overruns.",
    ],
    chart: {
      title: "India's EPC market",
      unit: "₹ L Cr",
      source: "ICRA Analytics report (IMARC data) commissioned by Krishna Buildspace; FY27 onwards are forecasts",
      points: [
        { label: "FY23", value: 3.5 },
        { label: "FY24", value: 4.02 },
        { label: "FY25", value: 4.39 },
        { label: "FY26", value: 4.88 },
        { label: "FY27F", value: 5.41, projected: true },
        { label: "FY28F", value: 5.98, projected: true },
        { label: "FY29F", value: 6.59, projected: true },
        { label: "FY30F", value: 7.25, projected: true },
      ],
    },
    snapshot: [
      { label: "Construction sector, FY26 (ICRA)", value: "₹103.4 L Cr; 14.3% a year since FY21", tone: "pos" },
      { label: "Expected construction growth, FY27-30 (ICRA)", value: "8.0% a year", tone: "pos" },
      { label: "EPC market, FY26 (ICRA)", value: "₹4.88 L Cr; 12.7% a year since FY21", tone: "pos" },
      { label: "EPC market forecast, FY30 (ICRA)", value: "₹7.25 L Cr; 10.2% a year from FY27", tone: "pos" },
      { label: "Union capital expenditure (ICRA)", value: "₹11.21 L Cr in FY26, ~₹12.22 L Cr in FY27", tone: "neutral" },
      { label: "How contracts are won", value: "Mostly lowest-bidder tenders", tone: "neg" },
    ],
  },

  financials: {
    source: "RHP restated consolidated figures (abridged prospectus, 15 Dec 2026); cross-checked with Chittorgarh",
    years: [
      { label: "FY24", revenue: 172.1, ebitda: 22.5, pat: 11.3 },
      { label: "FY25", revenue: 183.3, ebitda: 28.4, pat: 15.1 },
      { label: "FY26", revenue: 255.8, ebitda: 42.5, pat: 25.1 },
      { label: "H1 FY27", revenue: 158.0, ebitda: 25.3, pat: 14.0, partial: true },
    ],
    note: "EBITDA margin rose from 13.0% in FY24 to 16.6% in FY26. Operating cash flow was -₹9.7 Cr in FY24, +₹0.3 Cr in FY25, -₹1.6 Cr in FY26 and -₹8.6 Cr in H1 FY27, so growth has been funded by borrowing. The auditors' examination report on the restated accounts carries emphasis-of-matter paragraphs.",
  },

  kpi: {
    title: "Order book at period end",
    unit: "₹ Cr",
    source: "RHP key performance indicators (abridged prospectus); H1 FY27 is at 30 Sep 2026",
    points: [
      { label: "FY24", value: 307.3 },
      { label: "FY25", value: 308.6 },
      { label: "FY26", value: 652.0 },
      { label: "H1 FY27", value: 658.5 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "16.55% (15.40% in FY25; 15.88% in H1 FY27)", tone: "pos" },
    { label: "PAT margin, FY26", value: "9.76% (8.80% in H1 FY27)", tone: "neutral" },
    { label: "Return on equity, FY26", value: "39.3% (15.8% in H1 FY27, not annualised)", tone: "pos" },
    { label: "Net worth, Sep 2026", value: "₹95.4 Cr (₹31.33 a share)", tone: "neutral" },
    { label: "Total borrowings, Sep 2026", value: "₹89.3 Cr, of which ₹77.5 Cr short-term (debt / equity 0.94x)", tone: "neg" },
    { label: "Net working capital days", value: "153 in FY26, 152 in H1 FY27 (111 in FY24)", tone: "neg" },
    { label: "Book to bill, FY26", value: "2.55x (1.68x in FY25)", tone: "pos" },
    { label: "EPS, FY26 (pre-issue shares)", value: "₹8.29 (~16x at the upper band)", tone: "neutral" },
  ],

  useOfProceeds: [
    { label: "Working capital", valueCr: 80 },
    { label: "Equipment and machinery", valueCr: 5.17 },
  ],
  proceedsNote:
    "Of the ₹122.40 Cr fresh issue, ₹85.17 Cr has named uses; the balance covers general corporate purposes (capped at 25% of gross proceeds) and offer expenses, which the RHP left blank until pricing. Orders for the equipment had not been placed at the RHP date. The ₹12.24 Cr OFS goes to two selling promoters, and promoter-group holding falls from 95.24% to 71.23%.",
  shareholding: [
    { holder: "Sandip Mohanbhai Sorathia (promoter, chairman and MD)", pct: 15.87 },
    { holder: "Harsukhbhai Oghadbhai Bhanderi (promoter, executive director)", pct: 15.87 },
    { holder: "Pankajbhai Haribhai Bhanderi (promoter, executive director)", pct: 15.59 },
    { holder: "Pravinbhai, Mohanbhai and Jayantibhai Sorathia (promoters, 15.87% each)", pct: 47.61 },
    { holder: "Priyanka Shwetkumar Koradiya", pct: 4.05 },
    { holder: "Promoter group and six other holders", pct: 0.99 },
  ],
  sellers: [
    { name: "Mohanbhai Chanabhai Sorathiya (promoter)", detail: "6,00,000 shares, ~₹8.16 Cr at the upper band; average cost ₹0.34 a share." },
    { name: "Jayantibhai Chanabhai Sorathia (promoter)", detail: "3,00,000 shares, ~₹4.08 Cr at the upper band; average cost ₹0.34 a share." },
  ],

  peers: [
    { name: "Ahluwalia Contracts (India)", ticker: "AHLUCONT", note: "In the ICRA report's benchmark set: a building contractor for hospitals, institutions and offices, many times Krishna's size." },
    { name: "PSP Projects", ticker: "PSPPROJECT", note: "Not one of the offer document's peers. The ICRA report lists it among building contractors in healthcare and education; a Gujarat-based contractor, shown as a covered company in the same line of work." },
    { name: "Capacit'e Infraprojects", ticker: "CAPACITE", note: "Not one of the offer document's peers. The ICRA report lists it among building contractors in healthcare; a Maharashtra-based contractor, shown as a covered company in the same line of work." },
  ],
  valuationNote:
    "At the ₹136 upper band Krishna is valued at ~21x FY26 earnings after the issue (~16x on pre-issue shares) and ~2.1x FY26 revenue. It is far smaller than the contractors in the table, with higher margins and more debt relative to equity than Ahluwalia. The ICRA report's other benchmarks, Garuda Construction & Engineering, B.L. Kashyap & Sons and Globe Civil Projects, are not in the table.",

  strengths: [
    { title: "Long record with in-house skills", body: "In construction since 1995, with design, planning, engineering and project management handled by its own teams and subsidiaries." },
    { title: "A larger, more varied order book", body: "₹658.5 Cr of orders at Sep 2026 across seven sectors, and stronger pre-qualification credentials for bigger tenders." },
    { title: "Growing profits", body: "PAT rose from ₹11.3 Cr in FY24 to ₹25.1 Cr in FY26 while debt to equity fell from 1.75x to 0.95x." },
    { title: "Experienced promoters", body: "Chairman and MD Sandip Sorathia, a civil engineer, has over 17 years in construction; the other executive promoters have 14 to 30 years each." },
  ],
  risks: [
    { risk: "Registration and legal matters: Gujarat's Road & Building department has placed the company's 'AA' class contractor registration in abeyance after a show-cause notice, and the chairman and MD's conviction in a cheque-bounce case is suspended pending appeal", mitigant: "The conviction order was suspended by the appellate court in Oct 2025; revenue from public sector clients fell to 24% in H1 FY27", severity: "high" },
    { risk: "Customer concentration: the top five customers were 69.0% of FY26 revenue and 86.2% in H1 FY27", mitigant: "The order book spans institutional, industrial, residential, commercial, waste-management and healthcare work", severity: "high" },
    { risk: "Cash flow and working capital: operating cash flow was negative in FY24, FY26 and H1 FY27, and working capital takes about 152 days of revenue", mitigant: "₹80 Cr of the fresh issue funds working capital", severity: "high" },
    { risk: "Tender dependence: most projects come through competitive bids, and delays or fewer public tenders would hit new orders", mitigant: "The order book at Mar 2026 was 2.55x FY26 revenue", severity: "medium" },
    { risk: "Accounts and dues: the auditors added emphasis-of-matter paragraphs, there were delays in paying statutory dues, and four tax proceedings involve ₹8.3 Cr", mitigant: "The tax demands are contested and counted in contingent liabilities", severity: "medium" },
  ],

  outlook: {
    bull: "The order book converts on time, private industrial work keeps growing, the registration matter is resolved, and IPO money ends the reliance on short-term loans, so profits keep compounding.",
    base: "Revenue grows as orders are executed, margins stay near 15-16%, and working capital keeps absorbing most of the cash the business makes.",
    bear: "The registration stays in abeyance and limits its public works bidding in Gujarat, one of the few large customers delays payment, and borrowings rise again despite the issue.",
  },
  sources: [
    { title: "Krishna Buildspace Limited - Red Herring Prospectus filing (15 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/krishna-buildspace-limited-rhp_106295.html", year: "2026" },
    { title: "Krishna Buildspace Limited - Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/KBL_Annexure%20II_Abridged%20Prospectus_p.pdf", year: "2026" },
    { title: "Industry report on construction and EPC (for the offer)", source: "ICRA Analytics, via Krishna Buildspace", url: "https://krishna.build/assets/docs/Material//Material%20Documents/25.%20Industry%20Report/25.%20Industry%20report-%20Krishna%20Buildspace%20-%20Final.pdf?v=1", year: "2026" },
    { title: "Krishna Buildspace investor documents", source: "Krishna Buildspace", url: "https://krishna.build/investors", year: "2026" },
    { title: "Krishna Buildspace IPO details: price band, issue size, anchor book and subscription", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/krishna-buildspace-ipo/2839/", year: "2026" },
    { title: "Krishna Buildspace IPO dates and subscription", source: "5paisa", url: "https://www.5paisa.com/ipo/krishna-buildspace-ltd-ipo", year: "2026" },
  ],
};
