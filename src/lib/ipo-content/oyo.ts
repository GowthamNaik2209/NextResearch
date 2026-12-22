import type { IpoReport } from "./types";

// PRISM (formerly Oravel Stays, OYO's parent): confidential pre-filing Dec 2025, SEBI observations
// Jun 2026, UDRHP-I filed 30 Jun 2026; an addendum dated 21 Oct 2026 halved the fresh issue to
// ₹3,350 Cr and dropped the pre-IPO placement. On 7 Dec 2026 it set a ₹12-13 price band: anchor
// bids 10 Dec, issue open 11-15 Dec, allotment 16 Dec; listed 18 Dec at ₹13.50 on NSE and BSE (Kotak Neo, Inc42).
// FY23-FY25 and 9M FY26 figures are from the UDRHP-I (as reported); FY26 is from the company's
// annual report as reported by Inc42 (Aug 2026), not yet from an offer document.
export const oyo: IpoReport = {
  slug: "oyo",
  name: "OYO (PRISM)",
  legalName: "PRISM Limited (formerly Oravel Stays Limited)",
  icon: "OYO",
  sectorLabel: "Travel tech & hospitality platforms",
  tagline: "Asset-light hotel and homes platform, now profitable, raising ₹3,350 Cr to cut debt",
  asOf: "Dec 2026",
  ticker: "PRISMOYO",

  status: {
    stage: "listed",
    label: "Listed 18 Dec",
    detail: "",
  },
  timeline: [
    { date: "2 Jun 2026", event: "SEBI observations received (reported)", done: true },
    { date: "30 Jun 2026", event: "UDRHP-I filed publicly with a ₹6,650 Cr fresh issue", done: true },
    { date: "21 Oct 2026", event: "Addendum: fresh issue halved to ₹3,350 Cr; pre-IPO placement dropped", done: true },
  ],
  live: {
    checked: "7 Dec 2026",
    dates: { anchor: "10 Dec 2026", open: "11 Dec 2026", close: "15 Dec 2026", allotment: "16 Dec 2026", listing: "18 Dec 2026" },
    note: "Employees get ₹1 off a share.",
  },

  issue: {
    size: "₹3,350 Cr (fresh issue; cut from ₹6,650 Cr)",
    totalCr: 3350,
    freshCr: 3350,
    ofsCr: 0,
    issuePrice: 13,
    priceBand: "₹12 - 13",
    lotSize: "1,153 shares (₹14,989 at the upper band)",
    faceValue: "₹1",
    valuation: "~₹22,957 Cr (~US$2.47bn) market cap at the upper band, against US$7-8bn reported in Dec 2025",
    valuationCr: 22957,
    reservation: "QIB at least 75% · NII up to 15% · Retail up to 10% · employee quota at ₹1 off",
    exchanges: "NSE, BSE",
    leadManagers: [
      "Axis Capital",
      "Citigroup Global Markets India",
      "Goldman Sachs (India) Securities",
      "ICICI Securities",
      "SBI Capital Markets",
      "JM Financial",
      "InCred Capital",
      "Intensive Fiscal Services",
    ],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "Turnaround at a reset price",
    tone: "neutral",
    line: "The business is now profitable and far more global, but profit quality (tax credits), US concentration and legal overhangs weigh against a price about a third of earlier hopes.",
  },
  keyStats: [
    { label: "Fresh issue", value: "₹3,350 Cr", sub: "halved in Oct 2026; no OFS, no pre-IPO placement" },
    { label: "Revenue, FY26", value: "₹9,358 Cr", sub: "+50% YoY (annual report, via Inc42)" },
    { label: "Gross booking value, FY26", value: "₹30,683 Cr", sub: "+88.5%, G6 full year" },
    { label: "Market cap at ₹13", value: "₹22,957 Cr", sub: "~2.5x FY26 revenue; ~23x FY26 PAT" },
  ],
  thesis: [
    {
      title: "From cash-burning aggregator to profitable platform",
      body: "After a ₹1,287 Cr loss in FY23, PRISM has reported profits for three years running, reaching ₹994 Cr in FY26. Part of that is a ~₹595-678 Cr deferred-tax credit, so operating profit is the cleaner signal.",
    },
    {
      title: "Now mostly a US and Europe business run from India",
      body: "The Dec 2024 purchase of G6 Hospitality (Motel 6, Studio 6) made the US 52% of 9M FY26 bookings; over 80% of revenue comes from outside India while ~76% of staff sit in India.",
    },
    {
      title: "IPO money goes mainly to debt",
      body: "₹2,512.5 Cr of the ₹3,350 Cr (75%) is earmarked to repay borrowings at Oravel Stays Singapore, about half the ₹4,987.5 Cr planned before the Oct 2026 cut. Lower interest (FY25 finance cost ~₹959 Cr) is the most direct route to higher reported profit.",
    },
  ],

  business: {
    narrative: [
      "PRISM does not own hotels. It signs up independent hotel and home owners ('patrons'), gives them OYO's software, brands and demand, and earns commissions, franchise fees and subscriptions. Brands include OYO, Townhouse, Sunday, Palette, Motel 6, Studio 6, Belvilla and DanCenter.",
      "Bookings are increasingly direct: ~67-68% of demand comes through its own apps and sites, supported by the OYO Wizard (19 million members) and My6 (7.4 million) loyalty programmes, which keeps online-travel-agency commissions down.",
      "SoftBank's Vision Fund is the largest shareholder (~40%) and founder Ritesh Agarwal controls ~27% directly and through RA Hospitality. No existing shareholder is selling in the IPO.",
    ],
    segments: [
      { title: "Hotels (ex-G6)", metric: "GBV ₹10,939 Cr, FY26 (+36.5%)", body: "22,769 hotel storefronts across India, Southeast Asia, the UK and the Middle East, including 1,573 company-serviced premium hotels in India (Dec 2025)." },
      { title: "G6 Hospitality (US)", metric: "GBV ₹14,107 Cr, FY26", body: "Motel 6 and Studio 6, bought in Dec 2024; a franchise-led economy lodging chain that now drives the largest share of bookings." },
      { title: "Homes (Europe & Australia)", metric: "GBV ₹5,447 Cr, FY26 (+19.4%)", body: "1.38 lakh managed vacation and short-stay homes under Belvilla, DanCenter, Checkmyguest and MadeComfy." },
      { title: "Listings", metric: "1.45 lakh listings (Dec 2025)", body: "A subscription model in Europe where property owners pay a fixed fee to be listed; small in bookings but adds to storefront count." },
    ],
    mix: {
      title: "Revenue from operations by stream, 9M FY26",
      source: "UDRHP-I risk factor 2 (nine months to 31 Dec 2025, revenue ₹6,941 Cr); other operating revenue derived as the balance",
      slices: [
        { label: "Accommodation sold on its own account", value: 54.91 },
        { label: "Booking commissions and franchise royalties", value: 31.91 },
        { label: "Other operating revenue", value: 13.18 },
      ],
    },
  },

  industry: {
    narrative: [
      "The 1Lattice report in the UDRHP-I sizes India's hospitality market at ₹4.1L Cr (US$47.8bn) in CY25, growing 12.4% a year to ₹7.4L Cr by CY30. India is under-served: ~590,000 room nights per million people versus ~3.77 million in the US.",
      "PRISM ranks first in India by hotel storefronts, but most of its bookings are now in the mature US economy-lodging and European vacation-rental markets, where growth comes from taking share rather than market expansion.",
    ],
    chart: {
      title: "India hospitality market",
      unit: "₹ lakh Cr",
      source: "1Lattice report in the PRISM UDRHP-I (CY22 ₹2.9 trillion, CY25 ₹4.1 trillion, CY30P ₹7.4 trillion)",
      points: [
        { label: "CY22", value: 2.9 },
        { label: "CY25", value: 4.1 },
        { label: "CY30P", value: 7.4, projected: true },
      ],
    },
    snapshot: [
      { label: "India hospitality growth, CY25-30 (1Lattice)", value: "12.4% CAGR", tone: "pos" },
      { label: "Room nights per million people, CY25", value: "India ~0.59 mn vs US ~3.77 mn", tone: "pos" },
      { label: "PRISM rank in India by hotel storefronts", value: "No. 1 (1Lattice)", tone: "pos" },
      { label: "Gross profit / GBV, 9M FY26", value: "PRISM 18.4% vs MakeMyTrip 7.4%", tone: "pos" },
      { label: "US share of PRISM GBV, 9M FY26", value: "52.4%", tone: "neutral" },
    ],
  },

  financials: {
    source: "UDRHP-I restated consolidated (FY23-FY25, as reported by IPOCentral/Upstox); FY26 from annual report via Inc42 (Aug 2026)",
    years: [
      { label: "FY23", revenue: 5463.95, ebitda: -324.41, pat: -1286.52 },
      { label: "FY24", revenue: 5388.79, ebitda: 1279.98, pat: 229.58 },
      { label: "FY25", revenue: 6252.83, ebitda: 953.43, pat: 244.82 },
      { label: "FY26", revenue: 9358, ebitda: 2594, pat: 994.2 },
    ],
    note: "FY26 is not yet from an offer document and its EBITDA may be on a different basis (another report puts FY25 at ₹1,083.5 Cr against the UDRHP's ₹953 Cr). FY26 PAT includes a deferred-tax credit reported as ₹595 Cr (Inc42) or ₹678 Cr (other reports); FY25 also had a ~₹734 Cr tax credit.",
  },

  kpi: {
    title: "Global gross booking value",
    unit: "₹ Cr",
    source: "UDRHP-I (FY23-FY25, as reported by IPOCentral); FY26 annual report via Inc42",
    points: [
      { label: "FY23", value: 10175.68 },
      { label: "FY24", value: 10587.24 },
      { label: "FY25", value: 16278.78 },
      { label: "FY26", value: 30683 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "~27.7% of revenue", tone: "pos" },
    { label: "PAT margin, FY26", value: "~10.6% (incl. tax credit)", tone: "neutral" },
    { label: "Gross profit / GBV", value: "19.2% FY25; 18.4% 9M FY26", tone: "pos" },
    { label: "Net leverage (UDRHP-I)", value: "2.6x", tone: "neg" },
    { label: "Moody's rating", value: "B2, stable", tone: "neg" },
    { label: "Direct demand share", value: "~67.6% of bookings", tone: "pos" },
    { label: "Repeat customers", value: "61.8% of room nights", tone: "pos" },
  ],

  useOfProceeds: [
    { label: "Repay or prepay borrowings of Oravel Stays Singapore", valueCr: 2512.5 },
    { label: "General corporate purposes (balance)", valueCr: 837.5 },
  ],
  proceedsNote:
    "The issue is entirely fresh, so all money goes to the company. The 21 Oct 2026 addendum cut it from ₹6,650 Cr to ₹3,350 Cr, cut debt repayment from ₹4,987.5 Cr to ₹2,512.5 Cr (still 75% of the issue) and dropped the planned pre-IPO placement of up to ₹1,330 Cr. General corporate purposes are shown as the balance; the UDRHP-I mentions R&D, possible acquisitions and working capital.",
  shareholding: [
    { holder: "SoftBank (SVF India Holdings)", pct: 40.04 },
    { holder: "Ritesh Agarwal (direct + RA Hospitality)", pct: 26.71 },
    { holder: "Oravel Employee Welfare Trust", pct: 5.38 },
    { holder: "Other named investors (Patient Capital, Lightspeed, Airbnb, Peak XV, Khazanah entity and others)", pct: 15.25 },
    { holder: "Other shareholders", pct: 12.62 },
  ],
  sellers: [],

  peers: [
    { name: "Indian Hotels (Taj)", ticker: "INDHOTEL", note: "Largest listed hotel company; owns and manages, upscale focus" },
    { name: "Lemon Tree Hotels", ticker: "LEMONTREE", note: "Midscale and economy chain; growing management contracts" },
    { name: "Chalet Hotels", ticker: "CHALET", note: "Owner of branded upscale hotels plus commercial real estate" },
    { name: "EIH (Oberoi)", ticker: "EIHOTEL", note: "Luxury owner-operator" },
    { name: "Yatra Online", ticker: "YATRA", note: "Online travel agency; closest listed platform peer in India" },
  ],
  valuationNote:
    "At the ₹13 upper band PRISM is valued at ~₹22,957 Cr: about 2.5x FY26 revenue of ₹9,358 Cr and ~23x FY26 reported PAT of ₹994 Cr. Excluding the ₹595-678 Cr deferred-tax credit, the multiple of profit (P/E) is ~58-73x. Compare these multiples with the listed hotel owners in the peer table below; they own their hotels, so they are only a partial comparison.",

  strengths: [
    { title: "Global scale with an asset-light model", body: "About 2.94 lakh storefronts in 35+ countries without owning real estate, so growth needs little capital beyond technology and sales." },
    { title: "Higher take than travel agents", body: "Acting as operator, franchisor and software provider, PRISM keeps ~18-19% of GBV as gross profit, versus ~7% for MakeMyTrip (1Lattice)." },
    { title: "Cheap direct demand", body: "Loyalty programmes and own apps bring ~68% of demand directly, and ~62% of room nights come from repeat guests." },
    { title: "India cost base, Western prices", body: "About 76% of employees are in India while most revenue is earned in the US and Europe, which supports operating leverage." },
  ],
  risks: [
    { risk: "Profit quality: FY25 and FY26 PAT were lifted by large deferred-tax credits, and interest costs remain heavy.", mitigant: "IPO proceeds repay ~₹2,513 Cr of debt (halved with the Oct 2026 issue cut); EBITDA more than doubled in FY26.", severity: "high" },
    { risk: "US concentration through G6, including human-trafficking lawsuits against motel operators.", mitigant: "G6 is franchise-led; homes and India hotels diversify bookings.", severity: "medium" },
    { risk: "Zostel dispute could force PRISM to transfer up to ~7% of its shares.", mitigant: "Matter is still in courts; disclosed as a contingent risk.", severity: "medium" },
    { risk: "Possible CCI antitrust penalty in India and a tax dispute involving SoftBank.", mitigant: "Disclosed in the offer document; outcomes not yet determined.", severity: "medium" },
    { risk: "Past governance and patron disputes, and a third listing attempt after 2021 and 2023.", mitigant: "Board with independent directors (including ex-SEBI chairman Ajay Tyagi) and three profitable years.", severity: "low" },
  ],

  outlook: {
    bull: "Debt repayment and G6 margin gains push FY27 operating profit well above FY26, premium India hotels keep growing 30%+, and the market re-rates PRISM well above its ~₹22,957 Cr issue value as a global hospitality platform.",
    base: "The shares hold near the ~₹22,957 Cr issue value, GBV growth slows to ~20% as G6 laps its first full year, and reported profit rises mainly from lower interest, though the smaller issue retires less debt.",
    bear: "US travel softens, litigation or the Zostel matter dents equity, and without tax credits earnings look thin even at ~₹23,000 Cr, so the shares trade below the ₹13 issue price.",
  },

  sources: [
    { title: "Oravel Stays Limited (PRISM) - UDRHP-I", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/jun-2026/oravel-stays-limited-udrhp-i_102455.html", year: "2026" },
    { title: "OYO IPO: all you need to know from the UDRHP", source: "IPOCentral (summary of PRISM UDRHP-I)", url: "https://ipocentral.in/oyo-ipo-all-you-need-to-know-from-udrhp/", year: "2026" },
    { title: "OYO parent Prism files updated DRHP, seeks Rs 6,650 crore via fresh issue", source: "Upstox News", url: "https://upstox.com/news/market-news/ipo/oyo-parent-prism-files-updated-drhp-for-ipo-seeks-6-650-crore-via-fresh-issue/article-196091/", year: "2026" },
    { title: "OYO parent PRISM receives SEBI approval for IPO", source: "Entrackr", url: "https://entrackr.com/news/oyo-parent-prism-receives-sebi-approval-for-ipo-11900579", year: "2026" },
    { title: "OYO parent PRISM's FY26 profit rises 4x to Rs 994 Cr", source: "Inc42", url: "https://inc42.com/buzz/oyo-parent-prisms-fy26-profit-skyrockets-4x-yoy-to-%e2%82%b9994-cr/", year: "2026" },
    { title: "PRISM (OYO) IPO: Oct 2026 addendum, issue size, share count and valuation", source: "Priveq (reading the 21 Oct 2026 addendum)", url: "https://priveq.in/blog/prism-oyo-ipo-drhp-decode-issue-share-count-and-valuation", year: "2026" },
    { title: "OYO parent PRISM sets IPO price band at ₹12-13 for ₹3,350 Cr offer opening 11 December", source: "Kotak Neo", url: "https://www.kotakneo.com/news/ipos/oyo-parent-prism-sets-ipo-price-band-rs-3350-crore-offer-opens-11-december/", year: "2026" },
    { title: "OYO parent PRISM sets ₹12-13 IPO price band, eyes ₹23,000 Cr valuation", source: "Inc42", url: "https://inc42.com/buzz/oyo-parent-prism-sets-%E2%82%B912-13-ipo-price-band-eyes-%E2%82%B923000-cr-valuation/", year: "2026" },
  ],
};
