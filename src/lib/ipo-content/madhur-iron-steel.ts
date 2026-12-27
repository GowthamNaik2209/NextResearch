import type { IpoReport } from "./types";

// Madhur Iron & Steel (India) Ltd. Figures from the draft abridged prospectus on SEBI's site (the
// official summary of the DRHP dated 14 Sep 2026; restated) unless a field names another source.
// The filing history, brand and staff count are from Chittorgarh. One industry figure (2024 steel
// use per person) is from the CareEdge report in the earlier Jan 2026 DRHP as summarised by IPO Guru.
// The DRHP says no listed company has a comparable business model, so the peers below are listed
// steel and tower makers shown for scale only. SEBI observation date (2 Dec 2026) from Chittorgarh
// and IPO Guru. The full DRHP was not opened. Status as of 28 Dec 2026.
export const madhurIronSteel: IpoReport = {
  slug: "madhur-iron-steel",
  name: "Madhur Iron & Steel",
  legalName: "Madhur Iron & Steel (India) Limited",
  icon: "MIS",
  sectorLabel: "Structural steel (re-rolled angles and sections)",
  sectorSlug: "metals",
  tagline: "A Bhilai re-roller of steel angles for power and railway projects, raising money for a second rolling mill",
  asOf: "Dec 2026",

  status: {
    stage: "approved",
    label: "SEBI approved",
    detail:
      "The company first filed in Jan 2026, withdrew in Mar 2026 and refiled a DRHP dated 14 Sep 2026. SEBI's observations are reported for 2 Dec 2026 (Chittorgarh, IPO Guru). It now has to file a red herring prospectus with a price band and dates; none had been announced by 28 Dec 2026. The approval is reported to be valid for 12 months.",
  },
  timeline: [
    { date: "23 Jan 2026", event: "First DRHP filed", done: true },
    { date: "9 Mar 2026", event: "First DRHP withdrawn", done: true },
    { date: "14 Sep 2026", event: "New DRHP dated: fresh issue of up to 1.1 crore shares, no offer for sale", done: true },
    { date: "2 Dec 2026", event: "SEBI observations (reported)", done: true },
    { date: "Dec 2027", event: "Approval reported to lapse if the issue has not opened", done: false },
  ],

  issue: {
    size: "Fresh issue of up to 1.1 crore shares (about 27% of the enlarged company); rupee size not yet set",
    totalCr: null,
    freshCr: null,
    ofsCr: 0,
    priceBand: null,
    lotSize: null,
    faceValue: "₹10",
    valuation: null,
    valuationCr: null,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Share India Capital Services"],
    registrar: "Bigshare Services",
  },

  stance: {
    label: "Small, growing, cash-hungry",
    tone: "neutral",
    line: "Revenue rose from ₹239 Cr to ₹444 Cr in two years with steady 5% net margins, but the business has used more cash than it made in each of those years, a third of sales is trading, and three-quarters of revenue comes from one state.",
  },
  keyStats: [
    { label: "Revenue from operations, FY26", value: "₹444.0 Cr", sub: "+31% YoY; 34% of it from traded steel" },
    { label: "Profit after tax, FY26", value: "₹23.9 Cr", sub: "5.4% margin; EBITDA ₹52.1 Cr (11.7%)" },
    { label: "Cash from operations, FY26", value: "-₹31.5 Cr", sub: "negative in FY24 and FY25 as well" },
    { label: "Fresh issue", value: "1.1 crore shares", sub: "₹81.95 Cr planned for a new rolling mill" },
  ],
  thesis: [
    {
      title: "A niche in angles for towers and rail",
      body: "Madhur buys steel billets and blooms and re-rolls them into angles, channels, flats and other sections at Bhilai, Chhattisgarh. Buyers use them in transmission towers, railway electrification and power projects, and it is an approved vendor to public sector companies. Angles it makes gave 59.9% of FY26 revenue.",
    },
    {
      title: "Growth has been funded by debt",
      body: "Revenue grew 36% a year over two years, but cash from operations was negative every year because money is tied up in stock and customer dues. Borrowings rose from ₹72.5 Cr to ₹194.9 Cr, almost all short term, against net worth of ₹117.9 Cr.",
    },
    {
      title: "All the money goes into the company",
      body: "There is no offer for sale. Plans are ₹81.95 Cr for a new rolling mill at Berla in Bemetara district, ₹34 Cr for working capital and ₹10 Cr to repay a loan. Promoter Jayant Agrawal and his family hold 78.32% and sell nothing; that falls to about 57% after the issue.",
    },
  ],

  business: {
    narrative: [
      "Madhur Iron & Steel was incorporated in 2012 and works from Bhilai, close to steel plants that supply its raw material. It makes structural steel to order for other businesses, not for retail, and sells under the SARAL brand (Chittorgarh). It had 178 employees.",
      "Unit I is a rolling mill with capacity of 57,600 tonnes a year that ran at 85.18% in FY26, plus a small fabrication line that was almost idle (2.33%). Unit II, with 18,000 tonnes of capacity for engineered products, fabrication and galvanising, started in Sep 2026. The issue would fund a third site, a rolling mill at Berla.",
      "About a third of revenue (34.19% in FY26, up from 12.45% in FY24) is steel it buys and resells. Chhattisgarh gave 75.39% of FY26 revenue and Odisha 15.21%. The largest customer gave 21.90% and the top ten 62.04%; the top ten suppliers gave 79.55% of purchases.",
    ],
    segments: [
      {
        title: "Re-rolled structural steel",
        metric: "₹279.2 Cr, FY26 (63% of revenue)",
        body: "Angles, channels, flats, rods and other sections rolled from billets and blooms at Unit I. Angles alone were 59.9% of revenue.",
      },
      {
        title: "Traded steel",
        metric: "₹151.8 Cr, FY26 (34%)",
        body: "Steel bought and resold to the same kinds of customers, including ₹95.3 Cr of angles. It adds sales with little of the margin of own manufacturing.",
      },
      {
        title: "Engineered products",
        metric: "₹13.1 Cr, FY26 (3%)",
        body: "Fabricated and galvanised transmission tower parts. New for the company: the DRHP flags its limited experience here, and Unit II for this work began only in Sep 2026.",
      },
    ],
    mix: {
      title: "Revenue from operations by product, FY26",
      source: "Draft abridged prospectus (DRHP dated 14 Sep 2026), product-wise revenue",
      slices: [
        { label: "Re-rolled structural steel (own make)", value: 62.9 },
        { label: "Traded steel", value: 34.2 },
        { label: "Engineered tower parts", value: 2.9 },
      ],
    },
  },

  industry: {
    narrative: [
      "The CareEdge report in the DRHP says India used 109.2 kg of finished steel per person in 2025, about half the world average of 209 kg. The National Steel Policy of 2017 aims for 160 kg per person and 300 million tonnes of steelmaking capacity by 2030.",
      "Structural steel demand follows building of power lines, railways and factories. CareEdge notes that each unit of steel output adds 1.4 times as much output elsewhere in the economy. The DRHP lists nearness to raw material and markets, and approvals from large buyers, as what sets Madhur apart.",
    ],
    chart: {
      title: "India finished steel use per person",
      unit: "kg",
      source: "CareEdge report in Madhur's DRHPs (2024 from the withdrawn Jan 2026 draft, as reported by IPO Guru only; 2025 from the Sep 2026 draft); 2030 is the National Steel Policy target",
      points: [
        { label: "2024", value: 102.6 },
        { label: "2025", value: 109.2 },
        { label: "2030 target", value: 160, projected: true },
      ],
    },
    snapshot: [
      { label: "Steel use per person, India, 2025", value: "109.2 kg" },
      { label: "World average", value: "209 kg", tone: "neutral" },
      { label: "National Steel Policy target, 2030", value: "160 kg per person", tone: "pos" },
      { label: "Steelmaking capacity target, 2030", value: "300 million tonnes", tone: "pos" },
      { label: "Steel's output multiplier (CareEdge)", value: "1.4x; jobs multiplier 6.8x" },
    ],
  },

  financials: {
    source: "Restated financial information, draft abridged prospectus (DRHP dated 14 Sep 2026)",
    years: [
      { label: "FY24", revenue: 239.3, ebitda: 24.9, pat: 12.6 },
      { label: "FY25", revenue: 339.6, ebitda: 37.7, pat: 18.1 },
      { label: "FY26", revenue: 444.0, ebitda: 52.1, pat: 23.9 },
    ],
    note: "Margins were steady (EBITDA 10.4% to 11.7%, net profit about 5.3%) while trading rose from 12% to 34% of revenue. Cash from operations was -₹33.8 Cr, -₹59.1 Cr and -₹31.5 Cr in the three years. The auditor noted that the accounting software's audit trail was not available until 18 May 2024.",
  },

  kpi: {
    title: "Rolling mill capacity use",
    unit: "%",
    source: "Draft abridged prospectus, capacity and utilisation (Unit I rolling mill; capacity rose from 44,100 to 57,600 tonnes after FY24)",
    points: [
      { label: "FY24", value: 79.94 },
      { label: "FY25", value: 66.09 },
      { label: "FY26", value: 85.18 },
    ],
  },
  ratios: [
    { label: "EBITDA margin", value: "11.7% FY26 · 11.1% FY25 · 10.4% FY24" },
    { label: "Return on equity", value: "22.5% FY26 · 26.5% FY25 · 40.4% FY24" },
    { label: "Return on capital employed", value: "16.2% FY26 · 17.5% FY25 · 21.1% FY24" },
    { label: "Debt to equity, Mar 2026", value: "1.66x (1.25x a year earlier)", tone: "neg" },
    { label: "Borrowings, Mar 2026", value: "₹194.9 Cr, of which ₹186.3 Cr short term", tone: "neg" },
    { label: "Net worth, Mar 2026", value: "₹117.9 Cr" },
    { label: "Earnings per share, FY26", value: "₹8.02 (face value ₹10)" },
    { label: "Top 10 customers' share of revenue, FY26", value: "62.04%", tone: "neg" },
  ],

  useOfProceeds: [
    { label: "New rolling mill at Berla, Bemetara district, Chhattisgarh", valueCr: 81.95 },
    { label: "Working capital", valueCr: 34 },
    { label: "Repay or prepay a borrowing", valueCr: 10 },
  ],
  proceedsNote:
    "The rest of the fresh issue, after issue costs, is for general corporate purposes, capped at 25% of the money raised. The rupee size is not set, so these three uses are what the DRHP commits to. A pre-IPO placement of up to 22 lakh shares may be done first and would reduce the issue.",
  shareholding: [
    { holder: "Jayant Agrawal (promoter, managing director)", pct: 73.89 },
    { holder: "Promoter group (Agrawal family)", pct: 4.43 },
    { holder: "Other shareholders", pct: 21.68 },
  ],
  sellers: [],

  peers: [
    { name: "Jindal Steel", ticker: "JINDALSTEL", note: "Not a peer (the DRHP names none). Integrated steelmaker with a large structural steel mill at Raigarh, Chhattisgarh; shown for scale" },
    { name: "Godawari Power & Ispat", ticker: "GPIL", note: "Not a peer (the DRHP names none). Raipur-based maker of billets and rolled products, the kind of mill that supplies re-rollers; shown for scale" },
    { name: "APL Apollo Tubes", ticker: "APLAPOLLO", note: "Not a peer (the DRHP names none). Largest structural steel tube maker; a different product for the same building demand" },
    { name: "Skipper", ticker: "SKIPPER", note: "Not a peer (the DRHP names none). Transmission tower maker that also rolls its own angles; the kind of buyer Madhur serves" },
  ],
  valuationNote:
    "No price band is out, so there is no valuation to compare yet. The DRHP states that no listed company in India or abroad has a comparable business model, so it gives no peer comparison; the companies in the table are much larger listed steel and tower makers shown only for scale. Once a band is set, compare the price with FY26 profit of ₹23.9 Cr (₹8.02 a share) and book value of ₹39.58 a share.",

  strengths: [
    {
      title: "Know-how in structural sections",
      body: "Over a decade of rolling angles, channels and flats to buyers' specifications, with approvals from public sector companies in power and railways.",
    },
    {
      title: "Located beside its raw material",
      body: "Bhilai sits in India's steel belt, close to billet and bloom suppliers and to customers in Chhattisgarh and Odisha, which keeps freight low.",
    },
    {
      title: "Mill running close to full",
      body: "The rolling mill ran at 85.18% in FY26 after capacity was raised to 57,600 tonnes, which is the case for adding the Berla mill.",
    },
    {
      title: "Steady margins while growing",
      body: "Revenue rose from ₹239 Cr to ₹444 Cr in two years with EBITDA margin between 10.4% and 11.7% and profit nearly doubling to ₹23.9 Cr.",
    },
  ],
  risks: [
    {
      risk: "Cash from operations was negative in all three years and borrowings rose to 1.66 times net worth, almost all short term.",
      mitigant: "The issue puts ₹34 Cr into working capital and repays ₹10 Cr of debt; debt service cover was 2.08 times in FY26.",
      severity: "high",
    },
    {
      risk: "Concentration: Chhattisgarh is 75.39% of revenue, the largest customer 21.90%, the top ten customers 62.04% and the top ten suppliers 79.55%.",
      mitigant: "Buyers include public sector companies with long project pipelines, and Odisha has grown to 15.21% of sales.",
      severity: "high",
    },
    {
      risk: "Billet and bloom prices move quickly and orders are at agreed prices, so a cost spike can squeeze a 5% net margin.",
      mitigant: "Margins held within a narrow range across three years of changing steel prices.",
      severity: "medium",
    },
    {
      risk: "Expansion risk: the Berla mill is a new site, the fabrication line ran at 2.33% in FY26, and the company has limited experience in engineered products.",
      mitigant: "The main rolling mill is running near capacity, so new rolling capacity addresses a real constraint.",
      severity: "medium",
    },
    {
      risk: "Governance and track record: the first DRHP was withdrawn in Mar 2026, the audit trail was missing until May 2024, and a Registrar of Companies adjudication application is pending.",
      mitigant: "The matters are disclosed in the DRHP, and pending litigation against the company is small (under ₹5 lakh).",
      severity: "low",
    },
  ],

  outlook: {
    bull: "Power transmission and railway orders stay strong, the Berla mill is built on time and fills up, the share of own-made steel rises, and cash flow turns positive as the issue funds working capital.",
    base: "A red herring prospectus follows in 2027 with updated numbers; revenue keeps growing with margins near 11% while working capital still absorbs most of the cash.",
    bear: "A large customer cuts orders or steel prices swing, working capital stretches further, and the new mill adds debt and fixed costs before it adds sales.",
  },
  sources: [
    { title: "Madhur Iron & Steel (India) Limited - DRHP (draft abridged prospectus, 14 Sep 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/sep-2026/madhur-iron-and-steel-india-limited-drhp_104575.html", year: "2026" },
    { title: "Madhur Iron & Steel IPO details", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/madhur-iron-steel-ipo/2855/", year: "2026" },
    { title: "Madhur Iron & Steel IPO news", source: "Chittorgarh", url: "https://www.chittorgarh.com/news-detail/ipo-news/upcoming-ipo/madhur-iron-steel-ipo/2876/", year: "2026" },
    { title: "Madhur Iron & Steel (India) IPO: DRHP summary", source: "IPO Guru", url: "https://www.ipoguru.in/ipo/madhur-iron-steel-india-ipo", year: "2026" },
    { title: "Madhur Iron & Steel IPO", source: "Chanakya Ni Pothi", url: "https://chanakyanipothi.com/madhur-iron-steel-ipo/", year: "2026" },
  ],
};
