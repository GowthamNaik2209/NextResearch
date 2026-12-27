import type { IpoReport } from "./types";

// Tablespace Technologies Ltd (Table Space). Figures from the draft abridged prospectus (the official
// summary of the DRHP dated 10 Aug 2026; restated consolidated, with the CBRE report it commissioned),
// read from BofA Securities' copy and listed on SEBI's site, unless a field names another source. The
// full DRHP could not be opened, so its listed-peer table is not reproduced: the four peers are the
// listed flexible-office operators named in press coverage of the filing. Grade A share, mature
// occupancy and the Hillhouse link are from PTI (Outlook Business); the FY26 exceptional loss from
// Inc42. SEBI observation date (7 Dec 2026) from Chittorgarh and IPO Guru. Status as of 28 Dec 2026.
export const tablespaceTechnologies: IpoReport = {
  slug: "tablespace-technologies",
  name: "Table Space",
  legalName: "Tablespace Technologies Limited",
  icon: "TS",
  sectorLabel: "Managed offices for large companies",
  sectorSlug: "realestate",
  tagline: "India's largest managed-office operator by leased area, growing fast but with negative net worth; ₹800 Cr fresh issue plus a sale by Hillhouse and the founders",
  asOf: "Dec 2026",

  status: {
    stage: "approved",
    label: "SEBI approved",
    detail:
      "The DRHP is dated 10 Aug 2026 and SEBI's observations are reported for 7 Dec 2026 (Chittorgarh, IPO Guru; Inc42 reported the nod on 10 Dec). The company now has to file a red herring prospectus with a price band and dates; none had been announced by 28 Dec 2026. The approval is reported to be valid for 12 months.",
  },
  timeline: [
    { date: "10 Aug 2026", event: "DRHP dated and filed: ₹800 Cr fresh issue + offer for sale of up to 6.55 crore shares", done: true },
    { date: "18 Aug 2026", event: "Draft listed on SEBI's site", done: true },
    { date: "7 Dec 2026", event: "SEBI observations (reported)", done: true },
    { date: "Dec 2027", event: "Approval reported to lapse if the issue has not opened", done: false },
  ],

  issue: {
    size: "₹800 Cr fresh issue + offer for sale of up to 6.55 crore shares; total not yet set",
    totalCr: null,
    freshCr: 800,
    ofsCr: null,
    ofsShares: "6.55 crore shares (6,54,75,432)",
    priceBand: null,
    lotSize: null,
    faceValue: "₹1",
    valuation: null,
    valuationCr: null,
    reservation: "QIB at least 75% · NII up to 15% · Retail up to 10% (Regulation 6(2) issue)",
    exchanges: "BSE, NSE",
    leadManagers: ["Axis Capital", "BofA Securities India", "CLSA India", "IIFL Capital Services", "JM Financial"],
    registrar: "KFin Technologies",
  },

  stance: {
    label: "Fast growth, heavy accounting losses",
    tone: "neutral",
    line: "Revenue grew 58% a year to ₹2,262 Cr and cash from operations is strong, but reported losses were ₹1,554 Cr in FY25 and ₹403 Cr in FY26, net worth is negative, and most of the shares on sale belong to its largest investor.",
  },
  keyStats: [
    { label: "Revenue from operations, FY26", value: "₹2,262 Cr", sub: "+66% YoY; ₹906 Cr in FY24" },
    { label: "Normalised EBITDA, FY26", value: "₹453.8 Cr", sub: "18.3% margin after rent; reported loss ₹403.4 Cr" },
    { label: "Leased area, Mar 2026", value: "9.33 mn sq ft", sub: "81.4% of 11.46 mn sq ft taken from landlords" },
    { label: "Issue", value: "₹800 Cr fresh + 6.55 crore shares", sub: "₹550 Cr of the fresh money repays loans" },
  ],
  thesis: [
    {
      title: "Offices as a service for global companies",
      body: "Table Space rents floors in Grade A buildings on long leases, fits them out to a client's design and runs them, then sub-leases them to that client. Its 431 clients are mostly Fortune 500 companies, global capability centres (GCCs) and other foreign multinationals. CBRE's report in the DRHP ranks it the largest of the operators it compared, by leased area.",
    },
    {
      title: "The accounts need careful reading",
      body: "Lease accounting and preference shares distort the reported numbers: EBITDA was ₹920 Cr in FY26 and minus ₹751 Cr in FY25, and net worth is minus ₹761 Cr. The company's own measure after paying rent, normalised EBITDA, rose from ₹109 Cr to ₹454 Cr in two years. SEBI rules require preference shares to convert into equity before the red herring prospectus.",
    },
    {
      title: "Part capital raise, part exit",
      body: "Of the ₹800 Cr fresh issue, ₹550 Cr repays loans and the rest is for acquisitions not yet identified and general purposes. AGS TS II Holdings, owned by funds of Hillhouse Investment, offers up to 4.98 crore shares and the two co-chief executives offer up to 1.14 crore between them.",
    },
  ],

  business: {
    narrative: [
      "Table Space's main product is a managed office built for one client on a long lease. Suites is a ready-to-move-in version for clients who need space quickly. It also designs and builds offices without leasing them, and TS Epicurean runs food and hospitality services for occupiers.",
      "On 31 Mar 2026 it had 176 facilities across nine cities and had taken 11.46 mn sq ft from landlords, of which 9.33 mn sq ft was leased or contracted to clients. PTI's report on the DRHP says 98% of the leased area is in Grade A buildings and that facilities open long enough to be mature were 92.64% occupied.",
      "The model depends on matching what it owes landlords with what clients have committed to pay. Most revenue comes from facilities in Bengaluru, Pune and Gurugram, and the ten largest clients, mostly technology companies, gave 35.62% of FY26 revenue.",
    ],
    segments: [
      {
        title: "Managed space",
        metric: "₹2,114 Cr, FY26 (85% of segment revenue)",
        body: "Custom-built offices on long leases for a single client. Segment revenue nearly doubled from ₹1,084 Cr in FY24.",
      },
      {
        title: "Suites",
        metric: "₹361.9 Cr, FY26 (15%)",
        body: "Premium ready-to-move-in offices for immediate or fast-growing needs. Grew from ₹3.5 Cr in FY24 and ₹66.3 Cr in FY25.",
      },
      {
        title: "Hospitality (TS Epicurean)",
        metric: "₹1.3 Cr, FY26",
        body: "Food, beverage and lifestyle services for occupiers of its buildings; started in FY26.",
      },
    ],
    mix: {
      title: "Segment revenue, FY26 (before lease accounting adjustments)",
      source: "Draft abridged prospectus (DRHP dated 10 Aug 2026), segment reporting; segments total ₹2,477.7 Cr against reported revenue of ₹2,262.3 Cr",
      slices: [
        { label: "Managed space", value: 85.3 },
        { label: "Suites", value: 14.6 },
        { label: "Hospitality services", value: 0.1 },
      ],
    },
  },

  industry: {
    narrative: [
      "The CBRE report in the DRHP puts flexible workspace stock in India's Tier-1 cities at 102-106 mn sq ft at the end of 2025 and forecasts 162-166 mn sq ft by the end of 2028, about 16-18% a year. Flexible operators took 18-23% of all office leasing in the top nine cities in 2025, up from 12-17% in 2022.",
      "Demand comes from companies returning to offices (94% of occupiers want staff in at least three days a week, per CBRE) and from global capability centres: the report counts over 3,720 GCC units in India. CBRE sizes the opportunity for flexible operators at 330-350 mn sq ft and ₹98,000 Cr to ₹1.37L Cr of yearly rent by 2028.",
    ],
    chart: {
      title: "Flexible workspace stock in Tier-1 cities",
      unit: "mn sq ft",
      source: "CBRE report in the Tablespace DRHP (draft abridged prospectus). CBRE gives a range for each date, so both ends are shown: 102-106 at the end of 2025 and a forecast of 162-166 at the end of 2028",
      points: [
        { label: "2025 low", value: 102 },
        { label: "2025 high", value: 106 },
        { label: "2028F low", value: 162, projected: true },
        { label: "2028F high", value: 166, projected: true },
      ],
    },
    snapshot: [
      { label: "Tier-1 flexible stock, end 2025 (CBRE)", value: "102-106 mn sq ft" },
      { label: "Forecast, end 2028 (CBRE)", value: "162-166 mn sq ft (~16-18% a year)", tone: "pos" },
      { label: "Flexible share of office leasing, top nine cities", value: "18-23% in 2025 · 12-17% in 2022", tone: "pos" },
      { label: "Opportunity for flexible operators by 2028", value: "330-350 mn sq ft; ₹98,000 Cr to ₹1.37L Cr of rent" },
      { label: "Global capability centres in India (CBRE)", value: "Over 3,720 units", tone: "pos" },
      { label: "Occupiers wanting 3+ office days a week", value: "94% (CBRE)" },
    ],
  },

  financials: {
    source: "Restated consolidated financial information, draft abridged prospectus (DRHP dated 10 Aug 2026); EBITDA shown is the company's Normalised EBITDA (after rent, before share-based pay and lease accounting effects)",
    years: [
      { label: "FY24", revenue: 906.2, ebitda: 108.7, pat: 5.3 },
      { label: "FY25", revenue: 1360.5, ebitda: 202.3, pat: -1554.1 },
      { label: "FY26", revenue: 2262.3, ebitda: 453.8, pat: -403.4 },
    ],
    note: "Reported EBITDA under lease accounting, where rent is not an operating cost, was ₹615.1 Cr, minus ₹750.7 Cr and ₹919.6 Cr in the three years. Inc42 reports the FY26 loss includes a ₹503.8 Cr exceptional loss, and Entrackr links the loss largely to fair-value changes on preference shares; the summary read here does not break out the FY25 loss.",
  },

  kpi: {
    title: "Leased area",
    unit: "mn sq ft",
    source: "Draft abridged prospectus, operational KPIs (31 Mar each year)",
    points: [
      { label: "FY24", value: 5.05 },
      { label: "FY25", value: 7.3 },
      { label: "FY26", value: 9.33 },
    ],
  },
  ratios: [
    { label: "Normalised EBITDA margin", value: "18.3% FY26 · 12.8% FY25 · 10.0% FY24", tone: "pos" },
    { label: "Facility operating profit margin, FY26", value: "33.2% (26.9% in FY24)", tone: "pos" },
    { label: "Committed occupancy, Mar 2026", value: "81.4% (73.5% a year earlier)" },
    { label: "Net worth, Mar 2026", value: "-₹761.1 Cr", tone: "neg" },
    { label: "Bank and institutional borrowings, Mar 2026", value: "₹987.2 Cr; net debt ₹452.2 Cr" },
    { label: "Net debt to normalised EBITDA", value: "1.00x FY26 · 2.61x FY24", tone: "pos" },
    { label: "Cash from operations, FY26", value: "₹1,463.6 Cr (before lease payments, shown under financing)" },
    { label: "Top 10 clients' share of revenue, FY26", value: "35.62%" },
  ],

  useOfProceeds: [{ label: "Repay or prepay borrowings", valueCr: 550 }],
  proceedsNote:
    "The balance of the ₹800 Cr fresh issue, after issue costs, is for acquisitions not yet identified and general corporate purposes, together capped at 35% of the money raised. A pre-IPO placement of up to ₹160 Cr may be done first and would reduce the fresh issue. Money from the offer for sale goes to the sellers, not the company.",
  shareholding: [
    { holder: "AGS TS II Holdings (Hillhouse funds; promoter)", pct: 41.76 },
    { holder: "Late Amit Mono Banerji (co-founder; holding under legal dispute)", pct: 22.14 },
    { holder: "Karan Chopra (promoter, co-CEO)", pct: 12.47 },
    { holder: "Bergamot Trust", pct: 6.19 },
    { holder: "Narendra Kumar Kamaraju", pct: 4.05 },
    { holder: "KAM Advisors (promoter)", pct: 3.96 },
    { holder: "Kunal Mehra (promoter, co-CEO)", pct: 3.57 },
    { holder: "Others", pct: 5.86 },
  ],
  sellers: [
    { name: "AGS TS II Holdings (Hillhouse funds)", detail: "Up to 4.98 crore shares; average cost ₹101.15" },
    { name: "Kunal Mehra (co-CEO)", detail: "Up to 1.01 crore shares; average cost ₹20.58" },
    { name: "Srinivas Prasad", detail: "Up to 19.67 lakh shares; cost nil" },
    { name: "Karan Chopra (co-CEO)", detail: "Up to 13.11 lakh shares; average cost ₹1.03" },
    { name: "RSP Real Estate LLP", detail: "Up to 8.40 lakh shares; average cost ₹16.25" },
    { name: "Narendra Kumar Kamaraju and Ramachandra Venkatasubba Rao", detail: "Up to 7.24 lakh shares each; cost nil" },
  ],

  peers: [
    { name: "Smartworks Coworking Spaces", ticker: "SMARTWORKS", note: "Closest model: large managed campuses leased to big companies" },
    { name: "WeWork India Management", ticker: "WEWORK", note: "Premium flexible offices in Grade A buildings in the same cities" },
    { name: "IndiQube Spaces", ticker: "INDIQUBE", note: "Bengaluru-led managed workspace operator with a similar enterprise focus" },
    { name: "Awfis Space Solutions", ticker: "AWFIS", note: "Largest flexible workspace network by centres; more small and mid-sized clients" },
  ],
  valuationNote:
    "No price band is out, so there is no valuation to compare yet. Reported profit is negative, so the useful comparisons will be price to FY26 revenue of ₹2,262 Cr and to normalised EBITDA of ₹453.8 Cr against the four listed operators in the table, whose own profit figures are also shaped by lease accounting. The four are the DRHP's peer set as reproduced by IPO Platform and named in press coverage; the DRHP's own table was not read.",

  strengths: [
    {
      title: "Largest by leased area among compared operators",
      body: "9.33 mn sq ft leased or contracted in Mar 2026 per the CBRE report, up from 5.05 mn sq ft two years earlier, across 176 facilities.",
    },
    {
      title: "Large, long-term clients",
      body: "431 clients, mainly Fortune 500 firms, GCCs and foreign multinationals, on long leases; the DRHP says this gives stable cash flows.",
    },
    {
      title: "Premium buildings, high occupancy",
      body: "98% of leased area is Grade A and mature facilities were 92.64% occupied (PTI's report on the DRHP).",
    },
    {
      title: "Improving unit economics",
      body: "Facility operating margin rose from 26.9% to 33.2% and normalised EBITDA margin from 10.0% to 18.3% in two years, while net debt fell to 1.0x normalised EBITDA.",
    },
  ],
  risks: [
    {
      risk: "Large reported losses (₹1,554 Cr in FY25, ₹403 Cr in FY26) and a net worth of minus ₹761 Cr; the issue is made under the rule for companies that do not meet the profit test.",
      mitigant: "Cash from operations was positive in all three years, and preference shares, booked as a liability today, must convert to equity before the red herring prospectus.",
      severity: "high",
    },
    {
      risk: "It owes landlords rent on long leases whether or not clients stay; early exits or slow re-letting would hurt.",
      mitigant: "Offices are built for specific clients on long contracts, and committed occupancy rose to 81.4%.",
      severity: "high",
    },
    {
      risk: "Concentration: most revenue comes from Bengaluru, Pune and Gurugram, the top 10 clients give 35.62% and are mostly technology companies, and a few landlords supply much of the space.",
      mitigant: "It operates in nine cities and added Suites and design-and-build work for a wider set of clients.",
      severity: "medium",
    },
    {
      risk: "A 22.14% pre-issue holding in the name of the late co-founder Amit Mono Banerji is under court dispute involving promoter Sarita Banerji.",
      mitigant: "The dispute is disclosed in the DRHP and is about who owns the shares.",
      severity: "medium",
    },
    {
      risk: "Many clients come through international property consultants and brokers, and listed rivals compete for the same GCC demand.",
      mitigant: "CBRE ranks it largest by leased area among the operators it compared.",
      severity: "low",
    },
  ],

  outlook: {
    bull: "GCC demand stays strong, occupancy of newer facilities catches up with mature ones, reported profit turns positive once preference shares convert, and the issue prices near listed managed-office operators.",
    base: "A red herring prospectus follows in 2027 with updated numbers; leased area and normalised EBITDA keep growing while reported profit stays hard to read because of lease accounting.",
    bear: "Technology clients slow hiring, new space fills slowly while rent to landlords continues, and negative net worth plus a large investor sale weigh on pricing.",
  },
  sources: [
    { title: "Tablespace Technologies Limited - DRHP (draft abridged prospectus, 10 Aug 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/aug-2026/tablespace-technologies-limited-drhp_103710.html", year: "2026" },
    { title: "Tablespace Technologies Limited - Draft Abridged Prospectus", source: "BofA Securities", url: "https://business.bofa.com/content/dam/flagship/in/en/investment-banking/Tablespace-Technologies-Limited-Draft-Abridged-Prospectus.pdf", year: "2026" },
    { title: "Tablespace Technologies IPO details", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/tablespace-technologies-ipo/3218/", year: "2026" },
    { title: "Table Space Gets SEBI Nod For ₹800 Cr+ IPO", source: "Inc42 (10 Dec 2026)", url: "https://inc42.com/buzz/table-space-gets-sebi-nod-for-%E2%82%B9800-cr-ipo/", year: "2026" },
    { title: "Managed workspace provider Table Space files IPO papers, eyes ₹800 Cr via fresh issue", source: "Outlook Business (PTI, 11 Aug 2026)", url: "https://www.outlookbusiness.com/markets/managed-workspace-provider-table-space-files-ipo-papers-eyes-800-cr-via-fresh-issue", year: "2026" },
    { title: "Table Space files DRHP with SEBI to raise Rs 800 Cr via fresh issue", source: "Entrackr (11 Aug 2026)", url: "https://entrackr.com/news/table-space-files-drhp-with-sebi-to-raise-rs-800-cr-via-fresh-issue-12250355", year: "2026" },
    { title: "Tablespace Technologies IPO: DRHP summary", source: "IPO Guru", url: "https://www.ipoguru.in/ipo/tablespace-technologies-ipo", year: "2026" },
  ],
};
