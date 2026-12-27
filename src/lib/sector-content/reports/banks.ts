import type { SectorReport } from "./types";

export const banks: SectorReport = {
  slug: "banks",
  title: "India Banks & NBFCs",
  subtitle: "Who makes India's credit, who funds it and who earns on it - from gold and vehicle lenders to the large banks, state lenders and the RBI rails underneath",
  asOf: "Dec 2026",

  stance: {
    label: "Strong credit, costlier money",
    tone: "neutral",
    line: "Credit is growing about 19% a year and bad loans are near record lows, but deposits trail loans by about 3 points and RBI has raised the repo rate 75 bps since October - lenders with cheap, sticky deposits gain most while NBFCs pay more for their funds.",
  },
  keyStats: [
    { label: "Bank credit growth, 15 Nov 2026", value: "19.3%", sub: "deposits 16.4%; the gap is 2.9 points, from 1.2 a year earlier (RBI, 4 Dec 2026)" },
    { label: "Non-food credit growth, Oct 2026", value: "19.3%", sub: "11.1% a year earlier; services 24.3%, industry 18.1% (RBI sectoral data, 30 Nov 2026)" },
    { label: "Banks' gross NPA ratio, Sep 2026", value: "1.52%", sub: "net NPA 0.34%; 11.6% in Mar 2018 (RBI)" },
    { label: "Repo rate", value: "6.00%", sub: "raised 50 bps on 4 Dec 2026, after 25 bps on 7 Oct (RBI MPC)" },
  ],
  thesis: [
    {
      title: "The cheapest deposits win",
      body: "Loans are growing about 3 points faster than deposits (RBI, Nov 2026), and new term-deposit rates have risen faster than new loan rates since October. Banks with a large share of current and savings deposits fund themselves below everyone else; the large banks also lend on to NBFCs, HFCs and MFIs, so they set the price of credit for the whole chain.",
    },
    {
      title: "Niche lenders earn more per loan, and feel rate hikes first",
      body: "NBFCs earned a 5.62% net interest margin in Sep 2026 against 3.22% for banks (RBI), by lending to borrowers banks avoid - gold, vehicles, small business, affordable homes. But they borrow from banks and bond markets, so the 75 bps of hikes since October reach their funding cost first.",
    },
    {
      title: "Clean balance sheets and new owners",
      body: "Banks' bad-loan ratio fell from 11.6% in Mar 2018 to 1.52% in Sep 2026, with capital at 17.63% (RBI). Foreign banks and funds keep buying in - Emirates NBD (RBL), MUFG (Shriram), Blackstone (Federal), IHC (Sammaan) and Fairfax (IDBI, pending) - giving mid-size lenders capital and a valuation floor.",
    },
  ],

  developments: [
    {
      date: "15 Dec 2026",
      title: "Credit growth tops 20%; banks pass on the rate rise",
      body: "Bank credit grew 20.3% in the year to 30 Nov 2026, above 20% for the first time since March 2024, while deposits grew 16.8%, a gap of 3.5 points (RBI data, via Free Press Journal, 12 Dec). After the 4 Dec hike SBI raised its repo-linked loan benchmark from 8.15% to 8.65%, PNB, Bank of Baroda and Canara Bank raised theirs by 50 bps, and SBI revised fixed-deposit rates from 15 Dec.",
      impact: "neutral",
      tag: "Credit",
    },
    {
      date: "4 Dec 2026",
      title: "RBI raises the repo rate 50 bps to 6.00%",
      body: "The MPC voted 5-1 for a 50 bps hike (one member preferred 25 bps) and kept its 'calibrated tightening' stance after October inflation of 6.1% breached the 6% upper limit. It projects CPI inflation of 6.3% in Q3 and 6.1% in Q4 FY27 (5.3% for the year) and raised FY27 GDP growth to 7.5%. SDF is now 5.75% and MSF 6.25% (RBI).",
      impact: "neg",
      tag: "Rates",
    },
    {
      date: "4 Dec 2026",
      title: "Banks' margins and bad loans in good shape",
      body: "RBI's policy statement put banks' Sep 2026 gross NPA at 1.52%, capital at 17.63%, net interest margin at 3.22% and return on equity at 13.59%. NBFCs reported gross NPA of 2.65% and capital of 25.05%. RBI also proposed letting banks raise money through general-purpose bonds issued in India, subject to conditions.",
      impact: "pos",
      tag: "Asset quality",
    },
    {
      date: "1 Dec 2026",
      title: "Foreign and fund owners keep buying in",
      body: "RBI approved folding Emirates NBD's Indian branches into RBL Bank from 1 Dec 2026, and on 23 Nov cleared SBI Mutual Fund to hold up to 9.99% of South Indian Bank. The Cabinet approved selling 60.72% of IDBI Bank to a Fairfax company for ₹52,878 Cr on 14 Oct; RBI's approval and an open offer are still pending.",
      impact: "pos",
      tag: "Ownership",
    },
    {
      date: "30 Nov 2026",
      title: "Credit growth holds at 19%",
      body: "Non-food bank credit grew 19.3% in the year to Oct 2026, from 11.1% a year earlier: services 24.3% (with NBFCs among the drivers), industry 18.1%, agriculture 17.6% and personal loans 15.1%. Gold, housing and education loans slowed while vehicle loans stayed in double digits (RBI).",
      impact: "pos",
      tag: "Credit",
    },
    {
      date: "Nov 2026",
      title: "Microfinance shrinks, but repayments are steady",
      body: "CRIF put the microfinance portfolio at ₹3.28L Cr in Sep 2026, down 5% a year, with loans 31-90 and 91-180 days overdue steady at 0.8% each. Average loan size rose 17.5% to about ₹63,000 as lenders favour fewer, larger borrowers (CRIF, 6 Nov 2026).",
      impact: "neutral",
      tag: "Microfinance",
    },
  ],

  overview: {
    headline: "Banks' bad-loan ratio fell from 11.6% in Mar 2018 to 1.52% in Sep 2026",
    narrative: [
      "India's credit system runs through four layers: specialist NBFCs that reach borrowers banks skip (gold, vehicles, micro-loans, small business, affordable homes), deposit-taking banks that fund most of the system, group and state lenders with big balance sheets but no retail deposits, and the RBI, refinancers, bureaus and payment rails underneath.",
      "The 2015-18 bad-loan crisis, mostly corporate loans at public-sector banks, was cleaned up through recapitalisation, insolvency and write-offs. By Sep 2026 banks' gross NPA ratio was 1.52%, net NPA 0.34% and capital 17.63% (RBI); NBFCs' gross NPA was 2.65%.",
      "That clean slate now funds fast growth - credit up about 19% a year - while deposits grow about 16% and RBI has raised the repo rate from 5.25% to 6.00% since October 2026. The question for investors is less about bad loans and more about who has the cheapest, stickiest funding.",
    ],
    chart: {
      title: "Scheduled commercial banks' gross NPA ratio (March-end as first reported in the next FSR; Sep 2026 latest)",
      unit: "% of gross advances",
      source: "RBI Financial Stability Report, ch. II (Jun 2018 to Jun 2026 editions); Sep 2026 from RBI Governor's statement, 4 Dec 2026",
      kind: "series",
      points: [
        { label: "FY18", value: 11.6 },
        { label: "FY21", value: 7.5 },
        { label: "FY22", value: 5.9 },
        { label: "FY23", value: 3.9 },
        { label: "FY24", value: 2.8 },
        { label: "FY25", value: 2.3 },
        { label: "FY26", value: 1.8 },
        { label: "Sep 26", value: 1.52 },
      ],
    },
    snapshot: [
      { label: "Banks' capital adequacy (CRAR), Sep 2026 (RBI)", value: "17.63%", tone: "pos" },
      { label: "Banks' net interest margin and RoA, Sep 2026 (RBI)", value: "3.22%; 1.35%", tone: "pos" },
      { label: "NBFCs' gross NPA and CRAR, Sep 2026 (RBI)", value: "2.65%; 25.05%", tone: "pos" },
      { label: "Bank credit vs deposit growth, 15 Nov 2026 (RBI)", value: "19.3% vs 16.4%", tone: "neg" },
      { label: "Microfinance loans 31-90 days overdue, Sep 2026 (CRIF)", value: "0.8%", tone: "pos" },
      { label: "Repo rate after the 4 Dec 2026 hike (RBI)", value: "6.00%", tone: "neg" },
    ],
  },

  valueChain: [
    { stage: "Specialist lenders", zoneIds: ["consumer_credit", "vehicle_finance", "gold_loans", "microfinance", "msme_lending"], margin: "Highest yields, highest credit costs", moat: "medium", note: "Know-your-borrower and local collection win niches; funding cost and credit cycles decide returns." },
    { stage: "Home finance", zoneIds: ["affordable_housing", "prime_housing"], margin: "Thin spreads in prime, wider in affordable", moat: "medium", note: "Banks set the price of prime home loans; affordable HFCs earn more by underwriting informal incomes." },
    { stage: "Deposit-taking banks", zoneIds: ["large_banks", "psu_banks", "midsize_private", "sfb"], margin: "Spread over the cheapest funding in the system", moat: "high", note: "Current and savings deposits are the moat; the five large banks fund much of the rest of the chain." },
    { stage: "Groups & state lenders", zoneIds: ["diversified_nbfc", "infra_lenders"], margin: "Narrow spreads, very low costs", moat: "medium", note: "Group or sovereign backing lowers funding cost; state lenders grow with government capex." },
    { stage: "Rails & regulators", zoneIds: ["oversight", "credit_rails"], margin: "Fee and licence income, no credit risk", moat: "high", note: "Bureaus, UPI and mandates, POS EMI and core-banking software earn on every loan; RBI sets the rules." },
  ],

  drivers: [
    { title: "Credit demand", metric: "19.3% non-food credit growth", body: "Services (24.3%), industry (18.1%), agriculture (17.6%) and personal loans (15.1%) all grew fast in the year to Oct 2026 (RBI), with NBFCs borrowing heavily from banks; NBFCs' own retail loans grew 21.2%." },
    { title: "Clean balance sheets", metric: "1.52% gross NPA", body: "Banks' bad-loan ratio is near a record low and capital at 17.63% (RBI, Sep 2026), freeing capital to lend and keeping credit costs low." },
    { title: "Funding squeeze", metric: "Deposits 16.4% vs credit 19.3%", body: "Loans are outgrowing deposits by 2.9 points (RBI, 15 Nov 2026), up from 1.2 a year earlier, and fresh deposit rates have risen faster than loan rates - banks with strong current and savings accounts gain; bond-funded NBFCs pay more." },
    { title: "Foreign capital", metric: "~$2.75 bn for 60% of RBL", body: "Emirates NBD, MUFG (₹39,618 Cr for 20% of Shriram), SMBC, Blackstone, IHC and Fairfax (IDBI, pending) are bringing capital and lower funding costs to mid-size lenders." },
  ],
  mix: {
    title: "Microfinance portfolio by lender type, 31 Dec 2025",
    source: "MFIN Micrometer Q3 FY26 (press release, 6 Mar 2026)",
    slices: [
      { label: "NBFC-MFIs", value: 42.1 },
      { label: "Banks", value: 26.7 },
      { label: "SFBs and other NBFCs", value: 31.2 },
    ],
  },

  pestle: {
    political: [
      { point: "The government is selling IDBI Bank and allowing large foreign stakes in private banks and NBFCs.", impact: "pos" },
      { point: "Public-sector banks still carry policy lending (farm, scheme targets) and may face further mergers.", impact: "neutral" },
    ],
    economic: [
      { point: "Credit growth near 19% and GDP growth of 7.9% in Q2 FY27, with 7.5% projected for the year (RBI), support loan demand.", impact: "pos" },
      { point: "Inflation of 6.1% in Oct 2026 led RBI to hike to 6.00%; deposits lag loans, raising funding costs.", impact: "neg" },
    ],
    social: [
      { point: "Rising incomes and formalisation bring first-time borrowers in smaller towns into formal credit.", impact: "pos" },
      { point: "Over-borrowing in microfinance and small personal loans hurt low-income households in 2023-25; the microfinance book is still 5% smaller than a year ago (CRIF, Sep 2026).", impact: "neg" },
    ],
    technological: [
      { point: "UPI, e-mandates, account aggregators and bureau data make instant, low-cost lending possible.", impact: "pos" },
      { point: "Outages, fraud and app-lending abuse draw RBI action (curbs on onboarding, digital-lending rules).", impact: "neg" },
    ],
    legal: [
      { point: "RBI's scale-based NBFC rules and gold-lending directions bring NBFCs closer to bank-like standards.", impact: "neutral" },
      { point: "One RBI order - a risk-weight change or a lending embargo - can reprice a segment overnight.", impact: "neg" },
    ],
    environmental: [
      { point: "Renewable and green-hydrogen lending (IREDA, PFC, REC) grows with India's energy transition.", impact: "pos" },
      { point: "El Niño, low reservoirs and other climate events hit farm incomes and rural repayments; RBI said on 4 Dec 2026 that strong El Niño conditions are likely to weigh on the rabi crop and rural demand.", impact: "neg" },
    ],
  },

  beneficiaries: [
    { key: "hdfcBank", tier: "core", why: "Largest private deposit base and home-loan book; gains when funding is scarce." },
    { key: "icicibank", tier: "core", why: "Strong deposits and low credit costs across retail and business banking." },
    { key: "sbi", tier: "core", why: "Largest bank by deposits and loans; repo-linked book and cheapest funding." },
    { key: "kotak", tier: "direct", why: "High capital and affluent deposit base, with growth unlocked after RBI's curbs ended." },
    { key: "bajfinance", tier: "direct", why: "Scale leader in consumer credit, but NBFC funding feels rate hikes." },
    { key: "shriramfin", tier: "direct", why: "Used-vehicle and MSME leader with MUFG capital lowering funding costs." },
    { key: "muthootFinance", tier: "direct", why: "Gold-loan leader that gains when unsecured lending turns risky." },
    { key: "auBank", tier: "indirect", why: "Largest SFB on the path to a universal bank licence." },
    { key: "pfc", tier: "indirect", why: "Grows with power and renewable capex at near-sovereign funding cost." },
  ],

  companyNews: [
    { key: "rblBank", date: "Dec 2026", development: "Emirates NBD's Indian branches became RBL Bank branches from 1 Dec 2026 under an RBI-sanctioned scheme (approved 16 Oct), after Emirates NBD took 60% for about $2.75 bn in Jun 2026.", impact: "The first foreign bank to fold its Indian business into a listed Indian bank it controls.", tone: "pos" },
    { key: "southIndianBank", date: "Nov 2026", development: "RBI approved SBI Mutual Fund acquiring up to 9.99% of the bank (communicated 23 Nov 2026); price and timing were not disclosed.", impact: "Domestic funds are also taking larger stakes in old private banks.", tone: "neutral" },
    { key: "idbiBank", date: "Oct 2026", development: "Cabinet approved the sale of 60.72% to a Fairfax company for ₹52,878 Cr at ₹81 a share; RBI approval and an open offer follow, with completion targeted in FY27.", impact: "The biggest privatisation of a bank yet; Fairfax must merge or exit CSB Bank within two years of signing.", tone: "neutral" },
    { key: "sammaan", date: "May 2026", development: "IHC, through Avenir Investment, became promoter and controlling shareholder after a ~₹8,850 Cr investment and open offer.", impact: "Foreign strategic capital rescuing a legacy wholesale lender.", tone: "pos" },
    { key: "shriramfin", date: "Apr 2026", development: "MUFG Bank completed a ₹39,618 Cr preferential investment for 20% at ₹840.93 a share.", impact: "Largest foreign investment in an Indian NBFC; lowers its capital and funding cost.", tone: "pos" },
    { key: "manappuram", date: "Apr 2026", development: "Bain Capital completed its preferential investment (Mar) and ₹236-a-share open offer (Apr), taking joint control with the founders after RBI approval.", impact: "Private equity backing the gold-loan model.", tone: "pos" },
  ],

  risks: [
    { risk: "More rate hikes (inflation is projected above 6% through Q4 FY27) and a deposit squeeze raise funding costs, hitting NBFCs and HFCs first", mitigant: "Repo-linked bank loans re-price up; strong NBFCs have AAA ratings and group backing", severity: "high" },
    { risk: "Unsecured and microfinance defaults return after fast personal-loan growth", mitigant: "MFIN guardrails, RBI's 2023 risk-weight tools, shift to secured loans", severity: "high" },
    { risk: "Regulatory shocks: risk-weight changes, embargoes on lenders, ownership limits", mitigant: "High system capital (17.63%) and diversified lenders", severity: "medium" },
    { risk: "Corporate and infrastructure stress as the capex cycle peaks", mitigant: "Bad loans at a multi-decade low; insolvency code and ARCs for resolution", severity: "medium" },
  ],
  outlook: {
    bull: "Inflation eases from early 2027 so RBI stops at 6.00%; credit keeps growing in the high teens, bad loans stay near lows and foreign capital keeps re-rating mid-size banks and NBFCs.",
    base: "Credit growth eases toward the mid-teens as the 75 bps of hikes pass through; large banks with strong deposits hold returns, NBFC spreads narrow for a few quarters and credit costs drift up from very low levels.",
    bear: "Rates rise further while deposits lag, unsecured and microfinance defaults return and RBI tightens rules again - NBFCs and SFBs take the losses and lending slows.",
  },
  reading: [
    { title: "Monetary Policy Statement: resolution of the MPC, 2-4 December 2026", source: "Reserve Bank of India", url: "https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=64116", year: "2026" },
    { title: "Governor's Statement, 4 December 2026", source: "Reserve Bank of India", url: "https://www.rbi.org.in/scripts/BS_PressReleaseDisplay.aspx?prid=64117", year: "2026" },
    { title: "Sectoral Deployment of Bank Credit - October 2026", source: "Reserve Bank of India", url: "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64074", year: "2026" },
    { title: "Financial Stability Report, June 2026", source: "Reserve Bank of India", url: "https://rbi.org.in/scripts/PublicationReportDetails.aspx?ID=1325", year: "2026" },
    { title: "Micrometer Q3 FY26 press release", source: "Microfinance Industry Network (MFIN)", url: "https://mfinindia.org/assets/upload_image/news/pdf/Micrometer%20Q3%20FY%2025-26%20Press%20Release.pdf", year: "2026" },
  ],
};
