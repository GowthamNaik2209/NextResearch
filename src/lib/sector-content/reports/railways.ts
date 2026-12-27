import type { SectorReport } from "./types";

export const railways: SectorReport = {
  slug: "railways",
  title: "India Railways & Rolling Stock",
  subtitle: "A state-funded capex cycle shifting from track to trains, capacity, safety and signalling",
  asOf: "Dec 2026",

  stance: {
    label: "Budget-led, spending on pace",
    tone: "neutral",
    line: "A record FY27 budget (~₹2.93L Cr) is being spent faster than last year and freight hit records in October; value is moving to trainsets, Kavach, multitracking and components, while wagon and EPC makers depend on lumpy, price-competitive orders.",
  },
  keyStats: [
    { label: "Railway capex, FY27 BE", value: "~₹2.93L Cr", sub: "record; ₹1.15L Cr (39%) spent by July (Lok Sabha reply, 5 Aug 2026)" },
    { label: "Freight loading, Apr-Nov 2026", value: "~1,119 Mt", sub: "+4.5% YoY; Nov 140.6 Mt, +3.6% (Ministry of Railways)" },
    { label: "Kavach 4.0 commissioned", value: "3,085 route km", sub: "by 14 Dec 2026, from 2,633 at end-July (Lok Sabha, 23 Dec)" },
    { label: "Broad-gauge electrified", value: "~99%", sub: "of the BG network" },
  ],
  thesis: [
    {
      title: "The spend is large and sticky",
      body: "Rail capex ran at ~₹2.6-2.7L Cr a year in FY24-26 and is budgeted at a record ~₹2.93L Cr for FY27, ~95% funded by the Centre, with ~₹1.2L Cr of it for safety works. It is a policy priority that has survived fiscal tightening.",
    },
    {
      title: "The mix is shifting to capacity, trains and safety",
      body: "With electrification done and the DFCs largely complete, incremental money goes to four-laning the busiest corridors, Vande Bharat and sleeper trainsets, metro coaches, Kavach and station redevelopment.",
    },
    {
      title: "Execution and order flow, not demand, set returns",
      body: "Wagon makers saw dispatches fall in FY26-H1 FY27 as fresh orders thinned, and EPC margins depend on L1 tender pricing. Selectivity matters more than sector beta.",
    },
  ],

  developments: [
    {
      date: "23 Dec 2026",
      title: "Kavach 4.0 reaches 3,085 route km",
      body: "The Railway Minister told the Lok Sabha that Kavach 4.0 had been commissioned on 3,085 route km by 14 Dec 2026, on the Delhi-Mumbai and Delhi-Howrah corridors and South Central Railway, up from 2,633 route km at end-July. With older versions the system covers 4,309 route km.",
      impact: "pos",
      tag: "Safety",
    },
    {
      date: "9 Dec 2026",
      title: "Cabinet clears ₹5,451 Cr Gumani-Malda Town lines",
      body: "The Cabinet Committee on Economic Affairs approved third and fourth lines between Gumani in Jharkhand and Malda Town in West Bengal, about 59 km with a new four-line bridge over the Ganga, at an estimated ₹5,451 Cr and due by 2029-30.",
      impact: "pos",
      tag: "Capacity",
    },
    {
      date: "5 Dec 2026",
      title: "November freight up 3.6% after a record October",
      body: "Indian Railways loaded 140.63 Mt in November 2026, up 3.63%, led by raw materials for steel plants (+11.5%), domestic coal and domestic containers (+8.6% each). April-November loading reached 1,119.41 Mt, up 4.54%, and crossed 1,000 Mt on 5 November; October's 145.07 Mt (+8.3%) was the best October on record (Ministry of Railways via DD News).",
      impact: "pos",
      tag: "Freight",
    },
    {
      date: "Nov 2026",
      title: "H1 capex runs ahead of last year",
      body: "Press reports in November put April-September 2026 rail capex at roughly ₹1.9-2.15L Cr, against ~₹1.4L Cr in H1 FY26; sources differ on the exact figure. The Railway Minister told the Lok Sabha that ₹1,14,973 Cr (39% of the ₹2,93,030 Cr budget) had been spent by July.",
      impact: "pos",
      tag: "Capex",
    },
    {
      date: "9 Sep 2026",
      title: "Seven busiest corridors to be four-laned",
      body: "The Cabinet approved eight multitracking projects worth ~₹20,800 Cr (~1,196 km across nine states, due by 2029-30), and the government decided to four-lane all seven high-density corridors, about 11,000 km, of which ~2,000 km is done (All India Radio).",
      impact: "pos",
      tag: "Capacity",
    },
    {
      date: "Apr 2026",
      title: "Freight loading hits a record 1.67 bn tonnes",
      body: "Indian Railways loaded a record 1,670 MT of freight in FY26, up 3.25% on FY25 (Ministry of Railways, 1 Apr 2026), led by coal, iron ore and cement; rail's share of freight is still ~27%.",
      impact: "pos",
      tag: "Freight",
    },
  ],

  overview: {
    narrative: [
      "Indian Railways runs ~69,000 route km, carries ~700 crore passengers and ~1.67 bn tonnes of freight a year (FY26), and earns ~₹2.6-2.7L Cr in traffic receipts.",
      "Capex has risen roughly four-fold in a decade, almost all from gross budgetary support; IRFC funds rolling stock, while RVNL, IRCON and private EPC firms build lines. Since 2014 about 36,400 km of new lines have been commissioned, and 514 sanctioned projects (~40,000 km, ~₹8.3L Cr) were in hand in April 2026 (Lok Sabha).",
      "Operating ratio stays ~98%, so the system relies on the Budget. The next leg is extra lines on the busiest corridors, trainsets, metro rolling stock (~1,000 km operational across ~20 cities) and Kavach.",
    ],
    chart: {
      title: "Indian Railways capital expenditure (all sources)",
      unit: "₹ '000 Cr",
      source: "Union Budget / Ministry of Railways; FY24 Economic Survey 2024-25; FY25 actual, FY26 RE and FY27 BE from PRS (Feb 2026)",
      points: [
        { label: "FY20", value: 148 },
        { label: "FY23", value: 204 },
        { label: "FY24", value: 262 },
        { label: "FY25", value: 269 },
        { label: "FY26RE", value: 265 },
        { label: "FY27BE", value: 293 },
      ],
    },
    snapshot: [
      { label: "Capex, FY27 BE vs FY26 RE", value: "+10.5%", tone: "pos" },
      { label: "Operating ratio", value: "~98%", tone: "neg" },
      { label: "Rail share of freight", value: "~27%", tone: "neg" },
      { label: "High-density corridors to four-lane", value: "~11,000 km (~2,000 km done)", tone: "pos" },
      { label: "Kavach 4.0 live (14 Dec 2026) / locos fitted (Jul 2026)", value: "3,085 rkm / 6,290 locos", tone: "neutral" },
      { label: "Metro network", value: "~1,000 km", tone: "pos" },
    ],
  },

  valueChain: [
    { stage: "Wheels, bogies & bearings", zoneIds: ["bogies"], margin: "15-20% EBITDA", moat: "medium", note: "Forged wheels long imported; Titagarh-RKFL plant localises them." },
    { stage: "Traction & braking", zoneIds: ["traction", "braking"], margin: "12-20% EBITDA", moat: "high", note: "Propulsion and brake systems need RDSO approval and long track records." },
    { stage: "Signalling & Kavach", zoneIds: ["signaling"], margin: "20-30% EBITDA", moat: "high", note: "Only a handful of approved Kavach vendors; highest margins in the chain, with ~7,190 more locos to fit." },
    { stage: "Trainset & wagon integration", zoneIds: ["rolling_stock"], margin: "8-13% EBITDA", moat: "medium", note: "L1 tenders and long maintenance contracts; scale and execution decide returns." },
    { stage: "Track, civil & electrification EPC", zoneIds: ["epc"], margin: "5-10% EBITDA", moat: "low", note: "Largest spend pool, now led by multitracking, but crowded bidding keeps margins thin." },
    { stage: "Financing, ticketing & digital", zoneIds: ["psu"], margin: "Annuity-like", moat: "high", note: "IRFC leasing and IRCTC ticketing are monopolies with regulated returns." },
  ],

  drivers: [
    { title: "Record budget support", metric: "~₹2.78L Cr (FY27 BE)", body: "Budget support funds ~95% of rail capex, insulating spend from Railways' thin operating surplus; it rises ~10% in FY27 after a flat FY26, and spending is running ahead of last year's pace." },
    { title: "Capacity on busy corridors", metric: "~11,000 km to four-lane", body: "Third and fourth lines on the seven high-density corridors, plus a stream of Cabinet-approved multitracking projects, feed civil, track and signalling orders." },
    { title: "Safety mandate", metric: "Kavach on 21,794 rkm", body: "Trackside Kavach 4.0 work is under way across trunk routes, with thousands of locomotives still to be fitted - a multi-year pipeline for signalling vendors." },
    { title: "Trainset upgrade", metric: "Vande Bharat + sleeper", body: "Chair-car, sleeper and Amrit Bharat trains replace ageing ICF coaches with higher-content trainsets; metro projects in a dozen-plus cities add coach orders." },
  ],
  mix: {
    title: "Indian Railways revenue mix, FY25 (approx.)",
    source: "Ministry of Railways budget documents",
    slices: [
      { label: "Freight", value: 65 },
      { label: "Passenger", value: 28 },
      { label: "Other coaching & sundry", value: 7 },
    ],
  },

  pestle: {
    political: [
      { point: "Rail modernisation and Make in India rolling stock are flagship central priorities with cross-party support.", impact: "pos" },
      { point: "Fares are politically sensitive, keeping passenger losses and dependence on the Budget high.", impact: "neg" },
    ],
    economic: [
      { point: "Freight growth tracks coal, steel, cement and food-grain movement, which hit records in Oct 2026.", impact: "pos" },
      { point: "Fiscal consolidation caps how much faster rail capex can grow from here.", impact: "neg" },
    ],
    social: [
      { point: "Rising incomes lift demand for AC and premium trains; waitlists stay long on key routes.", impact: "pos" },
      { point: "High-profile accidents raise public pressure for safety spending.", impact: "neutral" },
    ],
    technological: [
      { point: "IGBT propulsion, aluminium trainsets and Kavach raise per-train electronic content.", impact: "pos" },
      { point: "Global OEMs (Alstom, Siemens, Stadler) compete hard on technology for metro and high-speed contracts.", impact: "neutral" },
    ],
    legal: [
      { point: "RDSO approvals and vendor lists create high entry barriers for safety-critical parts.", impact: "pos" },
      { point: "L1 tendering and price-variation clauses can squeeze margins on fixed-price orders.", impact: "neg" },
    ],
    environmental: [
      { point: "Near-full electrification and a net-zero-by-2030 goal favour rail over road freight.", impact: "pos" },
      { point: "Electrified traction still runs on a coal-heavy grid until renewables scale.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "titagarh", tier: "core", why: "Vande Bharat sleeper (with BHEL), metro coaches and wagons; forged-wheel JV with RKFL." },
    { key: "beml", tier: "core", why: "Built the first Vande Bharat sleeper; major metro coach supplier." },
    { key: "hblengineering", tier: "core", why: "Approved Kavach vendor; signalling and train electronics now a large share of revenue." },
    { key: "siemenschain", tier: "direct", why: "Electric locomotives, metro trainsets and signalling; large 9,000 HP loco order." },
    { key: "kernex", tier: "direct", why: "Kavach-class train protection is the core business; revenue scaling rapidly." },
    { key: "jupiterwagons", tier: "direct", why: "Wagons, brakes and wheels; most exposed to the wagon order cycle." },
    { key: "ramkrishnaforgings", tier: "direct", why: "Consortium partner for IR's forged wheel plant." },
    { key: "rvnl", tier: "direct", why: "Largest rail EPC PSU; benefits from multitracking, line doubling and new-line awards." },
    { key: "irfc", tier: "indirect", why: "Funds rolling stock and projects on lease; growth tied to extra-budgetary borrowing." },
    { key: "irctc", tier: "indirect", why: "Ticketing and catering monopoly that gains from higher passenger volumes and fares." },
  ],

  companyNews: [
    { key: "titagarh", date: "Nov 2026", development: "Q2 FY27 wagon dispatches fell to 1,155 from 1,872 a year earlier; freight order book ~₹4,119 Cr at 30 Sep, and it plans to reach 1,000 wagons a month by Q4 FY27 (results, 10 Nov).", impact: "Wagon volumes are still in a trough; passenger trainsets and metro carry the mix.", tone: "neutral" },
    { key: "jupiterwagons", date: "Nov 2026", development: "Won ~₹1,140 Cr of Railways wagon orders plus ₹450 Cr+ from private customers in Q2 FY27; order book ~₹5,850 Cr, targeting 600-800 wagons a month from Q3.", impact: "Fresh orders point to a bottoming of the wagon cycle.", tone: "pos" },
    { key: "rvnl", date: "Nov 2026", development: "Q2 FY27 profit rose ~59% on the previous quarter; order book ₹90,099 Cr at 30 Sep, H1 inflow ₹7,132 Cr against a ~₹25,000 Cr full-year target.", impact: "EPC execution is recovering, but most of the year's order target is still to be won in open tenders.", tone: "neutral" },
    { key: "beml", date: "Jan 2026", development: "First Vande Bharat sleeper rake entered commercial service.", impact: "Validates a domestic sleeper trainset and opens a larger long-haul fleet order pipeline.", tone: "pos" },
    { key: "hblengineering", date: "FY26", development: "Profit roughly tripled on Kavach execution.", impact: "Kavach is now a meaningful profit pool for approved signalling vendors.", tone: "pos" },
    { key: "kernex", date: "FY26", development: "Revenue more than doubled on Kavach orders.", impact: "Adds vendor capacity needed for a faster national Kavach rollout.", tone: "pos" },
  ],

  risks: [
    { risk: "Rail capex plateaus or is cut in a tight Budget", mitigant: "Safety, capacity and trainset spend are priority lines; extra-budgetary funding via IRFC", severity: "high" },
    { risk: "Aggressive L1 bidding compresses margins", mitigant: "Selective bidding; higher-margin signalling and component work", severity: "medium" },
    { risk: "Lumpy order awards cause revenue volatility (wagons in a trough)", mitigant: "Large multi-year trainset and maintenance contracts", severity: "medium" },
    { risk: "Supply bottlenecks in wheels and propulsion", mitigant: "Domestic forged wheel plant; localised IGBT and bogie capacity", severity: "low" },
  ],
  outlook: {
    bull: "Capex climbs well past ₹3L Cr by FY28 as four-laning, the high-speed and Dankuni-Surat freight corridors start drawing money, with large sleeper, metro and Kavach orders lifting both volumes and margins.",
    base: "Capex grows ~7% a year from the FY27 budget level; trainset, signalling and component makers outgrow EPC and wagon players, and wagon orders recover slowly.",
    bear: "Budget support flattens, order inflow stays thin and L1 pricing erodes margins across the chain.",
  },
  reading: [
    { title: "Indian Railways industry report", source: "IBEF", url: "https://www.ibef.org/industry/indian-railways" },
    { title: "Ministry of Railways portal", source: "Government of India", url: "https://indianrailways.gov.in/" },
    { title: "Union Budget documents", source: "Ministry of Finance", url: "https://www.indiabudget.gov.in/" },
    { title: "Demand for Grants 2026-27 Analysis: Railways", source: "PRS Legislative Research, Feb 2026", url: "https://prsindia.org/budgets/parliament/demand-for-grants-2026-27-analysis-railways" },
    { title: "Union Cabinet approves railways multitracking projects worth over ₹20,800 crore", source: "All India Radio News", url: "https://newsonair.gov.in/union-cabinet-approves-seven-high-density-railway-corridors-for-four-laning/", year: "2026" },
    { title: "Research Designs & Standards Organisation", source: "RDSO, Ministry of Railways", url: "https://rdso.indianrailways.gov.in/" },
  ],
};
