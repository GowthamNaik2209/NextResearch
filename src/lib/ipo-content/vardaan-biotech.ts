import type { IpoReport } from "./types";

// Vardaan Biotech Ltd. Figures from the draft abridged prospectus on SEBI's site (the company's own
// summary of its DRHP dated 18 Sep 2026; restated financial information) unless a field names another
// source. The rupee amounts for each object of the issue are from Chittorgarh's and Rupeezy's summaries
// of the DRHP (the abridged draft lists the objects without amounts); dealer counts and paddy's share
// from Rupeezy; the Indian seed market figures, state concentration and peer names from Angel One's and
// Chittorgarh's summaries. SEBI's observations (22 Dec 2026) per PTI, IPO Guru and Chittorgarh.
// No price band, rupee issue size or dates yet. Status as of 27 Dec 2026.
export const vardaanBiotech: IpoReport = {
  slug: "vardaan-biotech",
  name: "Vardaan Biotech",
  legalName: "Vardaan Biotech Limited",
  icon: "VBL",
  sectorLabel: "Agricultural seeds",
  tagline: "An Ujjain seed company selling paddy, wheat and maize seed across nine states, planning an all-fresh issue of 3.5 crore shares",
  asOf: "Dec 2026",

  status: {
    stage: "approved",
    label: "SEBI approved",
    detail:
      "The DRHP is dated 18 Sep 2026 and went up on SEBI's site on 22 Sep, with a corrigendum on 28 Nov. SEBI issued its observations on 22 Dec 2026 (IPO Guru and Chittorgarh; PTI reported 22-23 Dec), which lets the company file a red herring prospectus within 12 months. No price band, lot size or dates have been announced, so the rupee size of the issue is not known.",
  },
  timeline: [
    { date: "18 Sep 2026", event: "DRHP dated: fresh issue of up to 3.5 crore shares, no offer for sale", done: true },
    { date: "22 Sep 2026", event: "DRHP and draft abridged prospectus published on SEBI's site", done: true },
    { date: "28 Nov 2026", event: "Corrigendum to the DRHP published on SEBI's site", done: true },
    { date: "22 Dec 2026", event: "SEBI observations issued (IPO Guru, Chittorgarh; PTI reports 22-23 Dec)", done: true },
    { date: "By 22 Dec 2027", event: "Red herring prospectus with price band and dates, within the 12-month window", done: false },
  ],

  issue: {
    size: "Fresh issue of up to 3.5 crore shares; rupee size comes with the price band",
    totalCr: null,
    freshCr: null,
    ofsCr: 0,
    priceBand: null,
    lotSize: null,
    faceValue: "₹2",
    valuation: null,
    valuationCr: null,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Interactive Financial Services", "Jajodia Equity Advisors Services"],
    registrar: "Bigshare Services",
  },

  stance: {
    label: "Steady profits, slow cash",
    tone: "neutral",
    line: "A small, steadily profitable seed seller (FY26 revenue ₹167.1 Cr, profit ₹18.3 Cr) whose cash is tied up for longer each year; its lead risk factor is a criminal proceeding and investigations involving a promoter.",
  },
  keyStats: [
    { label: "Fresh issue (as filed)", value: "3.5 crore shares", sub: "About 28.5% of the company after the issue; no offer for sale" },
    { label: "Revenue from operations, FY26", value: "₹167.1 Cr", sub: "+10.6% YoY; ₹140.1 Cr in FY24" },
    { label: "Profit after tax, FY26", value: "₹18.3 Cr", sub: "10.98% margin; EBITDA ₹28.5 Cr (17.03%)" },
    { label: "Working capital days, FY26", value: "237", sub: "206 in FY25 and 180 in FY24" },
  ],
  thesis: [
    {
      title: "A seed company with its own breeding and processing",
      body: "Vardaan develops, breeds, produces, processes and sells seeds for cereals, vegetables, herbs, pulses, oilseeds and fodder, for both the kharif and rabi seasons. It was incorporated in 2007, is based in Ujjain and sells in nine states through dealers and directly to farmers.",
    },
    {
      title: "Growth is steady, cash is not",
      body: "Revenue rose from ₹140.1 Cr in FY24 to ₹167.1 Cr in FY26 and profit from ₹16.5 Cr to ₹18.3 Cr, with EBITDA margins near 17% each year. But working capital days went from 180 to 237, and operations used cash in two of the three years (-₹6.1 Cr in FY26).",
    },
    {
      title: "All the money goes into the company",
      body: "There is no offer for sale. Summaries of the draft give ₹49.44 Cr for working capital, ₹31.04 Cr to expand the processing unit, ₹3.81 Cr for breeding land and ₹2.20 Cr for an office in Vadodara. Promoters and their group hold 71.96% before the issue.",
    },
  ],

  business: {
    narrative: [
      "Vardaan Biotech runs the full chain of the seed business: collecting plant genetic material, breeding and developing hybrids, contracting growers to multiply seed, then procuring, storing, processing, testing, packing and marketing it, with advice to farmers. It produces hybrid seeds, parental lines, breeder seeds and foundation seeds.",
      "Its range covers cereals (paddy, wheat, maize, bajra), vegetables (peas, tomato, chilli, okra, gourds, onion and others), herbs, pulses, oilseeds (mustard, soybean, sunflower) and fodder. The draft's risk factors say revenue leans on maize, paddy and wheat seed; Rupeezy's summary puts paddy at 75.64% of FY25 revenue. Sales reach Madhya Pradesh, Maharashtra, Telangana, Bihar, Jharkhand, Rajasthan, Gujarat, Chhattisgarh and Uttar Pradesh.",
      "It has one processing unit on leased premises at Ujjain with capacity of 1.155 crore kg a year, and long-term arrangements with two outside processors in Hyderabad for extra capacity when needed. The registered office is in Ujjain and the corporate office in Hyderabad; it had 45 employees in Jul 2026 (Chittorgarh's summary of the DRHP).",
    ],
    segments: [
      { title: "Cereal seeds", metric: "Paddy: 75.64% of FY25 revenue (Rupeezy)", body: "Paddy, wheat, maize and bajra seed. The draft names maize, paddy and wheat as the products revenue depends on most." },
      { title: "Direct sales to farmers", metric: "₹108.6 Cr, 65% of FY26 revenue", body: "Up from ₹72.9 Cr in FY24. Sales made to farmers through its own connections rather than through dealers." },
      { title: "Sales through dealers", metric: "₹58.5 Cr, 35% of FY26 revenue", body: "Down from ₹67.3 Cr in FY24. The network had 712 dealers at Mar 2026, of which 287 were active (Rupeezy's summary of the DRHP)." },
      { title: "Processing", metric: "1.155 crore kg a year at Ujjain", body: "Own machinery on leased land, plus two outside processors in Hyderabad. ₹31.04 Cr of the issue is meant to expand the processing unit." },
    ],
    mix: {
      title: "Revenue by sales channel, FY26",
      source: "Draft abridged prospectus (DRHP dated 18 Sep 2026): ₹108.61 Cr from farmers and ₹58.48 Cr from dealers",
      slices: [
        { label: "Direct to farmers", value: 65 },
        { label: "Through dealers", value: 35 },
      ],
    },
  },

  industry: {
    narrative: [
      "India's commercial seed market grew from about ₹27,000 Cr in FY21 to about ₹35,000 Cr in FY26, about 5.3% a year, and is projected to reach about ₹46,000 Cr by FY30 (the draft's industry section, as summarised by Angel One). Hybrids are about 70% of the market, and private companies produced about 71% of India's seed in 2024.",
      "Seed is sold for two crop seasons a year, kharif and rabi, and the draft's risk factors stress weather, crop disease and pests, along with swings in what it pays growers and in selling prices and volumes. The Dun & Bradstreet report in the draft notes that farming still gives about 26% of jobs worldwide.",
    ],
    chart: {
      title: "India's commercial seed market",
      unit: "₹ Cr",
      source: "Industry section of the Vardaan Biotech DRHP, as summarised by Angel One; FY30 is a projection",
      points: [
        { label: "FY21", value: 27000 },
        { label: "FY26", value: 35000 },
        { label: "FY30P", value: 46000, projected: true },
      ],
    },
    snapshot: [
      { label: "Seed market growth, FY21-26", value: "~5.3% a year; ~7.1% a year projected to FY30", tone: "pos" },
      { label: "Hybrid seeds' share of the market", value: "~70% in FY26; 76% projected for FY30", tone: "neutral" },
      { label: "Vegetable seeds' share of the market", value: "20% in FY26; 23% projected for FY30", tone: "neutral" },
      { label: "Private companies' share of seed production", value: "~71% in 2024", tone: "neutral" },
      { label: "Global farm value added (FAO, in the D&B report)", value: "US$3.1tn in 2014 to US$4.0tn in 2023 (~2.8% a year)", tone: "neutral" },
    ],
  },

  financials: {
    source: "Restated financial information in the draft abridged prospectus (DRHP dated 18 Sep 2026)",
    years: [
      { label: "FY24", revenue: 140.14, ebitda: 24.09, pat: 16.48 },
      { label: "FY25", revenue: 151.13, ebitda: 26.99, pat: 17.61 },
      { label: "FY26", revenue: 167.09, ebitda: 28.46, pat: 18.35 },
    ],
    note: "Revenue grew 7.8% in FY25 and 10.6% in FY26 with margins steady. Net worth rose from ₹61.0 Cr to ₹99.6 Cr in FY26, more than the year's profit, as new shares were issued (share capital went from ₹14.17 Cr to ₹17.53 Cr). The statutory auditor made an adverse remark that the audit trail feature in the accounting software was not enabled.",
  },

  kpi: {
    title: "Revenue from direct sales to farmers",
    unit: "₹ Cr",
    source: "Draft abridged prospectus, revenue from dealers and from farmers",
    points: [
      { label: "FY24", value: 72.87 },
      { label: "FY25", value: 93.7 },
      { label: "FY26", value: 108.61 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "17.03% (17.86% in FY25, 17.19% in FY24)", tone: "neutral" },
    { label: "PAT margin, FY26", value: "10.98% (11.65% in FY25)", tone: "neutral" },
    { label: "Return on net worth, FY26", value: "18.43% (28.87% in FY25, 38.00% in FY24)", tone: "neg" },
    { label: "Return on capital employed, FY26", value: "23.90% (29.40% in FY25)", tone: "neutral" },
    { label: "Net worth, Mar 2026", value: "₹99.6 Cr (₹61.0 Cr a year earlier)", tone: "pos" },
    { label: "Total borrowings, Mar 2026", value: "₹18.9 Cr; debt 0.19x equity (0.70x in FY24)", tone: "pos" },
    { label: "Working capital days", value: "237 in FY26 (206 in FY25, 180 in FY24)", tone: "neg" },
    { label: "Cash from operations", value: "-₹6.1 Cr in FY26 (₹2.9 Cr in FY25, -₹12.0 Cr in FY24)", tone: "neg" },
  ],

  useOfProceeds: [
    { label: "Working capital", valueCr: 49.44 },
    { label: "Expand the processing unit", valueCr: 31.04 },
    { label: "Buy land for seed breeding", valueCr: 3.81 },
    { label: "Buy office premises at Vadodara, Gujarat", valueCr: 2.2 },
  ],
  proceedsNote:
    "The draft abridged prospectus lists these four objects plus general corporate purposes without amounts; the amounts shown (₹86.49 Cr in all) are from Chittorgarh's and Rupeezy's summaries of the DRHP and may change in the red herring prospectus. The whole issue is new shares, so all proceeds go to the company; its rupee size will be known only with the price band.",
  shareholding: [
    { holder: "Rashmi Rajput (promoter, managing director)", pct: 42.77 },
    { holder: "Lokendra Singh Rajput (promoter, chairman)", pct: 14.26 },
    { holder: "Promoter group (Samar Pratap Singh Rajput, Tanushka Singh and relatives)", pct: 14.93 },
    { holder: "Faithful Vincom Private Limited", pct: 8.92 },
    { holder: "Worthy Distributors Private Limited", pct: 3.27 },
    { holder: "Other public shareholders", pct: 15.85 },
  ],
  sellers: [],

  peers: [
    { name: "Kaveri Seed Company", ticker: "KSCL", note: "Named in the draft's peer set; a Hyderabad seed company strong in cotton, maize and paddy hybrids, several times Vardaan's size." },
    { name: "Nath Bio-Genes (India)", note: "Named in the draft's peer set: a listed seed company. Not a covered company, so no figures are shown." },
    { name: "Indo US Bio-Tech", note: "Named in the draft's peer set: a listed seed company. Not a covered company, so no figures are shown." },
    { name: "Bombay Super Hybrid Seeds", note: "Named in the draft's peer set: a listed seed company. Not a covered company, so no figures are shown." },
  ],
  valuationNote:
    "There is no price band yet, so the issue cannot be compared on price. The draft names four listed seed companies and says they are not strictly comparable given the nature and size of its business: Kaveri Seed, in the table, and Nath Bio-Genes, Indo US Bio-Tech and Bombay Super Hybrid Seeds, which are not covered companies, so the table shows no figures for them. When the band comes, set its multiple of FY26 profit (₹18.3 Cr) against Kaveri Seed first.",

  strengths: [
    { title: "A wide range of seeds", body: "Cereals, vegetables, herbs, pulses, oilseeds and fodder, as hybrid, improved and notified varieties, for both crop seasons." },
    { title: "Present in nine states", body: "An established seed portfolio sold across central, western and eastern India, from Madhya Pradesh and Maharashtra to Bihar and Telangana." },
    { title: "Dealers and direct farmer ties", body: "A dealer network plus direct sales to farmers, which grew from ₹72.9 Cr in FY24 to ₹108.6 Cr in FY26." },
    { title: "Experienced leadership", body: "Chairman Lokendra Singh Rajput holds a degree in agriculture and has been with the company since it was founded in 2007, alongside managing director Rashmi Rajput." },
  ],
  risks: [
    { risk: "Promoter litigation: the draft's first risk factor is that promoter Lokendra Singh Rajput is involved in a criminal proceeding and is subject to investigations by agencies including the Economic Offences Wing; the company also faces 23 criminal and 4 tax proceedings (₹1.44 Cr)", mitigant: "The draft reports no disciplinary action by SEBI or the stock exchanges against the promoters; outcomes of the pending matters are open", severity: "high" },
    { risk: "Cash locked in the business: working capital days rose from 180 to 237 in two years and operations used cash in FY24 and FY26", mitigant: "Borrowings fell to ₹18.9 Cr (0.19x equity) and ₹49.44 Cr of the issue is for working capital", severity: "high" },
    { risk: "Weather, crop disease and pests can hurt seed production and farmer demand in any season", mitigant: "Seeds for many crops across both the kharif and rabi seasons", severity: "medium" },
    { risk: "Concentration: revenue depends on maize, paddy and wheat seed and on Madhya Pradesh and Maharashtra (55% of FY26 revenue, per Angel One's summary), and seed buying is concentrated in Telangana, Madhya Pradesh and Gujarat", mitigant: "It sells 11 crops in nine states, and the issue funds breeding land and more processing capacity", severity: "medium" },
    { risk: "Controls and quality: the auditor made an adverse remark that the accounting software's audit trail was not enabled, and summaries of the draft cite complaints under the Seeds Act, 1966 after a soybean variety missed germination standards (Rupeezy, Angel One)", mitigant: "The draft states its own quality testing as part of the process before seed is packed", severity: "medium" },
  ],

  outlook: {
    bull: "Farmers keep moving to hybrid seed, the larger processing unit and new breeding land add varieties and volume, and collections speed up so that profit turns into cash.",
    base: "The red herring prospectus arrives in 2027, revenue keeps growing around 10% a year with margins near 17%, and working capital stays heavy.",
    bear: "A poor monsoon or a failed variety hits a season's sales, receivables and stock keep building, or the proceedings involving the promoter turn out badly.",
  },
  sources: [
    { title: "Vardaan Biotech Limited - DRHP filing page", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/sep-2026/vardaan-biotech-limited-drhp_104652.html", year: "2026" },
    { title: "Vardaan Biotech Limited - Draft Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/sep-2026/VARDAAN%20BIOTECH%20LIMITED_p.pdf", year: "2026" },
    { title: "Vardaan Biotech Limited - Corrigendum to DRHP", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/nov-2026/vardaan-biotech-limited-corrigendum-to-drhp_106378.html", year: "2026" },
    { title: "Baanganga Gold, Vardaan Biotech secure Sebi's nod to launch IPOs", source: "Daily Pioneer (PTI)", url: "https://dailypioneer.com/business/baanganga-gold-secure-sebis-nod-to-launch-ipos", year: "2026" },
    { title: "Vardaan Biotech IPO details", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/vardaan-biotech-ipo/3268/", year: "2026" },
    { title: "Vardaan Biotech IPO details", source: "Angel One", url: "https://www.angelone.in/ipo/vardaan-biotech", year: "2026" },
    { title: "Vardaan Biotech IPO details", source: "Rupeezy", url: "https://rupeezy.in/ipo/vardaan-biotech-ipo", year: "2026" },
    { title: "Vardaan Biotech IPO details", source: "IPO Guru", url: "https://www.ipoguru.in/ipo/vardaan-biotech-ipo", year: "2026" },
  ],
};
