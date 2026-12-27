import type { IpoReport } from "./types";

// Anjali LabTech Ltd (formerly Anjali Diamonds Pvt Ltd). Figures from the RHP dated 14 Dec 2026 and
// its abridged prospectus (both on SEBI's site; restated consolidated), and the Wazir Advisors
// industry report commissioned for the issue (on the company's site), unless a field names another
// source. Price band, lot, issue price, share counts, post-issue market cap, anchor book, allotment
// and listing dates from Chittorgarh; final subscription from Chittorgarh, matching Dhan. Listing-day
// prices were not available when this was written. Status as of 28 Dec 2026.
export const anjaliLabtech: IpoReport = {
  slug: "anjali-labtech",
  name: "Anjali LabTech",
  legalName: "Anjali LabTech Limited",
  icon: "ALT",
  sectorLabel: "Lab-grown diamonds & diamond-growing machines",
  tagline: "A Surat company that builds the machines that grow lab-grown diamonds, grows and polishes stones itself and makes jewellery, raising ₹1,100 Cr at a ~₹9,010 Cr valuation",
  asOf: "Dec 2026",

  status: {
    stage: "upcoming",
    label: "Closed · lists 28 Dec",
    detail: "",
  },
  timeline: [
    { date: "29 Sep 2025", event: "Pre-filed DRHP submitted to SEBI through the confidential route", done: true },
    { date: "17 Feb 2026", event: "SEBI observation letter", done: true },
    { date: "14 Dec 2026", event: "RHP filed: fresh issue up to ₹925 Cr + OFS up to ₹175 Cr; price band later set at ₹512-539, lot of 27 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "17 Dec 2026", open: "18 Dec 2026", close: "22 Dec 2026", allotment: "23 Dec 2026", listing: "28 Dec 2026" },
    anchor: { amountCr: 330 },
    subscription: { asOf: "22 Dec", final: true, overall: 108.72, qib: 238.53, nii: 127.41, retail: 26.53 },
  },

  issue: {
    size: "₹1,100 Cr at the ₹539 issue price (2,04,08,161 shares)",
    totalCr: 1100,
    freshCr: 925,
    ofsCr: 175,
    ofsShares: "32,46,751 shares",
    priceBand: "₹512 - 539",
    issuePrice: 539,
    lotSize: "27 shares (₹14,553 at the upper band)",
    faceValue: "₹5",
    valuation: "~₹9,010 Cr post-issue market cap at the ₹539 issue price (16,71,61,410 shares)",
    valuationCr: 9010,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["IIFL Capital Services", "Axis Capital"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "High returns in a young, falling-price industry",
    tone: "neutral",
    line: "Anjali earns ~43% EBITDA margins selling diamond-growing machines and lab-grown stones, and India now makes about half the world's rough lab-grown diamonds. But the company is five years old, one customer buys almost all its machines, and world trade value in these stones has fallen since 2022.",
  },
  keyStats: [
    { label: "Issue size", value: "₹1,100 Cr", sub: "₹925 Cr fresh + ₹175 Cr offer for sale by three promoter group members" },
    { label: "Valuation at issue price", value: "~₹9,010 Cr", sub: "~45x FY26 PAT and ~14.6x FY26 revenue, post-issue" },
    { label: "Revenue, FY26", value: "₹615.5 Cr", sub: "+30% YoY; PAT ₹200.9 Cr, RoE 48%" },
    { label: "Machines sold, FY26", value: "1,446", sub: "About 36% of the world's diamond-growing machines by volume (Wazir)" },
  ],
  thesis: [
    {
      title: "It sells the machines and uses them too",
      body: "Anjali designs and builds MPCVD machines, the reactors that grow rough lab-grown diamonds. By Mar 2026 it had made 5,635: 4,875 sold to other growers and 760 kept to grow its own stones. The Wazir report puts that at about 36% of machines worldwide and 41% in India, and calls Anjali the first Indian company present across the whole chain.",
    },
    {
      title: "Four linked revenue lines",
      body: "In FY26 polished stones gave 39.8% of revenue, machines 31.8%, diamond-studded jewellery 18.0% and colour-enhancement services 5.5%. Exports were 34.1% of revenue, sold to 23 countries. EBITDA margin was 42.9% and return on equity 48%.",
    },
    {
      title: "Most of the new money grows more stones",
      body: "₹515 Cr of the ₹925 Cr fresh issue pays for 1,800 more machines for Anjali's own use, more than double the 760 it ran in Mar 2026. ₹74 Cr builds a head office and ₹75 Cr repays loans. Three promoter group members sell ₹175 Cr of shares that cost them nothing.",
    },
  ],

  business: {
    narrative: [
      "Anjali LabTech was incorporated in May 2021 as Anjali Diamonds by the Radadiya family of Surat, who earlier worked in weaving, automation and solar businesses. It took its present name in 2025. All ten of its plants are in Surat on leased premises, some rented from related parties, and it had 2,101 employees in Jun 2026.",
      "A lab-grown diamond is a real diamond grown from carbon gas inside a reactor instead of being mined. Anjali builds those reactors, sells them installed at customers' sites, and also runs its own to grow rough stones. It cuts and polishes the stones with robots, sells them loose, and sets some in gold, silver and platinum jewellery for business and retail buyers. It has two subsidiaries, Anjali Diamond Inc. and Geer Jewellery.",
      "It served 2,253 customers in FY26, 807 of them abroad. Sales are concentrated all the same: the largest customer was 31.9% of FY26 revenue and 38.8% in Q1 FY27, close to the whole of machine sales in those periods, and the top ten were 59.4%.",
    ],
    segments: [
      { title: "MPCVD machines", metric: "31.8% of FY26 revenue; 1,446 sold", body: "Reactors that grow rough diamonds, supplied and installed at buyers' plants. 96% of machines sold went to Indian buyers (Wazir). The share rose to 39% of revenue in Q1 FY27, when 720 were sold." },
      { title: "Polished lab-grown diamonds", metric: "39.8% of FY26 revenue; 3.61 lakh carats", body: "Stones grown in-house and polished with robotics. Carats sold doubled in FY26 while revenue stayed flat at ₹244.9 Cr, which shows how far prices fell." },
      { title: "Lab-grown diamond jewellery", metric: "18.0% of FY26 revenue", body: "Studded jewellery made for other businesses and for retail, started in FY24. 1,02,406 grams were sold in FY26." },
      { title: "Colour enhancement services", metric: "5.5% of FY26 revenue", body: "Treating other companies' stones to improve colour, started in FY24; revenue more than doubled in FY26 to ₹34.1 Cr." },
      { title: "Machine parts and scrap", metric: "4.8% of FY26 revenue", body: "Machine parts made on its own CNC machines and scrap sales, reported separately from FY26." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations by segment",
      source: "RHP (14 Dec 2026), segment-wise revenue table",
      slices: [
        { label: "Polished lab-grown diamonds", value: 39.79 },
        { label: "MPCVD machines", value: 31.84 },
        { label: "Lab-grown diamond jewellery", value: 18.03 },
        { label: "Colour enhancement services", value: 5.54 },
        { label: "Machine parts and scrap", value: 4.8 },
      ],
    },
  },

  industry: {
    narrative: [
      "The Wazir report commissioned for the IPO estimates that India made 17-19 million carats of rough lab-grown diamonds in FY26, up from 1-2 million in FY20, taking its share of world output from about 25% to 45-50%. It expects 40-41 million carats by FY30. India had about 13,700 working MPCVD machines in FY26, 87% of the world's 15,700, and the report projects 33,000-34,000 by FY30.",
      "More supply has meant lower prices. World trade in lab-grown diamonds rose from US$0.5 billion in 2018 to US$5.6 billion in 2022, then fell to US$3.3 billion in 2024 even as volumes grew. The United States took about 64% of India's lab-grown diamond jewellery exports in FY26, and the US trade office has proposed extra tariffs of up to 25% on Indian goods, with hearings due from 25 Jan 2027.",
    ],
    chart: {
      title: "India's lab-grown diamond exports by volume",
      unit: "million carats",
      source: "DGCIS data in the Wazir Advisors report for the Anjali LabTech RHP (rough and polished)",
      points: [
        { label: "FY24", value: 11.3 },
        { label: "FY25", value: 15.7 },
        { label: "FY26", value: 19.9 },
      ],
    },
    snapshot: [
      { label: "India's share of world rough lab-grown output, FY26 (Wazir)", value: "~45-50% (about 25% in FY20)", tone: "pos" },
      { label: "India's rough lab-grown output (Wazir)", value: "17-19 mn carats in FY26; 40-41 mn by FY30", tone: "pos" },
      { label: "Working MPCVD machines in India, FY26", value: "~13,700 of ~15,700 worldwide", tone: "pos" },
      { label: "World lab-grown diamond trade (UN Comtrade)", value: "US$5.6 bn in 2022; US$3.3 bn in 2024", tone: "neg" },
      { label: "Top five Indian machine makers' share", value: "~80%; Anjali ~41%", tone: "neutral" },
      { label: "US share of India's lab-grown jewellery exports, FY26", value: "~64%", tone: "neutral" },
    ],
  },

  financials: {
    source: "RHP restated consolidated statements (14 Dec 2026), as summarised in the abridged prospectus",
    years: [
      { label: "FY24", revenue: 223.19, ebitda: 109.87, pat: 90.06 },
      { label: "FY25", revenue: 472.5, ebitda: 184.64, pat: 146.79 },
      { label: "FY26", revenue: 615.51, ebitda: 264.22, pat: 200.92 },
      { label: "Q1 FY27", revenue: 239.06, ebitda: 101.79, pat: 77.58, partial: true },
    ],
    note: "The company was incorporated in FY22, so the record is short. Growth slowed from 112% in FY25 to 30% in FY26 as stone prices fell; jewellery, colour services and parts are all lines added since FY24. Borrowings rose from ₹18.9 Cr in Mar 2024 to ₹146.1 Cr in Jun 2026 to fund in-house machines and a 20 MW solar plant.",
  },

  kpi: {
    title: "MPCVD machines sold to outside buyers",
    unit: "machines",
    source: "RHP key performance indicators; FY23 from the Wazir Advisors report",
    points: [
      { label: "FY23", value: 1208 },
      { label: "FY24", value: 994 },
      { label: "FY25", value: 1152 },
      { label: "FY26", value: 1446 },
      { label: "Q1 FY27", value: 720 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "42.9% (39.1% in FY25; 42.6% in Q1 FY27)", tone: "pos" },
    { label: "PAT margin, FY26", value: "32.2% (31.6% in Q1 FY27)", tone: "pos" },
    { label: "Return on equity, FY26", value: "48.0% (59.8% in FY25; 70.5% in FY24)", tone: "pos" },
    { label: "Net worth, Jun 2026", value: "₹596.5 Cr", tone: "neutral" },
    { label: "Total borrowings, Jun 2026", value: "₹146.1 Cr (debt / equity 0.25x)", tone: "pos" },
    { label: "Net working capital days", value: "62 in FY26 (44 in FY25)", tone: "neutral" },
    { label: "Exports, FY26", value: "34.1% of revenue (48.1% in FY25)", tone: "neutral" },
    { label: "EPS, FY26", value: "₹13.40 (~40x at the issue price, pre-issue shares)", tone: "neutral" },
  ],

  useOfProceeds: [
    { label: "Build and install 1,800 MPCVD machines for in-house diamond growing", valueCr: 514.97 },
    { label: "Repay or prepay certain borrowings", valueCr: 75 },
    { label: "Build Anjali Corporate House at Kosmada, Surat", valueCr: 74.27 },
  ],
  proceedsNote:
    "Of the ₹925 Cr fresh issue, ₹664.2 Cr has named uses; the balance, after the company's share of issue costs, is for general corporate purposes (capped at 25% of gross proceeds). The ₹175 Cr offer for sale goes to three promoter group members. The Radadiya family held 99.53% before the issue per the RHP.",
  shareholding: [
    { holder: "Rajnikant M Radadiya (promoter, chairman)", pct: 27.5 },
    { holder: "Sandipkumar Madhubhai Radadiya (promoter, MD)", pct: 15.95 },
    { holder: "Three selling promoter group members", pct: 24.97 },
    { holder: "Six other promoter group members", pct: 31.11 },
    { holder: "Three public shareholders", pct: 0.47 },
  ],
  sellers: [
    { name: "Shilpaben Rajanibhai Radadiya (promoter group)", detail: "13,91,465 shares, ₹75 Cr; average cost nil." },
    { name: "Madhubhai Samajubhai Raddiya (promoter group)", detail: "13,91,465 shares, ₹75 Cr; average cost nil." },
    { name: "Nehalben Sandipkumar Radadiya (promoter group)", detail: "4,63,821 shares, ₹25 Cr; average cost nil." },
  ],

  peers: [
    { name: "International Gemmological Institute (India)", ticker: "IGIL", note: "Not a maker: it grades and certifies diamonds, and the Wazir report names it as a leading certifier of lab-grown stones, so its volumes follow the same industry." },
    { name: "Titan Company", ticker: "TITAN", note: "Not a maker of lab-grown stones: India's largest listed jeweller, shown as a reference point for how the market values jewellery sales." },
    { name: "Kalyan Jewellers India", ticker: "KALYANKJIL", note: "Not a maker of lab-grown stones: a large listed jewellery retailer, shown for the jewellery end of the chain." },
  ],
  valuationNote:
    "At the ₹539 issue price Anjali is valued at about 45x FY26 profit after the issue and about 14.6x FY26 revenue. The RHP says it has no exact listed peer in India or abroad, so the table shows nearby businesses rather than like-for-like rivals. Goldiam International, a listed lab-grown jewellery exporter the Wazir report names, is not a covered company.",

  strengths: [
    { title: "Present across the whole chain", body: "The Wazir report calls it the first and leading Indian company to cover machines, rough growing, polishing and jewellery under one roof." },
    { title: "Largest machine maker in India", body: "About 41% of India's diamond-growing machines and 36% of the world's by volume at Mar 2026, per the report." },
    { title: "Several revenue lines and many customers", body: "2,253 customers in FY26 across machines, stones, jewellery and services, with sales to 23 countries." },
    { title: "In-house engineering and promoter-led", body: "It designs its own machines, polishes with robots and makes its own machine parts; the two promoters each have about two decades in technology and manufacturing businesses." },
  ],
  risks: [
    { risk: "Customer concentration: the largest customer was 31.9% of FY26 revenue and 38.8% in Q1 FY27, about equal to all machine sales; the top ten were 59.4%", mitigant: "Stones, jewellery and services together are about two-thirds of revenue and go to many buyers", severity: "high" },
    { risk: "Falling prices: world trade value in lab-grown diamonds fell from US$5.6 bn in 2022 to US$3.3 bn in 2024 as supply grew, and Anjali is adding 1,800 more growing machines", mitigant: "It earned ~43% EBITDA margins through the price fall, and makes its own machines", severity: "high" },
    { risk: "Short history: incorporated in FY22, with jewellery, colour services and parts added only since FY24", mitigant: "Profitable in every year shown, with PAT rising from ₹90.1 Cr to ₹200.9 Cr", severity: "medium" },
    { risk: "Trade: exports were 34.1% of FY26 revenue, the US buys most of India's lab-grown jewellery, and extra US tariffs of up to 25% on Indian goods are proposed", mitigant: "65.9% of FY26 revenue came from India; China and the UAE are the largest buyers of Indian stones by volume", severity: "medium" },
    { risk: "Governance and dependence: all ten plants are in Surat on leased premises, some from related parties; a tax search touched a firm where a promoter was a partner, with ₹9.5 Cr of matters against promoters; some past credit ratings were withdrawn or marked as not cooperating", mitigant: "Matters against the company itself total ₹0.02 Cr; three independent directors sit on the board", severity: "medium" },
  ],

  outlook: {
    bull: "Stone prices settle, the 1,800 new machines lift in-house output at low cost, jewellery and overseas sales widen the customer base, and returns stay well above the cost of the new capacity.",
    base: "Volumes keep growing but prices keep slipping, so revenue grows more slowly than carats; machine sales stay lumpy and tied to one buyer, and margins ease from the low 40s.",
    bear: "Machine orders dry up as growers stop adding capacity, stone prices fall further just as Anjali's own output doubles, US tariffs hit jewellery demand, and a ~45x multiple compresses.",
  },
  sources: [
    { title: "Anjali LabTech Limited - Red Herring Prospectus (14 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/anjali-labtech-limited-rhp_106285.html", year: "2026" },
    { title: "Anjali LabTech Limited - Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/Anjali%20LabTech%20Limited-p_p.PDF", year: "2026" },
    { title: "Industry report on lab-grown diamonds (Wazir Advisors) and consent", source: "Anjali LabTech", url: "https://anjalilabtech.com/wp-content/uploads/2026/12/Industry-Report-and-Consent-1.pdf", year: "2026" },
    { title: "Anjali Labtech IPO dates, price band, issue size, anchor book and subscription", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/anjali-labtech-ipo/2786/", year: "2026" },
    { title: "Anjali LabTech investor page: offer documents", source: "Anjali LabTech", url: "https://anjalilabtech.com/investor/", year: "2026" },
  ],
};
