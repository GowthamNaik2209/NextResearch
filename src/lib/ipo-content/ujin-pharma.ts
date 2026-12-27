import type { IpoReport } from "./types";

// Ujin Pharma Ltd. Figures from the RHP dated 11 Dec 2026 (read in full from lead manager SMC
// Capitals' site; restated consolidated, with the Dun & Bradstreet industry report it commissioned),
// the abridged prospectus on SEBI's site and the "Basis for the Offer Price" price-band note, unless a
// field names another source. Rupee issue sizes, lot, anchor book, general corporate purposes amount,
// post-issue holdings, subscription and listing prices are from Chittorgarh, cross-checked with IPO
// Guru (24 Dec 2026). Despite the name it is a chemical distributor, not a drug maker. Status as of
// 28 Dec 2026: listed on 24 Dec; authored as "upcoming" so the dates roll the chip to "Listed" until
// the ticker is in the company table.
export const ujinPharma: IpoReport = {
  slug: "ujin-pharma",
  name: "Ujin Pharma",
  legalName: "Ujin Pharma Limited",
  icon: "UJN",
  sectorLabel: "Chemical distribution",
  sectorSlug: "chemicals",
  tagline: "A Mumbai distributor of solvents and other bulk chemicals, which raised ₹293 Cr (38% promoter sale) at a ~₹1,172 Cr valuation to buy control of two small chemical makers",
  asOf: "Dec 2026",
  ticker: "UJINPHARMA",

  status: {
    stage: "listed",
    label: "Listed 24 Dec",
    detail: "",
  },
  timeline: [
    { date: "22 Jun 2026", event: "DRHP filed with SEBI: up to 1.19 crore fresh shares + 72.8 lakh-share OFS", done: true },
    { date: "29 Sep 2026", event: "SEBI observation letter received", done: true },
    { date: "11 Dec 2026", event: "RHP filed: 1,18,69,100 fresh shares + 72,82,300-share OFS; price band later set at ₹145-153, lot of 90 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "16 Dec 2026", open: "17 Dec 2026", close: "21 Dec 2026", allotment: "22 Dec 2026", listing: "24 Dec 2026" },
    anchor: { amountCr: 87.9 },
    subscription: { asOf: "21 Dec", final: true, overall: 9.69, qib: 14.38, nii: 16.35 },
    listing: { nse: 166 },
  },

  issue: {
    size: "₹293.02 Cr at the ₹153 issue price (1,91,51,400 shares)",
    totalCr: 293.02,
    freshCr: 181.6,
    ofsCr: 111.42,
    ofsShares: "72,82,300 shares",
    priceBand: "₹145 - 153",
    issuePrice: 153,
    lotSize: "90 shares (₹13,770 at the issue price)",
    faceValue: "₹10",
    valuation: "~₹1,172 Cr post-issue market cap at the ₹153 issue price (7,65,74,983 shares)",
    valuationCr: 1172,
    reservation: "QIB 50% · NII 15% · Retail 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["SMC Capitals", "Marwadi Chandarana Intermediaries Brokers (marketing only)"],
    registrar: "KFin Technologies",
  },

  stance: {
    label: "A thin-margin trader buying its way into manufacturing",
    tone: "neutral",
    line: "Revenue rose 35% and profit tripled in FY26, but Ujin keeps about 3 paise of EBITDA per rupee of sales, runs on ₹299 Cr of borrowings, had negative operating cash flow in two of the last three years, and is putting ₹83 Cr of the issue into two associates with a history of losses.",
  },
  keyStats: [
    { label: "Issue size", value: "₹293.02 Cr", sub: "₹181.60 Cr fresh + ₹111.42 Cr offer for sale by two promoters" },
    { label: "Valuation at issue price", value: "~₹1,172 Cr", sub: "~26x FY26 PAT and ~0.5x FY26 revenue, post-issue" },
    { label: "Revenue, FY26", value: "₹2,194 Cr", sub: "+35% YoY; PAT ₹45.2 Cr against ₹14.3 Cr" },
    { label: "Chemicals sold, FY26", value: "3.85 lakh tonnes", sub: "+85% YoY, to 931 customers" },
  ],
  thesis: [
    {
      title: "A distributor, not a drug maker",
      body: "Ujin buys solvents, acids, monomers, specialty chemicals, pharma raw materials and nutraceutical ingredients from 475 suppliers (FY26) and resells them to manufacturers, traders and distributors. Distribution was 95.9% of FY26 sales; a solvent-recycling subsidiary bought in March 2025 gave the rest.",
    },
    {
      title: "FY26's jump leaned on methanol and borrowed money",
      body: "Volume rose 85% in FY26. Methanol went from 5.4% of sales in FY25 to 22.1% in FY26 and 41.5% in Q1 FY27, when imports reached 44% of purchases. Inventory quadrupled to ₹206 Cr, borrowings rose to ₹289 Cr and operating cash flow was negative ₹25 Cr. The RHP itself warns the growth may not last.",
    },
    {
      title: "The money buys control of two associates",
      body: "₹61.7 Cr goes into Altra Agro-Chem and ₹21.6 Cr into Altra Pharma-Chem, lifting Ujin from 26% to 51% of each. Altra Agro makes nitro-xylene intermediates, lost money in FY24 and FY25, and owed ₹86 Cr at Jun 2026. Another ₹32 Cr repays Ujin's own loans, and the promoters took ₹111 Cr.",
    },
  ],

  business: {
    narrative: [
      "Ujin began in 2005 as a Mumbai partnership, Ujin Pharma Chem, run by Jinesh Sheth and Umang Mehta, and became a company only in May 2024. It imports and buys in bulk, stores product in warehouses at Bhiwandi (Maharashtra) and tanks at Kandla port (Gujarat), and supplies customers in 22 states and union territories plus 15 export countries.",
      "It sells over 100 products: solvents such as methanol, toluene, acetone and isopropyl alcohol, acids and monomers such as acetic acid and butyl acrylate, specialty chemicals, pharma raw materials such as paracetamol, and nutraceutical ingredients. About two-thirds of sales go to traders and multi-industry buyers whose final use Ujin cannot pin down; Maharashtra and Gujarat are about 85% of sales.",
      "In March 2025 it bought Shiv Shakti Oxalate, which recycles used solvents and makes printing chemicals at Kurkumbh near Pune, and in the same financial year took 26% each of Altra Agro-Chem (Ambernath) and Altra Pharma-Chem (Dombivli). The IPO money takes both to 51%, which is how Ujin plans to move from trading into making chemicals.",
    ],
    segments: [
      { title: "Chemical distribution", metric: "95.9% of FY26 sales (₹2,102 Cr)", body: "Import, purchase and resale of solvents, acids, monomers, specialty chemicals, pharma raw materials and nutraceuticals. Methanol and toluene together were 37.4% of FY26 sales and 46.8% in Q1 FY27." },
      { title: "Solvent recycling and recovery", metric: "3.3% of FY26 sales (₹71.8 Cr)", body: "Shiv Shakti Oxalate's Kurkumbh plant distils and recovers solvents such as acetone, acetonitrile, isopropyl alcohol and toluene. Its share fell to 1.5% in Q1 FY27." },
      { title: "Printing chemicals", metric: "0.8% of FY26 sales (₹17.8 Cr)", body: "Made at the same Kurkumbh plant; consolidated only since FY25." },
      { title: "Altra Agro-Chem (associate, to become subsidiary)", metric: "₹101.5 Cr FY26 revenue, PAT ₹7.7 Cr", body: "Makes 3- and 4-nitro ortho xylene and other pharma and agrochemical intermediates at Ambernath, with 6,840 tonnes a year of capacity. Lost ₹5.9 Cr in FY24 and ₹2.3 Cr in FY25." },
      { title: "Altra Pharma-Chem (associate, to become subsidiary)", metric: "120 tonnes a year capacity", body: "Makes 6-methyl nicotinate, a pharma raw material, at Dombivli. Ujin subscribes to new shares for ₹21.6 Cr, mainly for its working capital." },
    ],
    mix: {
      title: "Share of FY26 sales by customers' industry",
      source: "RHP (11 Dec 2026), Our Business - revenue by end-use industry; classification is Ujin's own estimate for sales through traders",
      slices: [
        { label: "Multi-industry buyers, including traders and distributors", value: 67.88 },
        { label: "Specialty chemicals", value: 7.21 },
        { label: "Agrochemicals", value: 6.39 },
        { label: "Industrial and automotive", value: 5.94 },
        { label: "Pharmaceuticals", value: 5.92 },
        { label: "Petrochemicals, paints, inks, packaging and other", value: 6.67 },
      ],
    },
  },

  industry: {
    narrative: [
      "The Dun & Bradstreet report commissioned for the IPO sizes India's chemical solvent industry at ₹40,000 Cr in FY24, up from ₹33,600 Cr in FY21, and expects ₹58,400 Cr by FY30, about 6.5% a year. Pharma, paints and coatings, agrochemicals, adhesives and printing inks are the main users.",
      "India still imports a large share of its basic and intermediate organic chemicals: volumes rose from 7,289 million units in FY21 to 10,203 million in FY25, per the report. That reliance is what a distributor like Ujin serves, and it also exposes it to freight, currency and geopolitical shocks; the RHP names the Strait of Hormuz and sanctions as risks.",
    ],
    chart: {
      title: "India's chemical solvent industry",
      unit: "₹ thousand Cr",
      source: "Dun & Bradstreet report (Nov 2026) in the Ujin Pharma RHP; FY25 is an estimate and FY30 a forecast",
      points: [
        { label: "FY21", value: 33.6 },
        { label: "FY24", value: 40.0 },
        { label: "FY25E", value: 42.6, projected: true },
        { label: "FY30F", value: 58.4, projected: true },
      ],
    },
    snapshot: [
      { label: "Chemical solvent industry, FY24 (D&B)", value: "₹40,000 Cr", tone: "neutral" },
      { label: "Expected solvent growth, FY25-30 (D&B)", value: "~6.5% a year", tone: "pos" },
      { label: "Specialty chemicals market, FY25E (D&B)", value: "US$64 billion; US$91 billion by FY30", tone: "pos" },
      { label: "Organic chemical import volume, FY21 to FY25 (D&B)", value: "7,289 to 10,203 million units", tone: "neutral" },
      { label: "Ujin's imports as a share of purchases", value: "29.6% in FY26, 44.2% in Q1 FY27", tone: "neg" },
    ],
  },

  financials: {
    source: "RHP restated consolidated statements (11 Dec 2026); FY24 is standalone, before the subsidiary was bought",
    years: [
      { label: "FY24", revenue: 1490.9, ebitda: 29.6, pat: 16.0 },
      { label: "FY25", revenue: 1628.8, ebitda: 35.4, pat: 14.3 },
      { label: "FY26", revenue: 2194.3, ebitda: 72.9, pat: 45.2 },
      { label: "Q1 FY27", revenue: 1181.8, ebitda: 39.2, pat: 27.1, partial: true },
    ],
    note: "FY26 revenue rose 35% on 85% more volume, led by methanol, and EBITDA margin widened from 2.2% to 3.3%. Q1 FY27 alone brought in more than half of FY26's revenue. The business was a partnership until May 2024, so the track record as a company is short.",
  },

  kpi: {
    title: "Chemicals sold",
    unit: "thousand tonnes",
    source: "RHP key performance indicators (quantity sold); Q1 FY27 is three months",
    points: [
      { label: "FY24", value: 192.9 },
      { label: "FY25", value: 208.1 },
      { label: "FY26", value: 385.1 },
      { label: "Q1 FY27", value: 145.6 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "3.32% (2.18% in FY25; 3.32% in Q1 FY27)", tone: "neg" },
    { label: "PAT margin, FY26", value: "2.04% (0.87% in FY25)", tone: "neg" },
    { label: "Return on equity, FY26", value: "30.3% (12.2% in FY25)", tone: "pos" },
    { label: "Net worth, Jun 2026", value: "₹204.5 Cr (₹31.61 a share)", tone: "neutral" },
    { label: "Total borrowings, Jun 2026", value: "₹299.4 Cr (debt / equity 1.46x)", tone: "neg" },
    { label: "Net debt / EBITDA, FY26", value: "2.37x (3.39x in FY25)", tone: "neutral" },
    { label: "Operating cash flow", value: "-₹25.2 Cr in FY26, +₹36.8 Cr in FY25, -₹42.9 Cr in FY24", tone: "neg" },
    { label: "EPS, FY26 (pre-issue shares)", value: "₹6.64 (~23x at the issue price)", tone: "neutral" },
  ],

  useOfProceeds: [
    { label: "Buy new shares of Altra Agro-Chem to take the stake from 26% to 51%", valueCr: 61.72 },
    { label: "General corporate purposes", valueCr: 45.4 },
    { label: "Repay or prepay certain borrowings", valueCr: 32 },
    { label: "Buy new shares of Altra Pharma-Chem to take the stake from 26% to 51%", valueCr: 21.64 },
  ],
  proceedsNote:
    "The rest of the ₹181.60 Cr fresh issue covers offer expenses. Altra Agro will use the money for working capital and machinery, Altra Pharma for working capital; neither investment was appraised by a bank. The ₹61.7 Cr going into Altra Agro equals 72% of that company's own borrowings. The ₹111.42 Cr OFS went to the two selling promoters, and promoter-group holding fell from 83.72% to 61.24%.",
  shareholding: [
    { holder: "Jinesh Rasiklal Sheth (promoter, MD)", pct: 41.86 },
    { holder: "Umang Ketan Mehta (promoter, chairman)", pct: 41.86 },
    { holder: "Bloomfield AIF Cat II Trust (formerly 1Finance Fintech Opportunities Fund)", pct: 15.0 },
    { holder: "Ami Rupesh Doshi", pct: 1.27 },
    { holder: "Neha Mehta (promoter) and promoter group", pct: 0.01 },
  ],
  sellers: [
    { name: "Jinesh Rasiklal Sheth (promoter, MD)", detail: "36,41,150 shares, ~₹55.71 Cr at the issue price; average cost ₹0.77 a share." },
    { name: "Umang Ketan Mehta (promoter, chairman)", detail: "36,41,150 shares, ~₹55.71 Cr at the issue price; average cost ₹0.77 a share." },
  ],

  peers: [
    { name: "Deepak Nitrite", ticker: "DEEPAKNTR", note: "In the RHP's peer set because it makes the same nitro-xylene intermediates as Altra Agro; a large manufacturer, not a distributor." },
    { name: "Balaji Amines", ticker: "BALAMINES", note: "In the RHP's peer set: it makes acetonitrile, DMF and other solvents that Ujin distributes." },
    { name: "Alkyl Amines Chemicals", ticker: "ALKYLAMINE", note: "In the RHP's peer set: it makes acetonitrile and triethylamine, which Ujin also sells." },
  ],
  valuationNote:
    "At ₹153 Ujin was priced at ~23x FY26 earnings on pre-issue shares and ~26x after the issue, and about half of one year's revenue. The three peers in the table are manufacturers with far higher margins, so the comparison is loose, as the RHP itself says. Its closest peer, Shiv Texchem, a distributor of similar size listed on BSE, is not in the table; the RHP shows it priced far below the manufacturers on earnings.",

  strengths: [
    { title: "Wide sourcing network", body: "Over 100 products bought from 475 suppliers in FY26, in India and abroad, with about 9.3 lakh tonnes supplied since FY24." },
    { title: "Many customers, low concentration", body: "931 customers in FY26; the top 10 were 30.3% of sales and the top five 20.3%, spread over pharma, agrochemical, paint, ink and industrial users." },
    { title: "Storage at port and near customers", body: "Warehouses at Bhiwandi and storage at Kandla port let it hold stock and deliver on customers' schedules." },
    { title: "A first step beyond trading", body: "Solvent recycling at Kurkumbh and the planned control of two chemical makers add products with more value than plain resale." },
  ],
  risks: [
    { risk: "Thin margins and weak cash flow: EBITDA margin is 3.3%, and operating cash flow was negative in FY24, FY26 and Q1 FY27 as receivables rose from ₹372 Cr to ₹578 Cr in one quarter", mitigant: "₹32 Cr of the issue repays loans, and return on equity was 30% in FY26", severity: "high" },
    { risk: "Growth that may not repeat: volume rose 85% in FY26, methanol became 41.5% of Q1 FY27 sales, and the RHP says the surge may not be sustainable", mitigant: "The customer count rose from 721 to 931 in FY26", severity: "high" },
    { risk: "Investing in weak associates: Altra Agro lost money in FY24 and FY25 and carries ₹86 Cr of debt; Ujin has run a plant only since 2025", mitigant: "Altra Agro made ₹7.7 Cr in FY26, and Ujin will hold 51% with board seats and approval rights", severity: "medium" },
    { risk: "Import and regional exposure: imports were 44% of Q1 FY27 purchases, and Maharashtra and Gujarat give 85% of sales", mitigant: "251 active suppliers in Q1 FY27 and exports to 15 countries", severity: "medium" },
    { risk: "Short corporate history and compliance lapses: a company only since May 2024, with delayed statutory filings, a pending self-reported penalty application, and ₹11.2 Cr of disputed tax demands", mitigant: "The auditors gave no qualification on the restated accounts", severity: "low" },
  ],

  outlook: {
    bull: "Volumes hold at the new level, the two Altra companies turn into profitable subsidiaries, and blended margins rise above the 3% of a pure trader, so earnings grow faster than sales.",
    base: "Sales growth slows as methanol demand normalises, margins stay near 3%, and working capital keeps absorbing cash, leaving results dependent on chemical prices and credit.",
    bear: "Import routes or prices are disrupted, a large buyer delays payment, the Altra plants stay underused, and debt rises again despite the IPO money.",
  },
  sources: [
    { title: "Ujin Pharma Limited - Red Herring Prospectus filing (11 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/ujin-pharma-limited-rhp_106261.html", year: "2026" },
    { title: "Ujin Pharma Limited - Red Herring Prospectus (full document)", source: "SMC Capitals", url: "https://www.smccapitals.com/uploads/compliancedocuments/7c299ef241434c41-uijnpharmarhp.pdf", year: "2026" },
    { title: "Ujin Pharma Limited - Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/UJIN%20PHARMA%20LIMITED%20-%20AP_p.pdf", year: "2026" },
    { title: "Ujin Pharma - Basis for the Offer Price (price band)", source: "SMC Capitals", url: "https://www.smccapitals.com/uploads/compliancedocuments/012fbe7dc30432ca-basis-for-the-offer-price---price-band.pdf", year: "2026" },
    { title: "Ujin Pharma IPO details: issue size, anchor book, subscription and listing", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/ujin-pharma-ipo/3154/", year: "2026" },
    { title: "Ujin Pharma IPO listing price", source: "IPO Guru", url: "https://www.ipoguru.in/news/ujin-pharma-ipo-listing-price", year: "2026" },
    { title: "Ujin Pharma Limited files DRHP for IPO with SEBI", source: "Groww", url: "https://groww.in/blog/ujin-pharma-limited-files-drhp-for-ipo-with-sebi", year: "2026" },
  ],
};
