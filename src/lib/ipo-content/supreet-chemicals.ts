import type { IpoReport } from "./types";

// Supreet Chemicals Ltd. A mainboard issue (BSE and NSE, Regulation 6(1)), not an SME one. Figures from
// the RHP dated 15 Dec 2026 and its abridged prospectus (both on SEBI's site; restated, standalone) and
// the Frost & Sullivan industry report commissioned for the issue (on the company's site), unless a
// field names another source. Price band, lot, share counts, post-issue market cap, anchor book,
// allotment and listing dates from Chittorgarh; final subscription from Chittorgarh, matching Dhan.
// Status as of 28 Dec 2026.
export const supreetChemicals: IpoReport = {
  slug: "supreet-chemicals",
  name: "Supreet Chemicals",
  legalName: "Supreet Chemicals Limited",
  icon: "SCL",
  sectorLabel: "Specialty chemical intermediates",
  sectorSlug: "chemicals",
  tagline: "A Vapi maker of specialty chemical intermediates for textiles, personal care and pharma, raising ₹400 Cr (all fresh) at a ~₹1,401 Cr valuation to nearly double capacity",
  asOf: "Dec 2026",

  status: {
    stage: "upcoming",
    label: "Closed · lists 30 Dec",
    detail: "",
  },
  timeline: [
    { date: "5 Sep 2025", event: "DRHP filed with SEBI", done: true },
    { date: "16 Jan 2026", event: "SEBI final observation letter", done: true },
    { date: "15 Dec 2026", event: "RHP filed after a ₹99 Cr pre-IPO placement at ₹142 a share, which cut the fresh issue to ₹400 Cr; price band later set at ₹134-142, lot of 105 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "21 Dec 2026", open: "22 Dec 2026", close: "24 Dec 2026", allotment: "28 Dec 2026", listing: "30 Dec 2026" },
    anchor: { amountCr: 120 },
    subscription: { asOf: "24 Dec", final: true, overall: 45.24, qib: 29.01, nii: 125.59, retail: 20.07 },
  },

  issue: {
    size: "₹400 Cr at the ₹142 upper band (2,81,69,014 shares), all fresh",
    totalCr: 400,
    freshCr: 400,
    ofsCr: 0,
    priceBand: "₹134 - 142",
    lotSize: "105 shares (₹14,910 at the upper band)",
    faceValue: "₹2",
    valuation: "~₹1,401 Cr post-issue market cap at the ₹142 upper band (9,86,59,844 shares)",
    valuationCr: 1401,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["IIFL Capital Services"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "Steady niche maker, all money into the business",
    tone: "neutral",
    line: "A 34-year-old Vapi company with 21.9% return on equity and margins that rose three years running, raising only fresh money to almost double capacity. The watch points are one location, hazardous processes and a first-quarter profit lifted by a one-off gain.",
  },
  keyStats: [
    { label: "Issue size", value: "₹400 Cr", sub: "All fresh; no shareholder is selling. ₹99 Cr more was raised before the IPO" },
    { label: "Valuation at upper band", value: "~₹1,401 Cr", sub: "~24x FY26 PAT and ~3.4x FY26 revenue, post-issue" },
    { label: "Revenue, FY26", value: "₹407.3 Cr", sub: "+12% YoY; EBITDA ₹92.1 Cr, PAT ₹58.2 Cr" },
    { label: "Capacity", value: "6,962 tonnes a year", sub: "83% used in FY26; a fourth plant takes it to 12,985 tonnes" },
  ],
  thesis: [
    {
      title: "Hard-to-make chemicals, many end uses",
      body: "Supreet makes 168 intermediates, the building-block chemicals other companies turn into dyes, textile finishes, personal care ingredients and medicines. The Frost & Sullivan report in the RHP says it is one of few Indian makers handling more than 15 chemistries and processes of up to 15 steps. Textiles were 34% of FY26 sales and personal care 20%.",
    },
    {
      title: "Growth with rising margins",
      body: "Revenue grew from ₹239.8 Cr in FY24 to ₹407.3 Cr in FY26 and EBITDA margin from 16.8% to 22.6%. Its three Vapi plants ran at 83% of capacity in FY26, up from 71% in FY24, which is why it is building a fourth.",
    },
    {
      title: "The whole issue funds expansion and debt",
      body: "₹272.5 Cr goes to a new plant in Vapi that lifts capacity from 6,962 to 12,985 tonnes a year, with production expected between Jun 2027 and Jan 2028. ₹65 Cr repays loans. The promoter family sells nothing and keeps 52.3% after the issue.",
    },
  ],

  business: {
    narrative: [
      "Supreet Chemicals was founded in 1992 by Harjindersingh Sarna, who is still chairman; Manjeetsingh Sarna is managing director. It has three plants in the Vapi industrial estate in Gujarat with 6,962 tonnes of yearly capacity on 9,688 sq m, and its commercial product list grew from 114 in FY24 to 168 by Jun 2026.",
      "Products fall into three families: aromatic amines and sulphonamides (benzene derivatives), amino phenols (phenol derivatives) and other specialities. The industry report names products such as MCA, NAPSA and SAMBA, a 15-step chemical used in carpets, and customers such as Archroma and Colourtex. It has also made agrochemical and pharma intermediates under contract for Anupam Rasayan and Acutaas Chemicals.",
      "About 78% of FY26 revenue came from India and 22% from exports, led by China, Mexico and Thailand. The report notes it is unusual for an Indian intermediates maker to sell this much to China. The top five customers were 43.1% of FY26 revenue and the top ten products 53.3%; sales run on purchase orders, not long contracts.",
    ],
    segments: [
      { title: "Other specialities", metric: "39.9% of FY26 revenue (₹162.6 Cr)", body: "The largest and fastest-growing family, up from ₹67.1 Cr in FY24. Across its range the company makes sulfone for optical brighteners, textile auxiliaries and biocides for personal care." },
      { title: "Aromatic amines and sulphonamides", metric: "33.0% of FY26 revenue (₹134.2 Cr)", body: "Benzene-based intermediates such as MCA and its derivatives, used in dyes, agrochemicals and medicines." },
      { title: "Amino phenols", metric: "15.2% of FY26 revenue (₹62.0 Cr)", body: "Phenol-based intermediates such as NAPSA, used in leather and textile dyes; revenue rose from ₹33.5 Cr in FY24." },
      { title: "Trading, contract manufacturing and incentives", metric: "11.9% of FY26 revenue (₹48.5 Cr)", body: "Traded goods, contract manufacturing for other chemical companies and export duty drawback." },
      { title: "Exports", metric: "21.7% of FY26 revenue (₹88.2 Cr)", body: "China 6.8%, Mexico 4.9% and Thailand 4.5% of revenue, plus eleven other countries. Exports were 26% of revenue in Q1 FY27." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations by product family",
      source: "Frost & Sullivan industry report for the Supreet Chemicals RHP, Exhibit 3.6(d)",
      slices: [
        { label: "Other specialities", value: 39.93 },
        { label: "Aromatic amines and sulphonamides", value: 32.96 },
        { label: "Amino phenols", value: 15.21 },
        { label: "Trading, contract manufacturing and incentives", value: 11.9 },
      ],
    },
  },

  industry: {
    narrative: [
      "The Frost & Sullivan report commissioned for the IPO sizes the world chemicals market at US$5,304 billion in 2025, growing 5.2% a year to US$6,845 billion by 2030. Specialty chemicals are US$1,395 billion of that and are expected to grow faster, at 6.7% a year, to US$1,930 billion.",
      "India's specialty chemical intermediates industry is expected to grow 10.7% a year from FY26 to FY31, helped by demand from pharma, agrochemicals and personal care and by buyers looking for suppliers outside China. India's share of world specialty chemical exports rose from 1-2% in 2020 to about 4% in FY25, still far below China's 15-17%. The report also flags higher feedstock and freight costs from the 2026 Middle East conflict.",
    ],
    chart: {
      title: "World chemicals market",
      unit: "US$ billion",
      source: "CEFIC and Frost & Sullivan, in the industry report for the Supreet Chemicals RHP; 2030 is a forecast",
      points: [
        { label: "CY2020", value: 4192 },
        { label: "CY2025", value: 5304 },
        { label: "CY2030F", value: 6845, projected: true },
      ],
    },
    snapshot: [
      { label: "World specialty chemicals market (F&S)", value: "US$1,395 bn in 2025; US$1,930 bn by 2030", tone: "pos" },
      { label: "India specialty intermediates growth, FY26-31 (F&S)", value: "10.7% a year", tone: "pos" },
      { label: "India's share of world specialty chemical exports", value: "~4% in FY25 (China ~15-17%)", tone: "neutral" },
      { label: "World amino phenols market (F&S)", value: "US$3.1 bn in 2025; US$4.9 bn by 2030", tone: "pos" },
      { label: "Supreet's largest end use, FY26", value: "Textiles, 34% of sales", tone: "neutral" },
      { label: "Supreet's share of exports going to China, FY26", value: "~31%", tone: "neutral" },
    ],
  },

  financials: {
    source: "RHP restated financial information (15 Dec 2026), as summarised in the abridged prospectus",
    years: [
      { label: "FY24", revenue: 239.76, ebitda: 40.33, pat: 25.59 },
      { label: "FY25", revenue: 362.55, ebitda: 78.42, pat: 51.92 },
      { label: "FY26", revenue: 407.29, ebitda: 92.08, pat: 58.22 },
      { label: "Q1 FY27", revenue: 106.26, ebitda: 25.97, pat: 25.25, partial: true },
    ],
    note: "Q1 FY27 profit includes an exceptional gain of ₹13.7 Cr; profit before that gain and tax was ₹20.5 Cr. Borrowings rose from ₹80.9 Cr in Mar 2024 to ₹200.7 Cr in Mar 2025 as capacity was added, and stood at ₹144.8 Cr in Jun 2026.",
  },

  kpi: {
    title: "Capacity used across the three Vapi plants",
    unit: "%",
    source: "RHP risk factors, capacity utilisation table (6,962 tonnes a year in each period)",
    points: [
      { label: "FY24", value: 71.27 },
      { label: "FY25", value: 74.29 },
      { label: "FY26", value: 83.38 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "22.6% (21.6% in FY25; 16.8% in FY24)", tone: "pos" },
    { label: "PAT margin, FY26", value: "14.0% (14.1% in FY25)", tone: "neutral" },
    { label: "Return on equity, FY26", value: "21.9% (24.5% in FY25)", tone: "pos" },
    { label: "Return on capital employed, FY26", value: "19.6%", tone: "pos" },
    { label: "Net worth, Jun 2026", value: "₹319.4 Cr", tone: "neutral" },
    { label: "Total borrowings, Jun 2026", value: "₹144.8 Cr (debt / equity 0.45x; 0.66x in Mar 2026)", tone: "neutral" },
    { label: "Cash from operations, FY26", value: "₹54.1 Cr (₹41.2 Cr in FY25)", tone: "pos" },
    { label: "EPS, FY26", value: "₹9.17 (~15.5x at the upper band, pre-issue shares)", tone: "neutral" },
  ],

  useOfProceeds: [
    { label: "Build Manufacturing Facility 4, a new plant in Vapi", valueCr: 272.5 },
    { label: "Repay or prepay certain borrowings", valueCr: 65 },
  ],
  proceedsNote:
    "Of the ₹400 Cr fresh issue, ₹337.5 Cr has named uses; the balance, after issue costs, is for general corporate purposes (capped at 25% of gross proceeds). There is no offer for sale. Promoter and promoter group holding falls from 73.22% to 52.32% only because new shares are issued. The land for the new plant was acquired in May 2024 and building work began in Nov 2024.",
  shareholding: [
    { holder: "Harjindersingh Jaswantsingh Sarna (promoter, chairman)", pct: 48.09 },
    { holder: "Narendrakaur H. Sarna (promoter)", pct: 14.9 },
    { holder: "Manjeetsingh Gurbirsingh Sarna (promoter, MD)", pct: 5.17 },
    { holder: "Promoter group (two family members)", pct: 5.06 },
    { holder: "WhiteOak Capital funds (two)", pct: 4.7 },
    { holder: "Eight other large shareholders", pct: 8.31 },
    { holder: "Other public shareholders", pct: 13.78 },
  ],
  sellers: [],

  peers: [
    { name: "Aarti Industries", ticker: "AARTIIND", note: "Named in the RHP's peer set; a much larger benzene-chain intermediates maker, and the industry report lists it beside Supreet in MCA derivatives." },
    { name: "Atul", ticker: "ATUL", note: "Named in the RHP's peer set; a large diversified maker of aromatics, dyes and crop chemicals." },
    { name: "Deepak Nitrite", ticker: "DEEPAKNTR", note: "Named in the RHP's peer set; a large intermediates and phenolics maker." },
    { name: "Balaji Amines", ticker: "BALAMINES", note: "Named in the RHP's peer set; makes aliphatic amines and derivatives for pharma and agrochemicals." },
    { name: "Alkyl Amines Chemicals", ticker: "ALKYLAMINE", note: "Named in the RHP's peer set; an amines maker with similar end markets." },
    { name: "Rossari Biotech", ticker: "ROSSARI", note: "Named in the RHP's peer set; sells textile and personal care specialty chemicals, Supreet's two largest end uses." },
  ],
  valuationNote:
    "At the ₹142 upper band Supreet is valued at about 24x FY26 profit after the issue and about 3.4x FY26 revenue, with a return on equity above every peer the RHP lists. All of those peers are several times its size; the table shows how each is valued now. Neogen Chemicals, the seventh company in the RHP's peer set, is left out of the table for space.",

  strengths: [
    { title: "Skill in complex chemistry", body: "More than 15 chemistries and processes of up to 15 steps, which the industry report says few Indian intermediates makers can match, and which helped it replace Chinese suppliers in some products." },
    { title: "Wide product list and end uses", body: "168 commercial products sold into textiles, personal care, pharma, performance chemicals and agrochemicals, so one weak industry hurts less." },
    { title: "Long customer relationships at home and abroad", body: "Sales in India and to 14 export countries, with multinational customers the report names such as Archroma." },
    { title: "Record of adding capacity", body: "Three integrated plants in Vapi that ran at 83% in FY26, and promoters with 23 to 34 years in the business." },
  ],
  risks: [
    { risk: "Hazard and location: it stores and reacts hazardous chemicals, and all three plants, the warehouses and the planned fourth plant are in Vapi", mitigant: "Work is spread over three separate plants, and output rose every year from FY24 to FY26", severity: "high" },
    { risk: "Concentration: top ten customers were 55.5% of FY26 revenue with no long-term contracts, top ten products 53.3%, and top ten suppliers 59.4% of raw material cost", mitigant: "Five end-use industries and 168 products spread the base wider than the top-ten figures suggest", severity: "medium" },
    { risk: "Project risk: the new plant nearly doubles capacity and could be late or cost more; production is expected between Jun 2027 and Jan 2028", mitigant: "Land is in hand and construction began in Nov 2024; existing plants are already 83% used", severity: "medium" },
    { risk: "Earnings quality: Q1 FY27 profit includes a ₹13.7 Cr exceptional gain, and production in that quarter was 931 tonnes against 5,805 tonnes in all of FY26", mitigant: "Q1 FY27 revenue of ₹106.3 Cr and EBITDA margin of 24.4% were in line with FY26", severity: "medium" },
    { risk: "Tax and board: one tax matter against the promoters involves ₹8.2 Cr, and no director has served on a listed company's board before", mitigant: "Matters against the company total ₹0.8 Cr; four independent directors sit on the board", severity: "low" },
  ],

  outlook: {
    bull: "The fourth plant opens on time and fills with higher-margin pharma and specialty products, buyers keep moving orders from China to India, and earnings roughly double over a few years.",
    base: "Growth continues at FY26's low-teens pace until the new plant opens, margins hold in the low 20s, and the new capacity takes two to three years to fill.",
    bear: "Textile and dye demand weakens, Chinese rivals cut prices, the new plant runs late or sits under-used, and depreciation and interest pull returns down.",
  },
  sources: [
    { title: "Supreet Chemicals Limited - Red Herring Prospectus (15 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/supreet-chemicals-limited-rhp_106294.html", year: "2026" },
    { title: "Supreet Chemicals Limited - Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/Supreet%20Chemicals%20Limited_AP_p.pdf", year: "2026" },
    { title: "Industry report on specialty chemicals (Frost & Sullivan)", source: "Supreet Chemicals", url: "https://www.supreetchemicals.com/site/media/material-documents/10-Industry-report.pdf", year: "2026" },
    { title: "Supreet Chemicals IPO dates, price band, issue size, anchor book and subscription", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/supreet-chemicals-ipo/2598/", year: "2026" },
    { title: "Supreet Chemicals investor page: offer documents", source: "Supreet Chemicals", url: "https://www.supreetchemicals.com/investor/tab/5", year: "2026" },
  ],
};
