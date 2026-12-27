import type { SectorReport } from "./types";

export const semiconductors: SectorReport = {
  slug: "semiconductors",
  title: "India Semiconductors",
  subtitle: "From a pure chip importer to a first wave of fabs and OSAT plants",
  asOf: "Dec 2026",

  stance: {
    label: "Early build-out",
    tone: "pos",
    line: "Five packaging plants produce but listed ramps are slow; through 2027 the surer money is in gases, chemicals, utilities and design services, while Semicon 2.0 applications decide the next wave.",
  },
  keyStats: [
    { label: "India chip demand, 2024", value: "~$45-50 bn", sub: "approx. (IESA / Counterpoint)" },
    { label: "Approved fab/OSAT projects", value: "12", sub: ">₹1.64L Cr; 5 producing (ISM / PIB, Nov 2026)" },
    { label: "Semicon 2.0 outlay", value: "₹1.27L Cr", sub: "Cabinet, Jul 2026; portal open Nov 2026" },
    { label: "Chips imported", value: ">90%", sub: "first local packaging ramping" },
  ],
  thesis: [
    {
      title: "Packaging comes before wafers",
      body: "Eleven of the 12 approved projects are packaging (OSAT/ATMP), compound-semiconductor or display units. Five now produce; the Tata-PSMC Dholera fab is guided to 2028, so wafers made in India are still two years away.",
    },
    {
      title: "Incentives de-risk the capex, less than before",
      body: "Under Semicon 1.0 the Centre funded 50% of project cost and states added 20-25%. Semicon 2.0 pays 25-40% by plant type, so the next wave of promoters carries more of its own cost - and needs real customers before it builds.",
    },
    {
      title: "Ramp-up is slower than the ribbon-cutting",
      body: "Listed OSAT owners report long qualification cycles: CG Power guides its second Sanand plant to commercial output around FY28-FY29, and Kaynes' first OSAT billings were guided to Oct-Dec 2026. Gases, chemicals, water and cleanroom suppliers get paid during construction regardless.",
    },
  ],

  developments: [
    {
      date: "18 Dec 2026",
      title: "Semicon 2.0 design guidelines launched",
      body: "MeitY launched the design pillar of Semicon 2.0 on 18 Dec and opened applications for it, alongside the three manufacturing pillars opened in Nov. Support covers chips for strategic needs, commercial chip and IP development, and incentives tied to deployment; the stated aim is to bring 200 companies into chip design (Swarajya, 19 Dec 2026; DQ India).",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "Nov 2026",
      title: "Semicon 2.0 application portal opens",
      body: "MeitY opened the Semicon 2.0 web portal for three pillars - machines and materials, new fabs, and packaging (ATMP/OSAT). The Chips to Startup programme has trained about 70,000 students and given design tools to 332 institutions and 105 start-ups (PIB, via Drishti IAS, 11 Nov 2026).",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "Oct-Nov 2026",
      title: "Listed chip plants ramp slowly",
      body: "In Sep-quarter results, CG Power said its second Sanand packaging plant (G2) would reach commercial output around end-FY28 or FY29 after 2-3 quarters of customer qualification (call, 23 Oct). Kaynes added Vishay as an OSAT customer and said its pipeline tops 2 billion components (CRN Asia, Nov 2026), with first OSAT billings guided to Q3 FY27.",
      impact: "neutral",
      tag: "Results",
    },
    {
      date: "Oct 2026",
      title: "Tata's Assam chip plant in pilot production",
      body: "Tata Electronics' ₹27,000 Cr Jagiroad plant began pilot runs after its first cleanroom came up; commercial production is expected around Dec 2026-Jan 2027, not yet confirmed as of early Dec (Assam Tribune / The Federal). Planned output is 48 million chips a day.",
      impact: "pos",
      tag: "OSAT",
    },
    {
      date: "Sep 2026",
      title: "Five Semicon 1.0 plants now in production",
      body: "On 17 Sep, at SEMICON India, the Prime Minister launched commercial production at CDIL (Mohali) and Suchi Semicon (Surat), joining Micron, Kaynes and CG Semi - five of the 12 approved units (ISM / MeitY).",
      impact: "pos",
      tag: "Milestone",
    },
    {
      date: "Aug-Sep 2026",
      title: "Semicon 2.0 notified",
      body: "The scheme was notified on 31 Aug with guidelines on 16 Sep, covering six pillars: design, machines and materials, fabs, packaging, R&D and talent. Support runs at 40% of capex for silicon fabs down to 25% for legacy packaging (ISM).",
      impact: "pos",
      tag: "Policy",
    },
  ],

  overview: {
    narrative: [
      "India consumes roughly $45-50 bn of chips a year, almost all imported and mostly inside phones, PCs and consumer electronics assembled locally.",
      "The India Semiconductor Mission's first phase approved 12 plants worth over ₹1.64L Cr; five packaging plants (Micron, Kaynes, CG Semi, CDIL, Suchi) produce today. Semicon 2.0 (₹1.27L Cr) now takes applications for more fabs, packaging, tools and materials.",
      "Binding constraints are ecosystem depth - equipment, specialty materials, reliable power and water - and the time it takes new plants to qualify customers and build process know-how.",
    ],
    chart: {
      title: "Semiconductor consumption in India",
      unit: "$ bn",
      source: "IESA / Counterpoint estimates to 2024; 2030P = NITI Aayog projection (~US$90bn, May 2026); 2026P and 2028P are NextResearch estimates",
      points: [
        { label: "2021", value: 27 },
        { label: "2022", value: 33 },
        { label: "2023", value: 38 },
        { label: "2024", value: 45 },
        { label: "2026P", value: 55, projected: true },
        { label: "2028P", value: 70, projected: true },
        { label: "2030P", value: 90, projected: true },
      ],
    },
    snapshot: [
      { label: "Demand growth, 2024-30P", value: "~12% CAGR", tone: "pos" },
      { label: "Central support, Semicon 1.0 / Semicon 2.0", value: "50% / 25-40% of capex", tone: "pos" },
      { label: "Plants producing / approved (Semicon 1.0)", value: "5 / 12, all packaging", tone: "neutral" },
      { label: "Commercial fabs operating", value: "0 (Dholera guided 2028)", tone: "neg" },
      { label: "Share of global chip designers", value: "~20%", tone: "pos" },
      { label: "Chip import dependence", value: ">90%", tone: "neg" },
    ],
  },

  valueChain: [
    { stage: "Chip design & IP", zoneIds: ["design_services"], margin: "15-20% EBITDA", moat: "medium", note: "India's existing strength; services today, product IP still rare." },
    { stage: "Gases & chemicals", zoneIds: ["gases", "chemicals"], margin: "20-30% EBITDA", moat: "high", note: "Purity qualification is slow, sticky and pays for decades." },
    { stage: "Cleanroom & utilities", zoneIds: ["cleanroom_utilities"], margin: "8-12% EBITDA", moat: "medium", note: "HVAC, ultra-pure water and power - project revenue during construction." },
    { stage: "Wafer fabrication", zoneIds: ["wafer_fab"], margin: "Loss-making in ramp", moat: "high", note: "Mature nodes (28-110nm) first; returns hinge on utilisation and yields." },
    { stage: "OSAT / ATMP", zoneIds: ["atmp"], margin: "15-25% EBITDA at scale", moat: "medium", note: "Most near-term capacity; lower capex and faster ramp than fabs." },
    { stage: "EMS & system integration", zoneIds: ["ems_downstream"], margin: "3-8% EBITDA", moat: "low", note: "Captive demand for local chips; scale-driven, thin margins." },
  ],

  drivers: [
    { title: "Fiscal incentives", metric: "25-50% central", body: "Semicon 1.0 paid 50% pari-passu (states added 20-25%); Semicon 2.0 pays 40% for silicon fabs down to 25% for legacy packaging, with applications open on the ISM portal since Nov 2026. State top-ups still make India a cheap place to build a fab or OSAT." },
    { title: "Local electronics demand", metric: "~₹11L Cr", body: "Electronics production (FY25, approx., MeitY) led by phones creates a captive buyer base for packaged chips; the component scheme (ECMS, 118 projects by Nov 2026) adds boards and modules that sit next to them." },
    { title: "China+1 supply chains", metric: "Mature nodes", body: "Auto, industrial and power customers want non-China capacity for legacy and power chips." },
    { title: "Design talent", metric: "~20% of designers", body: "Global chip firms already run large design centres in India; the Chips to Startup programme has trained ~70,000 students (PIB, Nov 2026), feeding fabless and services growth." },
  ],
  mix: {
    title: "India chip demand by end-use, 2024 (approx.)",
    source: "IESA / Counterpoint",
    slices: [
      { label: "Mobile & wearables", value: 38 },
      { label: "Computing & data", value: 20 },
      { label: "Automotive", value: 12 },
      { label: "Industrial & power", value: 12 },
      { label: "Consumer, telecom & other", value: 18 },
    ],
  },

  pestle: {
    political: [
      { point: "Semiconductors are a strategic priority with central and state incentives aligned across Gujarat, Assam, UP and Odisha.", impact: "pos" },
      { point: "US-China tech rivalry opens partner doors but exposes India to export-control spillovers.", impact: "neutral" },
    ],
    economic: [
      { point: "Subsidised capex and low labour cost help OSAT economics versus Southeast Asia.", impact: "pos" },
      { point: "New plants carry start-up losses for several quarters while customers qualify; a chip downturn would hurt sub-scale entrants first.", impact: "neg" },
    ],
    social: [
      { point: "Large engineering talent pool and design workforce support the ecosystem.", impact: "pos" },
      { point: "Shortage of experienced fab process and equipment engineers forces reliance on foreign partners.", impact: "neg" },
    ],
    technological: [
      { point: "Advanced packaging and compound semiconductors (SiC, GaN) let India skip leading-edge node races.", impact: "pos" },
      { point: "Partners like PSMC, Renesas and Micron own the process know-how; tech transfer is gradual.", impact: "neutral" },
    ],
    legal: [
      { point: "Semicon 2.0 applications stay open for three years and support is paid over six, tied to milestones - discipline, but slower cash for promoters.", impact: "neutral" },
      { point: "Foreign tech licences and export-control rules can restrict tool and IP access.", impact: "neg" },
    ],
    environmental: [
      { point: "Fabs need large volumes of ultra-pure water and steady power, testing state infrastructure.", impact: "neg" },
      { point: "Fluorinated process gases are potent greenhouse gases, requiring abatement and recycling.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "kaynes", tier: "core", why: "₹3,300 Cr Sanand OSAT with ISM support plus in-house EMS demand for its chips." },
    { key: "cgpower", tier: "core", why: "Sanand OSAT JV with Renesas and Stars; first plant inaugurated Jul 2026, second (G2) guided to FY28-FY29." },
    { key: "spelsemi", tier: "direct", why: "India's only listed legacy pure-play OSAT; small but a direct capacity proxy." },
    { key: "moschip", tier: "direct", why: "Fabless ASIC/SoC design services; benefits from DLI scheme and global outsourcing." },
    { key: "linde", tier: "direct", why: "Bulk and specialty gases - every fab and OSAT needs on-site supply." },
    { key: "srf", tier: "indirect", why: "Fluorochemical know-how extendable to electronic-grade etch and clean gases." },
    { key: "ionexchange", tier: "indirect", why: "Ultra-pure water systems, a must-have utility for fab and OSAT campuses." },
    { key: "bluestar", tier: "indirect", why: "Precision cleanroom HVAC for fab and ATMP construction." },
    { key: "dixon", tier: "indirect", why: "India's largest EMS; future anchor buyer of locally packaged chips." },
    { key: "asmtech", tier: "indirect", why: "Embedded and VLSI engineering services tied to semiconductor customers." },
  ],

  companyNews: [
    { key: "kaynes", date: "Nov 2026", development: "Sep-quarter update: Vishay joined Alpha & Omega, Infineon and L&T Semiconductor as Kaynes Semicon customers; the OSAT pipeline tops 2 billion components and first billings were guided to Oct-Dec 2026 (CRN Asia).", impact: "Customer wins are arriving; the test is how fast they turn into paid volume.", tone: "pos" },
    { key: "cgpower", date: "23 Oct 2026", development: "CG Power said its second Sanand OSAT (G2) needs 2-3 quarters of qualification from mid-FY28, with commercial output towards end-FY28 or FY29; about ₹2,000 Cr of a ₹7,500 Cr chip outlay is deployed (earnings call).", impact: "Shows how long packaging plants take to turn from construction into revenue.", tone: "neutral" },
    { key: "cgpower", date: "Jul 2026", development: "The Prime Minister inaugurated CG Semi's ₹7,600 Cr Sanand chip-packaging plant on 4 Jul, a year after its pilot line.", impact: "A listed company now runs an operating Indian chip plant; ramp-up losses are the near-term cost.", tone: "pos" },
    { key: "kaynes", date: "Mar 2026", development: "Kaynes Semicon began commercial production at its ₹3,307 Cr Sanand OSAT (approved Sep 2024).", impact: "Gave listed investors a second operating OSAT, integrated with EMS; the test now is utilisation.", tone: "pos" },
    { key: "moschip", date: "2025-26", development: "Grew design-services work with larger ASIC and embedded programmes.", impact: "Shows India's design layer monetising ahead of manufacturing.", tone: "pos" },
    { key: "spelsemi", date: "2025-26", development: "Stayed small and loss-making as large new OSATs came up.", impact: "Scale and customer qualification matter more than being first.", tone: "neg" },
  ],

  risks: [
    { risk: "Fab execution and yield delays", mitigant: "Experienced partners (PSMC, Renesas); milestone-linked subsidy", severity: "high" },
    { risk: "Slow customer qualification keeps new OSATs under-used and loss-making", mitigant: "Global anchor customers (Renesas, Infineon, Vishay); captive EMS demand", severity: "medium" },
    { risk: "Water, power and materials gaps at clusters", mitigant: "State-built utilities; local gas and chemical capacity", severity: "medium" },
    { risk: "Semicon 2.0 draws fewer or smaller applications at 25-40% support", mitigant: "Portal open from Nov 2026 for three years; state top-ups; strong state-level competition", severity: "medium" },
  ],
  outlook: {
    bull: "Tata Assam and the Sanand OSATs fill with global customers through 2027, Dholera ramps on time in 2028 and Semicon 2.0 lands a second fab; India meets ~15-20% of its chip demand locally by 2030.",
    base: "OSATs ramp through FY27-FY29 with start-up losses, the first fab starts around 2028 and local supply stays under 10% of demand by 2030.",
    bear: "Fab delays and slow qualification leave plants under-used; India remains mainly an importer and packager.",
  },
  reading: [
    { title: "India Semiconductor Mission", source: "Ministry of Electronics & IT", url: "https://ism.gov.in/" },
    { title: "Electronics and semiconductor policy", source: "Ministry of Electronics & IT", url: "https://www.meity.gov.in/" },
    { title: "Semiconductor Industry Outlook", source: "Deloitte Insights", url: "https://www.deloitte.com/us/en/insights/industry/technology/technology-media-telecom-outlooks/semiconductor-industry-outlook.html" },
    { title: "Industry research and reports", source: "India Electronics & Semiconductor Association", url: "https://www.iesaonline.org/" },
    { title: "Future of India's Semiconductor Industry (roadmap to 2035)", source: "NITI Aayog, May 2026", url: "https://www.niti.gov.in/index.php/node/2328" },
    { title: "Global semiconductor market forecasts", source: "World Semiconductor Trade Statistics", url: "https://www.wsts.org/" },
  ],
};
