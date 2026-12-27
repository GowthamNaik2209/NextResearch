import type { IpoReport } from "./types";

// Carlsberg India Ltd. Business, financial, shareholding, risk and litigation figures are from the
// abridged prospectus of the RHP dated 12 Dec 2026 (on SEBI's site 14 Dec; restated consolidated) and
// the CRISIL Intelligence industry report the company commissioned for the issue (on its own site).
// The full RHP file was too large to open, so nothing here goes beyond those two documents. Price
// band, lot, rupee issue size, anchor book, subscription and listing prices are from Chittorgarh,
// cross-checked with Groww (24 Dec 2026). Filing history from Business Today (2 Oct 2026). Status as
// of 28 Dec 2026: listed on 24 Dec; authored as "upcoming" so the dates roll the chip to "Listed"
// until the ticker is in the company table.
export const carlsbergIndia: IpoReport = {
  slug: "carlsberg-india",
  name: "Carlsberg India",
  legalName: "Carlsberg India Limited",
  icon: "CAR",
  sectorLabel: "Beer",
  sectorSlug: "consumerbrands",
  tagline: "The Indian arm of the Danish brewer behind Tuborg and Carlsberg, whose parent sold 15% for ₹3,672.8 Cr at a ~₹24,485 Cr valuation",
  asOf: "Dec 2026",
  ticker: "CARLINDIA",

  status: {
    stage: "listed",
    label: "Listed 24 Dec",
    detail: "",
  },
  timeline: [
    { date: "Jul 2026", event: "Draft papers filed with SEBI through the confidential route", done: true },
    { date: "Oct 2026", event: "SEBI clears the confidential filing (reported 2 Oct); updated draft (UDRHP-I) made public later in the month", done: true },
    { date: "12 Dec 2026", event: "RHP filed: offer for sale of 8.64 crore shares by South Asian Breweries; price band later set at ₹404-425, lot of 35 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "16 Dec 2026", open: "17 Dec 2026", close: "21 Dec 2026", allotment: "22 Dec 2026", listing: "24 Dec 2026" },
    anchor: { amountCr: 1101.84 },
    subscription: { asOf: "21 Dec", final: true, overall: 64.75, qib: 178.0, nii: 46.57, retail: 7.84 },
    listing: { nse: 509, bse: 510 },
  },

  issue: {
    size: "₹3,672.80 Cr at the ₹425 issue price (8,64,18,887 shares), all offer for sale",
    totalCr: 3672.8,
    freshCr: 0,
    ofsCr: 3672.8,
    ofsShares: "8,64,18,887 shares",
    priceBand: "₹404 - 425",
    issuePrice: 425,
    lotSize: "35 shares (₹14,875 at the issue price)",
    faceValue: "₹1",
    valuation: "~₹24,485 Cr market cap at the ₹425 issue price (57,61,25,910 shares; no new shares issued)",
    valuationCr: 24485,
    reservation: "QIB 50% · NII 15% · Retail 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Kotak Mahindra Capital", "Citigroup Global Markets India", "J.P. Morgan India"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "Profitable, debt-free, and all the money went to the parent",
    tone: "neutral",
    line: "Carlsberg India grew net revenue 14.6% a year over FY24-26 with a 20.9% EBITDA margin and no borrowings, but one beer, Tuborg Strong, is about 73% of sales, seven states are 91%, state governments control prices, and the company received nothing from the issue.",
  },
  keyStats: [
    { label: "Issue size", value: "₹3,672.80 Cr", sub: "All offer for sale by the parent's holding company; no fresh issue" },
    { label: "Valuation at issue price", value: "~₹24,485 Cr", sub: "~45.8x FY26 earnings and ~6.3x FY26 net revenue" },
    { label: "Net revenue, FY26", value: "₹3,892 Cr", sub: "+13.2% YoY; PAT ₹534.5 Cr, up 22%" },
    { label: "Beer sold, FY26", value: "6,375 kHL", sub: "71.2 million cases, +8.4% YoY; H1 FY27 up 21.1%" },
  ],
  thesis: [
    {
      title: "A large brewer growing faster than the market",
      body: "Carlsberg India sells Tuborg, Carlsberg and 1664 Blanc through about 80,000 of India's roughly 1,00,000 licensed outlets. The CRISIL report in the RHP says its net revenue grew 14.63% a year over FY24-26 against 9.53% for beer overall, and that it held 21.91% of volume in 16 key states and union territories in FY26.",
    },
    {
      title: "High margins, no debt",
      body: "EBITDA margin on net revenue rose from 16.9% in FY24 to 20.9% in FY26, and PAT from ₹321 Cr to ₹534.5 Cr. CRISIL calls it the most profitable of the large beer companies with public data in FY26. Borrowings were nil at Sep 2026 and return on net worth was 24.9% in FY26.",
    },
    {
      title: "A pure sale by the parent",
      body: "South Asian Breweries Pte. Ltd, the Singapore holding company of Carlsberg A/S, sold 15% and keeps 85%. Its average cost was ₹34.81 a share against the ₹425 issue price. The company got no money, so its capacity plans have to be funded from its own cash flows.",
    },
  ],

  business: {
    narrative: [
      "Carlsberg India is the Indian arm of the Carlsberg Group of Denmark. The group entered India in May 2006 and, per reports, began selling beer here in 2007. Beer is more than 99% of revenue; a small royalty comes from sub-licensing the Carlsberg and Tuborg brands in two markets it does not serve directly.",
      "At Sep 2026 it ran seven owned breweries (in Maharashtra, Telangana, Karnataka, Rajasthan, West Bengal, Haryana and Himachal Pradesh, per CRISIL) with an installed capacity of 5,318 kHL a year in FY26, plus nine co-manufacturers in seven states and union territories. It sells directly in 17 states and four union territories.",
      "Alcohol is regulated state by state. In several states Carlsberg sells to a state-owned corporation that distributes to shops; elsewhere wholesale or retail is private. Its own sales teams directly serviced over 45,000 outlets in FY26. The two largest customers, which the RHP does not name, were 36.2% of FY26 gross sales.",
    ],
    segments: [
      { title: "Tuborg Strong", metric: "72.6% of FY26 gross sales", body: "A strong beer in the Mainstream price tier, the largest tier by volume in India. Its share has eased from 76.5% in FY24 to 69.7% in H1 FY27 as other brands grew faster." },
      { title: "Premium and Super-Premium beers", metric: "24.7% of FY26 net revenue from beer", body: "Brands such as Carlsberg Elephant, Carlsberg Smooth, Tuborg Classic, Tuborg Ice Draft and 1664 Blanc. Their share rose from 21.3% in FY24 to 27.6% in H1 FY27." },
      { title: "Mainstream tier position", metric: "19-20% all-India share, FY26 (CRISIL estimate)", body: "CRISIL places it in the top three in at least eight states and one union territory, including Telangana, Uttar Pradesh, Maharashtra, Karnataka and Rajasthan." },
      { title: "Breweries and co-manufacturers", metric: "5,318 kHL owned capacity, FY26", body: "Seven owned breweries in states that made up about 49% of India's beer volume in FY26, with nine co-manufacturers adding supply; expanding brewing capacity is a stated strategy." },
      { title: "Reach", metric: "~80,000 licensed outlets", body: "Direct presence in 21 states and union territories and royalty-based sales in two more; no beer was sold in one of the 21 in H1 FY27 because inter-state movement was not approved." },
    ],
    mix: {
      title: "Share of FY26 gross sales by brand",
      source: "RHP (12 Dec 2026) abridged prospectus, risk factor on Tuborg Strong; the balance is all other beers",
      slices: [
        { label: "Tuborg Strong", value: 72.6 },
        { label: "All other beers (Carlsberg, other Tuborg beers, 1664 Blanc)", value: 27.4 },
      ],
    },
  },

  industry: {
    narrative: [
      "The CRISIL report commissioned for the IPO values India's beer market at about ₹82,500 Cr in FY26, up from ₹53,200 Cr in FY20, and expects 9.5-10.5% yearly value growth to FY30. Beer was 33-35% of alcohol volume in FY26 and is expected to be the fastest-growing category, at 6-7% a year by volume.",
      "Premium and Super-Premium beer volumes grew 22.5-24.5% a year over FY22-26 and reached 22-23% of volume for Premium alone. The other large brewers are United Breweries (Heineken group) and the unlisted Anheuser-Busch InBev India; states set excise, pricing and distribution rules separately, and change them often.",
    ],
    chart: {
      title: "India's beer market by sales value",
      unit: "₹ thousand Cr",
      source: "CRISIL Intelligence report (Dec 2026) commissioned by Carlsberg India; FY21 and FY22 left out because the chart text does not label them clearly",
      points: [
        { label: "FY20", value: 53.2 },
        { label: "FY23", value: 62.0 },
        { label: "FY24", value: 68.8 },
        { label: "FY25", value: 77.0 },
        { label: "FY26", value: 82.5 },
      ],
    },
    snapshot: [
      { label: "Beer market value, FY26 (CRISIL)", value: "~₹82,500 Cr", tone: "neutral" },
      { label: "Expected value growth, FY26-30 (CRISIL)", value: "9.5-10.5% a year", tone: "pos" },
      { label: "Beer volume, FY26 (CRISIL)", value: "~3,601 million litres; 6-7% a year to FY30", tone: "pos" },
      { label: "Premium and Super-Premium volume growth, FY22-26", value: "22.5-24.5% a year", tone: "pos" },
      { label: "Carlsberg India share in 16 key states and UTs, FY26", value: "21.91% of volume", tone: "neutral" },
      { label: "Regulation", value: "Each state sets excise, prices and distribution", tone: "neg" },
    ],
  },

  financials: {
    source: "RHP restated consolidated figures (abridged prospectus, 12 Dec 2026). Revenue is Net Revenue, that is revenue from operations less excise duty and fees, the measure the RHP uses for margins",
    years: [
      { label: "FY24", revenue: 2961.9, ebitda: 501.9, pat: 321.0 },
      { label: "FY25", revenue: 3438.3, ebitda: 682.5, pat: 437.9 },
      { label: "FY26", revenue: 3892.0, ebitda: 813.2, pat: 534.5 },
      { label: "H1 FY27", revenue: 2521.8, ebitda: 457.7, pat: 306.4, partial: true },
    ],
    note: "Revenue from operations including excise duty was ₹7,942 Cr, ₹8,906 Cr and ₹8,709 Cr in FY24-26 (₹5,496 Cr in H1 FY27); it fell 2% in FY26 while net revenue rose 13%. H1 FY27 net revenue grew 24.9% and volume 21.1%, but EBITDA margin was 18.1% against 22.1% a year earlier. Net worth fell in FY26 as ₹670 Cr went out through financing activities.",
  },

  kpi: {
    title: "Beer sold per year",
    unit: "kHL (lakh litres)",
    source: "RHP key performance indicators (abridged prospectus, 12 Dec 2026)",
    points: [
      { label: "FY24", value: 5216 },
      { label: "FY25", value: 5881 },
      { label: "FY26", value: 6375 },
      { label: "H1 FY27", value: 4027 },
    ],
  },
  ratios: [
    { label: "EBITDA margin on net revenue, FY26", value: "20.9% (19.9% in FY25; 18.1% in H1 FY27)", tone: "pos" },
    { label: "PAT margin on net revenue, FY26", value: "13.7% (12.2% in H1 FY27)", tone: "pos" },
    { label: "Gross profit margin, FY26", value: "50.0% (47.6% in H1 FY27)", tone: "neutral" },
    { label: "Return on net worth, FY26", value: "24.9% (12.5% in H1 FY27, not annualised)", tone: "pos" },
    { label: "Net worth, Sep 2026", value: "₹2,458.7 Cr (₹42.68 a share)", tone: "neutral" },
    { label: "Borrowings, Sep 2026", value: "Nil (₹0.96 Cr at Mar 2026)", tone: "pos" },
    { label: "Realisation per hectolitre", value: "₹6,011 in FY26, ₹6,191 in H1 FY27 (₹5,558 in FY24)", tone: "pos" },
    { label: "EPS, FY26 (basic)", value: "₹9.28 (~45.8x at the issue price)", tone: "neutral" },
  ],

  useOfProceeds: [],
  proceedsNote:
    "There was no fresh issue. The whole ₹3,672.80 Cr, less offer expenses and taxes, went to the selling shareholder, South Asian Breweries Pte. Ltd; Carlsberg India received nothing. The promoter's holding fell from 100% to 85%.",
  shareholding: [
    { holder: "South Asian Breweries Pte. Ltd (promoter; part of the Carlsberg Group)", pct: 100 },
    { holder: "Six Carlsberg group nominees (10 shares in all, held for the promoter)", pct: 0 },
  ],
  sellers: [
    { name: "South Asian Breweries Pte. Ltd (promoter)", detail: "8,64,18,887 shares, ₹3,672.80 Cr at the issue price; average cost ₹34.81 a share. It keeps 85% after the issue." },
  ],

  peers: [
    { name: "United Breweries", ticker: "UBL", note: "The closest comparison: India's largest brewer (Kingfisher), also controlled by a global beer group, Heineken; in the RHP's peer set." },
    { name: "United Spirits", ticker: "UNITDSPR", note: "In the RHP's peer set as a multinational-owned alcohol company (Diageo), but it sells spirits, not beer." },
    { name: "Radico Khaitan", ticker: "RADICO", note: "In the RHP's peer set; an Indian spirits maker with faster revenue growth over FY24-26 than Carlsberg India, per CRISIL." },
    { name: "Allied Blenders & Distillers", ticker: "ABDL", note: "In the RHP's peer set; a spirits maker of similar net revenue to Carlsberg India, with lower margins." },
  ],
  valuationNote:
    "At the ₹425 issue price Carlsberg India was valued at ~45.8x FY26 earnings (~40x on annualised H1 FY27 profit), ~6.3x FY26 net revenue and ~10x book value. The peer table shows where the listed alcohol companies stand today. Anheuser-Busch InBev India and Inbrew Beverages, the other brewers CRISIL profiles, are unlisted and not in the table.",

  strengths: [
    { title: "International brands across price tiers", body: "Tuborg, Carlsberg and 1664 Blanc cover the Mainstream, Premium and Super-Premium price tiers." },
    { title: "Focus on chosen state clusters", body: "It concentrates on states where it can lead: a 25.4% Mainstream share and 23.65% Premium and Super-Premium share in the nine large states where it is present (CRISIL, FY26)." },
    { title: "Breweries near demand", body: "Seven owned breweries sit in states with about half of India's beer volume, backed by nine co-manufacturers in seven states and union territories." },
    { title: "Growth with rising profitability", body: "Net revenue grew 14.6% a year over FY24-26 while EBITDA margin rose four points, with the Carlsberg Group's brands, research and management behind it." },
  ],
  risks: [
    { risk: "One beer dominates: Tuborg Strong was 72.6% of FY26 gross sales (69.7% in H1 FY27)", mitigant: "Its share has fallen each year as Premium and Super-Premium beers rose from 21.3% to 27.6% of beer revenue", severity: "high" },
    { risk: "State regulation and concentration: seven states were 91.3% of FY26 gross sales, states set prices and excise, and beer could not be sold in one state in H1 FY27 for want of an inter-state approval", mitigant: "Presence in 21 states and union territories, and local breweries in seven of them", severity: "high" },
    { risk: "Dependence on the parent: the brands are licensed from the Carlsberg Group, which keeps 85% and on which the company relies for expansion", mitigant: "The group has operated in India for about two decades and remains the controlling owner", severity: "medium" },
    { risk: "Legal and tax matters: 3 criminal, 40 tax and 13 regulatory proceedings against the company involve ₹308 Cr, and the Registrar of Companies flagged alleged non-compliances in May 2026", mitigant: "Compounding and adjudication applications are filed; one penalty of ₹0.21 million was paid in Nov 2026", severity: "medium" },
    { risk: "Seasonal demand and input costs: beer sells most in summer, and the top 10 suppliers were 68.6% of FY26 purchases", mitigant: "Gross margin held near 50% in FY25 and FY26", severity: "low" },
  ],

  outlook: {
    bull: "Beer keeps growing near 10% a year, Premium beers keep gaining share, and Carlsberg India holds margins above 20% while adding capacity from its own cash, so earnings grow into the multiple.",
    base: "Volumes grow with the market, Tuborg Strong stays the bulk of sales, and margins move between 18% and 21% with state excise changes, so returns follow earnings growth rather than a higher multiple.",
    bear: "One or two large states raise excise or change distribution rules, strong-beer demand shifts down a tier, H1 FY27's lower margin persists, and a ~46x multiple compresses.",
  },
  sources: [
    { title: "Carlsberg India Limited - Red Herring Prospectus filing (12 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/carlsberg-india-limited-rhp_106262.html", year: "2026" },
    { title: "Carlsberg India Limited - Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/Carlsberg%20India%20Limited%20-%20AP_p.pdf", year: "2026" },
    { title: "Assessment of global and Indian alcohol beverage market (industry report for the offer)", source: "CRISIL Intelligence, via Carlsberg India", url: "https://carlsbergindia.com/media/jtsfy445/1112_final_assessment-of-global-and-indian-alcohol-beverage-market.pdf", year: "2026" },
    { title: "Carlsberg India IPO details: price band, anchor book, subscription and listing", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/carlsberg-india-ipo/3190/", year: "2026" },
    { title: "Carlsberg India shares list at 20% premium on BSE", source: "Groww", url: "https://groww.in/blog/carlsberg-india-shares-list-at-20-premium-on-bse", year: "2026" },
    { title: "Carlsberg India IPO: SEBI approves confidential filing", source: "Business Today", url: "https://www.businesstoday.in/markets/ipo-corner/story/carlsberg-india-ipo-sebi-approves-confidential-filing-beer-maker-moves-closer-to-listing-559213-2026-10-02", year: "2026" },
  ],
};
