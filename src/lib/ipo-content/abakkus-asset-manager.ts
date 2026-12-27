import type { IpoReport } from "./types";

// Abakkus Asset Manager Ltd. Figures from the draft abridged prospectus on SEBI's site (the official
// summary of the DRHP dated 22 Sep 2026; restated consolidated) unless a field names another source.
// A few DRHP details not in that summary (revenue concentration, fee sensitivity, staff, rank) are
// from IPO Guru's and Chittorgarh's pages on the DRHP and are named where used. The full DRHP was not
// opened, so its listed-peer table is not reproduced: the peers below are listed asset managers chosen
// for comparison. SEBI observation date (18 Dec 2026) from Chittorgarh and IPO Guru. Status as of 28 Dec 2026.
export const abakkusAssetManager: IpoReport = {
  slug: "abakkus-asset-manager",
  name: "Abakkus Asset Manager",
  legalName: "Abakkus Asset Manager Limited",
  icon: "ABK",
  sectorLabel: "Asset management (PMS, AIFs, mutual funds)",
  sectorSlug: "capmarkets",
  tagline: "Sunil Singhania's equity manager with ₹41,409 Cr of assets; the promoter firm is selling 10% and the company raises nothing",
  asOf: "Dec 2026",

  status: {
    stage: "approved",
    label: "SEBI approved",
    detail:
      "The DRHP was filed on 22 Sep 2026 and SEBI's observations are reported for 18 Dec 2026 (Chittorgarh, IPO Guru). The company now has to file a red herring prospectus with a price band and dates; none had been announced by 28 Dec 2026. The approval is reported to be valid for 12 months.",
  },
  timeline: [
    { date: "14 Mar 2018", event: "Business started as Abakkus Asset Manager LLP", done: true },
    { date: "24 Sep 2024", event: "Converted into a company", done: true },
    { date: "22 Sep 2026", event: "DRHP filed: offer for sale of up to 1.5 crore shares, no fresh issue", done: true },
    { date: "18 Dec 2026", event: "SEBI observations (reported)", done: true },
    { date: "Dec 2027", event: "Approval reported to lapse if the issue has not opened", done: false },
  ],

  issue: {
    size: "Offer for sale of up to 1.5 crore shares (10% of the company); rupee size not yet set",
    totalCr: null,
    freshCr: 0,
    ofsCr: null,
    ofsShares: "1.5 crore shares (1,50,00,000), 10% of equity",
    priceBand: null,
    lotSize: null,
    faceValue: "₹2",
    valuation: null,
    valuationCr: null,
    reservation: "QIB up to 50% · NII at least 15% · Retail at least 35% (Regulation 6(1) issue); an employee portion is planned",
    exchanges: "NSE, BSE",
    leadManagers: ["Axis Capital", "ICICI Securities", "IIFL Capital Services", "JM Financial"],
    registrar: "KFin Technologies",
  },

  stance: {
    label: "High-margin manager, promoter sale",
    tone: "neutral",
    line: "Abakkus keeps about 43 paise of every rupee of revenue as profit and has no debt, but its income moves with Indian share prices and client flows, PMS net inflows fell to ₹447 Cr in FY26, and every rupee of the issue goes to the promoter firm.",
  },
  keyStats: [
    { label: "Assets managed, Q4 FY26", value: "₹41,409 Cr", sub: "quarterly average; ₹27,310 Cr two years earlier" },
    { label: "Revenue from operations, FY26", value: "₹765.9 Cr", sub: "+12% YoY; FY25 was +63%" },
    { label: "Profit after tax, FY26", value: "₹327.1 Cr", sub: "+27% YoY; return on net worth 56.5%" },
    { label: "Offer for sale", value: "1.5 crore shares", sub: "10% of equity, all sold by the promoter firm" },
  ],
  thesis: [
    {
      title: "A founder-led alternatives manager comes to market",
      body: "Abakkus was started in 2018 by Sunil Singhania, earlier global head of equities at Nippon Life India Asset Management. It manages ₹41,409 Cr, mostly through portfolio management services (PMS) and alternative investment funds (AIFs) for wealthy investors, and started a mutual fund in FY26.",
    },
    {
      title: "Fees on assets, so markets and flows decide revenue",
      body: "Revenue is fees charged on assets, about 1.83% of average assets in FY26. Assets grew 22% in FY26, but new money slowed: PMS gross inflows fell from ₹6,080 Cr to ₹3,286 Cr and net inflows from ₹2,859 Cr to ₹447 Cr. The DRHP says a 10% fall in average assets would have cut FY26 fees by about ₹66 Cr (IPO Guru's summary).",
    },
    {
      title: "A pure exit for the promoter firm",
      body: "Abakkus Expert Professionals LLP, which owns 99%, sells up to 1.5 crore shares that cost it ₹0.67 each on average. The company gets no money. Promoters and their group hold 99.79% today, so they would still hold about 89.8% after selling 10%.",
    },
  ],

  business: {
    narrative: [
      "Abakkus manages money in Indian shares for others and charges fees. It works in four lines: Alternates (PMS and Category III AIFs), Private Equity (Category I and II AIFs), Offshore and Other Products (an advisory business and the Aryabhata fund, a UCITS fund for overseas investors), and Mutual Funds, started in FY26.",
      "Its clients are wealthy individuals, family offices, companies, institutions and, through the mutual fund, retail investors. It had 11,735 PMS clients in Mar 2026 with about ₹1.77 Cr each on average. Much of the money comes through distributors: the top 10 brought 45.68% of assets in Mar 2026, down from 52.12% two years earlier.",
      "On 1 Jul 2026 the Alternates and Private Equity businesses moved into a subsidiary, Abakkus Investment Managers Private Limited. The company reports one business segment, so the draft summary gives no revenue split by product; IPO Guru's reading of the DRHP puts Alternates and Private Equity at 97.78% of FY26 revenue.",
    ],
    segments: [
      {
        title: "Portfolio management services (PMS)",
        metric: "₹20,774 Cr, Q4 FY26 (50% of assets)",
        body: "Separate share portfolios run for each client. The two largest approaches, All Cap and Emerging Opportunities, show 21.4% and 23.8% yearly returns since they began (time-weighted, to Mar 2026).",
      },
      {
        title: "Alternative investment funds (AIFs)",
        metric: "₹16,045 Cr, Q4 FY26 (39%)",
        body: "Pooled funds for large investors: Category III funds in listed shares (about ₹13,390 Cr) and private equity funds (about ₹2,656 Cr), per IPO Guru's split of the DRHP figure.",
      },
      {
        title: "Mutual funds",
        metric: "₹3,129 Cr, Q4 FY26 (8%)",
        body: "Started in FY26 and 95.6% in equity schemes. Chittorgarh's summary of the DRHP says the first equity fund offer raised ₹2,493 Cr. This is the line that reaches retail investors.",
      },
      {
        title: "Offshore and advisory",
        metric: "₹1,460 Cr, Q4 FY26 (4%)",
        body: "The Aryabhata UCITS fund for overseas investors (₹1,264 Cr, up from ₹275 Cr in two years) and registered investment advisory (₹196 Cr, down from ₹491 Cr).",
      },
    ],
    mix: {
      title: "Assets managed by product, Q4 FY26 (quarterly average)",
      source: "Draft abridged prospectus (DRHP dated 22 Sep 2026), key performance indicators",
      slices: [
        { label: "PMS", value: 50.2 },
        { label: "AIFs (Category III and private equity)", value: 38.7 },
        { label: "Mutual funds", value: 7.6 },
        { label: "Offshore UCITS fund", value: 3.0 },
        { label: "Investment advisory", value: 0.5 },
      ],
    },
  },

  industry: {
    narrative: [
      "The ICRA report in the DRHP puts India's PMS industry at about ₹41.4L Cr of assets in FY26, up from ₹20.7L Cr in FY21 (about 14.9% a year), and expects ₹75.1L Cr by FY31. It expects money raised by AIFs to grow from about ₹8.7L Cr in FY27 to ₹19.9L Cr by FY31 (about 22.9% a year).",
      "Mutual funds are the larger pool: ICRA projects industry assets rising from about ₹87.2L Cr in FY27 to ₹162.1L Cr by FY31 (about 16.8% a year). Abakkus is small there and large in PMS: Chittorgarh's summary of the DRHP ranks it fourth in discretionary PMS with a 5.25% share in Mar 2026.",
    ],
    chart: {
      title: "India PMS industry assets",
      unit: "₹ L Cr",
      source: "ICRA report in the Abakkus DRHP (draft abridged prospectus); FY27 and FY31 are projections",
      points: [
        { label: "FY21", value: 20.7 },
        { label: "FY26", value: 41.4 },
        { label: "FY27P", value: 47.0, projected: true },
        { label: "FY31P", value: 75.1, projected: true },
      ],
    },
    snapshot: [
      { label: "PMS industry assets, FY26 (ICRA)", value: "₹41.4L Cr; ~14.9% a year since FY21", tone: "pos" },
      { label: "PMS industry assets, FY31 projection", value: "₹75.1L Cr (~12.4% a year from FY27)" },
      { label: "AIF money raised, FY27 to FY31 projection", value: "₹8.7L Cr to ₹19.9L Cr (~22.9% a year)", tone: "pos" },
      { label: "Mutual fund assets, FY27 to FY31 projection", value: "₹87.2L Cr to ₹162.1L Cr (~16.8% a year)" },
      { label: "Private equity investment, 2026 to 2031 projection", value: "₹3.2L Cr to ₹4.7L Cr (~8.2% a year)" },
      { label: "Abakkus in discretionary PMS, Mar 2026", value: "Ranked 4th, 5.25% share (DRHP via Chittorgarh)" },
    ],
  },

  financials: {
    source: "Restated consolidated financial information, draft abridged prospectus (DRHP dated 22 Sep 2026); revenue is revenue from operations, EBITDA excludes other income",
    years: [
      { label: "FY24", revenue: 418.6, ebitda: 235.0, pat: 205.4 },
      { label: "FY25", revenue: 683.6, ebitda: 346.9, pat: 257.7 },
      { label: "FY26", revenue: 765.9, ebitda: 409.6, pat: 327.1 },
    ],
    note: "The business was a partnership (LLP) until Sep 2024, so earlier profits were partly drawn out by partners; IPO Guru's summary of the DRHP notes ₹138.6 Cr paid to the promoter firm in FY25. Other income, which includes gains on its own investments, was ₹60.1 Cr in FY24 and ₹30.1 Cr in FY26 and is outside the EBITDA shown.",
  },

  kpi: {
    title: "Assets managed (quarterly average)",
    unit: "₹ Cr",
    source: "Draft abridged prospectus, key performance indicators (last quarter of each year)",
    points: [
      { label: "FY24", value: 27310 },
      { label: "FY25", value: 33995 },
      { label: "FY26", value: 41409 },
    ],
  },
  ratios: [
    { label: "Operating profit margin", value: "53.1% FY26 · 50.4% FY25 · 55.6% FY24", tone: "pos" },
    { label: "Return on net worth, FY26", value: "56.5% (73.4% in FY25)", tone: "pos" },
    { label: "Net worth, Mar 2026", value: "₹751.3 Cr" },
    { label: "Borrowings", value: "Nil", tone: "pos" },
    { label: "Fee yield on average assets", value: "1.83% FY26 · 1.91% FY25" },
    { label: "PMS net inflows", value: "₹447 Cr FY26 · ₹2,859 Cr FY25 · ₹4,264 Cr FY24", tone: "neg" },
    { label: "Earnings per share, FY26", value: "₹21.80 (face value ₹2)" },
    { label: "Cash from operations, FY26", value: "₹453.1 Cr" },
  ],

  useOfProceeds: [],
  proceedsNote:
    "A pure offer for sale: the company receives nothing and Abakkus Expert Professionals LLP, the promoter firm, gets the proceeds after its share of costs. The stated objects are the sale itself and the benefits of listing. The company has no borrowings and ₹751 Cr of net worth.",
  shareholding: [
    { holder: "Abakkus Expert Professionals LLP (promoter firm)", pct: 99.0 },
    { holder: "Sunil Singhania (founder, chairman and MD)", pct: 0.45 },
    { holder: "Promoter family and group", pct: 0.34 },
    { holder: "Other shareholders", pct: 0.21 },
  ],
  sellers: [
    { name: "Abakkus Expert Professionals LLP", detail: "Up to 1.5 crore of its 14.85 crore shares; average cost ₹0.67 a share" },
  ],

  peers: [
    { name: "360 ONE WAM", ticker: "360ONE", note: "In the DRHP's peer set as reproduced by IPO Platform; a wealth and alternatives manager, the closest listed business to PMS and AIFs for wealthy clients" },
    { name: "Aditya Birla Sun Life AMC", ticker: "ABSLAMC", note: "In the DRHP's peer set as reproduced by IPO Platform; a mid-sized listed fund house that also runs PMS and alternative funds" },
    { name: "Anand Rathi Wealth", ticker: "ANANDRATHI", note: "In the DRHP's peer set as reproduced by IPO Platform; a wealth manager for rich families that earns mainly from distributing investment products" },
    { name: "Canara Robeco Asset Management", ticker: "CRAMC", note: "In the DRHP's peer set as reproduced by IPO Platform; a bank-backed mutual fund manager" },
  ],
  valuationNote:
    "No price band is out, so there is no valuation to compare yet. Once it is, set the price against FY26 profit of ₹327.1 Cr (₹21.80 a share) and compare with the listed asset and wealth managers in the table; most earn mainly from mutual funds or product distribution, while Abakkus earns mostly from PMS and AIF fees. The four are the DRHP's peer set as reproduced by IPO Platform; the DRHP's own table was not read.",

  strengths: [
    {
      title: "Fast growth outside mutual funds",
      body: "The DRHP calls it one of the fastest-growing India-focused asset managers by non-mutual-fund assets between FY24 and FY26; total assets rose from ₹27,310 Cr to ₹41,409 Cr.",
    },
    {
      title: "Returns that built the franchise",
      body: "Its two largest PMS approaches show 21.4% and 23.8% yearly returns since inception, and PMS clients grew from 8,140 to 11,735 in two years.",
    },
    {
      title: "Very high margins, no debt",
      body: "Operating margin stayed between 50% and 56% across three years, profit rose from ₹205 Cr to ₹327 Cr, and the company has no borrowings.",
    },
    {
      title: "Known founder and a widening product set",
      body: "Sunil Singhania has over 30 years in investment management. The mutual fund (₹3,129 Cr) and the offshore fund (₹1,264 Cr) add investors beyond wealthy Indian clients.",
    },
  ],
  risks: [
    {
      risk: "Revenue depends on assets, and assets depend on Indian share prices and client flows; a 10% fall in average assets would have cut FY26 fees by about ₹66 Cr.",
      mitigant: "Costs are under half of revenue, so the business stays profitable in weak markets, and it has no debt.",
      severity: "high",
    },
    {
      risk: "New money slowed sharply: PMS net inflows fell from ₹4,264 Cr in FY24 to ₹447 Cr in FY26, while gross inflows nearly halved.",
      mitigant: "Total assets still grew 22% in FY26, helped by the new mutual fund and the offshore fund.",
      severity: "high",
    },
    {
      risk: "PMS and AIFs are 89% of assets, and the top 10 distributors bring 45.68% of assets.",
      mitigant: "Distributor concentration has fallen from 52.12% in two years, and mutual funds open a retail channel.",
      severity: "medium",
    },
    {
      risk: "The firm depends on its founder and a small investment team; IPO Guru's summary of the DRHP notes 141 staff and one-third of key managers leaving in FY26.",
      mitigant: "The founder stays as chairman and managing director and remains the largest owner through the promoter firm.",
      severity: "medium",
    },
    {
      risk: "The company gets no money from the issue, and promoters will still hold about 90% afterwards. It is also inspected regularly by SEBI and IFSCA.",
      mitigant: "The draft summary lists no pending legal or regulatory cases against the company, its promoters or directors.",
      severity: "low",
    },
  ],

  outlook: {
    bull: "Share markets stay firm, PMS inflows recover, the mutual fund scales up quickly, and the issue is priced in line with listed fund managers despite the smaller size.",
    base: "A red herring prospectus follows in 2027 with FY27 numbers; assets keep growing mainly through markets and the mutual fund while PMS inflows stay modest.",
    bear: "A market fall cuts assets and fees together, weaker recent returns keep new money away, and the offer is delayed toward the end of the approval window.",
  },
  sources: [
    { title: "Abakkus Asset Manager Limited - DRHP (draft abridged prospectus, 22 Sep 2026)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/sep-2026/abakkus-asset-manager-limited-drhp_105064.html", year: "2026" },
    { title: "Abakkus Asset Manager IPO details", source: "Chittorgarh", url: "https://www.chittorgarh.com/ipo/abakkus-asset-manager-ipo/3280/", year: "2026" },
    { title: "Abakkus Asset Manager IPO: DRHP summary", source: "IPO Guru", url: "https://www.ipoguru.in/ipo/abakkus-asset-manager-ipo", year: "2026" },
    { title: "Abakkus Asset Manager gets SEBI nod", source: "IPO Guru (25 Dec 2026)", url: "https://www.ipoguru.in/news/abakkus-asset-manager-ipo-sebi-nod", year: "2026" },
  ],
};
