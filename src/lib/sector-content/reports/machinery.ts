import type { SectorReport } from "./types";

export const machinery: SectorReport = {
  slug: "machinery",
  title: "India Industrial Machinery",
  subtitle: "Cranes, pumps, compressors, process plant, machine tools, bearings, gears and the castings, wear parts and furnace linings behind them - a chain still replacing imports",
  asOf: "Dec 2026",

  stance: {
    label: "Positive, capex-led",
    tone: "pos",
    line: "Capital goods output is growing in double digits and the government is paying for local construction equipment; slow road execution, cheap Chinese machines and steel and mining cycles are the things to watch.",
  },
  keyStats: [
    { label: "Capital goods output, Oct 2026", value: "+22.5% YoY", sub: "Apr-Oct 2026 +16.2% (IIP, MoSPI)" },
    { label: "Machine tool consumption, FY26", value: "₹36,419 Cr", sub: "imports ₹21,628 Cr vs local output ₹17,387 Cr (IMTMA)" },
    { label: "Construction equipment sold, FY26", value: "1,36,995 units", sub: "-2%; domestic about -7%, exports about +32% (ICEMA)" },
    { label: "CIE manufacturing scheme", value: "₹11,000 Cr", sub: "approved 25 Nov 2026; incentives 13% falling to 8% of extra sales" },
  ],
  thesis: [
    {
      title: "Capex is broadening",
      body: "Capital goods output rose 16.2% in April-October 2026 (MoSPI), and the Union budget sets aside ₹12.2 lakh crore of capex for FY27. Machine tools, automation and process plant get ordered first; gearboxes, bearings and compressors follow.",
    },
    {
      title: "Import substitution is the long runway",
      body: "Imports met about 60% of India's ₹36,419 Cr machine tool demand in FY26 (IMTMA), and China supplies about 40% of machinery and computer imports (GTRI). The new CIE scheme and local makers' growing order books are chipping away at that gap.",
    },
    {
      title: "Consumables ride steel and mining",
      body: "Refractories, graphite electrodes, mill liners and grinding media are used up with every tonne of steel made and ore ground. India's finished-steel use rose 7.6% in April-November 2026, and Indian wear-part makers now lead globally after Tega bought Molycop.",
    },
  ],

  developments: [
    {
      date: "Nov 2026",
      title: "Capital goods output jumps 22.5% in October",
      body: "MoSPI's quick estimates (30 Nov) show capital goods output up 22.5% in October 2026 and 16.2% in April-October, the fastest of the use-based groups; 'machinery and equipment' rose 23.5%. A weak October 2025 base flatters the monthly number.",
      impact: "pos",
      tag: "Macro",
    },
    {
      date: "Nov 2026",
      title: "Cabinet clears ₹11,000 Cr construction-equipment scheme",
      body: "On 25 Nov the Cabinet approved an eight-year scheme run by the Ministry of Heavy Industries: sales-linked incentives of 13% falling to 8% on extra local sales of excavators, cranes, tunnel-boring machines, off-highway trucks and their parts, plus up to ₹375 Cr for a national testing facility.",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "Nov 2026",
      title: "Machine tool imports keep outgrowing local output",
      body: "IMTMA data (reported 20 Nov) put FY26 consumption at ₹36,419 Cr (+15%), local production at ₹17,387 Cr (+19%) and imports at ₹21,628 Cr (+16%). The association wants a ₹3,000 Cr technology-acquisition fund and higher duties on some imports.",
      impact: "neutral",
      tag: "Machine tools",
    },
    {
      date: "Nov 2026",
      title: "Construction equipment sales rebound",
      body: "ICEMA's demand report (18 Nov) shows domestic sales of 29,289 units in Q2 FY27, up 23%, after 25,112 (+8%) in Q1; material handling rose 43% and concrete equipment 41%. It forecasts FY27 domestic sales of 1,26,500-1,33,500 units.",
      impact: "pos",
      tag: "Construction",
    },
    {
      date: "Sep 2026",
      title: "GrafTech raises electrode prices by at least 30%",
      body: "The US electrode maker announced a minimum 30% price rise on 8 Sep 2026, after a March increase of US$600-1,200 a tonne, and is closing its Monterrey plant. Indian electrode makers sell into the same global market.",
      impact: "pos",
      tag: "Electrodes",
    },
    {
      date: "Jan 2026",
      title: "Machinery safety QCO withdrawn",
      body: "The Ministry of Heavy Industries rescinded the Machinery and Electrical Equipment Safety order in January 2026, so compressors, metalworking and textile machines no longer need BIS certification under it - cheaper for buyers of imported machines, tougher for local makers of standard machines.",
      impact: "neutral",
      tag: "Policy",
    },
  ],

  overview: {
    headline: "Construction equipment sales levelled off in FY26 after a 26% jump in FY24",
    narrative: [
      "Industrial machinery runs from the cranes, pumps, compressors and process plant bought for new sites and factories, through the machine tools and automation that make them, to the bearings, gears, forgings, wear parts and refractories inside. Capital goods output grew 16.2% in April-October 2026 (MoSPI).",
      "Construction equipment is the most visible link to public capex: ICEMA counted 1,36,995 machines in FY26, down 2% as domestic sales fell about 7% on slow highway building, before domestic sales rebounded 23% in Q2 FY27. ICRA expects FY27 volumes to grow 8-10%.",
      "Imports are still large. Machine tool imports (₹21,628 Cr) exceeded local output (₹17,387 Cr) in FY26 (IMTMA), and China supplies about 40% of India's machinery and computer imports (GTRI). The ₹11,000 Cr CIE scheme is the first incentive aimed squarely at heavy machinery.",
    ],
    chart: {
      title: "Construction equipment sales (domestic plus exports)",
      unit: "thousand units",
      source: "ICEMA via Business Standard (FY23-FY24) and NBM&CW (FY25-FY26)",
      kind: "series",
      points: [
        { label: "FY23", value: 107.8 },
        { label: "FY24", value: 135.7 },
        { label: "FY25", value: 140.2 },
        { label: "FY26", value: 137.0 },
      ],
    },
    snapshot: [
      { label: "Capital goods output, Apr-Oct 2026 (MoSPI)", value: "+16.2% YoY", tone: "pos" },
      { label: "Domestic CE sales, Q2 FY27 (ICEMA)", value: "29,289 units, +23%", tone: "pos" },
      { label: "Machine tool imports, FY26 (IMTMA)", value: "₹21,628 Cr, +16%", tone: "neg" },
      { label: "China's share of machinery and computer imports, FY26 (GTRI)", value: "~40%", tone: "neg" },
      { label: "Finished-steel consumption, Apr-Nov 2026 (JPC)", value: "+7.6% YoY", tone: "pos" },
      { label: "Union capex budget, FY27", value: "₹12.2 lakh crore", tone: "pos" },
    ],
  },

  valueChain: [
    { stage: "Metal & furnace inputs", zoneIds: ["forgings_castings", "refractories_electrodes"], margin: "Mid (forgings); cyclical (electrodes)", moat: "medium", note: "Scale, metallurgy and customer approvals; electrode prices follow global steel and Chinese supply." },
    { stage: "Motion components", zoneIds: ["bearings", "gears_transmission"], margin: "High at leaders", moat: "high", note: "Global brands and engineered gearboxes with long spares tails; India is also an export base for parents." },
    { stage: "Factory machines & consumables", zoneIds: ["machine_tools", "automation_motors", "welding_abrasives"], margin: "Mid (machine tools) to high (automation, abrasives)", moat: "medium", note: "Imports still lead machine tools; abrasives and welding consumables earn with every factory hour." },
    { stage: "Plant & site equipment", zoneIds: ["construction_equipment", "pumps_valves", "compressors_engines", "process_plant"], margin: "Mid; project-based for process plant", moat: "medium", note: "Order books and dealer and service networks; spares and service earn more than new units." },
    { stage: "Mining consumables", zoneIds: ["wear_parts"], margin: "High; per-tonne recurring", moat: "high", note: "Mill liners and grinding media sold to global miners; conversions take years but stick." },
  ],

  drivers: [
    { title: "Public capex", metric: "₹12.2 lakh crore budgeted for FY27", body: "Roads, rail, metros, water and power projects drive cranes, earthmovers, pumps and engines - when execution keeps pace with the budget." },
    { title: "Import substitution", metric: "Imports ~60% of FY26 machine-tool demand", body: "IMTMA data show imports of ₹21,628 Cr vs local output of ₹17,387 Cr; the CIE scheme pays 13% to 8% on extra local construction-equipment sales." },
    { title: "Private factory capex", metric: "Capital goods +16.2% Apr-Oct 2026", body: "Autos, electronics, chemicals, steel and cement capacity additions order machine tools, automation and process plant first (MoSPI IIP)." },
    { title: "Steel and mining throughput", metric: "Finished steel use +7.6% Apr-Nov 2026", body: "Refractories, electrodes, mill liners and grinding media are consumed per tonne of steel made and ore ground (JPC; AIA Engineering, Tega)." },
  ],
  mix: {
    title: "What India's construction equipment market sells: units by category, FY26",
    source: "ICEMA annual data (FY26), via NBM&CW (8 May 2026)",
    slices: [
      { label: "Earthmoving", value: 71.0 },
      { label: "Material handling", value: 11.2 },
      { label: "Concrete equipment", value: 10.6 },
      { label: "Road construction", value: 5.4 },
      { label: "Material processing", value: 1.9 },
    ],
  },

  pestle: {
    political: [
      { point: "₹11,000 Cr CIE scheme (approved 25 Nov 2026) pays sales-linked incentives for local construction and infrastructure equipment.", impact: "pos" },
      { point: "Public capex depends on budgets and election cycles; highway awards fell to multi-year lows in FY26.", impact: "neg" },
    ],
    economic: [
      { point: "Capital goods output rose 16.2% in April-October 2026; machinery and equipment grew 23.5% in October (MoSPI).", impact: "pos" },
      { point: "Steel, ferro-alloy and freight costs squeeze margins for wear-part, wire-rope and equipment makers.", impact: "neg" },
    ],
    social: [
      { point: "Shortage of skilled machinists, welders and automation engineers slows factory and site execution.", impact: "neg" },
      { point: "Urbanisation and water and housing schemes keep demand for pumps, cranes and concrete equipment broad-based.", impact: "pos" },
    ],
    technological: [
      { point: "CNC controls, spindles, hydraulics and drive electronics are still mostly imported.", impact: "neg" },
      { point: "Automation, energy-efficient motors and electric-arc steelmaking raise value per machine and electrode demand.", impact: "pos" },
    ],
    legal: [
      { point: "Machinery safety QCO rescinded in January 2026, easing imports of compressors, machine tools and textile machines.", impact: "neg" },
      { point: "Emission rules (CPCB IV+ for gensets, CEV-V for construction machines) raise prices and favour makers with their own engines.", impact: "neutral" },
    ],
    environmental: [
      { point: "Scrap-based electric-arc steel and waste-heat recovery add demand for electrodes, boilers and turbines.", impact: "pos" },
      { point: "Refractory and electrode plants are energy-intensive; carbon rules may raise their costs.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "jyoticnc", tier: "core", why: "Largest listed CNC machine builder, winning share from imports in defence, aerospace and auto parts." },
    { key: "elecon", tier: "core", why: "Industrial gearboxes for steel, cement and power capex, with a growing export book." },
    { key: "aiaeng", tier: "core", why: "Recurring mill liners and grinding media for global miners and Indian cement plants." },
    { key: "ace", tier: "direct", why: "Leader in pick-and-carry cranes; local maker set to gain from the CIE scheme." },
    { key: "tega", tier: "direct", why: "Global mining consumables leader after buying Molycop." },
    { key: "cumi", tier: "direct", why: "Abrasives, ceramics and electrominerals that track factory hours and steel output." },
    { key: "rhim", tier: "direct", why: "India's largest refractory maker; consumed with every tonne of steel." },
    { key: "timken", tier: "direct", why: "Heavy-duty industrial and rail bearings, plus exports to its parent." },
    { key: "graphite", tier: "indirect", why: "Graphite electrodes for electric-arc steel; earnings follow global electrode prices." },
    { key: "ushamartin", tier: "indirect", why: "Wire ropes for cranes, mines, lifts and oil rigs." },
  ],

  companyNews: [
    { key: "jyoticnc", date: "Nov 2026", development: "Order book reached about ₹5,082 Cr on 30 Sep 2026 after Q2 FY27 order intake of ₹809 Cr and record dispatches of about 1,900 machines; standalone revenue rose about 31%.", impact: "Indian machine builders are taking orders faster than they can ship - a sign local substitution is working.", tone: "pos" },
    { key: "rhim", date: "Nov 2026", development: "Q2 FY27 EBITDA rose about 30% to ₹144 Cr and profit 62% to ₹62 Cr, while shipments fell 16% to 118 kt; realisation rose to about ₹87,245 a tonne.", impact: "Refractory makers are earning more per tonne by selling higher-value flow-control products.", tone: "pos" },
    { key: "ace", date: "Nov 2026", development: "Q2 FY27 revenue rose about 19-20%; profit included a ₹50 Cr gain from moving heavy cranes into the ACE KATO joint venture with Japan's Kato Works. Guides 18-20% FY27 growth.", impact: "Indian crane makers are adding foreign technology ahead of the CIE incentives.", tone: "pos" },
    { key: "aiaeng", date: "Nov 2026", development: "Q2 FY27 mining volumes rose to about 39,700 t from 38,387 t, but non-mining volumes fell and freight rose to about 10% of sales; FY27 volumes guided flat.", impact: "Mining consumables are steady, but freight and trade duties (Mexico) cap growth.", tone: "neutral" },
    { key: "elecon", date: "Oct 2026", development: "Q2 FY27 revenue rose about 10% to ₹639 Cr; gear open order book up about 37% to ₹1,056 Cr; material-handling orders up about 32%.", impact: "Heavy-industry gearbox demand is building into FY28.", tone: "pos" },
    { key: "tega", date: "Jun 2026", development: "Completed the acquisition of Molycop (enterprise value about US$1.5 billion, with Apollo as minority investor) on 1 Jun 2026; Q2 FY27 consolidated revenue jumped to about ₹4,254 Cr with a loss after one-time costs.", impact: "An Indian company now leads global grinding media, but with debt and integration risk.", tone: "neutral" },
  ],

  risks: [
    { risk: "Road and project execution stays slow and contractors delay fleet purchases", mitigant: "₹12.2 lakh crore capex budget; CE exports and mining demand", severity: "medium" },
    { risk: "Cheap Chinese machines, abrasives and electrodes after the safety QCO was withdrawn", mitigant: "CIE incentives, service networks and engineered products", severity: "high" },
    { risk: "Steel and mining cycles turn down, hitting consumables", mitigant: "India keeps adding steel capacity; mining conversions are sticky", severity: "medium" },
    { risk: "Freight, trade duties and US tariffs on exporters", mitigant: "Diversified export markets and Indian cost base", severity: "medium" },
  ],
  outlook: {
    bull: "Private capex joins public spending, construction equipment returns to growth above 10%, local machine tools win share from imports, and steel and mining keep consumables busy.",
    base: "Construction equipment grows 8-10% in FY27 (ICRA), machine builders execute strong order books, and consumables grow with steel output while freight and Chinese competition cap margins.",
    bear: "Project execution stalls, Chinese machines take share in standard products, and a global mining or steel slowdown hits wear parts and electrodes.",
  },
  reading: [
    { title: "Construction equipment: industry volumes to grow by 8-10% in FY2027; cost pressures persist", source: "ICRA", url: "https://www.icra.in/Research/ViewResearchReport/7127", year: "2026" },
    { title: "India construction equipment sales decline 2% in FY26, exports jump 31.5%: ICEMA", source: "NBM&CW", url: "https://www.nbmcw.com/news/equipment-machinery/india-construction-equipment-sales-decline-2-in-fy26-exports-jump-31-5-icema", year: "2026" },
    { title: "ICEMA forecasts stronger construction equipment demand in H2 FY27 as Q2 sales jump 23%", source: "CMV360", url: "https://www.cmv360.com/news/icema-forecasts-stronger-construction-equipment-demand-in-h2-fy27-as-q2-sales-jump-23", year: "2026" },
    { title: "Cabinet approves ₹11,000 crore scheme to boost domestic construction and infrastructure equipment manufacturing", source: "DD News", url: "https://ddindia.co.in/2026/11/cabinet-approves-rs-11000-crore-scheme-to-boost-domestic-construction-and-infrastructure-equipment-manufacturing/", year: "2026" },
    { title: "Four manufacturing sectors account for 66% of Chinese imports (GTRI)", source: "Deccan Chronicle", url: "https://deccanchronicle.com/business/four-manufacturing-sectors-account-for-66-pc-of-chinese-imports-1953316", year: "2026" },
  ],
};
