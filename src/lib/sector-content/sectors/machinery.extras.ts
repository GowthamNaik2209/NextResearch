// Industrial Machinery: what-if scenarios and the curated reading list.
// Wired into ../scenarios.ts (SCENARIOS.machinery) and ../docs.ts (SECTOR_DOCS.machinery).
import type { Scenario, ScenarioImpact } from "../scenarios";
import type { ResearchLink } from "../docs";

const S = (zone: string, severity: 1 | 2 | 3, why: string, effect?: "headwind" | "tailwind"): ScenarioImpact => ({ zone, severity, why, effect });

export const MACHINERY_SCENARIOS: Scenario[] = [
  {
    id: "private-capex-broadens",
    title: "Private factory capex broadens out",
    blurb: "Capital goods output keeps growing in double digits and private companies build",
    story:
      "Capital goods output rose 22.5% in October 2026 and 16.2% in April-October (IIP, MoSPI), helped by a weak base. If the momentum holds and private companies in autos, electronics, chemicals, steel and cement keep adding capacity, the first orders go to machine tools, automation and process equipment, followed by gearboxes, bearings and compressors. Makers with long order books and Indian plants gain most; consumables such as abrasives and welding grow with the extra factory hours.",
    effect: "tailwind",
    impacts: [
      S("machine_tools", 3, "Factory builders order CNC machines first; local makers win share from imports"),
      S("automation_motors", 3, "Motors, drives and control systems go into every new line"),
      S("process_plant", 2, "Boilers, reactors and turbines for chemical, pharma and steel plants"),
      S("gears_transmission", 2, "Gearboxes for steel, cement and material-handling projects"),
      S("compressors_engines", 2, "Every new plant needs compressed air and backup power"),
      S("bearings", 2, "More machines built and running"),
      S("welding_abrasives", 1, "Consumables grow with factory hours and fabrication"),
    ],
  },
  {
    id: "china-machinery-flood",
    title: "Cheap Chinese machines flood in",
    blurb: "Chinese makers cut prices into India as their home market slows",
    story:
      "China already supplies about 40% of India's machinery and computer imports (GTRI, FY26), and the machinery safety quality-control order that would have required BIS certification was withdrawn in January 2026. If Chinese makers, facing weak demand at home, push cheaper machine tools, compressors, excavators, abrasives and graphite electrodes into India, Indian makers lose price and share in standard products. Engineered, service-heavy and incentive-backed products hold up better, and buyers of machinery gain from lower prices.",
    effect: "headwind",
    impacts: [
      S("machine_tools", 3, "Standard CNC lathes and machining centres face direct price competition"),
      S("welding_abrasives", 2, "Low-cost abrasives and welding consumables undercut local brands"),
      S("construction_equipment", 2, "Chinese excavators and cranes compete on price; the CIE incentives cushion local makers"),
      S("refractories_electrodes", 2, "Chinese electrode and refractory exports cap prices"),
      S("compressors_engines", 1, "Small compressors and gensets see cheaper imports"),
      S("bearings", 1, "Price-sensitive replacement bearings lose share"),
      S("forgings_castings", 1, "Cheaper imported machines lower costs for parts makers that buy them", "tailwind"),
    ],
  },
  {
    id: "infra-execution-slows",
    title: "Road and project execution stays slow",
    blurb: "Highway awards stay at multi-year lows and contractors delay buying machines",
    story:
      "Domestic construction equipment sales fell about 7% in FY26 as national highway building hit a seven-year low on land and award delays (ICEMA). If execution stays slow in FY28 despite the ₹12.2 lakh crore capex budget, contractors keep old fleets running instead of buying new machines. Earthmovers and cranes feel it first, then the engines, gearboxes and forgings that go into them; pumps for water schemes slip if state payments are late.",
    effect: "headwind",
    impacts: [
      S("construction_equipment", 3, "Contractor fleet purchases follow project awards and execution"),
      S("compressors_engines", 2, "Fewer engines for construction machines and site gensets"),
      S("pumps_valves", 1, "Water-scheme pump orders depend on state payments"),
      S("gears_transmission", 1, "Material-handling and crusher projects delayed"),
      S("forgings_castings", 1, "Off-highway forgings and castings follow machine volumes"),
    ],
  },
  {
    id: "steel-mining-upcycle",
    title: "Steel and mining run hot",
    blurb: "India keeps adding steel capacity while copper and gold mines grind more ore",
    story:
      "Finished steel use rose 7.5% in April-October 2026 (Ministry of Steel/JPC), and global miners are pushing copper and gold throughput. If both continue, consumables that wear out per tonne gain first: refractories and graphite electrodes with steel output, mill liners and grinding media with ore ground. Mining dumpers and dozers sell more to coal and iron-ore mines, and electrode makers benefit if global prices keep recovering after GrafTech's 2026 price rises.",
    effect: "tailwind",
    impacts: [
      S("refractories_electrodes", 3, "Refractories and electrodes are used up with every tonne of steel"),
      S("wear_parts", 3, "Mill liners and grinding media are replaced with every tonne of ore ground"),
      S("construction_equipment", 2, "Mining dumpers, dozers and wire ropes for coal and iron-ore mines"),
      S("gears_transmission", 1, "Gearboxes for steel mills, crushers and conveyors"),
      S("welding_abrasives", 1, "Electrominerals and abrasives for steel plants and foundries"),
    ],
  },
];

export const MACHINERY_DOCS: ResearchLink[] = [
  { title: "Construction equipment: industry volumes to grow by 8-10% in FY2027; cost pressures persist", source: "ICRA (28 Sep 2026)", url: "https://www.icra.in/Research/ViewResearchReport/7127" },
  { title: "ICEMA forecasts stronger construction equipment demand in H2 FY27 as Q2 sales jump 23%", source: "CMV360 (18 Nov 2026)", url: "https://www.cmv360.com/news/icema-forecasts-stronger-construction-equipment-demand-in-h2-fy27-as-q2-sales-jump-23" },
  { title: "Cabinet approves ₹11,000 crore scheme to boost domestic construction and infrastructure equipment manufacturing", source: "DD News (25 Nov 2026)", url: "https://ddindia.co.in/2026/11/cabinet-approves-rs-11000-crore-scheme-to-boost-domestic-construction-and-infrastructure-equipment-manufacturing/" },
  { title: "India's industrial production growth surges to 13.2% in October 2026; capital goods up 22.5%", source: "DD News (30 Nov 2026)", url: "https://ddindia.co.in/2026/11/indias-industrial-production-growth-surges-to-13-2-in-october-2026-manufacturing-expands-14-3/" },
];
