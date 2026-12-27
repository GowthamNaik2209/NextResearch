import type { SectorReport } from "./types";

export const chemicals: SectorReport = {
  slug: "chemicals",
  title: "India Chemicals & Agrochem",
  subtitle: "Who makes India's chemicals and farm inputs, and who earns on them - from refiners and terminals through commodity and specialty chemistry to crop protection, fertilisers and seeds",
  asOf: "Dec 2026",

  stance: {
    label: "Split cycle: shortage winners, farm-input losers",
    tone: "neutral",
    line: "The Gulf shipping disruption has lifted Indian makers with their own feedstock chains (phenol, fluorine, pyridine) while squeezing fertiliser margins, and a weak monsoon plus global destocking keep agrochem under pressure.",
  },
  keyStats: [
    { label: "Strait of Hormuz", value: "Severely disrupted since Mar 2026", sub: "traffic about 80% below pre-war in the week to 16 Dec; threat level severe (UKMTO, JMIC)" },
    { label: "P&K subsidy, rabi 2026-27", value: "₹62,370 Cr", sub: "about 64% above rabi 2025-26 (Cabinet, 11 Nov 2026)" },
    { label: "2026 monsoon rainfall", value: "12.6% below normal", sub: "weakest since 2015 (IMD, Jun-Sep)" },
    { label: "Rabi area sown, 18 Dec 2026", value: "~554 lakh ha", sub: "about 5.6% below a year earlier (Agriculture Ministry data, via press)" },
  ],
  thesis: [
    {
      title: "Own chemistry wins when Asia is short",
      body: "Asian crackers and chemical plants depend on Gulf naphtha and gas. With shipping through the Strait of Hormuz severely disrupted since Mar 2026, Indian makers with integrated chains - phenol and acetone, benzene derivatives, pyridines, fluorine - sold more at better spreads: Deepak Nitrite's Sep 2026 quarter profit was 3.3 times a year earlier and Navin Fluorine's rose 82%.",
    },
    {
      title: "Fertiliser makers carry the Gulf shock",
      body: "India's urea plants run on imported LNG, about 86% of it from West Asia, and phosphate makers import their acid, ammonia and sulphur. Gas cuts in Mar 2026 dropped urea output by about 30%, and in the Sep 2026 quarter Coromandel's and Paradeep's profits fell sharply as costs ran ahead of subsidy rates.",
    },
    {
      title: "Agrochem is still in a down-cycle",
      body: "Global crop-protection companies are destocking while patents expire and Chinese generics cut prices, and the 2026 monsoon was the weakest since 2015. PI Industries' agchem exports fell 18% in the Sep 2026 quarter and rabi sowing still trailed last year by 5.6% on 18 Dec. Recovery needs both a normal monsoon and innovators restocking.",
    },
  ],

  developments: [
    {
      date: "22 Dec 2026",
      title: "Anti-dumping duty on Chinese R-125 refrigerant gas",
      body: "The Finance Ministry imposed a five-year anti-dumping duty of US$92 to US$1,335 a tonne on R-125, a refrigerant gas component, from China. SRF and Gujarat Fluorochemicals, India's only producers, had filed the complaint (Free Press Journal; Indian Chemical News, 23 Dec).",
      impact: "pos",
      tag: "Trade",
    },
    {
      date: "20 Dec 2026",
      title: "Hormuz traffic falls to about 80% below pre-war",
      body: "UKMTO put shipping through the Strait of Hormuz about 80% below pre-war levels in the week of 10-16 Dec, with 174 confirmed crossings, down from about 65% below in mid-Nov. The joint maritime centre (JMIC) kept its threat level at severe on 20 Dec (Gulf News, 20 Dec; A News, 11 Dec).",
      impact: "neg",
      tag: "Feedstock",
    },
    {
      date: "18 Dec 2026",
      title: "Rabi sowing gap narrows to 5.6%",
      body: "Rabi crops covered 554.06 lakh ha by 18 Dec 2026, 5.6% below a year earlier, against a gap of 8.7% a week before. Wheat was 6.7% lower at 281.98 lakh ha and pulses 9.3% lower, while oilseeds were 5% higher (Agriculture Ministry data, via Kedia Advisory and AgroSpectrum).",
      impact: "neutral",
      tag: "Monsoon",
    },
    {
      date: "14 Dec 2026",
      title: "India and the US conclude an interim trade deal",
      body: "At the G20 summit in Florida the two governments said they had concluded an interim trade agreement. Reported terms cap the US tariff on eligible Indian goods at 17%, against 25% without a deal, and keep generic medicines duty free; chemicals were not singled out. It takes effect only after the final text is signed and both sides complete legal steps, and the final rate depends on a US excess-capacity probe (Khaleej Times; Gulf News, 15 Dec).",
      impact: "neutral",
      tag: "Trade",
    },
    {
      date: "Nov 2026",
      title: "Duties on Chinese chemicals widen",
      body: "From 30 Nov 2026 the anti-dumping duty on glufosinate (a herbicide) from China rose to US$5,004 a tonne from US$2,998 (CBIC notifications 29-30/2026), after a duty on Chinese titanium dioxide in Oct. DGTR opened five new probes in Oct, including persulphates and clavulanic acid from China.",
      impact: "pos",
      tag: "Trade",
    },
    {
      date: "Nov 2026",
      title: "Cabinet raises the rabi fertiliser subsidy",
      body: "On 11 Nov 2026 the Cabinet approved nutrient-based subsidy rates for rabi 2026-27 (1 Oct 2026 to 31 Mar 2027) with an outlay of about ₹62,370 Cr, ₹24,417 Cr more than a year earlier, citing global prices of urea, DAP and sulphur.",
      impact: "pos",
      tag: "Subsidy",
    },
  ],

  overview: {
    headline: "Fertiliser subsidy was budgeted at ₹1.71L Cr for FY27 - before the Gulf disruption raised import costs",
    narrative: [
      "India's chemical chain has four layers: refiners, gas companies and terminals that supply and move the base molecules; commodity makers of soda ash, caustic soda, polymers and nitrates; specialty makers of intermediates, fluorochemicals, pigments, adhesives and contract molecules; and the crop-protection, fertiliser and seed companies that sell to farmers.",
      "Two shocks hit in 2026. Shipping through the Strait of Hormuz was severely disrupted from March - about 80% below pre-war levels in mid-Dec, from about 65% below in mid-Nov (UKMTO) - cutting Gulf LNG, naphtha, LPG, urea and sulphur, which helped Indian specialty makers with their own chains but raised fertiliser costs. Then the monsoon ended 12.6% short, the weakest since 2015, hurting crop-protection and seed sales.",
      "The government absorbs much of the farm-input shock through the fertiliser subsidy, so its size each season decides fertiliser makers' margins; elsewhere, spreads against Chinese prices decide who earns.",
    ],
    chart: {
      title: "Union fertiliser subsidy (urea plus nutrient-based), by fiscal year",
      unit: "₹ thousand crore",
      source: "Lok Sabha unstarred question 2229 (1 Aug 2025) for FY22-FY25 disbursed; Union Budget 2026-27 for FY26 revised and FY27 budget estimates",
      kind: "series",
      points: [
        { label: "FY22", value: 157.6 },
        { label: "FY23", value: 254.8 },
        { label: "FY24", value: 195.4 },
        { label: "FY25", value: 177.1 },
        { label: "FY26RE", value: 186.5 },
        { label: "FY27BE", value: 170.8, projected: true },
      ],
    },
    snapshot: [
      { label: "Asian LNG spot price (JKM), late Nov 2026 (JOGMEC)", value: "about US$26-27/MMBtu, from ~US$31 in Oct", tone: "neutral" },
      { label: "Fertiliser plants' LNG from West Asia (Outlook Business, May 2026)", value: "about 86%", tone: "neg" },
      { label: "Urea output lost in Mar 2026 (FAO)", value: "about 0.8 MT, nearly 30%", tone: "neg" },
      { label: "Rabi area sown, 18 Dec 2026 (Agriculture Ministry, via press)", value: "about 554 lakh ha, 5.6% below last year", tone: "neg" },
      { label: "Reservoir storage, late Sep 2026 (DSIJ)", value: "about 70%, vs 79% a year earlier", tone: "neg" },
      { label: "HFC production freeze under the Kigali Amendment", value: "2028, on a 2024-26 baseline", tone: "neutral" },
    ],
  },

  valueChain: [
    { stage: "Feedstock & logistics", zoneIds: ["feedstock", "terminals"], margin: "Refining and gas margins; steady terminal fees", moat: "high", note: "Refiners and gas companies set the cost base; Gulf supply is the swing factor in 2026." },
    { stage: "Commodity chemicals", zoneIds: ["chlor_alkali", "petchem", "explosives"], margin: "Spread over feedstock and power", moat: "low", note: "Scale, captive power and own feedstock decide who earns; prices follow China and the Gulf." },
    { stage: "Specialty intermediates & fluorine", zoneIds: ["intermediates", "fluorochem", "carbon_colour"], margin: "Above-commodity spreads when Asia is short", moat: "medium", note: "Own processes and integrated chains protect margins; Chinese dumping is the main threat." },
    { stage: "Contract & consumer chemistry", zoneIds: ["custom_synthesis", "consumer_specialty"], margin: "Highest margins in the chain", moat: "high", note: "Innovator contracts and consumer brands are hard to copy; contract work is cyclical with innovators' stocks." },
    { stage: "Farm inputs", zoneIds: ["crop_protection", "fertilisers", "seeds"], margin: "Brands earn well; fertilisers earn a regulated return", moat: "medium", note: "Monsoon, subsidy rates and channel inventory drive returns." },
  ],

  drivers: [
    { title: "Gulf feedstock shock", metric: "Hormuz disrupted since Mar 2026", body: "Gulf LNG, naphtha, LPG, urea and sulphur are short; Asian rivals cut output, Indian integrated makers gained share and fertiliser costs rose." },
    { title: "Monsoon and farm demand", metric: "12.6% rainfall deficit; rabi sowing -5.6%", body: "The weakest monsoon since 2015 cut crop-protection volumes and raised channel stock; rabi sowing still trailed last year on 18 Dec, though the gap is narrowing, with reservoirs below normal." },
    { title: "China's export pricing", metric: "Glufosinate duty raised to US$5,004/t (30 Nov 2026)", body: "Chinese overcapacity set Indian spreads in 2023-25; anti-dumping duties on Chinese chemicals (glufosinate, titanium dioxide, R-125 refrigerant gas) and the 2026 supply squeeze have lifted them for now." },
    { title: "Fertiliser subsidy", metric: "₹62,370 Cr for rabi 2026-27", body: "The nutrient-based subsidy decides whether phosphate makers' margins recover from the Sep 2026 squeeze; urea makers earn a regulated return." },
  ],
  mix: {
    title: "Where India's urea comes from (annual consumption about 40 MT)",
    source: "Outlook Business, 5 May 2026",
    slices: [
      { label: "Made in India", value: 75 },
      { label: "Imported", value: 25 },
    ],
  },

  pestle: {
    political: [
      { point: "The Centre raised the rabi 2026-27 P&K subsidy by about 64% to shield farmers from global prices.", impact: "pos" },
      { point: "War in the Gulf and the Hormuz disruption leave India's gas and fertiliser imports hostage to diplomacy.", impact: "neg" },
    ],
    economic: [
      { point: "Asian supply cuts lifted Indian specialty spreads and the rupee's fall helps exporters.", impact: "pos" },
      { point: "LNG, ammonia, sulphur and VAM costs rose faster than many makers could pass on.", impact: "neg" },
    ],
    social: [
      { point: "Farm labour shortages push farmers toward herbicides and hybrid seeds.", impact: "pos" },
      { point: "A weak monsoon cuts rural incomes and farm-input spending.", impact: "neg" },
    ],
    technological: [
      { point: "Catalytic and continuous processes give Indian makers a cost edge in niche molecules.", impact: "pos" },
      { point: "Fluorine, nitration and chlorination are hazardous; plant accidents still happen.", impact: "neg" },
    ],
    legal: [
      { point: "Anti-dumping duties on Chinese glufosinate (raised 30 Nov 2026), R-125 refrigerant gas (22 Dec 2026) and titanium dioxide (Oct 2026) protect domestic makers; a phenol probe is open until about Mar 2027.", impact: "pos" },
      { point: "Pesticide bans, EU PFAS rules and the 2028 HFC freeze constrain some products.", impact: "neutral" },
    ],
    environmental: [
      { point: "Green ammonia contracts for fertiliser plants reduce LNG dependence over time.", impact: "pos" },
      { point: "Effluent rules in Gujarat and Maharashtra clusters delay expansions.", impact: "neg" },
    ],
  },

  beneficiaries: [
    { key: "deepakNitrite", tier: "core", why: "Largest Indian phenol and acetone maker; gains most while Asian supply is short." },
    { key: "aarti", tier: "core", why: "Benzene-chain leader with new capacity commissioned in Sep 2026." },
    { key: "navinfluor", tier: "core", why: "Firm refrigerant prices and new HFC capacity before the 2028 freeze." },
    { key: "srf", tier: "direct", why: "Refrigerants, fluoropolymers and innovator chemistry in one company." },
    { key: "jubilantIngrevia", tier: "direct", why: "Pyridine leader with record revenue and wider margins in 2026." },
    { key: "clean", tier: "direct", why: "Own catalytic processes and a new HALS business growing exports." },
    { key: "solar", tier: "direct", why: "Mining explosives leader that grows with coal and infrastructure." },
    { key: "pidilite", tier: "indirect", why: "Brand pricing power and double-digit volume growth despite input costs." },
    { key: "chambal", tier: "indirect", why: "Regulated urea return is protected; gains if gas supply normalises." },
    { key: "piind", tier: "indirect", why: "Largest custom-synthesis exporter; first to recover when innovators restock." },
  ],

  companyNews: [
    { key: "deepakNitrite", date: "Oct 2026", development: "Q2 FY27 profit rose about 235% and EBITDA margin reached about 21% from 12%, led by phenolics; profit included government incentive income (company results).", impact: "Shows how much Indian phenol makers gain while Asian supply is short.", tone: "pos" },
    { key: "navinfluor", date: "Nov 2026", development: "Q2 FY27 profit rose about 82% on firm HFC prices; HFC capacity equal to 15,000 t a year of R-32 is due in Q3 FY27 (company results).", impact: "Indian fluorine makers are adding refrigerant capacity before the 2028 Kigali freeze.", tone: "pos" },
    { key: "srf", date: "Oct 2026", development: "Q2 FY27 revenue rose about 35% and profit about 31%; chemicals revenue grew about 25% and the 15-20% chemicals growth guidance was kept (company results, 21 Oct).", impact: "Fluorochemicals and specialty chemistry are carrying diversified makers.", tone: "pos" },
    { key: "piind", date: "Nov 2026", development: "Q2 FY27 revenue fell 9% and adjusted profit about 70%; agchem exports fell 18% while domestic agri and pharma grew 19-20% (company results).", impact: "Custom synthesis for global innovators is still in a down-cycle.", tone: "neg" },
    { key: "coromandel", date: "Oct 2026", development: "Q2 FY27 revenue rose 6% but profit fell about 34% as raw-material costs outran subsidies; management put industry NPK volumes about 40% lower in the quarter, while its phosphatic share rose to 19% (company results).", impact: "Phosphate makers' margins hinge on subsidy rates keeping pace with costs.", tone: "neg" },
    { key: "upl", date: "Nov 2026", development: "Q2 FY27 revenue slipped 1% while EBITDA rose 5% and reported profit fell about 26%; Advanta agreed to buy Egypt's Misr Hytech Seed for about US$110 mn, closing by 31 Jan 2027 (company release, 2 Nov).", impact: "Seeds are carrying the group while crop protection is weak.", tone: "neutral" },
  ],

  risks: [
    { risk: "The Hormuz disruption lasts into 2027, keeping LNG, ammonia and sulphur short and costly", mitigant: "Higher subsidy rates, urea import tenders and non-Gulf LNG contracts", severity: "high" },
    { risk: "Chinese overcapacity floods markets once feedstock returns, collapsing spreads again", mitigant: "Anti-dumping duties, innovator contracts and own-process cost advantages", severity: "high" },
    { risk: "A second weak monsoon in 2027 hits crop protection, seeds and fertiliser volumes", mitigant: "Export and contract businesses; subsidised fertiliser prices hold demand", severity: "medium" },
    { risk: "Plant fires, explosions or gas leaks in hazardous chemistry", mitigant: "Insurance and multi-site operations at larger makers", severity: "medium" },
  ],
  outlook: {
    bull: "Gulf shipping normalises slowly enough that Indian makers keep the share they won in 2026, innovators restock, and a normal 2027 monsoon revives farm inputs.",
    base: "Spreads ease as Asian supply returns in 2027, fertiliser margins recover with subsidy support, and agrochem exports bottom out through FY27 before improving.",
    bear: "The disruption drags on while China dumps surplus once its plants restart, a second weak monsoon hits farm demand, and subsidy delays stretch fertiliser makers' balance sheets.",
  },
  reading: [
    { title: "Government approves Nutrient Based Subsidy for Rabi 2026-27", source: "News On AIR", url: "https://newsonair.gov.in/govt-approves-nutrient-based-subsidy-for-rabi-2026-27-to-ensure-affordable-fertilisers-for-farmers/", year: "2026" },
    { title: "Strait to farms: West Asia war hits fertiliser supply", source: "Outlook Business", url: "https://www.outlookbusiness.com/economy-and-policy/strait-to-farms-west-asia-war-hits-fertiliser-supplycan-india-look-beyond", year: "2026" },
    { title: "India's 2026 monsoon ends 12.6% deficient, weakest since 2015", source: "DSIJ", url: "https://insights.dsij.in/dsijarticledetail/indias-2026-monsoon-ends-126-deficient-weakest-since-2015-59820", year: "2026" },
    { title: "Here's breaking down the Section 301 tariffs", source: "Business Today", url: "https://www.businesstoday.in/india/story/heres-breaking-down-the-section-301-tariffs-545110-2026-07-24", year: "2026" },
    { title: "IRGC harassment persists in Hormuz, shipping remains subdued: maritime monitor", source: "Gulf News (JMIC, UKMTO data)", url: "https://gulfnews.com/world/mena/irgc-harassment-persists-in-hormuz-shipping-remains-subdued-maritime-monitor-says-1.500790651", year: "2026" },
    { title: "Strait of Hormuz shipping 65% below pre-war as tanker attacks rise", source: "Marine Insight (UKMTO data)", url: "https://www.marineinsight.com/strait-hormuz-shipping-65-below-tanker-attacks/", year: "2026" },
  ],
};
