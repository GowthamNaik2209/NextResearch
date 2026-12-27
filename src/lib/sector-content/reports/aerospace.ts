import type { SectorReport } from "./types";

export const aerospace: SectorReport = {
  slug: "aerospace",
  title: "India Aerospace Components & MRO",
  subtitle: "From build-to-print subcontracting to qualified engine, structures and MRO capacity",
  asOf: "Dec 2026",

  stance: {
    label: "Structural tailwind",
    tone: "pos",
    line: "Orders and approvals keep piling up; deliveries are the catch. Tejas Mk1A is about two years late on engines, so value accrues to suppliers already qualified on running programmes and to MRO that does not wait on new aircraft.",
  },
  keyStats: [
    { label: "Defence production, FY26", value: "₹1.78L Cr", sub: "record; +15.6% YoY (MoD)" },
    { label: "Defence exports, FY26", value: "₹38,424 Cr", sub: "~63% YoY growth (MoD)" },
    { label: "Tejas Mk1A on order", value: "180 jets", sub: "16-18 due by Mar 2027; IAF cleared induction with concessions in Dec 2026 (HAL/IAF)" },
    { label: "Aircraft on order", value: "~1,700+", sub: "Indian airlines, approx." },
  ],
  thesis: [
    {
      title: "Two demand engines run at once",
      body: "Domestic programmes (Tejas Mk1A, 114 Rafale with local build, helicopters, AMCA) and global OEM sourcing diversification both add orders to the same supplier base.",
    },
    {
      title: "Qualification is the moat; engines are the bottleneck",
      body: "Aero parts take 2-5 years to qualify and then run for decades on a platform. The same slow cycle hits the primes: late GE F404 engines pushed Tejas Mk1A deliveries back by about two years.",
    },
    {
      title: "MRO is the under-built profit pool",
      body: "India's fast-growing fleet still sends most engine and component work overseas. IATA material sees engine shop visits in India rising from ~300 in 2025 to ~1,200 by 2035, and OEM-owned shops such as Safran's LEAP facility start to onshore it.",
    },
  ],

  developments: [
    {
      date: "18 Dec 2026",
      title: "IAF clears Tejas Mk1A for induction, with concessions",
      body: "The IAF cleared the Tejas Mk1A for induction with concessions, while HAL keeps working on the remaining certification and technical requirements. The first five jets were in final checks and a full squadron of 18 is expected by March 2027 (Deccan Chronicle, 18 Dec 2026).",
      impact: "pos",
      tag: "Defence",
    },
    {
      date: "7 Dec 2026",
      title: "Bharat Forge group picked to build AMCA prototypes",
      body: "Defence officials said the consortium of Bharat Forge, BEML and Data Patterns was selected to build five prototypes of the fifth-generation AMCA fighter with the Aeronautical Development Agency, a project of about ₹15,000 Cr, ahead of Tata Advanced Systems and the L&T-BEL-Dynamatic group (ANI via Business Today, 7 Dec). Bharat Forge confirmed on 25 Dec that it is the leading bidder (Aviation Week). The contract is still to be signed; the first prototype is expected to fly in 2029.",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "16 Nov 2026",
      title: "AMCA partner to be named within a month",
      body: "The Defence Secretary said the development-and-production partner for the fifth-generation AMCA fighter would be announced within about a month. Three private-led bids are in the race: Tata Advanced Systems alone, L&T with BEL and Dynamatic, and Bharat Forge with BEML and Data Patterns; HAL was left out of the shortlist in Feb 2026.",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "16 Nov 2026",
      title: "HAL commits 16-18 Tejas Mk1A by March 2027",
      body: "At a review at Air Headquarters, HAL committed to deliver 16-18 Tejas Mk1A by 31 Mar 2027 so the first squadron can form, about two years behind the original Feb 2024 start (Business Today, 25 Nov 2026). Late GE F404 engines were the main cause; the IAF says it will not relax required capabilities.",
      impact: "neutral",
      tag: "Defence",
    },
    {
      date: "26 Oct 2026",
      title: "DAC clears ~₹2.12L Cr, helicopters included",
      body: "The Defence Acquisition Council approved proposals worth about ₹2.12L Cr, ~82% to be sourced from Indian industry, including Light Multi-Role Helicopters for the Army and Air Force, Special Utility Helicopters, air defence systems and long-range drones (MoD via All India Radio).",
      impact: "pos",
      tag: "Defence",
    },
    {
      date: "Apr 2026",
      title: "GE and HAL agree technical terms for F414",
      body: "GE Aerospace and HAL said they reached agreement on technical matters for making the F414 engine in India for Tejas Mk2 (Bloomberg, 15 Apr 2026). A final production contract and US export licences were still to be confirmed.",
      impact: "pos",
      tag: "Engines",
    },
  ],

  overview: {
    narrative: [
      "India's aerospace base spans materials (titanium, superalloys), forgings and castings, machined structures, engine parts, avionics and MRO, anchored by HAL as the main prime and, increasingly, private primes such as Tata, L&T and Bharat Forge.",
      "Defence remains the larger demand pool, but civil work is rising fast: Airbus and Boeing each source roughly $1bn+ a year from India, and engine OEMs are qualifying Indian blade and casting makers.",
      "The gaps are upstream and downstream - aero-grade alloys, engine hot-section know-how and heavy engine MRO - where most value still sits outside India. Engine supply also sets the pace of aircraft deliveries, as the Tejas Mk1A delay shows.",
    ],
    chart: {
      title: "India defence exports",
      unit: "₹ Cr",
      source: "Ministry of Defence (PIB); FY29P is the government's ₹50,000 Cr target",
      points: [
        { label: "FY20", value: 9115 },
        { label: "FY21", value: 8434 },
        { label: "FY22", value: 12815 },
        { label: "FY23", value: 15920 },
        { label: "FY24", value: 21083 },
        { label: "FY25", value: 23622 },
        { label: "FY26", value: 38424 },
        { label: "FY29P", value: 50000, projected: true },
      ],
    },
    snapshot: [
      { label: "Defence production CAGR, FY21-26 (MoD)", value: "~16%", tone: "pos" },
      { label: "Private share of defence output", value: "~24% (FY26)", tone: "neutral" },
      { label: "Engine shop visits in India (IATA)", value: "~300 (2025) to ~1,200 (2035)", tone: "pos" },
      { label: "GST on MRO services", value: "5%", tone: "pos" },
      { label: "Tejas Mk1A delivery delay", value: "~2 years (engines)", tone: "neg" },
      { label: "Defence export target, FY29", value: "₹50,000 Cr", tone: "pos" },
    ],
  },

  valueChain: [
    { stage: "Alloys, forgings & castings", zoneIds: ["forgings"], margin: "20-30% EBITDA", moat: "high", note: "Titanium and superalloy melting and casting are scarce, slow-to-qualify capabilities." },
    { stage: "Aerostructures & landing gear", zoneIds: ["structures", "landing_gear"], margin: "12-20% EBITDA", moat: "medium", note: "Build-to-print machining scales with OEM rates; margins rise with assembly content." },
    { stage: "Engine components", zoneIds: ["engine"], margin: "25-35% EBITDA", moat: "high", note: "Blades and hot-section parts carry the richest margins and longest approvals." },
    { stage: "Avionics & mission systems", zoneIds: ["avionics"], margin: "20-30% EBITDA", moat: "high", note: "IP-led electronics designed into platforms; indigenisation lists favour domestic players." },
    { stage: "Primes & integration", zoneIds: ["integration"], margin: "~25-30% EBITDA (HAL)", moat: "high", note: "Nominated primes hold multi-decade platform orders; AMCA opens prime work to private groups for the first time." },
    { stage: "MRO services", zoneIds: ["mro"], margin: "15-25% EBITDA", moat: "medium", note: "Annuity revenue over a 25-30 year aircraft life; engine MRO is the largest slice." },
  ],

  drivers: [
    { title: "Defence indigenisation", metric: "₹3L Cr", body: "FY29 production target, backed by positive indigenisation lists, 75% of the FY27 capital acquisition budget reserved for domestic industry, and 2026 approvals for Rafale, helicopters and drones." },
    { title: "Airline fleet expansion", metric: "~1,700+ jets", body: "IndiGo and Air India order books will roughly double India's ~800-aircraft fleet over a decade, lifting MRO and spares demand." },
    { title: "Global China+1 sourcing", metric: "$1bn+ each", body: "Airbus and Boeing annual India sourcing keeps rising as OEMs de-risk supply chains and chase cost." },
    { title: "Engine localisation", metric: "F414 / AMCA", body: "GE-HAL F414 co-production (technical terms agreed Apr 2026) and a future AMCA engine pull hot-section parts and special alloys onshore." },
  ],
  mix: {
    title: "India civil MRO spend by segment (approx.)",
    source: "Industry estimates (MoCA / FICCI), approx.",
    slices: [
      { label: "Engine", value: 45 },
      { label: "Components", value: 22 },
      { label: "Line maintenance", value: 18 },
      { label: "Airframe / heavy checks", value: 15 },
    ],
  },

  pestle: {
    political: [
      { point: "Atmanirbhar Bharat in defence, with import embargo lists and domestic-procurement reservation, directs orders to Indian firms; AMCA opens fighter-building to private groups.", impact: "pos" },
      { point: "Dependence on US and European engine OEMs exposes programmes to export controls and allocation decisions, as the F404 delays showed.", impact: "neg" },
    ],
    economic: [
      { point: "Labour-cost advantage of ~40-60% vs Western suppliers supports export-led machining and engineering.", impact: "pos" },
      { point: "Long qualification cycles and delivery slips tie up working capital before revenue scales.", impact: "neg" },
    ],
    social: [
      { point: "Large engineering talent pool feeds design services and precision manufacturing.", impact: "pos" },
      { point: "Shortage of licensed aircraft engineers and skilled machinists constrains MRO and shop-floor scaling.", impact: "neg" },
    ],
    technological: [
      { point: "Additive manufacturing and composites open new entry points for younger Indian suppliers.", impact: "pos" },
      { point: "Engine hot-section and single-crystal blade technology remain largely imported.", impact: "neg" },
    ],
    legal: [
      { point: "DAP 2020 and liberalised FDI (74% automatic route) ease JVs with global primes; DAP 2026 is in draft.", impact: "pos" },
      { point: "DGCA, CEMILAC and OEM certification requirements add time and cost to new aircraft and MRO capacity.", impact: "neutral" },
    ],
    environmental: [
      { point: "Fuel-efficient engines (LEAP, GTF) drive fleet renewal and new-engine MRO demand.", impact: "pos" },
      { point: "SAF mandates and CORSIA add cost pressure on airlines, a second-order demand risk.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "hal_prime", tier: "core", why: "India's main aircraft prime and largest MRO; Tejas, LCH and helicopter orders give multi-year visibility, with deliveries paced by engines." },
    { key: "bel_aero", tier: "core", why: "Largest defence electronics PSU; radar, EW and avionics on most Indian platforms." },
    { key: "azadengineering_aero", tier: "direct", why: "Turbine and compressor blades for GE, Rolls-Royce, Siemens Energy and others under long contracts." },
    { key: "ptcindustries", tier: "direct", why: "Titanium and superalloy castings; Lucknow aerospace foundry serves Safran and defence." },
    { key: "bharatforge_aero", tier: "direct", why: "Structural and engine forgings for global OEMs; leads the consortium picked in Dec 2026 to build the AMCA prototypes." },
    { key: "datapatterns_aero", tier: "direct", why: "Radar, EW and avionics electronics with high in-house design content; in the Bharat Forge consortium picked for the AMCA prototypes." },
    { key: "midhani_aero", tier: "direct", why: "Sole domestic titanium and superalloy producer for strategic programmes." },
    { key: "unimech", tier: "indirect", why: "Precision tooling and machined parts exported to aero OEMs and their tier-1s." },
    { key: "dynamatic", tier: "indirect", why: "Airbus and Boeing aerostructures supplier; the L&T-led AMCA bid it joined was not picked." },
    { key: "mtartech_aero", tier: "indirect", why: "Precision engine and fuel-system components, plus space engine parts." },
  ],

  companyNews: [
    { key: "hal_prime", date: "Dec 2026", development: "The IAF cleared the Tejas Mk1A for induction with concessions; the first five jets were in final checks, and HAL has committed 16-18 by 31 Mar 2027 (Deccan Chronicle, 18 Dec 2026).", impact: "First deliveries would start converting the 180-jet Mk1A order into supplier volumes after a two-year engine-led delay.", tone: "pos" },
    { key: "hal_prime", date: "Nov 2026", development: "Q2 FY27 results (12 Nov): standalone revenue up ~15% YoY, but operating margin below guidance; FY27 revenue growth guided at 10-12%.", impact: "Shows the prime's growth is set by execution and deliveries, not by orders.", tone: "neutral" },
    { key: "hal_prime", date: "Apr 2026", development: "Agreed technical terms with GE Aerospace for F414 engine co-production in India (Bloomberg).", impact: "A step toward local engine manufacture, the biggest missing link in Indian aerospace.", tone: "pos" },
    { key: "bel_aero", date: "Oct 2026", development: "Q2 FY27 revenue rose ~26.5% YoY; order book ₹68,717 Cr on 1 Oct, down from ₹72,258 Cr on 1 Jul, with large orders such as QRSAM still pending.", impact: "Execution is strong; order refill depends on big contracts being signed.", tone: "neutral" },
    { key: "bharatforge_aero", date: "Dec 2026", development: "Its consortium with BEML and Data Patterns was selected to build five AMCA prototypes, a project of about ₹15,000 Cr; the contract is still to be signed (Business Today, 7 Dec; Aviation Week, 25 Dec).", impact: "Fighter-prime work moves beyond HAL for the first time.", tone: "pos" },
    { key: "dynamatic", date: "Dec 2026", development: "The L&T-led AMCA bid it had joined with BEL was not selected; the Bharat Forge consortium was picked (Business Today, 7 Dec).", impact: "Its growth stays tied to Airbus and Boeing aerostructures work rather than India's next fighter programme.", tone: "neutral" },
  ],

  risks: [
    { risk: "Engine and part supply delays from global OEMs (Tejas Mk1A ~2 years late)", mitigant: "Engine co-production (F414), alternate sourcing, buffer inventory", severity: "high" },
    { risk: "Defence order slippage or long approval-to-contract gaps", mitigant: "Multi-year contracts and export diversification", severity: "medium" },
    { risk: "Rich valuations price in flawless execution", mitigant: "Long order books; earnings growth catching up", severity: "medium" },
    { risk: "Customer concentration on a few OEMs or HAL", mitigant: "Broadening across civil, defence and energy end markets; AMCA adds private primes", severity: "medium" },
  ],
  outlook: {
    bull: "Tejas Mk1A deliveries start on time in early 2027, the AMCA prototype contract and F414 production contract are signed, Rafale local build begins, and engine MRO onshores at scale.",
    base: "Defence production grows ~12-15% a year and civil exports compound; aircraft deliveries stay engine-paced, while qualified parts suppliers grow revenue 20%+.",
    bear: "Engine supply delays persist, AMCA and Rafale contracts slip, and returns on new capacity compress.",
  },
  reading: [
    { title: "Department of Defence Production", source: "Ministry of Defence", url: "https://www.ddpmod.gov.in/" },
    { title: "Civil aviation policy and MRO", source: "Ministry of Civil Aviation", url: "https://www.civilaviation.gov.in/" },
    { title: "Industry reports and policy", source: "Society of Indian Defence Manufacturers", url: "https://www.sidm.in/" },
    { title: "AIESL Vision 2035: re-engineering India's MRO future", source: "IATA", url: "https://www.iata.org/en/about/sp/newsletter/aiesl-vision-2035-reengineering-indias-mro-future/" },
    { title: "IAF to get first full Tejas Mk-1A squadron by March 2027 as HAL commits 16-18 jets", source: "Business Today", url: "https://www.businesstoday.in/india/story/iaf-to-get-first-full-tejas-mk-1a-squadron-by-march-2027-as-hal-commits-16-18-jets-569346-2026-11-25", year: "2026" },
    { title: "India's AMCA programme: Bharat Forge-led consortium bags Rs 15,000 crore project", source: "Business Today", url: "https://www.businesstoday.in/india/story/indias-amca-programme-bharat-forge-led-consortium-bags-rs-15000-crore-project-571736-2026-12-07", year: "2026" },
  ],
};
