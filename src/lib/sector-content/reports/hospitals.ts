import type { SectorReport } from "./types";

export const hospitals: SectorReport = {
  slug: "hospitals",
  title: "India Hospitals & Healthcare",
  subtitle: "Beds, labs, medtech and the payers behind them - a market moving to insurance and listed chains",
  asOf: "Dec 2026",

  stance: {
    label: "Positive, with a regulatory overhang",
    tone: "pos",
    line: "Fuller beds, insurance and rising revenue per bed gave large listed chains about 17-40% revenue growth in the Sep 2026 quarter; the Supreme Court order on medicine mark-ups, still pending in early Dec, and a wave of new beds are the things to watch.",
  },
  keyStats: [
    { label: "Healthcare delivery market, FY25", value: "~₹7L Cr", sub: "10-12% CAGR to FY30 (Crisil)" },
    { label: "Health insurance premium, FY26", value: "~₹1.37L Cr", sub: "up from ~₹1.17L Cr in FY25 (General Insurance Council)" },
    { label: "Beds per 10,000 people", value: "~16", sub: "~14 outside metros (Crisil, FY26)" },
    { label: "Bed occupancy, large chains, Q2 FY27", value: "~67-77%", sub: "up 1-4 points at Apollo, Medanta, Aster, Fortis (company results, Nov 2026)" },
  ],
  thesis: [
    {
      title: "Scarce beds, rising acuity",
      body: "India has about 16 beds per 10,000 people and listed chains hold only about a fifth of the market. In the Sep 2026 quarter occupancy rose at most large chains and revenue per occupied bed (ARPOB) grew about 7-15% where reported (Fortis, Yatharth, KIMS, Rainbow); mature hospitals earn 25%+ margins.",
    },
    {
      title: "Insurance is becoming the main payer",
      body: "Health premiums grew ~17% in FY26 after retail policies became GST-free, and CGHS rates were revised for the first time in ~15 years. More patients can pay, and payments are steadier - but payers also push back on prices.",
    },
    {
      title: "Supply and regulation are the tests",
      body: "Listed chains are adding beds at a record pace - new hospitals already pulled KIMS's occupancy to 54% and its margin down in the Sep 2026 quarter - while the Supreme Court weighs a cap on hospital medicine mark-ups. Occupancy, ramp-up and pricing freedom will separate winners.",
    },
  ],

  developments: [
    {
      date: "Dec 2026",
      title: "Fortis to buy Gleneagles India from its parent",
      body: "On 7 Dec Fortis said it will buy about 99.2% of Gleneagles Healthcare India from an arm of its promoter IHH for about ₹2,182 Cr in new shares, at an enterprise value of about ₹2,333 Cr: six hospitals with about 900 beds in Mumbai, Bengaluru, Hyderabad and Chennai, five of which Fortis already manages. IHH will also put in ₹2,000 Cr of cash for new shares, taking its stake to about 35.4% from 31.2%; public shareholders and regulators must approve (DSIJ, 7 Dec; Indian Pharma Post, 8 Dec).",
      impact: "neutral",
      tag: "Consolidation",
    },
    {
      date: "Nov 2026",
      title: "Sep-quarter results: fuller beds, new-hospital drag",
      body: "Occupancy rose at Apollo (73% from 69%), Medanta (67% from 64%), Aster (68% from 65%) and Fortis (72%), and Medanta's Noida hospital broke even within a year. Chains opening many new beds - KIMS, Rainbow, Narayana's UK arm - saw margins narrow (company results, Oct-Nov 2026).",
      impact: "pos",
      tag: "Results",
    },
    {
      date: "Oct 2026",
      title: "Paras Healthcare lists",
      body: "The ₹1,450 Cr IPO listed on 28 Oct at ₹720 on NSE (PARASHLTH), about 4% above the ₹693 issue price - adding a Bihar and north India chain to the listed set.",
      impact: "neutral",
      tag: "Listing",
    },
    {
      date: "Oct 2026",
      title: "Supreme Court reserves order on medicine mark-ups",
      body: "On 27 Oct the bench criticised mark-ups of up to ten times on cancer drugs - one injection costing about ₹11,000 billed at ₹1.3 lakh - and asked why the 30% trade-margin cap on them is not wider, then reserved its order (Bar & Bench, Business Standard). No order had been reported by early Dec 2026.",
      impact: "neg",
      tag: "Regulation",
    },
    {
      date: "Aug 2026",
      title: "Manipal Hospitals lists",
      body: "Manipal Health Enterprises listed on 5 Aug after a ₹9,275 Cr IPO (subscribed ~4.9x); most of the ~₹8,000 Cr fresh issue repays group borrowings, and part buys out minority holders in Sahyadri Hospitals.",
      impact: "pos",
      tag: "Listing",
    },
    {
      date: "Jul 2026",
      title: "ICRA sees 13-15% hospital revenue growth in FY27",
      body: "ICRA expects strong demand and a 6-8% rise in ARPOB to drive 13-15% revenue growth for its hospital sample in FY2027 and 15-17% in FY2028.",
      impact: "pos",
      tag: "Outlook",
    },
  ],

  overview: {
    narrative: [
      "Crisil sizes India's healthcare delivery market at ~₹7L Cr in FY25, growing 10-12% a year to ₹11.2-12.2L Cr by FY30; inpatient care is 71-72% of the value. Listed chains hold about a fifth of it, so consolidation still has a long way to run.",
      "The chain links hospitals to specialty networks, pharmacies, labs and scanners, the medtech companies that equip them, and the insurers and government schemes that pay. Insurance and schemes now pay most private inpatient bills.",
      "The next two years are about filling the beds being built, holding pricing as insurers and courts push back, and integrating a wave of mergers and new listings (Manipal, Aster-Quality Care, Paras). In the Sep 2026 quarter mature chains filled more beds while those opening many new hospitals saw margins dip.",
    ],
    chart: {
      title: "India health insurance premium",
      unit: "₹ '000 Cr",
      source: "IRDAI annual reports (FY20-FY24); General Insurance Council via Business Standard and Cafemutual (FY25-FY26)",
      points: [
        { label: "FY20", value: 51.6 },
        { label: "FY21", value: 58.6 },
        { label: "FY22", value: 73.6 },
        { label: "FY23", value: 90.7 },
        { label: "FY24", value: 107.7 },
        { label: "FY25", value: 117 },
        { label: "FY26", value: 137 },
      ],
    },
    snapshot: [
      { label: "Delivery market growth, FY25-30 (Crisil)", value: "10-12% CAGR", tone: "pos" },
      { label: "Listed chains' share of market (Crisil)", value: "~20%", tone: "pos" },
      { label: "Hospital ARPOB growth, FY27E (ICRA)", value: "6-8%", tone: "pos" },
      { label: "PM-JAY hospital admissions, to Aug 2026 (NHA)", value: "13.25 crore, worth ₹2.03L Cr", tone: "pos" },
      { label: "GST on individual health policies", value: "Nil since 22 Sep 2025", tone: "pos" },
      { label: "Hospital medicine mark-up case", value: "Order reserved 27 Oct 2026; pending in early Dec", tone: "neg" },
    ],
  },

  valueChain: [
    { stage: "Medtech & consumables", zoneIds: ["devices", "consumables"], margin: "15-30% EBITDA", moat: "medium", note: "Global majors dominate high-end equipment; Indian makers lead in disposables and gain in implants." },
    { stage: "Labs & imaging", zoneIds: ["diagnostics", "imaging"], margin: "20-30% EBITDA", moat: "medium", note: "Asset-light labs earn high returns but face price wars; imaging is capital-heavy but sticky." },
    { stage: "Hospital chains", zoneIds: ["chains"], margin: "20-30% EBITDA (mature)", moat: "high", note: "Land, doctors and brand are hard to copy; new hospitals lose money for 2-3 years." },
    { stage: "Specialty networks", zoneIds: ["specialty"], margin: "18-28% EBITDA", moat: "medium", note: "Repeatable formats scale fast; more cash-paid and doctor-dependent." },
    { stage: "Pharmacy", zoneIds: ["pharmacy"], margin: "3-9% EBITDA (retail)", moat: "low", note: "Thin-margin scale game outside hospitals; hospital pharmacy margins are under court scrutiny." },
    { stage: "Payers & platforms", zoneIds: ["insurers", "healthtech"], margin: "Combined ratio ~95-105%", moat: "medium", note: "Retail health insurance is profitable for focused players; platforms are mostly pre-profit." },
  ],

  drivers: [
    { title: "Bed scarcity", metric: "~16 beds / 10,000", body: "Far below global norms, especially outside metros, so well-run new hospitals still fill up - the question is how fast." },
    { title: "Insurance penetration", metric: "~17% premium growth, FY26", body: "GST-free retail policies and employer cover widen the paying base and shift bills away from cash and slow schemes." },
    { title: "Government schemes", metric: "13.25 crore admissions", body: "PM-JAY (extended to everyone 70+ in Oct 2024) and the revised CGHS rates bring paying volume to private hospitals." },
    { title: "Higher acuity", metric: "ARPOB +6-8% (ICRA); 7-15% at some chains, Q2 FY27", body: "Oncology, transplants, robotic surgery and medical tourism raise revenue per bed faster than inflation." },
  ],
  mix: {
    title: "Who pays: payor mix of India's largest chain (Manipal), FY26",
    source: "Manipal Health Enterprises RHP (Jul 2026), via ICICI Direct",
    slices: [
      { label: "Insurers and TPAs", value: 50 },
      { label: "Cash (out of pocket)", value: 30 },
      { label: "Government schemes & others", value: 20 },
    ],
  },

  pestle: {
    political: [
      { point: "Strong policy push on access: PM-JAY for the poor and all 70+ citizens, revised CGHS rates, Ayushman Bharat Digital Mission.", impact: "pos" },
      { point: "Healthcare prices are politically sensitive; states and courts can cap procedures, medicines and consumables.", impact: "neg" },
    ],
    economic: [
      { point: "Rising incomes and insurance shift spending to private hospitals; delivery market growing 10-12% a year.", impact: "pos" },
      { point: "Heavy bed additions raise capex and leverage, new hospitals dilute returns for years, and the RBI's repo rise to 6.00% (4 Dec 2026) makes borrowing dearer.", impact: "neutral" },
    ],
    social: [
      { point: "Ageing and chronic disease (diabetes, cancer, heart disease) raise demand for complex care.", impact: "pos" },
      { point: "Affordability and trust in private hospital billing remain public concerns.", impact: "neg" },
    ],
    technological: [
      { point: "Robotic surgery, advanced radiation and genomics lift acuity and ARPOB.", impact: "pos" },
      { point: "Digital health IDs and the National Health Claims Exchange can speed cashless claims.", impact: "pos" },
    ],
    legal: [
      { point: "Supreme Court case on hospital medicine mark-ups (Kishan Chand Jain), order reserved 27 Oct 2026 and pending in early Dec.", impact: "neg" },
      { point: "NPPA price caps on stents and knee implants; Clinical Establishments Act rate-setting powers.", impact: "neg" },
    ],
    environmental: [
      { point: "Biomedical-waste and emission norms add operating cost.", impact: "neutral" },
      { point: "Heatwaves, air pollution and vector-borne disease raise seasonal admissions.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "apolloHosp", tier: "core", why: "Largest chain plus pharmacy, diagnostics and digital; occupancy rose to 73% in the Sep 2026 quarter." },
    { key: "maxHealth", tier: "core", why: "Highest-occupancy large chain with brownfield bed growth and rising international patients." },
    { key: "manipal", tier: "core", why: "Largest bed network (~13,000 licensed beds), with room to add capacity on existing campuses." },
    { key: "fortis", tier: "core", why: "Margin recovery, bolt-on acquisitions and a CGHS beneficiary; owns Agilus labs." },
    { key: "medanta", tier: "direct", why: "High-acuity brand expanding into under-served north and east India." },
    { key: "narayana", tier: "direct", why: "Low-cost, high-volume model plus dollar and sterling earnings and its own insurance arm." },
    { key: "asterDm", tier: "direct", why: "Merger with Quality Care creates a top-three chain in south and central India." },
    { key: "starHealth", tier: "indirect", why: "Largest standalone health insurer; grows as retail cover spreads." },
    { key: "lalPath", tier: "indirect", why: "Asset-light lab leader that grows with testing volumes and preventive health." },
    { key: "polyMedicure", tier: "indirect", why: "Indian medtech leader whose disposables grow with every admission." },
  ],

  companyNews: [
    { key: "apolloHosp", date: "Nov 2026", development: "Q2 FY27 occupancy rose to 73% from 69%, inpatient volumes grew about 14% and international patient revenue about 37% (company results, 4 Nov).", impact: "The largest chain is filling existing beds faster than it adds new ones.", tone: "pos" },
    { key: "medanta", date: "Nov 2026", development: "Q2 FY27 inpatient volumes rose about 30% with census beds at 3,115 (from 2,658) and occupancy at 67%; the Noida hospital broke even within its first year (company results).", impact: "Shows well-placed new hospitals in under-served regions can ramp up quickly.", tone: "pos" },
    { key: "kims", date: "Nov 2026", development: "Q2 FY27 beds rose to 5,605 from 4,560 and ARPOB about 15%, but occupancy slipped to about 54% and EBITDA margin fell to about 17% from about 20% (company results).", impact: "The cost of the bed-addition wave shows up first at the fastest builders.", tone: "neutral" },
    { key: "manipal", date: "Nov 2026", development: "Q2 FY27 revenue rose about 37% with EBITDA margin about 26% and occupancy about 70%; profit dipped on a one-time fee for repaying debentures early with IPO money (company results, 13 Nov).", impact: "The largest bed network is deleveraging after its Aug 2026 listing.", tone: "pos" },
    { key: "maxHealth", date: "Oct 2026", development: "Q2 FY27 gross revenue rose ~20% and network profit ~10% on higher bed occupancy (about 77%), with international patient revenue up 33% (company results).", impact: "Shows demand holding up even as new beds open.", tone: "pos" },
    { key: "starHealth", date: "Oct 2026", development: "Q2 FY27 gross written premium grew 19% with an underwriting profit - the fifth straight quarter of improvement (company results).", impact: "A healthier main retail insurer supports insurance-led demand for hospitals.", tone: "pos" },
  ],

  risks: [
    { risk: "Supreme Court or NPPA cap on hospital medicine and consumable margins", mitigant: "Repricing of procedure packages; brokers expect much of the hit to be offset", severity: "high" },
    { risk: "Too many new beds in the same metro markets (KIMS occupancy 54% in Q2 FY27 as beds rose ~23%)", mitigant: "Brownfield additions on proven campuses; expansion into under-served states", severity: "medium" },
    { risk: "Insurer and government pushback on rates and slow scheme payments", mitigant: "Higher insured share; CGHS revision; NABH accreditation premiums", severity: "medium" },
    { risk: "Doctor and nurse shortages raising costs", mitigant: "Training programmes, nursing colleges and hub-and-spoke networks", severity: "medium" },
  ],
  outlook: {
    bull: "Insurance keeps spreading, the court's order is mild, and new beds fill quickly - listed chains compound revenue at mid-to-high teens with rising margins.",
    base: "Revenue grows 13-15% (ICRA) on 6-8% ARPOB growth; new-bed drag and some pricing curbs hold margins roughly flat while consolidation continues.",
    bear: "A hard cap on medicine and consumable margins plus a glut of new metro beds cut occupancy and margins, and valuations de-rate.",
  },
  reading: [
    { title: "Hospitals: strong demand and 6-8% ARPOB rise to support 13-15% revenue growth in FY2027", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7044", year: "2026" },
    { title: "Manipal Health Enterprises RHP (industry chapter by Crisil)", source: "SEBI", url: "https://www.sebi.gov.in/filings/public-issues/jul-2026/manipal-health-enterprises-limited-rhp_103034.html", year: "2026" },
    { title: "Ayushman Bharat PM-JAY", source: "National Health Authority", url: "https://nha.gov.in/PM-JAY" },
    { title: "Handbook of Indian insurance statistics", source: "IRDAI", url: "https://irdai.gov.in/handbook-of-indian-insurance" },
    { title: "Healthcare industry in India", source: "IBEF", url: "https://www.ibef.org/industry/healthcare-india" },
  ],
};
