import type { IpoReport } from "./types";

// Sagar Defence Engineering Ltd. Figures from the RHP dated 16 Dec 2026 and its abridged prospectus
// (both on SEBI's site; restated consolidated, with the CAREEdge industry report it commissioned)
// unless a field names another source. Price band, lot, rupee issue sizes, post-issue market cap,
// anchor book, allotment and listing dates from Chittorgarh, cross-checked with PL Capital and Samco.
// Final subscription is left out: reports disagree (1.84x and 1.74x). Status as of 28 Dec 2026.
export const sagarDefenceEngineering: IpoReport = {
  slug: "sagar-defence-engineering",
  name: "Sagar Defence Engineering",
  legalName: "Sagar Defence Engineering Limited",
  icon: "SDE",
  sectorLabel: "Unmanned defence systems",
  sectorSlug: "naval",
  tagline: "A Pune maker of unmanned boats, underwater vehicles, drones and robots for the armed forces, raising ₹3,409 Cr (about two-thirds a sale by existing holders) at a ~₹21,630 Cr valuation",
  asOf: "Dec 2026",

  status: {
    stage: "upcoming",
    label: "Closed · lists 30 Dec",
    detail: "",
  },
  timeline: [
    { date: "4 Aug 2026", event: "Pre-filed DRHP submitted to SEBI through the confidential route", done: true },
    { date: "4 Nov 2026", event: "SEBI final observation letter", done: true },
    { date: "16 Dec 2026", event: "RHP filed after a ₹300 Cr pre-IPO placement at ₹97.27 a share: fresh issue up to ₹1,200 Cr + OFS up to ₹2,209.5 Cr; price band later set at ₹93-98, lot of 153 shares", done: true },
  ],
  live: {
    checked: "28 Dec 2026",
    dates: { anchor: "21 Dec 2026", open: "22 Dec 2026", close: "24 Dec 2026", allotment: "28 Dec 2026", listing: "30 Dec 2026" },
    anchor: { amountCr: 1508.27, investors: 70 },
    note: "Eligible employees get ₹9 off a share.",
  },

  issue: {
    size: "₹3,409.29 Cr at the ₹98 upper band (about 34.79 crore shares)",
    totalCr: 3409.29,
    freshCr: 1199.79,
    ofsCr: 2209.5,
    ofsShares: "22,54,59,183 shares",
    priceBand: "₹93 - 98",
    lotSize: "153 shares (₹14,994 at the upper band)",
    faceValue: "₹2",
    valuation: "~₹21,630 Cr post-issue market cap at the ₹98 upper band (2,20,71,80,236 shares)",
    valuationCr: 21630,
    reservation: "QIB at least 75% · NII up to 15% · Retail up to 10% (Regulation 6(2) issue), plus 2,29,591 shares for employees",
    exchanges: "BSE, NSE",
    leadManagers: ["JM Financial", "IIFL Capital Services", "Kotak Mahindra Capital", "UBS Securities India"],
    registrar: "MUFG Intime India",
  },

  stance: {
    label: "Fast growth, one customer, ~200x earnings",
    tone: "neutral",
    line: "Revenue rose from ₹39.5 Cr to ₹254.6 Cr in two years at EBITDA margins near 48%, but the Government of India is 97% of FY26 sales, cash from operations is negative, and the upper band is about 200x FY26 diluted earnings per share (about 246x on the shares after the issue).",
  },
  keyStats: [
    { label: "Issue size", value: "₹3,409.29 Cr", sub: "₹1,199.79 Cr fresh + ₹2,209.5 Cr offer for sale by promoters and investors" },
    { label: "Valuation at upper band", value: "~₹21,630 Cr", sub: "~200x FY26 diluted EPS (~246x on post-issue shares) and ~85x FY26 revenue post-issue" },
    { label: "Revenue, FY26", value: "₹254.6 Cr", sub: "+145% YoY; PAT ₹87.9 Cr. H1 FY27 revenue ₹222.2 Cr" },
    { label: "Order book, Sep 2026", value: "₹890 Cr", sub: "Down from ₹1,107.8 Cr in Mar 2026; firm orders only" },
  ],
  thesis: [
    {
      title: "India's only maker across all four unmanned domains",
      body: "Sagar designs and builds unmanned surface vessels, underwater vehicles, drones and ground robots on one in-house autonomy software stack, GENISYS. The CAREEdge report in the RHP calls it the only Indian company working across sea surface, underwater, air and land, and the first to deliver an autonomous surface vessel (2023).",
    },
    {
      title: "Almost all revenue comes from one buyer",
      body: "Departments of the Government of India gave 96.8% of FY26 revenue and 85.5% in H1 FY27; the top five customers were 99.99% in H1 FY27. Orders are won through competitive tenders, and the ₹890 Cr order book fell from ₹1,107.8 Cr in six months as deliveries ran ahead of new orders.",
    },
    {
      title: "Two-thirds of the money goes to sellers",
      body: "₹2,209.5 Cr goes to seven promoters, promoter group members and early investors; promoters' shares cost them about ₹0.01 each. The ₹1,200 Cr fresh issue mainly funds a ₹724.8 Cr coastal campus in Nellore that has not started construction and is planned for production around Dec 2028.",
    },
  ],

  business: {
    narrative: [
      "Sagar Defence Engineering was incorporated in 2015 and is run by its founder, former merchant navy officer Nikunj Parashar. It began with unmanned boats and now sells complete unmanned systems: surface vessels, underwater vehicles, tethered and ship-launched drones, ordnance-handling and legged robots, and payloads such as electro-optical pods. The RHP lists nearly all of them as in production; a mine-countermeasure vessel is still under development.",
      "It works from two leased plants at Chakan, Pune with about 2.18 lakh sq ft of built-up area, and had 442 permanent employees in Sep 2026, 382 of them in engineering, R&D and manufacturing. Design, electronics, software, assembly and testing are done in-house. It held 13 granted patents in Sep 2026, including two in Europe.",
      "Customers are departments and agencies of the Government of India, government-controlled bodies and research organisations, plus a few commercial buyers. Product sales were 99.1% of FY26 revenue; repair and support services were under 1%. Exports began in FY26 and were ₹1.8 Cr in H1 FY27.",
    ],
    segments: [
      { title: "Unmanned surface vessels", metric: "First delivered in 2023", body: "Patrol, payload-carrying, survey and catamaran vessels for defence, plus waste-collecting and hydrographic survey boats for commercial users. The CAREEdge report notes an Indian Navy order for 12 autonomous armed fast-interceptor craft under iDEX-SPRINT." },
      { title: "Underwater vehicles", metric: "Vamana family, 3 defence variants", body: "Unmanned underwater vehicles for surveillance, locating threats and delivering payloads, and a commercial vehicle for survey and inspection." },
      { title: "Drones", metric: "Ship-launched drone since 2021", body: "Tethered heavy-lift drones, a ship-launched spotter, portable vertical take-off drones and the Varuna heavy-lift drone, which the report calls India's first passenger-carrying drone (2022)." },
      { title: "Robots, electronics and payloads", metric: "All listed as in production", body: "An ordnance-handling robot, four-legged and two-legged robots, electro-optical and infrared pods, radar reflectors and a quantum communication payload for drones." },
      { title: "Repair and lifecycle support", metric: "2.3% of H1 FY27 revenue", body: "Maintenance, repair and refits of delivered systems. In May 2026 Sagar bought Sagar Ship Repairs, which then acquired a repair business for ₹7.5 Cr." },
    ],
    mix: {
      title: "Share of FY26 revenue from operations by customer",
      source: "RHP (16 Dec 2026), customer concentration table",
      slices: [
        { label: "Government of India departments", value: 96.83 },
        { label: "Next four customers", value: 3.06 },
        { label: "All other customers", value: 0.11 },
      ],
    },
  },

  industry: {
    narrative: [
      "The CAREEdge report commissioned for the IPO puts India's unmanned systems market at US$1,289.8 million in FY26, up from US$529.3 million in FY21 (19.5% a year). Defence is about 82% of it and drones are 78-83%; unmanned surface vessels are only 2-4%. It sizes the opportunity over the next five years at about US$18.4 billion, of which surface and underwater vessels together are about US$2.6 billion.",
      "The wider backdrop is India's push to make defence equipment at home. Defence production rose from ₹84,640 Cr in FY21 to ₹1.78 L Cr in FY26, and defence exports from ₹8,430 Cr to ₹38,420 Cr, per Ministry of Defence data in the report. Globally the unmanned systems market was US$37.4 billion in 2025 and is projected at US$70.3 billion by 2030.",
    ],
    chart: {
      title: "India's defence production per year",
      unit: "₹ L Cr",
      source: "Ministry of Defence data in the CAREEdge report, Sagar Defence RHP; FY30 is the estimate shown in the report",
      points: [
        { label: "FY21", value: 0.85 },
        { label: "FY22", value: 0.95 },
        { label: "FY23", value: 1.09 },
        { label: "FY24", value: 1.27 },
        { label: "FY25", value: 1.54 },
        { label: "FY26", value: 1.78 },
        { label: "FY30E", value: 3.0, projected: true },
      ],
    },
    snapshot: [
      { label: "India unmanned systems market, FY26 (CAREEdge)", value: "US$1,289.8 mn (19.5% a year since FY21)", tone: "pos" },
      { label: "Defence share of that market, FY26", value: "~82%", tone: "neutral" },
      { label: "Five-year India opportunity (CAREEdge)", value: "~US$18.4 bn; drones US$14.9 bn", tone: "pos" },
      { label: "Surface + underwater vessels in that opportunity", value: "~US$2.6 bn", tone: "neutral" },
      { label: "Surface vessels' share of India market, FY26", value: "~2-4%, still early", tone: "neutral" },
      { label: "Global unmanned systems market", value: "US$37.4 bn in 2025; US$70.3 bn by 2030", tone: "pos" },
    ],
  },

  financials: {
    source: "RHP restated consolidated statements (16 Dec 2026), as summarised in the abridged prospectus",
    years: [
      { label: "FY24", revenue: 39.5, ebitda: 5.29, pat: -6.26 },
      { label: "FY25", revenue: 103.88, ebitda: 49.55, pat: 30.86 },
      { label: "FY26", revenue: 254.59, ebitda: 120.93, pat: 87.9 },
      { label: "H1 FY27", revenue: 222.24, ebitda: 133.99, pat: 101.61, partial: true },
    ],
    note: "The RHP itself warns that FY24-26 growth may not continue at this pace. FY25 other income included a one-time ₹11.4 Cr non-cash gain. Profit has not turned into cash: operations used ₹165.2 Cr in H1 FY27 and ₹31.7 Cr in FY26 as receivables grew.",
  },

  kpi: {
    title: "Spending on research and development",
    unit: "₹ Cr",
    source: "RHP key performance indicators (development cost on R&D projects)",
    points: [
      { label: "FY24", value: 7.83 },
      { label: "FY25", value: 7.39 },
      { label: "FY26", value: 24.42 },
      { label: "H1 FY27", value: 7.03 },
    ],
  },
  ratios: [
    { label: "EBITDA margin, FY26", value: "47.5% (47.7% in FY25; 60.3% in H1 FY27)", tone: "pos" },
    { label: "PAT margin, FY26", value: "34.5% (45.7% in H1 FY27)", tone: "pos" },
    { label: "RoNW, FY26", value: "19.5% (15.6% in H1 FY27, not annualised)", tone: "neutral" },
    { label: "Net worth, Sep 2026", value: "₹651.8 Cr (negative in Mar 2024)", tone: "neutral" },
    { label: "Borrowings and leases, Sep 2026", value: "₹198.5 Cr (debt / equity 0.30x)", tone: "neutral" },
    { label: "Cash conversion cycle", value: "201 days in H1 FY27 (96 in FY26)", tone: "neg" },
    { label: "Cash from operations", value: "-₹165.2 Cr in H1 FY27; -₹31.7 Cr in FY26", tone: "neg" },
    { label: "EPS, FY26 (diluted)", value: "₹0.49 (~200x at the upper band)", tone: "neutral" },
  ],

  useOfProceeds: [
    { label: "Manufacturing and technology campus at Juvvaladinne fishing harbour, Nellore, Andhra Pradesh", valueCr: 724.78 },
    { label: "Research and development", valueCr: 170 },
    { label: "New machinery for the Chakan, Pune plants", valueCr: 82.72 },
  ],
  proceedsNote:
    "Of the ₹1,200 Cr fresh issue, ₹977.5 Cr has named uses; the balance, after issue costs, is for acquisitions not yet identified and general corporate purposes (together capped at 35% of gross proceeds including the pre-IPO money). The ₹300 Cr pre-IPO placement is also for general corporate purposes. The ₹2,209.5 Cr offer for sale goes to the sellers, and promoter and promoter group holding falls from 62.2% to about 52% (Samco).",
  shareholding: [
    { holder: "Seven promoters (Nikunj Parashar 16.53%)", pct: 41.11 },
    { holder: "Promoter group (five members)", pct: 21.09 },
    { holder: "SVADHA India Emerging Opportunities Scheme 1", pct: 15.52 },
    { holder: "ONGC Start up Fund", pct: 8.57 },
    { holder: "Eight other large shareholders", pct: 6.25 },
    { holder: "Other public shareholders", pct: 7.46 },
  ],
  sellers: [
    { name: "Seven promoters", detail: "Up to ₹970 Cr in all: Mridul Babbar and Lakshay Dang ₹180 Cr each, Saurabh Patil and Ankit Kumar ₹160 Cr each, Nikunj Parashar ₹150 Cr, Manoj Agrawal ₹100 Cr, Amit Singla ₹40 Cr. Average cost about ₹0.01 a share." },
    { name: "Ramkamalprasad Tribhuwan Singh (promoter group)", detail: "Up to ₹180 Cr; average cost negligible." },
    { name: "Amish Deepak Desai and Ankit Deepak Desai (promoter group)", detail: "Up to ₹100 Cr each; average cost ₹0.05 a share or less." },
    { name: "SVADHA India Emerging Opportunities Scheme 1 and other investors", detail: "The rest of the sale. SVADHA, the largest outside holder at 15.52%, paid ₹10.87 a share on average; other sellers paid ₹5.71 to ₹15.29." },
  ],

  peers: [
    { name: "Data Patterns (India)", ticker: "DATAPATTNS", note: "Named in the RHP's peer set; designs defence electronics in-house but makes no unmanned vehicles of its own." },
    { name: "ideaForge Technology", ticker: "IDEAFORGE", note: "Named in the RHP's peer set; the only listed Indian drone maker, working in one of Sagar's four domains." },
    { name: "MTAR Technologies", ticker: "MTARTECH", note: "Named in the RHP's peer set; a precision engineering supplier to defence, space and energy programmes." },
    { name: "Apollo Micro Systems", ticker: "APOLLO", note: "Named in the RHP's peer set; defence electronics, and it won a Navy prototype order for an unmanned anti-submarine platform in Jul 2026." },
    { name: "Mazagon Dock Shipbuilders", ticker: "MAZDOCK", note: "Named in the RHP's peer set; a state-owned warship and submarine yard, far larger and serving the same Navy customer." },
    { name: "Bharat Electronics", ticker: "BEL", note: "Named in the RHP's peer set; the large state-owned defence electronics maker." },
  ],
  valuationNote:
    "At the ₹98 upper band Sagar is valued at about 200x FY26 diluted earnings per share (about 246x FY26 profit on the shares after the issue) and about 85x FY26 revenue. On the RHP's peer figures (8 Dec 2026 prices, as reproduced by Samco) 200x was above four of the five peers that had earnings to compare; MTAR Technologies was higher and ideaForge made a loss. All six are in the table; the RHP says none of them is directly comparable because no listed Indian company makes unmanned systems across all four domains.",

  strengths: [
    { title: "Owns its technology end to end", body: "Hardware, electronics, autonomy software and payloads are designed and built in-house on one stack, GENISYS, which works across sea, underwater, air and land platforms." },
    { title: "First mover in autonomous boats", body: "The CAREEdge report credits it with India's first delivered autonomous surface vessel (2023) and first ship-launched spotting drone (2021)." },
    { title: "Fits the make-in-India defence policy", body: "It is Indian-owned and designs in India, which matters under procurement rules that favour indigenous design, and it holds licences to make unmanned aircraft and vessels of war." },
    { title: "High margins and founder-led team", body: "EBITDA margin was about 48% in FY25 and FY26, and the founders who built the products still run engineering and the plants." },
  ],
  risks: [
    { risk: "One customer: the Government of India was 96.8% of FY26 revenue and 85.5% in H1 FY27; orders come through tenders with no assurance of repeat awards, and customer names are confidential", mitigant: "Repeat orders from users who have already qualified its platforms, and a first trickle of exports", severity: "high" },
    { risk: "Profit is not yet cash: operations used ₹165.2 Cr in H1 FY27, receivable days rose to 277 and the cash conversion cycle to 201 days", mitigant: "The buyer is the government, so the risk is delay more than default; net worth is ₹651.8 Cr", severity: "high" },
    { risk: "The ₹724.8 Cr Nellore campus has not started construction, needs power, water and other approvals, and the company has never run a coastal facility; production is planned for around Dec 2028", mitigant: "The RHP gives a dated plan: engineering and approvals from Jan 2027, trial production in Jul-Sep 2028", severity: "medium" },
    { risk: "Both Chakan plants stand on land leased by the state agency to a promoter group member, and sub-lease deeds are still to be signed", mitigant: "The lessee is a shareholder of the company", severity: "medium" },
    { risk: "The order book fell to ₹890 Cr in Sep 2026 from ₹1,107.8 Cr in Mar 2026, and the RHP says past growth rates may not continue", mitigant: "H1 FY27 revenue of ₹222.2 Cr was already 87% of all of FY26", severity: "medium" },
  ],

  outlook: {
    bull: "The Navy and other forces move from trial orders to fleet-scale buying of unmanned vessels, the Nellore yard opens on time, exports and software add new revenue, and earnings grow into the price.",
    base: "Revenue keeps growing from a small base but in lumps tied to government orders, margins ease from H1 FY27's level, and cash collection stays slow, so the stock is valued on promise more than on earnings.",
    bear: "Orders are delayed or go to rivals in tenders, receivables keep rising, the Nellore project runs late or over cost, and a ~200x multiple falls sharply.",
  },
  sources: [
    { title: "Sagar Defence Engineering Limited - Red Herring Prospectus (16 Dec 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/dec-2026/sagar-defence-engineering-limite-rhp_106311.html", year: "2026" },
    { title: "Sagar Defence Engineering Limited - Abridged Prospectus", source: "SEBI", url: "https://www.sebi.gov.in/sebi_data/commondocs/dec-2026/Sagar%20Defence%20Engineering%20Limite%20-%20AP_p.pdf", year: "2026" },
    { title: "Sagar Defence Engineering IPO dates, price band, issue size and anchor book", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/sagar-defence-engineering-ipo/3233/", year: "2026" },
    { title: "Sagar Defence IPO opens tomorrow: price band ₹93-98, issue size ₹3,409.29 crore", source: "PL Capital", url: "https://www.plindia.com/news/sagar-defence-ipo-opens-tomorrow-price-band-%E2%82%B993-98-issue-size-%E2%82%B93409-29-crore/", year: "2026" },
    { title: "Sagar Defence Engineering IPO details", source: "Samco", url: "https://www.samco.in/ipo/sagar-defence-engineering-ipo", year: "2026" },
    { title: "Sagar Defence Engineering IPO: things to know from the RHP", source: "IPO Guru", url: "https://www.ipoguru.in/news/sagar-defence-engineering-ipo-rhp-things-to-know", year: "2026" },
    { title: "India's unmanned systems market: USD 18.4 billion opportunity by FY31", source: "CareEdge Advisory via Investment Guru India", url: "https://investmentguruindia.com/newsdetail/india-s-unmanned-systems-market-projected-at-usd-18-4-billion-by-fy31-by-careedge-ratings973695", year: "2026" },
  ],
};
