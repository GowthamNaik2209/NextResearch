// Defence Procurement (DAC approvals): 10-slide research deck.
import type { SectorReport } from "./types";

export const defenceproc: SectorReport = {
  slug: "defenceproc",
  title: "India Defence Procurement",
  subtitle: "From DAC approvals to signed orders - who builds what India's forces buy",
  asOf: "Dec 2026",

  stance: {
    label: "Positive, priced in",
    tone: "pos",
    line: "Approvals in 2026 are close to ₹10L Cr and a 75% domestic budget reserve gives Indian makers years of demand; the slow step from approval to contract, engine supply and high valuations are the catch.",
  },
  keyStats: [
    { label: "DAC approvals (AoN), 2026", value: "~₹9.7L Cr", sub: "Feb, Mar, Jul, Sep and Oct meetings (MoD/PIB)" },
    { label: "Capital acquisition budget, FY27 BE", value: "₹1.85L Cr", sub: "~24% above FY26 BE; 75% reserved for Indian industry (PIB)" },
    { label: "Contracts signed vs approved, FY26", value: "₹2.28 vs 6.81 lakh Cr", sub: "503 contracts; 109 AoNs (MoD)" },
    { label: "Largest FY27 contract so far", value: "₹53,866 Cr", sub: "8 Next Generation Corvettes, 2 Nov 2026 (MoD)" },
  ],
  thesis: [
    {
      title: "Approvals are the start, not the order",
      body: "An Acceptance of Necessity (AoN) lets the services issue tenders; trials, negotiation and finance approval follow. The rules allow ~74-118 weeks to contract and big deals often take longer: QRSAM and the P75(I) submarines were still unsigned in early Dec 2026. Track contracts signed, not AoN headlines.",
    },
    {
      title: "Policy routes the money to Indian makers",
      body: "Buy (Indian-IDDM) is the top-priority category, 75% of the FY27 capital acquisition budget is reserved for domestic industry, and import-ban lists cover 5,400+ DPSU items. About 82% of the 26 Oct 2026 approvals and ~98% of the 7 Sep approvals are to be sourced in India.",
    },
    {
      title: "Electronics, missiles and ammunition convert fastest",
      body: "These programmes are already proven, mostly indigenous and repeat. Platforms (fighters, submarines) are bigger but slower, and depend on imported engines - late GE F404 engines left Tejas Mk1A about two years behind its original delivery start.",
    },
  ],

  developments: [
    {
      date: "25 Dec 2026",
      title: "Bharat Forge group is lowest bidder for the AMCA fighter",
      body: "Bharat Forge and BEML told the exchanges that their consortium with Data Patterns was selected as lowest bidder (L1) for the Advanced Medium Combat Aircraft by the Aeronautical Development Agency, after price bids were opened on 7 Dec. It was up against Tata Advanced Systems and a Larsen & Toubro-led group. The order is to be placed on a new company the three will set up; no value was disclosed and no contract is signed yet.",
      impact: "pos",
      tag: "Contracts",
    },
    {
      date: "Dec 2026",
      title: "Three smaller contracts, all Indian-made",
      body: "The MoD signed about ₹767 Cr with BEML for self-propelled mine buriers for the Army (3 Dec), ₹650 Cr with HAL for upgraded electro-optical infra-red systems on 32 Coast Guard Dornier aircraft (9 Dec) and about ₹440 Cr with BEL for two Shakti electronic warfare systems for the Navy (22 Dec).",
      impact: "pos",
      tag: "Contracts",
    },
    {
      date: "2 Nov 2026",
      title: "₹53,866 Cr signed for eight corvettes",
      body: "The MoD signed contracts with GRSE (five ships) and Goa Shipyard (three) for eight Next Generation Corvettes - the first Navy-designed warships whose builders were picked by competitive bid. GRSE's share was reported at ~₹32,000 Cr; the ministry did not publish the split.",
      impact: "pos",
      tag: "Contracts",
    },
    {
      date: "26 Oct 2026",
      title: "DAC approves ~₹2.12L Cr, ~82% from Indian industry",
      body: "Army: high-mobility vehicles, self-propelled tracked guns, Light Multi-Role Helicopters, very short-range air defence, surveillance drones, an integrated surveillance-and-strike system and long-range kamikaze drones. Navy: an active offboard decoy system and other platforms. Air Force: helicopters, air defence systems, weapons and a mobile weather radar (MoD via All India Radio).",
      impact: "pos",
      tag: "DAC",
    },
    {
      date: "7 Sep 2026",
      title: "DAC approves ₹1.10L Cr, ~98% from Indian industry",
      body: "Army: CBRN recce vehicles, high-mobility vehicles, mine layers, Advanced Light Helicopters, trawl tanks, Sarvatra bridges. Navy: Arudhra radars and marine gas turbines (design, development, purchase). Air Force: upgrades plus a ground-based jammer and secure access cards.",
      impact: "pos",
      tag: "DAC",
    },
    {
      date: "18 Aug 2026",
      title: "Sixth Positive Indigenisation List notified",
      body: "The Department of Defence Production listed 405 more items (389 DPSU, 16 Coast Guard) worth ~₹3,070 Cr that must be bought from Indian suppliers, on top of 5,012 items in the first five DPSU lists.",
      impact: "pos",
      tag: "Import ban",
    },
  ],

  overview: {
    narrative: [
      "India's capital purchases follow the Defence Acquisition Procedure (DAP 2020). The Defence Acquisition Council, chaired by the Defence Minister, grants an Acceptance of Necessity; the services then issue tenders, run trials, negotiate and seek finance or Cabinet approval before a contract is signed. Delivery then takes years.",
      "Policy has steadily tilted this money toward Indian makers: Buy (Indian-IDDM) - Indian-designed, developed and made with at least 50% indigenous content - is the top category, import-ban lists cover thousands of items, and 75% of the FY27 capital acquisition budget is ring-fenced for domestic industry.",
      "The result is record approvals (₹6.81L Cr in FY26, ~₹9.7L Cr in calendar 2026) and record production (₹1.78L Cr in FY26), with the private sector's share slowly rising. The constraint has moved from demand to execution: trials, engines, supply chains and factory capacity.",
    ],
    chart: {
      title: "Indian defence production",
      unit: "₹ lakh Cr",
      source: "MoD / PIB releases (latest revised figures); FY29T is the government's ₹3L Cr production target",
      points: [
        { label: "FY21", value: 0.85 },
        { label: "FY22", value: 0.95 },
        { label: "FY23", value: 1.09 },
        { label: "FY24", value: 1.27 },
        { label: "FY25", value: 1.54 },
        { label: "FY26", value: 1.78 },
        { label: "FY29T", value: 3.0, projected: true },
      ],
    },
    snapshot: [
      { label: "MoD budget, FY27 (PIB)", value: "₹7.85L Cr, +15.2%", tone: "pos" },
      { label: "Capital outlay, FY27", value: "₹2.19L Cr (+21.8%)", tone: "pos" },
      { label: "Reserved for domestic industry, FY27", value: "₹1.39L Cr (75%)", tone: "pos" },
      { label: "Defence production, FY26 (PIB)", value: "₹1.78L Cr, +15.6%; private ~24%", tone: "pos" },
      { label: "Defence exports, FY26", value: "₹38,424 Cr; target ₹50,000 Cr by 2029", tone: "pos" },
      { label: "Acquisition procedure", value: "DAP 2020 (DAP 2026 in draft)", tone: "neutral" },
    ],
  },

  valueChain: [
    { stage: "Special materials & parts", zoneIds: ["materials", "aerostructures"], margin: "15-30% EBITDA", moat: "high", note: "Superalloys, titanium, forgings and engine parts; slow qualification protects incumbents." },
    { stage: "Electronics & sub-systems", zoneIds: ["radars_ew", "subsystems"], margin: "20-35% EBITDA", moat: "high", note: "Design-led radars, EW and avionics; the most indigenised and highest-margin slice." },
    { stage: "Ammunition & energetics", zoneIds: ["ammunition"], margin: "20-30% EBITDA", moat: "medium", note: "Consumable, repeat orders; integrated explosives makers earn the most." },
    { stage: "Missiles, drones & land systems", zoneIds: ["missiles", "drones", "artillery", "vehicles"], margin: "10-25% EBITDA", moat: "medium", note: "DRDO designs, production agencies build; private primes now win guns, vehicles and drones." },
    { stage: "Aircraft & warships", zoneIds: ["aircraft", "naval"], margin: "10-30% EBITDA", moat: "high", note: "Largest orders and longest execution; warship builders are now picked by competitive bid, and engines set the pace for aircraft." },
  ],

  drivers: [
    { title: "Record approvals", metric: "~₹9.7L Cr AoN in 2026", body: "Five DAC rounds (Feb-Oct) led by fighters, air defence, helicopters and drones, after ₹6.81L Cr in FY26 - nearly 4x FY25." },
    { title: "Domestic reserve", metric: "75% of capital acquisition", body: "₹1.39L Cr of the FY27 acquisition budget can only be spent with Indian industry." },
    { title: "Import bans", metric: "5,400+ DPSU items", body: "Six Positive Indigenisation Lists force primes to buy parts, sub-systems and spares in India." },
    { title: "Exports", metric: "₹38,424 Cr, +63% (FY26)", body: "Shells, rockets, guns and air defence sell abroad, smoothing Indian budget timing; target ₹50,000 Cr by 2029." },
  ],
  mix: {
    title: "Where the FY27 defence budget goes",
    source: "PIB, Defence in Union Budget 2026-27",
    slices: [
      { label: "Capital (new equipment)", value: 28 },
      { label: "Pay & allowances", value: 26.4 },
      { label: "Pensions", value: 21.8 },
      { label: "Operations & upkeep", value: 20.2 },
      { label: "Civil organisations", value: 3.6 },
    ],
  },

  pestle: {
    political: [
      { point: "Bipartisan push for self-reliance; Operation Sindoor (May 2025) raised the priority of air defence, drones and ammunition.", impact: "pos" },
      { point: "Big deals need Cabinet Committee on Security approval, which can take months (QRSAM, P75(I) still pending in early Dec 2026).", impact: "neg" },
    ],
    economic: [
      { point: "Capital acquisition budget up ~24% to ₹1.85L Cr in FY27 (BE), after the MoD spent its full ₹1.86L Cr FY26 capital outlay.", impact: "pos" },
      { point: "Defence still competes with other spending; a flat budget would slow new contracts.", impact: "neg" },
    ],
    social: [
      { point: "Strong public support for domestic weapons after recent conflicts.", impact: "pos" },
      { point: "Shortage of skilled engineers and technicians for electronics, propulsion and precision manufacturing.", impact: "neg" },
    ],
    technological: [
      { point: "DRDO systems (Akash, Astra, QRSAM, Arudhra) are maturing into bulk production.", impact: "pos" },
      { point: "Engines, seekers, GaN chips and some propellant inputs remain imported.", impact: "neg" },
    ],
    legal: [
      { point: "DAP 2020 categories and indigenous-content thresholds (50%+ for IDDM) favour Indian-owned vendors.", impact: "pos" },
      { point: "DAP 2026 was released in draft in Feb 2026; final rules had not been confirmed by early Dec 2026.", impact: "neutral" },
    ],
    environmental: [
      { point: "Explosives and propellant plants face strict safety licensing; accidents can shut capacity.", impact: "neg" },
      { point: "Firing ranges and test sites need land and clearances, which can slow trials.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "bel", tier: "core", why: "Production agency for radars, EW and air defence; >₹55,000 Cr FY27 order guide hangs on the ~₹30,000 Cr QRSAM deal." },
    { key: "hal", tier: "core", why: "₹2.54L Cr order book (Mar 2026) from fighter and helicopter approvals; growth limited by engines." },
    { key: "bdl", tier: "core", why: "Missile programmes from the 2026 approvals (MRSAM, MPATGM, VSHORADS, Astra) land in its range." },
    { key: "solar", tier: "core", why: "Pinaka rockets, ammunition and loitering munitions; drones and kamikaze systems feature in 2026 approvals." },
    { key: "grse", tier: "direct", why: "Won five of the eight Next Generation Corvettes (~₹32,000 Cr reported), a multi-year order book refill." },
    { key: "bharatforge", tier: "direct", why: "Private artillery leader (ATAGS 60%); self-propelled guns in the Oct 2026 AoN; its consortium is lowest bidder for AMCA (Dec 2026)." },
    { key: "mazdock", tier: "direct", why: "Preferred yard for the P75(I) submarines (about ₹70,000-80,000 Cr, reported), awaiting Cabinet approval." },
    { key: "datapatterns", tier: "direct", why: "Design-led radar and EW electronics supplier to BEL, HAL and DRDO." },
    { key: "astra", tier: "direct", why: "RF sub-systems for radars; expects QRSAM production orders a few months after BEL's contract." },
    { key: "beml", tier: "indirect", why: "Sarvatra bridges and high-mobility vehicles from the Sep and Oct 2026 AoNs; defence is one of three businesses." },
  ],

  companyNews: [
    { key: "grse", date: "Nov 2026", development: "Signed for five Next Generation Corvettes on 2 Nov (~₹32,000 Cr reported), against an order book of roughly ₹13,000 Cr at end-Sep 2026 (Q2 FY27 call).", impact: "A competitively won contract can more than triple a yard's book in one signing.", tone: "pos" },
    { key: "bel", date: "Oct 2026", development: "Q2 FY27 revenue rose ~26.5% but the order book slipped to ₹68,717 Cr on 1 Oct from ₹72,258 Cr on 1 Jul; it kept >₹55,000 Cr FY27 inflow guidance including QRSAM.", impact: "Shows how much of a year's orders can hang on one Cabinet approval.", tone: "neutral" },
    { key: "hal", date: "Nov 2026", development: "Q2 FY27 revenue rose ~15% with margins below guidance; on 16 Nov it committed 16-18 Tejas Mk1A to the IAF by 31 Mar 2027.", impact: "Aircraft primes are limited by engine supply and deliveries, not by orders.", tone: "neutral" },
    { key: "mazdock", date: "Nov 2026", development: "Q2 FY27 order book fell to ₹16,443 Cr (30 Sep) from ₹27,415 Cr a year earlier; the P75(I) deal (about ₹70,000-80,000 Cr, reported) remained unsigned.", impact: "A textbook case of the gap between approval and contract.", tone: "neutral" },
    { key: "bharatforge", date: "Dec 2026", development: "Its consortium with BEML and Data Patterns was selected as lowest bidder (L1) for the AMCA fighter, disclosed on 25 Dec after price bids were opened on 7 Dec; the order goes to a new company the three will form. No value was disclosed and the contract is not yet signed.", impact: "Private primes are moving from land systems into fighter programmes.", tone: "pos" },
    { key: "solar", date: "Aug 2026", development: "Defence revenue rose 123% YoY in Q1 FY27; order book ₹21,350 Cr, ~₹18,000 Cr of it defence.", impact: "Ammunition is converting fastest of any procurement line.", tone: "pos" },
  ],

  risks: [
    { risk: "Approvals convert to contracts slowly (FY26: ~33% by value; QRSAM, P75(I) still pending)", mitigant: "DAP 2026 simplification, fewer trial rounds, emergency and fast-track routes", severity: "high" },
    { risk: "Imported engines and components delay deliveries (GE F404)", mitigant: "Engine localisation (marine gas turbine AoN, F414 co-production), dual sourcing, larger inventories", severity: "high" },
    { risk: "Valuations price in years of growth: many stocks trade at very high P/Es (see each company's figures)", mitigant: "Order books of 3-8 years of revenue give visibility, but not certainty", severity: "medium" },
    { risk: "Budget growth slows or shifts to revenue spending", mitigant: "75% domestic reserve, exports and repeat ammunition demand", severity: "medium" },
  ],
  outlook: {
    bull: "DAP 2026 shortens timelines, QRSAM, P75(I), AMCA and the Rafale deal are signed within FY27-FY28, engines arrive on schedule and exports pass ₹50,000 Cr early.",
    base: "Contracts keep running at ~₹2-2.5L Cr a year against much larger approvals; electronics, missiles, drones and ammunition grow fastest, platforms grow at 10-15%.",
    bear: "Key contracts slip another year, engine and component shortages persist, and a flat budget stalls new orders while valuations de-rate.",
  },
  reading: [
    { title: "Defence in Union Budget 2026-27", source: "Press Information Bureau", url: "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/feb/doc202623778301.pdf", year: "2026" },
    { title: "Ministry of Defence 2026-27 Budget Estimates: An Analysis", source: "MP-IDSA", url: "https://www.idsa.in/publisher/issuebrief/ministry-of-defence-2026-27-budget-estimates-an-analysis", year: "2026" },
    { title: "Defence Acquisition Council clears proposals worth around ₹2.12 lakh crore", source: "All India Radio News", url: "https://newsonair.gov.in/defence-acquisition-council-clears-capital-acquisition-proposals-worth-around-%E2%82%B92-12-lakh-crore/", year: "2026" },
    { title: "Decoding Defence Acquisition Procedure 2020", source: "MP-IDSA", url: "https://idsa.in/publisher/issuebrief/decoding-defence-acquisition-procedure-2020" },
    { title: "Defence Acquisition Procedure", source: "Ministry of Defence", url: "https://www.mod.gov.in/dod/defence-procurement-procedure" },
    { title: "SRIJAN indigenisation portal", source: "Department of Defence Production", url: "https://srijandefence.gov.in/" },
  ],
};
