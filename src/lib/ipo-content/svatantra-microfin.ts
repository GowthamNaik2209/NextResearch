import type { IpoReport } from "./types";

// Svatantra Microfin Ltd. Issue terms, restated consolidated FY24-FY26 + H1 FY27 figures, KPIs, shareholding,
// sellers and risk factors from the abridged prospectus filed with the RHP dated 10 Dec 2026 (SEBI, 11 Dec);
// industry figures (CRISIL) and the Chaitanya amalgamation from the draft abridged prospectus (DRHP, SEBI,
// 17 Aug 2026). Total income (RHP gives revenue from operations only) from Chittorgarh, matching the RHP's
// net total income plus finance costs. Price band, lot, dates and ~₹10,200 Cr valuation from Chittorgarh,
// Groww and IndiaIPO (11 Dec 2026). Checked 13 Dec 2026.
export const svatantraMicrofin: IpoReport = {
  slug: "svatantra-microfin",
  name: "Svatantra Microfin",
  legalName: "Svatantra Microfin Limited",
  icon: "SVT",
  sectorLabel: "Microfinance (NBFC-MFI)",
  sectorSlug: "banks",
  tagline: "India's second-largest NBFC-MFI, promoted by Ananya Birla, which raised ₹1,365 Cr of capital while Advent and Multiples sold ₹750 Cr",
  asOf: "Dec 2026",
  ticker: "SVATANTRA",

  status: {
    stage: "listed",
    label: "Listed 23 Dec",
    detail: "",
  },
  timeline: [
    { date: "Aug 2026", event: "DRHP filed with SEBI for ~₹3,000 Cr: ₹1,500 Cr fresh issue + ₹1,500 Cr offer for sale", done: true },
    { date: "Nov 2026", event: "SEBI observations received (reported 27 Nov)", done: true },
    { date: "10 Dec 2026", event: "RHP filed with the RoC: issue cut to ₹1,365 Cr fresh + ₹750 Cr offer for sale; price band ₹104-110, lot of 136 shares", done: true },
  ],
  live: {
    checked: "13 Dec 2026",
    dates: { anchor: "15 Dec 2026", open: "16 Dec 2026", close: "18 Dec 2026", allotment: "21 Dec 2026", listing: "23 Dec 2026" },
  },

  issue: {
    issuePrice: 110,
    size: "₹2,115 Cr at ₹110 (₹1,365 Cr fresh + ₹750 Cr offer for sale)",
    totalCr: 2115,
    freshCr: 1365,
    ofsCr: 750,
    ofsShares: "6.82 crore shares at the upper band",
    priceBand: "₹104 - 110",
    lotSize: "136 shares (₹14,960 at the upper band)",
    faceValue: "₹10",
    valuation: "~₹10,200 Cr post-issue market cap at the ₹110 upper band (92.73 crore shares, per Chittorgarh)",
    valuationCr: 10200,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (the split for a company that meets SEBI's profit-track-record test); employee quota, with ₹10 off a share per Chittorgarh",
    exchanges: "BSE, NSE",
    leadManagers: ["Axis Capital", "Avendus Capital", "IIFL Capital Services", "Kotak Mahindra Capital", "SBI Capital Markets"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "Big, profitable MFI at ~1.6x book",
    tone: "neutral",
    line: "Svatantra stayed profitable through the FY25-26 microfinance downturn and its bad loans are back near 1%, but 88% of the book is unsecured small loans, the H1 FY27 profit jump leaned on lower provisions (and the RHP flags that much of its profit comes from upfront income on loans it sells to banks), and the private-equity holders sell ₹750 Cr.",
  },
  keyStats: [
    { label: "Issue size", value: "₹2,115 Cr", sub: "₹1,365 Cr fresh + ₹750 Cr offer for sale; price band ₹104-110" },
    { label: "Loans managed (AUM), Sep 2026", value: "₹25,933 Cr", sub: "+43.6% YoY; 88% microfinance, 12% housing" },
    { label: "Profit, FY26", value: "₹649 Cr", sub: "+45.8% YoY; ₹695 Cr in H1 FY27 alone" },
    { label: "Valuation at upper band", value: "~₹10,200 Cr", sub: "~1.5x post-issue book; ~8.6x last 12 months' profit (~16x FY26)" },
  ],
  thesis: [
    {
      title: "The second-largest NBFC-MFI, still gaining share",
      body: "CRISIL ranks Svatantra second among non-bank microfinance lenders by microfinance AUM. Its microfinance book rose from ₹14,438 Cr in FY24 to ₹21,093 Cr in FY26, lifting its share of the industry from 3.26% to 6.37%, and total AUM reached ₹25,933 Cr by Sep 2026.",
    },
    {
      title: "Came through the downturn with profits intact",
      body: "Provisions ran above 3% of average AUM in FY24, FY25 and FY26, and profit in the six months to Sep 2025 fell to ₹159 Cr. But no year was loss-making, and the gross bad-loan ratio (Stage 3) fell from 2.34% in Mar 2025 to 1.12% in Sep 2026.",
    },
    {
      title: "Fresh capital for growth, a part exit for investors",
      body: "The ₹1,365 Cr fresh issue tops up Tier I capital for more lending; the microfinance arm's capital ratio was 22.01% at Sep 2026, against RBI's 15% floor. Advent affiliate Violicina and three Multiples funds sell ₹750 Cr, bought at ₹66.93 a share.",
    },
  ],

  business: {
    narrative: [
      "Svatantra Microfin, set up in 2012 and promoted by Ananya Birla (with her company Antimatter Media), was, according to CRISIL, the first lender to get RBI's NBFC-MFI licence. It gives small loans, mostly to women in rural and semi-urban India, through joint-liability groups where members back each other's loans, and a growing book of individual loans.",
      "Its subsidiary, Svatantra Micro Housing Finance (SMHFCL), gives affordable home loans and loans against property to low- and middle-income families. At Sep 2026 the group had 44.2 lakh active borrowers, 2,410 branches in 486 districts across 23 states and union territories, and 18,137 field officers.",
      "It bought Chaitanya India Fin Credit, a south-India-focused microfinance lender, in FY24 (consolidated from 23 Nov 2023) and merged it, along with the holding company Svatantra Holdings, into itself from 21 Mar 2026. It is the largest NBFC-MFI in Bihar and Uttar Pradesh; no state is more than 23.02% of its microfinance book.",
    ],
    segments: [
      { title: "Microfinance loans", metric: "₹22,855 Cr AUM · 88.1%", body: "Unsecured group and individual loans to women borrowers; the microfinance gross Stage 3 ratio was 0.92% at Sep 2026, down from 2.24% at Mar 2025." },
      { title: "Housing finance (SMHFCL)", metric: "₹3,078 Cr AUM · 11.9%", body: "Secured home loans and loans against property through the subsidiary, which keeps a 28.39% capital ratio; the company plans to grow it to diversify away from microfinance." },
      { title: "Branch and field network", metric: "2,410 branches · 44.2 lakh borrowers", body: "Field officers collect repayments in person at group meetings; disbursements were ₹20,242 Cr in FY26, up 53% on FY25." },
      { title: "Funding", metric: "8.14% cost of borrowings, FY26", body: "Borrowings of ₹19,122 Cr at Sep 2026 from banks and other lenders; the cost of new borrowing fell to 7.75% in H1 FY27, and the RHP calls its cost the lowest among NBFC-MFIs." },
    ],
    mix: {
      title: "Share of AUM by product, Sep 2026",
      source: "RHP (10 Dec 2026), Our Business, product-wise AUM table (p. 266)",
      slices: [
        { label: "Microfinance group (JLG) loans", value: 87.38 },
        { label: "Microfinance individual loans", value: 0.75 },
        { label: "Housing loans", value: 8.28 },
        { label: "Non-housing loans (incl. loan against property)", value: 3.59 },
      ],
    },
  },

  industry: {
    narrative: [
      "CRISIL, in the report commissioned for the offer document, puts India's microfinance loans at ₹3,310 bn in FY26, up from ₹117 bn in FY09 (21.7% a year), and at ₹3,284 bn in Sep 2026. That is down about a quarter from ₹4,427 bn in Mar 2024 (CRIF High Mark), as lenders pulled back in the downturn. CRISIL expects the industry to grow 18-20% a year over FY26-29, with non-bank MFIs faster at 20-22%.",
      "The industry has just come through a bad credit cycle in FY25-FY26, when many borrowers had taken too many loans and lenders' write-offs and provisions rose. CRISIL expects the next leg to be steadier, with tighter limits on how much one borrower can owe and growth led by quality rather than new branches.",
    ],
    chart: {
      title: "India microfinance industry loans outstanding",
      unit: "₹ bn",
      source: "CRISIL report in the Svatantra Microfin DRHP and RHP (FY09, FY26, Sep 2026); CRIF High Mark MicroLend (FY24, FY25)",
      points: [
        { label: "FY09", value: 117 },
        { label: "FY24", value: 4427 },
        { label: "FY25", value: 3812 },
        { label: "FY26", value: 3310 },
        { label: "Sep 2026", value: 3284 },
      ],
    },
    snapshot: [
      { label: "Microfinance industry growth, FY26-29F", value: "18-20% a year (CRISIL)", tone: "pos" },
      { label: "NBFC-MFI growth, FY26-29F", value: "20-22% a year", tone: "pos" },
      { label: "Industry loans, Sep 2026 vs Mar 2026", value: "₹3,284 bn vs ₹3,310 bn (flat)", tone: "neutral" },
      { label: "Svatantra's share of microfinance AUM", value: "6.37% in FY26 (3.26% in FY24)", tone: "pos" },
      { label: "Loan against property growth, FY26-29F", value: "19-21% a year; housing credit 11-13%", tone: "neutral" },
    ],
  },

  financials: {
    source: "RHP restated consolidated statements (abridged prospectus, SEBI, 10 Dec 2026); total income from Chittorgarh, cross-checked with the RHP",
    years: [
      { label: "FY24", revenue: 2465, ebitda: null, pat: 345 },
      { label: "FY25", revenue: 3494, ebitda: null, pat: 445 },
      { label: "FY26", revenue: 4189, ebitda: null, pat: 649 },
      { label: "H1 FY27", revenue: 2808, ebitda: null, pat: 695, partial: true },
    ],
    note: "Revenue is total income and EBITDA is left blank, as it means little for a lender (the RHP's version adds back interest costs). Provisions for bad loans were ₹416 Cr, ₹528 Cr and ₹623 Cr in FY24-FY26 but only ₹215 Cr in H1 FY27, which with 69% higher net interest income lifted half-year profit above all of FY26; FY24 includes Chaitanya from 23 Nov 2023.",
  },

  kpi: {
    title: "Assets under management (AUM)",
    unit: "₹ Cr",
    source: "RHP KPI table (abridged prospectus); microfinance plus housing finance",
    points: [
      { label: "FY24", value: 16472 },
      { label: "FY25", value: 17174 },
      { label: "FY26", value: 23818 },
      { label: "Sep 2026", value: 25933 },
    ],
  },
  ratios: [
    { label: "Gross / net Stage 3 (bad loans), Sep 2026", value: "1.12% / 0.43% (2.34% / 0.67% in Mar 2025)", tone: "pos" },
    { label: "Provisions as % of average AUM", value: "3.04% in FY26 (3.14% in FY25); 0.86% in H1 FY27, not annualised", tone: "neutral" },
    { label: "Capital adequacy (CRAR), microfinance arm, Sep 2026", value: "22.01% (Tier I 20.99%) before the IPO money", tone: "pos" },
    { label: "Return on average AUM / equity, FY26", value: "3.17% / 15.63%", tone: "pos" },
    { label: "Net worth, Sep 2026", value: "₹5,459 Cr (book value ₹67.76 a share)", tone: "neutral" },
    { label: "Borrowings, Sep 2026", value: "₹19,122 Cr (3.5x equity)", tone: "neutral" },
    { label: "Cost of borrowings, FY26", value: "8.14% (9.96% in FY25); new borrowing 7.75% in H1 FY27", tone: "pos" },
    { label: "Net interest income as % of average AUM, FY26", value: "12.18%; cost-to-income 49.7%", tone: "neutral" },
  ],

  useOfProceeds: [
    { label: "Add to Tier I capital for future lending (gross fresh issue, before issue costs)", valueCr: 1365 },
  ],
  proceedsNote:
    "The whole fresh issue goes to strengthening Tier I capital so the company can keep growing its loan book; the net amount after issue expenses is fixed only in the final prospectus. The ₹750 Cr offer for sale goes to the four investor shareholders, not to the company.",
  shareholding: [
    { holder: "Antimatter Media (promoter)", pct: 33.49 },
    { holder: "Violicina (Advent International affiliate)", pct: 28.02 },
    { holder: "Ananya Birla (promoter)", pct: 26.48 },
    { holder: "Multiples Private Equity funds (three)", pct: 11.45 },
    { holder: "Neerja Birla (promoter group)", pct: 0.26 },
    { holder: "ESOPs and others", pct: 0.3 },
  ],
  sellers: [
    { name: "Violicina Ltd (Advent International affiliate)", detail: "Up to ₹532.4 Cr of a 28.02% stake; weighted average cost ₹66.93 a share; has a nominee director." },
    { name: "Multiples Private Equity Fund III", detail: "Up to ₹115 Cr of a 6.05% stake; weighted average cost ₹66.93 a share." },
    { name: "Multiples Private Equity Gift Fund IV", detail: "Up to ₹53 Cr of a 2.79% stake; weighted average cost ₹66.93 a share." },
    { name: "Multiples Private Equity Fund IV", detail: "Up to ₹49.6 Cr of a 2.61% stake; weighted average cost ₹66.93 a share. The Multiples funds share one nominee director." },
  ],

  peers: [
    { name: "CreditAccess Grameen", ticker: "CREDITACC", note: "The largest NBFC-MFI and the closest match in size and business." },
    { name: "Spandana Sphoorty", ticker: "SPANDANA", note: "Listed NBFC-MFI hit hard by the FY25-26 credit cycle; a read on how the market prices weaker books." },
    { name: "Fusion Finance", ticker: "FUSION", note: "NBFC-MFI with a large presence in north and east India, overlapping Svatantra's core states." },
    { name: "Muthoot Microfin", ticker: "MUTHOOTMF", note: "Recently listed NBFC-MFI backed by a large business group, as Svatantra is." },
    { name: "Satin Creditcare", ticker: "SATIN", note: "Mid-sized NBFC-MFI with a strong base in Uttar Pradesh and Bihar." },
    { name: "Bandhan Bank", ticker: "BANDHANBNK", note: "A bank that grew out of microfinance; still a big group lender in Bihar and West Bengal." },
  ],
  valuationNote:
    "At ₹110 the ~₹10,200 Cr post-issue value is about 1.5x book once the fresh money is added, and about 8.6x the last twelve months' profit (₹1,185 Cr, Oct 2025-Sep 2026), the same trailing basis as the peer table's P/E, which puts it within the listed MFIs' range. On FY26 profit alone it is about 16x, so the price assumes the lower provisions of the last six months hold.",

  strengths: [
    { title: "Second-largest and fastest-growing NBFC-MFI", body: "CRISIL ranks it second by microfinance AUM in every year since FY24, and its share of the industry roughly doubled between FY24 and FY26 while AUM kept growing through the downturn." },
    { title: "A spread-out branch network", body: "2,410 branches in 486 districts across 23 states and union territories, with no district above 2.74% and no state above 23.02% of the microfinance book." },
    { title: "Asset quality held up better than most", body: "The microfinance gross Stage 3 ratio was 0.92% at Sep 2026 and peaked at 2.24% in Mar 2025; the company credits group-based underwriting, risk controls and in-person collections." },
    { title: "Cheap, steady funding and strong backers", body: "Cost of borrowings fell to 8.14% in FY26, which the RHP calls the lowest among NBFC-MFIs, backed by a high credit rating and long lender relationships; Advent, Multiples and the Birla promoter add capital and governance." },
  ],
  risks: [
    { risk: "Microfinance is unsecured lending to low-income borrowers: a drought, local unrest or over-borrowing can quickly raise defaults and write-offs, as in FY25-FY26, and 92% of revenue comes from it", mitigant: "The book is spread across 23 states and 486 districts, bad loans are back near 1%, and the housing arm is secured", severity: "high" },
    { risk: "Profit quality: the RHP flags that a significant part of profit is income booked upfront on direct-assignment (loan sale) deals, and H1 FY27 profit (₹695 Cr) beat all of FY26 largely on lower provisions", mitigant: "Net interest income also rose 69% year on year in H1 FY27 as AUM grew 43.6%", severity: "medium" },
    { risk: "Funding and interest rates: borrowings are 3.5x equity and interest income is 95% of revenue, so a rise in borrowing costs or a funding squeeze hits margins", mitigant: "Cost of borrowings fell from 9.96% in FY25 to 8.14% in FY26, and the fresh issue adds ₹1,365 Cr of equity", severity: "medium" },
    { risk: "Cash use: operating cash flow was negative ₹5,393 Cr in FY26 and ₹1,690 Cr in H1 FY27 as loans grew, so growth depends on raising debt", mitigant: "This is normal for a growing lender; financing inflows were ₹7,067 Cr in FY26", severity: "medium" },
    { risk: "Regulation and records: RBI and NHB inspections, previous auditors' remarks under CARO and other legal requirements for FY24-FY26, and the company does not own the trademark to its name and logo", mitigant: "The auditors' opinions are unmodified; the emphasis of matter relates only to restating figures for the amalgamation", severity: "low" },
  ],

  outlook: {
    bull: "Microfinance recovers as CRISIL expects, Svatantra keeps growing AUM 25-30% a year with credit costs near 2%, housing finance scales up, and the stock re-rates toward the sector leader.",
    base: "AUM grows around 20% a year, credit costs settle between H1 FY27 and FY26 levels, return on equity stays in the mid-teens, and the stock tracks listed MFIs after listing.",
    bear: "Another round of over-borrowing or a state-level disruption pushes provisions back above 3% of AUM, assignment income dries up, and the price-to-book multiple falls toward weaker listed MFIs.",
  },
  sources: [
    { title: "Svatantra Microfin Limited - RHP (abridged prospectus)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/svatantra-microfin-limited-rhp_106218.html", year: "2026" },
    { title: "Svatantra Microfin Limited - Red Herring Prospectus (full)", source: "Svatantra Microfin", url: "https://svatantramicrofin.com/uploads/Red_Herring_Prospectus_RHP_15646a2967.pdf", year: "2026" },
    { title: "Svatantra Microfin Limited - DRHP (draft abridged prospectus)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/aug-2026/svatantra-microfin-limited-drhp_103765.html", year: "2026" },
    { title: "Svatantra Microfin IPO details, dates and financials", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/svatantra-microfin-ipo/3220/", year: "2026" },
    { title: "Advent-backed Svatantra Microfin sets ₹104-110 price band for ₹2,115 Cr IPO", source: "IndiaIPO", url: "https://www.indiaipo.in/news/detail/advent-backed-svatantra-microfin-sets-104-110-price-band-for-2115-cr-ipo", year: "2026" },
    { title: "Ananya Birla-led Svatantra Microfin files DRHP with SEBI to raise ₹3,000 Cr", source: "Business Today", url: "https://businesstoday.in/markets/ipo-corner/story/ananya-birla-led-svatantra-microfin-files-drhp-with-sebi-to-raise-rs-3000-crore-via-ipo-549179-2026-08-14", year: "2026" },
    { title: "MicroLend: microfinance portfolio, March 2025", source: "CRIF High Mark", url: "https://www.crifhighmark.com/media/4936/microlend-report-mar-2025.pdf", year: "2025" },
    { title: "Svatantra Microfin gets SEBI observations for ₹3,000 Cr IPO", source: "Kotak Neo", url: "https://www.kotakneo.com/news/ipos/svatantra-microfin-gets-sebi-observations-for-3000-crore-ipo/", year: "2026" },
  ],
};
