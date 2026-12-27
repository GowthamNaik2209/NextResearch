import type { SectorReport } from "./types";

export const solarmodules: SectorReport = {
  slug: "solarmodules",
  title: "India Solar Manufacturing & ALMM",
  subtitle: "How a procurement list is moving the solar value chain onshore",
  asOf: "Dec 2026",

  stance: {
    label: "Cells gain, modules crowded",
    tone: "neutral",
    line: "ALMM does not create solar demand; it decides who supplies it. Domestic cells are now the scarce, protected layer, while module plants run far below capacity and module margins are narrowing.",
  },
  keyStats: [
    { label: "ALMM cell capacity (List-II)", value: "~49 GW", sub: "after the 15th revision, Nov 2026 (MNRE via Energetica India)" },
    { label: "Module capacity", value: "~262 GW", sub: "~226 GW of it ALMM-listed, Jun 2026 (Mercom)" },
    { label: "Solar added, Apr-Sep 2026", value: "20.8 GW", sub: "H1 FY27 (MNRE); record 44.6 GW in FY26" },
    { label: "Module plant utilisation", value: "~35-40%", sub: "estimate for mid-2026 (IEEFA, Sep 2026)" },
  ],
  thesis: [
    {
      title: "A list, not a subsidy, redirects demand",
      body: "Government-linked, net-metered and open-access projects must buy ALMM-listed modules and, since Jun 2026, listed cells. So much of India's 20.8 GW of solar in Apr-Sep 2026 flows to domestic factories regardless of Chinese prices.",
    },
    {
      title: "The profit pool moves upstream in phases",
      body: "Modules were listed first (2021) and cells in 2025-26; the last window for net-metering and open-access projects to use imported cells closes on 31 Dec 2026. Ingots and wafers follow under List-III from 1 Jun 2028, once at least three makers with 15 GW are listed (MNRE, Mar 2026).",
    },
    {
      title: "Module glut, cell scarcity - for now",
      body: "Module capacity is roughly five to seven times cell capacity and module plants ran at an estimated 35-40% in mid-2026 (IEEFA). Cell-integrated makers earn the premium today, but forecasts of ~60 GW of cells by Mar 2027 (CRISIL) and ~100 GW by end-2027 (ICRA) mean the cell premium may also narrow.",
    },
  ],

  developments: [
    {
      date: "22 Dec 2026",
      title: "Rooftop scheme passes 7.5 million homes",
      body: "PM Surya Ghar, which requires domestic cells and modules, had covered 75.13 lakh households and about 22 GW of rooftop capacity by 22 Dec 2026, with over 41 lakh homes added in Apr-Dec (PIB, via Business Today, 23 Dec 2026). The scheme's target is one crore homes.",
      impact: "pos",
      tag: "Demand",
    },
    {
      date: "16 Dec 2026",
      title: "No extension of the cell deadline",
      body: "An MNRE memorandum kept 31 Dec 2026 as the last date for net-metering and open-access projects to be commissioned with non-listed cells; the cell list (ALMM List-II) has applied to government-backed projects since 1 Jun. Projects that had finished module installation or taken effective steps can claim case-by-case relief on a National Institute of Solar Energy portal by 15 Jan 2027, and homes that give up the rooftop subsidy are exempt until 31 Mar 2027 (PV Tech, 21 Dec 2026; Energetica India).",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "1 Dec 2026",
      title: "Cell lines run near full, module lines half idle",
      body: "JMK Research put cell capacity at 57 GW and module capacity at 272 GW at end-Sep 2026, after 7.1 GW of cells and 39 GW of modules were added in Jul-Sep. Cell lines ran at about 90% utilisation in the quarter and module lines at about 54% (JMK Research, Q3 2026 update).",
      impact: "neutral",
      tag: "Capacity",
    },
    {
      date: "27 Nov 2026",
      title: "Listed cell capacity reaches ~49 GW",
      body: "MNRE's 15th revision of ALMM List-II took enlisted cell capacity to 49,007 MW, adding 2 GW of TOPCon cells from Gopin Semicon; on 6 Nov Reliance added 2.1 GW of heterojunction cells (Energetica India). The list started at 13 GW in Jul 2025.",
      impact: "pos",
      tag: "Capacity",
    },
    {
      date: "Nov 2026",
      title: "US duty orders on Indian cells and modules",
      body: "The US set final duty rates in Sep 2026 for most Indian producers - 123.04% anti-dumping and 126.09% anti-subsidy (countervailing). The US International Trade Commission found injury in Oct, and both duties took effect in Nov, largely shutting the US market for India-made panels.",
      impact: "neg",
      tag: "Trade",
    },
    {
      date: "Sep 2026",
      title: "Module overcapacity flagged",
      body: "IEEFA estimated module capacity at ~233 GW by Jun 2026, running at about 35-40% utilisation against the 50-65% needed to be sustainable, and expects overcapacity to persist to 2030. Mercom put H1 2026 additions at 50.6 GW of modules and 9.7 GW of cells.",
      impact: "neg",
      tag: "Capacity",
    },
  ],

  overview: {
    narrative: [
      "India had ~175 GW of installed solar at Oct 2026 and targets 500 GW of non-fossil capacity by 2030, implying 40-50 GW of solar a year. Demand is set by targets, tenders and rooftop subsidies, not by ALMM.",
      "ALMM, 40% basic customs duty on modules and the ₹24,000 Cr PLI for high-efficiency modules turned India from an importer of Chinese panels into a module-surplus market within five years; module plants now run well below capacity.",
      "The gap is upstream: listed cell capacity (~49 GW) is a fraction of module capacity, and polysilicon and wafers are still almost entirely imported. List-II is closing the cell gap fast; List-III (2028) targets wafers.",
    ],
    chart: {
      title: "Annual solar capacity additions in India",
      unit: "GW",
      source: "MNRE / CEA; FY27-30 NextResearch estimates (FY27 builds on 20.8 GW in Apr-Sep 2026)",
      points: [
        { label: "FY22", value: 13.9 },
        { label: "FY23", value: 12.8 },
        { label: "FY24", value: 15.0 },
        { label: "FY25", value: 23.8 },
        { label: "FY26", value: 44.6 },
        { label: "FY27P", value: 45, projected: true },
        { label: "FY28P", value: 45, projected: true },
        { label: "FY30P", value: 50, projected: true },
      ],
    },
    snapshot: [
      { label: "BCD on modules / cells", value: "40% / 25%", tone: "neutral" },
      { label: "ALMM module vs cell capacity", value: "~226 vs ~49 GW", tone: "neg" },
      { label: "Cell capacity outlook", value: "~60 GW by Mar 2027 (CRISIL)", tone: "neutral" },
      { label: "DCR vs non-DCR TOPCon module", value: "~$0.29 vs ~$0.16/W (SMM, Jan 2026)", tone: "neg" },
      { label: "Imported-cell window for rooftop/open access", value: "Ends 31 Dec 2026", tone: "pos" },
      { label: "Wafer import dependence", value: ">90%", tone: "neg" },
    ],
  },

  valueChain: [
    { stage: "Polysilicon, ingots & wafers", zoneIds: ["polywafer"], margin: "Nascent in India", moat: "high", note: "China holds >90% of global supply; Adani, Reliance and Waaree are building the first Indian capacity ahead of List-III in 2028." },
    { stage: "Glass, EVA & backsheet", zoneIds: ["glass_eva"], margin: "Cyclical, duty-dependent", moat: "medium", note: "Solar glass is protected by anti-dumping duties on China and Vietnam; few domestic producers." },
    { stage: "Solar cells", zoneIds: ["cells"], margin: "25-30%+ EBITDA", moat: "high", note: "The scarce, policy-protected layer under List-II; Premier ran its cell lines at 99% in Jul-Sep 2026. Rapid capacity additions are the threat to the premium." },
    { stage: "Module assembly", zoneIds: ["modules"], margin: "10-15% EBITDA, narrowing", moat: "low", note: "ALMM's first beneficiary, now crowded: plants ran at ~35-40% in mid-2026 (IEEFA); margins hinge on cell integration." },
    { stage: "BOS: mounting, cables & inverters", zoneIds: ["mounting", "inverters"], margin: "10-15% EBITDA", moat: "medium", note: "Scales with installations rather than ALMM; inverters still largely imported." },
    { stage: "EPC & project developers", zoneIds: ["epc"], margin: "Thin EPC, steady IPP", moat: "medium", note: "Bear the cost of domestic cells and modules; pass-through depends on tariff and tender terms, and higher rates raise financing costs." },
  ],

  drivers: [
    { title: "Mandated domestic sourcing", metric: "ALMM I + II, III from 2028", body: "Government-linked, rooftop and net-metered projects must buy listed modules and listed cells; wafers follow from Jun 2028." },
    { title: "Renewable build-out", metric: "20.8 GW in Apr-Sep 2026", body: "The 500 GW non-fossil target needs 40-50 GW of solar a year, set by SECI, NTPC and state tenders." },
    { title: "Rooftop and farm schemes", metric: "7.5 million homes", body: "PM Surya Ghar (₹75,021 Cr) and PM-KUSUM require domestic cells and modules, giving listed makers a retail and farm channel." },
    { title: "Production incentives and duties", metric: "₹24,000 Cr PLI", body: "The high-efficiency module PLI and 40%/25% customs duties reward integrated capacity over imports." },
  ],
  mix: {
    title: "Solar capacity additions by segment, FY26 (% of 44.6 GW)",
    source: "MNRE (rooftop 8.71 GW, PM-KUSUM 7.67 GW); utility-scale & other is the remainder",
    slices: [
      { label: "Utility-scale & other", value: 63 },
      { label: "Rooftop", value: 20 },
      { label: "PM-KUSUM (farm solar)", value: 17 },
    ],
  },

  pestle: {
    political: [
      { point: "Atmanirbhar policy stack (ALMM, PLI, BCD) has stayed consistent across budgets and states.", impact: "pos" },
      { point: "Policy can bend when supply is short - ALMM was paused in FY24, and the cell rule gave rooftop and open-access projects a window to Dec 2026.", impact: "neg" },
    ],
    economic: [
      { point: "Domestic cells and DCR modules cost far more than Chinese imports, raising costs for rooftop and DCR-bound projects.", impact: "neg" },
      { point: "Captive demand underwrites multi-GW cell capex and supports order books, though module plants run well below capacity.", impact: "neutral" },
    ],
    social: [
      { point: "Rooftop subsidies bring solar to households, broadening demand beyond utilities.", impact: "pos" },
      { point: "Factory build-out creates manufacturing jobs in Gujarat, Odisha, Telangana and Tamil Nadu.", impact: "pos" },
    ],
    technological: [
      { point: "Shift from PERC to TOPCon and heterojunction cells can strand older lines quickly.", impact: "neg" },
      { point: "New Indian cell lines are mostly TOPCon, close to global efficiency frontiers.", impact: "pos" },
    ],
    legal: [
      { point: "ALMM enlistment requires BIS certification and factory inspection, a real entry barrier.", impact: "pos" },
      { point: "US anti-dumping and countervailing duty orders (Nov 2026) and forced-labour rules hit export-heavy makers.", impact: "neg" },
    ],
    environmental: [
      { point: "Solar is central to India's net-zero 2070 path and coal displacement.", impact: "pos" },
      { point: "Module end-of-life waste is rising; e-waste rules now cover solar panels.", impact: "neutral" },
    ],
  },

  beneficiaries: [
    { key: "waaree", tier: "core", why: "India's largest ALMM-listed module maker; 5.4 GW of cells today, targeting 15.4 GW by end-FY27." },
    { key: "premierEnergies", tier: "core", why: "Integrated cell and module maker with ~10.6 GW of cells after a 7 GW TOPCon line in late 2026; best placed for the cell mandate." },
    { key: "adanient", tier: "core", why: "Mundra integrated plant spans polysilicon to modules; the most upstream Indian player." },
    { key: "websol", tier: "direct", why: "Pure-play cell maker; cell scarcity under List-II lifts pricing power." },
    { key: "emmvee", tier: "direct", why: "Integrated TOPCon cell and module maker (listed Nov 2025); own cells suit the List-II mandate." },
    { key: "borosilRenew", tier: "direct", why: "Main domestic solar-glass producer, protected by anti-dumping duties." },
    { key: "sterlingWilson", tier: "indirect", why: "Pure-play solar EPC; volumes rise with tender awards." },
    { key: "kpiGreen", tier: "indirect", why: "Gujarat EPC and IPP scaling solar and hybrid capacity." },
    { key: "karamtara", tier: "indirect", why: "Largest Indian maker of mounting structures and tracker parts (listed Sep 2026); volumes follow installed GW." },
    { key: "tataPowerSolar", tier: "indirect", why: "Own cell and module plant in Tamil Nadu plus a large rooftop business." },
  ],

  companyNews: [
    { key: "premierEnergies", date: "Oct-Nov 2026", development: "Commissioned a 7 GW TOPCon cell line (commercial output from Nov 2026), taking cell capacity to ~10.6 GW; cell lines ran at 99% utilisation in Q2 FY27 and the order book stood at 10.7 GW (company results, via Mercom and Powerpeak Digest).", impact: "Adds listed cell supply while cells are still scarce.", tone: "pos" },
    { key: "waaree", date: "Oct 2026", development: "Q2 FY27: order book of ₹59,200 Cr including 25.6 GW of modules; 5.4 GW of cells at 81% utilisation, targeting 15.4 GW by end-FY27 (company results, via pv magazine India and Mercom).", impact: "The largest module maker is racing to integrate cells as module margins narrow.", tone: "pos" },
    { key: "relNewEnergy", date: "6 Nov 2026", development: "Added 2,131 MW of heterojunction cells to ALMM List-II, taking its listed cell capacity to 3,369 MW (Energetica India).", impact: "A new large integrated entrant using a different cell technology from the TOPCon majority.", tone: "pos" },
    { key: "waaree", date: "Nov 2026", development: "Plans to take its Texas module plant to 4.8 GW (Mercom) as US duty orders on India-made cells and modules took effect.", impact: "US sales shift to US-made modules; exports from India to the US are largely shut, so domestic ALMM demand matters more.", tone: "neutral" },
    { key: "adanient", date: "2025-26", development: "Scaling the Mundra integrated plant toward ~10 GW across ingot to module.", impact: "Shows India can host polysilicon-to-module integration at scale.", tone: "pos" },
    { key: "tataPowerSolar", date: "2025", development: "Ramped its 4.3 GW cell and module plant in Tirunelveli.", impact: "Captive cells support DCR rooftop and EPC demand.", tone: "pos" },
  ],

  risks: [
    { risk: "Module overcapacity (~35-40% utilisation) compresses margins", mitigant: "Cell integration; List-II restricts competition to listed cells", severity: "high" },
    { risk: "Cell capacity catches up (~60-100 GW forecast by 2027) and the cell premium fades", mitigant: "Wafer integration ahead of List-III; scale and efficiency leadership", severity: "medium" },
    { risk: "US duty orders keep the export outlet shut", mitigant: "US-based plants; redirect to domestic demand", severity: "medium" },
    { risk: "Technology shift strands PERC lines", mitigant: "New capacity largely TOPCon and heterojunction; upgrade capex", severity: "medium" },
  ],
  outlook: {
    bull: "List-II and List-III hold firm, rooftop and utility demand stays at 45 GW+ a year, and integrated makers keep a cell-and-wafer premium into FY28.",
    base: "Cells stay tight into early 2027 and then loosen as new lines start; module margins stay thin and the profit pool moves to makers with cells and, later, wafers.",
    bear: "With the US outlet shut and cell capacity overshooting, prices fall across modules and cells; only the most integrated, lowest-cost players earn returns and smaller assemblers consolidate.",
  },
  reading: [
    { title: "Approved List of Models and Manufacturers (ALMM)", source: "Ministry of New and Renewable Energy", url: "https://mnre.gov.in/en/approved-list-of-models-and-manufacturers-almm/" },
    { title: "Assessing overcapacity risk in India's solar PV manufacturing market", source: "IEEFA", url: "https://ieefa.org/sites/default/files/2026-09/Assessing%20overcapacity%20risk%20in%20India%E2%80%99s%20solar%20PV%20manufacturing%20market-2.pdf", year: "2026" },
    { title: "Solar cell capacity under ALMM reaches 49 GW in November 2026", source: "Energetica India", url: "https://www.energetica-india.net/news/solar-cell-capacity-under-almm-reaches-49-gw-in-november-2026", year: "2026" },
    { title: "Solar PV Global Supply Chains", source: "International Energy Agency", url: "https://www.iea.org/reports/solar-pv-global-supply-chains", year: "2022" },
    { title: "India solar market research", source: "Mercom India Research", url: "https://www.mercomindia.com/research" },
  ],
};
