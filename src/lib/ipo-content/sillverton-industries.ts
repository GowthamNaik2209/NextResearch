import type { IpoReport } from "./types";

// Sillverton Industries Ltd. Figures from the abridged prospectus of the RHP dated 10 Dec 2026 (on
// SEBI's site 11 Dec; restated, with the CRISIL report it commissioned) unless a field names another
// source. Price band, lot, rupee issue sizes, share counts and dates from Chittorgarh, cross-checked
// with DSIJ; the NSE opening price from Chittorgarh and IPO Guru. The CCI detail and the 14 MW plant
// are from Oquilia's summary of the RHP; the FY31 industry projection from Multibagg's. Listed on
// 23 Dec 2026 as SILLVERTON; the ticker is not in the company table yet, so `ticker` is left out and
// the stage is authored as "upcoming" (the dates roll it to listed). Status as of 28 Dec 2026.
export const sillvertonIndustries: IpoReport = {
  slug: "sillverton-industries",
  name: "Sillverton Industries",
  legalName: "Sillverton Industries Limited",
  icon: "SIL",
  sectorLabel: "Specialty & packaging paper",
  tagline: "A Muzaffarnagar paper maker with 3.6 lakh tonnes of capacity, moving from writing paper to cup and packaging grades, which raised ₹425 Cr at a ~₹2,023 Cr valuation",
  asOf: "Dec 2026",
  ticker: "SILLVERTON",

  status: {
    stage: "listed",
    label: "Listed 23 Dec",
    detail: "",
  },
  timeline: [
    { date: "Jun 2025", event: "DRHP filed with SEBI, then with a ₹300 Cr fresh issue (reported 30 Jun; on SEBI's site 3 Jul 2025)", done: true },
    { date: "Feb 2026", event: "Addendum to the DRHP filed with SEBI", done: true },
    { date: "10 Dec 2026", event: "RHP filed: fresh issue up to ₹255.8 Cr + OFS of 2.35 crore promoter-family shares; price band later set at ₹68-72, lot of 208 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "15 Dec 2026", open: "16 Dec 2026", close: "18 Dec 2026", allotment: "21 Dec 2026", listing: "23 Dec 2026" },
    listing: { nse: 71 },
  },

  issue: {
    issuePrice: 72,
    size: "₹425 Cr at the ₹72 upper band (5.9 crore shares)",
    totalCr: 425,
    freshCr: 255.8,
    ofsCr: 169.2,
    ofsShares: "2,35,00,000 shares",
    priceBand: "₹68 - 72",
    lotSize: "208 shares (₹14,976 at the upper band)",
    faceValue: "₹5",
    valuation: "~₹2,023 Cr post-issue market cap at the ₹72 issue price (28,09,82,145 shares)",
    valuationCr: 2023,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Pantomath Capital Advisors"],
    registrar: "Bigshare Services",
  },

  stance: {
    label: "Steady profits, heavier balance sheet",
    tone: "neutral",
    line: "Sillverton has earned ₹89-104 Cr a year since FY24 and its margin rose to 20% in H1 FY27 as cup and specialty grades grew, but borrowings more than doubled in FY26 to fund expansion, and its offices were searched in a Competition Commission investigation that is still open.",
  },
  keyStats: [
    { label: "Issue size", value: "₹425 Cr", sub: "₹255.8 Cr fresh + ₹169.2 Cr offer for sale by the promoter family" },
    { label: "Valuation at issue price", value: "~₹2,023 Cr", sub: "~19.9x FY26 PAT and ~2x FY26 revenue, post-issue" },
    { label: "Revenue, FY26", value: "₹1,036 Cr", sub: "+3.8% YoY; PAT ₹101.6 Cr (₹103.8 Cr in FY25)" },
    { label: "EBITDA margin, H1 FY27", value: "20.4%", sub: "16.1% in FY26, 13.7% in FY24" },
  ],
  thesis: [
    {
      title: "A paper maker shifting its mix",
      body: "Writing and printing paper fell from 58% of revenue in FY24 to 39% in H1 FY27. Cupstock, kraft and other specialty grades, used in food, FMCG and pharma packaging, now bring more than half. The CRISIL report in the RHP says packaging grades are what is growing in Indian paper.",
    },
    {
      title: "Capacity and capex came first; the issue pays for them",
      body: "Capacity went from 2.7 to 3.6 lakh tonnes a year in FY26, and a 14 MW waste-to-energy power plant, a biogas plant, finishing lines and warehouses were largely built on a bridge loan from Axis Bank. ₹132.9 Cr of the fresh issue repays that loan and ₹60 Cr repays other borrowings.",
    },
    {
      title: "Four in ten rupees raised went to the family",
      body: "₹169.2 Cr of the ₹425 Cr was an offer for sale by promoters and relatives; the ten largest sellers paid under ₹2 a share on average. The promoter group held 100% before the issue and 78.99% after.",
    },
  ],

  business: {
    narrative: [
      "Sillverton Industries, incorporated in 1995 as Silverton Pulp and Papers and run by the Jain family, makes what it calls eco-friendly specialty paper at one 59-acre site in Muzaffarnagar, Uttar Pradesh. Installed capacity is 3,60,000 tonnes a year. Products are writing and printing paper, kraft paper for cartons, cupstock for paper cups and food packaging, and other special grades including flexible packaging paper.",
      "It sells directly and through dealers (221 at Sep 2026, per Rupeezy's summary of the RHP) in 22 states, and exports to markets including Australia, the UAE, Italy and Nepal. The top five customers were 28% of revenue in FY26 and 39% in H1 FY27. Cupstock is made on land and machines leased from its subsidiary, Garg Duplex and Paper Mills.",
      "A small bottling unit makes packaged drinking water and plastic bottle caps; it brought ₹22.3 Cr in H1 FY27, up from ₹7.1 Cr in all of FY26.",
    ],
    segments: [
      {
        title: "Writing and printing paper",
        metric: "₹462.0 Cr, FY26 (44.6% of revenue)",
        body: "Paper for notebooks, offices, schools and government; flat on FY25 and down from ₹513.7 Cr in FY24. 39.3% of revenue in H1 FY27.",
      },
      {
        title: "Kraft paper",
        metric: "₹229.9 Cr, FY26 (22.2%)",
        body: "For cartons and secondary packaging; flat on FY25, and 16.0% of revenue in H1 FY27.",
      },
      {
        title: "Cupstock paper",
        metric: "₹199.9 Cr, FY26 (19.3%)",
        body: "For paper cups and food and beverage packaging; up from ₹107.6 Cr in FY24. Made at premises leased from the subsidiary.",
      },
      {
        title: "Other special grades, incl. flexible packaging",
        metric: "₹111.5 Cr, FY26 (10.8%)",
        body: "The fastest-growing line: ₹143.1 Cr in H1 FY27 alone, 22.4% of that half's revenue.",
      },
      {
        title: "Packaged water and bottle caps",
        metric: "₹7.1 Cr, FY26 (0.7%)",
        body: "A new bottling facility; ₹22.3 Cr in H1 FY27 (3.5%).",
      },
    ],
    mix: {
      title: "Revenue from operations by product, FY26",
      source: "RHP abridged prospectus (10 Dec 2026)",
      slices: [
        { label: "Writing and printing paper", value: 44.58 },
        { label: "Kraft paper", value: 22.19 },
        { label: "Cupstock paper", value: 19.3 },
        { label: "Other special grades", value: 10.76 },
        { label: "Other operating revenue and scrap", value: 2.49 },
        { label: "Packaged water and caps", value: 0.69 },
      ],
    },
  },

  industry: {
    narrative: [
      "India's paper industry grew from 19.3 million tonnes in FY21 to 24.5 million tonnes in FY26, 4.9% a year, per the CRISIL report in the RHP. Paperboard and packaging grades led, helped by e-commerce, food and beverage demand and the ban on single-use plastics. Globally the industry grew only 1.1% a year between 2020 and 2025.",
      "Multibagg's summary of the same report puts FY31 volume at 31-33 million tonnes, with packaging paper and board rising from 65.6% to about 70% of the total and writing and printing paper growing just 2.5-3.5% a year. The packaged drinking water market, Sillverton's small side business, doubled from ₹23,900 Cr in FY21 to ₹48,100 Cr in FY26.",
    ],
    chart: {
      title: "India paper industry volume",
      unit: "million tonnes",
      source: "CRISIL report in the Sillverton RHP (FY21 and FY26 from the abridged prospectus; FY31 shown at the low end of the projected 31-33 million tonnes, as reported by Multibagg)",
      points: [
        { label: "FY21", value: 19.3 },
        { label: "FY26", value: 24.5 },
        { label: "FY31P", value: 31, projected: true },
      ],
    },
    snapshot: [
      { label: "India paper volume growth, FY21-26", value: "4.9% CAGR", tone: "pos" },
      { label: "Projected growth, FY26-31", value: "5-6% CAGR to 31-33 million tonnes", tone: "pos" },
      { label: "Packaging paper and board share", value: "65.6% in FY26; 68.5-70.5% by FY31 (projected)", tone: "pos" },
      { label: "Writing and printing paper growth to FY31", value: "2.5-3.5% CAGR", tone: "neg" },
      { label: "Global paper industry, 2020-25", value: "400 to 422 million tonnes (1.1% CAGR)" },
      { label: "Packaged drinking water market, FY26", value: "₹48,100 Cr (15% CAGR from FY21)" },
    ],
  },

  financials: {
    source: "Restated financial information, RHP (10 Dec 2026); EBITDA excludes other income",
    years: [
      { label: "FY24", revenue: 879.59, ebitda: 120.05, pat: 88.62 },
      { label: "FY25", revenue: 998.4, ebitda: 158.23, pat: 103.81 },
      { label: "FY26", revenue: 1036.21, ebitda: 167.15, pat: 101.57 },
      { label: "H1 FY27", revenue: 639.53, ebitda: 130.58, pat: 75.54, partial: true },
    ],
    note: "Revenue grew 8.5% a year and EBITDA 18% a year from FY24 to FY26, but PAT dipped in FY26 as borrowings rose from ₹204.8 Cr to ₹500.7 Cr. H1 FY27 is six months and not annualised; its 20.4% EBITDA margin came as special grades rose to 22% of revenue (the abridged document does not give the cause).",
  },

  kpi: {
    title: "EBITDA margin",
    unit: "%",
    source: "RHP abridged prospectus KPIs (H1 FY27 not annualised)",
    points: [
      { label: "FY24", value: 13.65 },
      { label: "FY25", value: 15.85 },
      { label: "FY26", value: 16.13 },
      { label: "H1 FY27", value: 20.42 },
    ],
  },
  ratios: [
    { label: "PAT margin", value: "9.8% FY26 · 11.8% H1 FY27" },
    { label: "Return on equity", value: "18.9% FY26 · 23.9% FY25 · 26.7% FY24", tone: "neg" },
    { label: "Return on capital employed", value: "15.3% FY26 (28.1% in FY25)", tone: "neg" },
    { label: "Total borrowings", value: "₹437.5 Cr at Sep 2026 · ₹500.7 Cr at Mar 2026 · ₹204.8 Cr at Mar 2025", tone: "neg" },
    { label: "Debt to equity", value: "0.71 at Sep 2026 · 0.93 at Mar 2026 · 0.47 at Mar 2025" },
    { label: "Inventory days", value: "120 in FY26 (53 in FY25)", tone: "neg" },
    { label: "Operating cash flow", value: "₹33.1 Cr FY26 · ₹155.3 Cr H1 FY27" },
    { label: "EPS / net asset value per share", value: "₹4.14 FY26 / ₹24.96 at Sep 2026" },
  ],

  useOfProceeds: [
    { label: "Captive power plant (14 MW, waste-to-energy), incl. bridge loan repayment", valueCr: 107.55 },
    { label: "Repayment of other borrowings", valueCr: 60 },
    { label: "Rewinder and sheeter capacity", valueCr: 10.53 },
    { label: "Compressed biogas plant", valueCr: 8.3 },
    { label: "In-house warehouses", valueCr: 6.54 },
  ],
  proceedsNote:
    "₹192.92 Cr of the ₹255.8 Cr fresh issue is earmarked above; the rest, after issue expenses, is for general corporate purposes (capped at 25% of gross proceeds). The four projects cost ₹221.1 Cr in all and ₹204.7 Cr had already been spent by 20 Nov 2026, ₹140.2 Cr of it from an Axis Bank bridge loan that the issue repays, so most of this money replaces debt on work already done. The ₹169.2 Cr offer for sale goes to the selling family members, not the company.",
  shareholding: [
    { holder: "Monica Jain (promoter)", pct: 17.76 },
    { holder: "Akshay Jain (promoter, chairman and MD)", pct: 17.51 },
    { holder: "Rajeev Jain (promoter, whole-time director)", pct: 13.19 },
    { holder: "Rajesh Jain (promoter, whole-time director)", pct: 9.49 },
    { holder: "Sanjeev Jain (promoter, CFO)", pct: 0.48 },
    { holder: "Promoter group (17 relatives and family HUFs)", pct: 41.58 },
  ],
  sellers: [
    { name: "Monica Jain (promoter)", detail: "Up to 31,61,118 shares, ~₹22.76 Cr at ₹72; average cost ₹0.76 a share" },
    { name: "Rajeev Jain (promoter)", detail: "Up to 31,17,820 shares, ~₹22.45 Cr; average cost ₹0.28" },
    { name: "Akshay Jain (promoter, chairman and MD)", detail: "Up to 26,44,904 shares, ~₹19.04 Cr; average cost ₹0.52" },
    { name: "Ramesh Chand Jain (HUF) (promoter group)", detail: "Up to 25,95,944 shares, ~₹18.69 Cr; average cost ₹0.58" },
    { name: "Rajesh Jain (promoter) and Samyak Jain (promoter group)", detail: "Up to 14,55,200 and 14,54,950 shares; average cost ₹0.42 and ₹1.42" },
    { name: "Other promoter group members", detail: "The rest of the 2.35 crore shares, including Neena Jain (10,40,230) and three family HUFs; the full list is in the RHP's annexure" },
  ],

  // The listed paper makers below are the comparison set DSIJ used for the issue. None is in the
  // company table yet, so they carry no ticker and no figures; add them with
  // scripts/refresh-financials.ts --add= (JKPAPER, WSTCSTPAPR, SESHAPAPER, KUANTUM, NRAIL) and then
  // set `ticker` on each.
  peers: [
    { name: "JK Paper", note: "In DSIJ's comparison set; listed maker of writing and printing paper and packaging board" },
    { name: "West Coast Paper Mills", note: "In DSIJ's comparison set; listed maker of writing and printing paper and board" },
    { name: "Seshasayee Paper and Boards", note: "In DSIJ's comparison set; listed maker of writing and printing paper" },
    { name: "Kuantum Papers", note: "In DSIJ's comparison set; listed maker of writing and printing paper" },
    { name: "N R Agarwal Industries", note: "In DSIJ's comparison set; listed paper and board maker" },
  ],
  valuationNote:
    "At the ₹72 issue price Sillverton was valued at ~19.9x FY26 earnings after the issue (~13.4x on annualised H1 FY27 profit, per Chittorgarh) and about 2x FY26 revenue. DSIJ, writing before the issue, found that close to the average for the five listed paper makers above. Those companies are not yet in the company table, so the peer table shows no figures for them. The shares opened at ₹71 on NSE on 23 Dec 2026, just under the issue price.",

  strengths: [
    {
      title: "A wide and widening product range",
      body: "Writing, kraft, cupstock and special grades sold to education, FMCG, food service and pharma packaging, with the newer grades growing fastest.",
    },
    {
      title: "Distribution across 22 states",
      body: "Direct sales plus a dealer network reaching many end-user industries, and exports to several countries.",
    },
    {
      title: "One integrated site",
      body: "All paper capacity on a 59-acre Muzaffarnagar site, which the company says gives it cost and quality advantages; capacity was raised by a third in FY26.",
    },
    {
      title: "Recycling and own energy",
      body: "A stated focus on recycling and sustainability, with a waste-to-energy power plant and a biogas plant being added, and promoters with 23-29 years in paper.",
    },
  ],
  risks: [
    {
      risk: "Competition Commission investigation: the CCI searched the registered and corporate office on 11-12 Nov 2025 under an investigation ordered in Jun 2025, and the MD has received summons; an adverse outcome could bring penalties",
      mitigant: "The company has filed a writ petition in the Delhi High Court seeking to quash the search and seizure",
      severity: "high",
    },
    {
      risk: "Writing and printing paper, where digitisation is cutting demand, was 39-58% of revenue over the periods shown",
      mitigant: "Its share has fallen every period as cupstock and special grades have grown",
      severity: "medium",
    },
    {
      risk: "Debt and cash flow: borrowings rose to ₹500.7 Cr in FY26, inventory days more than doubled to 120, operating cash flow was ₹33 Cr against ₹102 Cr of profit, and a credit rating downgrade would raise costs",
      mitigant: "About ₹193 Cr of the fresh issue repays debt, including the bridge loan, and H1 FY27 operating cash flow was ₹155 Cr",
      severity: "high",
    },
    {
      risk: "One site, and cupstock made on land and machinery leased from its subsidiary under an unregistered lease; any shutdown or lease or approval problem stops production",
      mitigant: "The lessor is its own subsidiary, Garg Duplex and Paper Mills",
      severity: "medium",
    },
    {
      risk: "Environmental and input risk: a pollution control board criminal complaint is pending after a National Green Tribunal order, the top ten suppliers have no long-term contracts, and currency exposure on imports and foreign loans is unhedged",
      mitigant: "The issue part-funds waste-to-energy and biogas plants; the quantified claims against the company total ₹0.18 Cr",
      severity: "medium",
    },
  ],

  outlook: {
    bull: "The expanded capacity fills up, special grades and cupstock keep the margin near 20%, the power plant cuts energy cost, debt falls after the issue, and the CCI matter closes without a large penalty.",
    base: "Volumes grow with the new capacity, margins settle between FY26's 16% and H1 FY27's 20% as paper prices move, and lower interest lifts profit modestly.",
    bear: "Paper prices fall or raw material costs rise, writing paper demand shrinks faster, inventory stays high, and the CCI investigation ends in a penalty.",
  },
  sources: [
    { title: "Sillverton Industries Limited - RHP (10 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/sillverton-industries-limited-rhp_106247.html", year: "2026" },
    { title: "Sillverton Industries Limited - abridged prospectus of the RHP", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/Sillverton%20Industries%20Limited-p_p.pdf", year: "2026" },
    { title: "Sillverton Industries Limited - draft offer document", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/jul-2025/sillverton-industries-limited_95023.html", year: "2025" },
    { title: "Sillverton Industries IPO details: dates, price band, issue size, listing", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/sillverton-industries-ipo/2499/", year: "2026" },
    { title: "Sillverton Industries IPO: what's driving the margin jump?", source: "DSIJ", url: "https://insights.dsij.in/dsijarticledetail/sillverton-industries-ipo-whats-driving-the-margin-jump-60972", year: "2026" },
    { title: "Sillverton Industries files RHP for IPO with Rs 255.80 crore fresh issue", source: "Oquilia", url: "https://www.oquilia.com/news/sillverton-industries-rhp-ipo-opens-december-16-rs-255-crore-fresh-issue", year: "2026" },
    { title: "India's paper industry: packaging share may reach 70.5% by FY31 (Sillverton RHP)", source: "Multibagg", url: "https://www.multibagg.ai/market-pulse/articles/ipo/indias-paper-industry-packaging-shift-rhp-cmxiojxi2001huoky2nmy15ff", year: "2026" },
    { title: "IPO listings this week (21-25 Dec 2026)", source: "IPO Guru", url: "https://www.ipoguru.in/news/ipo-listings-this-week-21-25-december-2026", year: "2026" },
  ],
};
