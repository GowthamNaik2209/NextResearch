import type { SectorReport } from "./types";

export const energy: SectorReport = {
  slug: "energy",
  title: "India Power Generation",
  subtitle: "A coal-anchored grid adding renewables, storage and new thermal at once",
  asOf: "Dec 2026",

  stance: {
    label: "Structural tailwind",
    tone: "pos",
    line: "Demand is running ahead of plan (up 11.6% in Apr-Nov 2026), so coal, renewables and storage are all being built at once; value is shifting toward storage, equipment makers and scale IPPs, while a 6% repo rate makes capital dearer.",
  },
  keyStats: [
    { label: "Installed capacity, Nov 2026", value: "~569 GW", sub: "30 Nov 2026 (MNRE year-end review); 533 GW at Mar 2026" },
    { label: "Non-fossil share of capacity", value: "~56%", sub: "318 GW, 30 Nov 2026 (MNRE)" },
    { label: "Coal share of generation", value: "~70%", sub: "Oct 2026 (Coal Ministry); ~66% in Jul-Sep (CREA)" },
    { label: "Power demand growth", value: "11.6%", sub: "Apr-Nov 2026 vs a year ago (ICRA, Dec 2026); record peak 270.8 GW on 21 May" },
  ],
  thesis: [
    {
      title: "Demand is outrunning the old plan",
      body: "Electricity demand grew 11.6% in Apr-Nov 2026, partly off a weak, rainy 2025, and ICRA raised its FY27 growth forecast to 10-11% from 8.5% in December. Cooling, industry and data centres keep peaks high, and the Ministry of Power plans at least 97 GW of new coal and lignite capacity by FY35 alongside renewables.",
    },
    {
      title: "Renewables need storage to keep scaling",
      body: "India added 51.7 GW of renewables in Jan-Nov 2026, 44.7 GW of it solar (MNRE), but evening peaks still lean on coal. A ₹14,500 Cr viability-gap scheme for 92 GWh of storage (Cabinet, Nov 2026), large battery and pumped-storage tenders, and co-located storage in solar tenders make storage the next build-out.",
    },
    {
      title: "Manufacturing moves onshore",
      body: "ALMM rules for modules and, since Jun 2026, cells, plus PLI schemes and import duties shift profit from Chinese suppliers to Indian module, cell, turbine and boiler-turbine-generator (BTG) makers; proposed domestic-content rules would extend this to battery storage.",
    },
  ],

  developments: [
    {
      date: "25 Dec 2026",
      title: "Capacity reaches 569 GW, 56% of it non-fossil",
      body: "MNRE's year-end review put installed capacity at 569.35 GW on 30 Nov 2026, of which 318.48 GW (55.9%) is non-fossil: solar 180.54 GW, wind 59.77 GW and large hydro 52.31 GW. India added 51.69 GW of renewables in Jan-Nov 2026, 44.73 GW of it solar, against 44.58 GW a year earlier. ALMM-listed capacity stands at about 231 GW of modules and 49 GW of cells.",
      impact: "pos",
      tag: "Capacity",
    },
    {
      date: "22 Dec 2026",
      title: "ICRA lifts FY27 demand growth forecast to 10-11%",
      body: "Demand rose 11.6% in Apr-Nov 2026 and ICRA raised its full-year forecast from 8.5%. November use was 136.54 billion units, up about 11%, with a 235.56 GW peak; growth eased to 7.3% in the first 19 days of December. Coal plants held about 8 days of stock on 9 Dec, and exchange spot prices averaged ₹5.4/kWh to 10 Dec against ₹4.1 in November (ICRA via Energetica India and Down To Earth; November figures are government data).",
      impact: "neutral",
      tag: "Demand",
    },
    {
      date: "4 Dec 2026",
      title: "RBI lifts the repo rate to 6.00%",
      body: "The RBI raised its policy rate by 50 bps to 6.00%, after a 25 bps rise to 5.50% on 7 Oct. Power projects are funded mostly with long-term debt, so higher rates raise the cost of new plants and squeeze returns on fixed-tariff contracts.",
      impact: "neg",
      tag: "Rates",
    },
    {
      date: "3 Dec 2026",
      title: "SJVN awards pumped-storage contracts",
      body: "From SJVN's 2,000 MW/16,000 MWh pumped-storage tender, Tata Power won 330 MW/2,640 MWh from its Bhivpuri plant and Avaada 260 MW/2,080 MWh, each under proposed 40-year agreements (pv magazine India, 3 Dec 2026).",
      impact: "pos",
      tag: "Storage",
    },
    {
      date: "Nov 2026",
      title: "₹14,500 Cr support for 92 GWh of storage",
      body: "The Union Cabinet approved ₹14,500 Cr of viability gap funding for 92 GWh of grid-scale storage, about 30 GWh of it batteries (Energetica India, 24 Nov; Mercom, 26 Nov 2026). NTPC Green floated a 10 GW/40 GWh battery tender (bids due 8 Dec), and the Ministry of Power proposed domestic-content rules for storage in its bidding guidelines (12 Nov).",
      impact: "pos",
      tag: "Storage",
    },
    {
      date: "Jul 2026",
      title: "Domestic-cell rule in force, with a short window",
      body: "ALMM List-II, live since 1 Jun 2026, requires India-made listed cells in government-backed projects. MNRE gave net-metering and open-access projects a final window to 31 Dec 2026 and ruled out any blanket extension (18 Jul 2026).",
      impact: "pos",
      tag: "Manufacturing",
    },
  ],

  overview: {
    narrative: [
      "India is the world's third-largest power producer. Coal still supplies about two-thirds to three-quarters of electricity depending on the season, while almost all new capacity is solar and wind: non-fossil sources were about 56% of installed capacity in Nov 2026 (MNRE).",
      "The grid now needs both: new coal and pumped hydro for evening and night peaks, and cheap solar for daytime. Battery storage is scaling fastest - about 9 GWh was operating by Oct 2026 (CREA), and new support covers 92 GWh of storage.",
      "The constraints are grid lines in renewable-rich states, unsigned power-sale agreements, thin coal stocks in high-demand months, weak discom finances and, since the Oct and Dec 2026 rate rises, a higher cost of capital.",
    ],
    chart: {
      title: "Installed power generation capacity in India",
      unit: "GW",
      source: "CEA installed capacity reports (31 Mar each year); Nov 26 = 30 Nov 2026, MNRE year-end review; FY30 NextResearch estimate",
      points: [
        { label: "FY21", value: 382 },
        { label: "FY22", value: 399 },
        { label: "FY23", value: 416 },
        { label: "FY24", value: 442 },
        { label: "FY25", value: 475 },
        { label: "FY26", value: 533 },
        { label: "Nov 26", value: 569 },
        { label: "FY30P", value: 750, projected: true },
      ],
    },
    snapshot: [
      { label: "Solar capacity, Nov 2026", value: "~181 GW", tone: "pos" },
      { label: "Renewables added, Jan-Nov 2026", value: "51.7 GW", tone: "pos" },
      { label: "Battery storage operating", value: "~9 GWh (CREA, Oct 2026)", tone: "neutral" },
      { label: "Coal stock at plants (9 Dec 2026)", value: "~8 days vs 19-20 norm", tone: "neg" },
      { label: "Exchange spot price (Dec avg to 10 Dec 2026)", value: "₹5.4/kWh (Nov avg ₹4.1)", tone: "neutral" },
      { label: "ALMM module vs cell capacity", value: "~231 vs ~49 GW", tone: "neutral" },
    ],
  },

  valueChain: [
    { stage: "Thermal & hydro equipment", zoneIds: ["thermal_equip", "hydro_equip"], margin: "8-12% EBITDA", moat: "high", note: "Boiler-turbine-generator sets and hydro turbines are a near-duopoly of BHEL and L&T; the 97 GW coal plan keeps order books full, so execution speed is the bottleneck." },
    { stage: "Solar & wind manufacturing", zoneIds: ["solar_equip", "wind_equip"], margin: "15-25% EBITDA", moat: "medium", note: "ALMM and duties protect margins; module plants run well below capacity, while cell lines are still scarce." },
    { stage: "Battery storage manufacturing", zoneIds: ["storage_equip"], margin: "Early, sub-scale", moat: "medium", note: "Cells still mostly imported; proposed domestic-content rules for storage tenders would favour local cell and pack makers." },
    { stage: "Regulated thermal & hydro generators", zoneIds: ["thermal_gencos", "hydro_gencos"], margin: "15.5-16.5% regulated RoE", moat: "high", note: "Cost-plus tariffs give steady returns; long contracts with state discoms." },
    { stage: "Solar, wind & hybrid IPPs", zoneIds: ["solar_developers", "wind_developers"], margin: "80-90% EBITDA, high debt", moat: "medium", note: "Returns depend on cost of capital, land and grid access; the 2026 rate rises bite on projects bid at fixed tariffs." },
    { stage: "Storage integrators & PSP", zoneIds: ["storage_integrators"], margin: "Contracted, annuity-like", moat: "low", note: "Battery tariffs bottomed in 2025 and rose in 2026 tenders (~₹2.3-2.4 lakh/MW a month for 2-hour storage); pumped-hydro sites are scarcer and carry 40-year contracts." },
  ],

  drivers: [
    { title: "Power demand growth", metric: "11.6% in Apr-Nov 2026", body: "Cooling load, industry, electric mobility and data centres push energy and peak demand to records; ICRA raised its FY27 growth forecast to 10-11% in Dec 2026." },
    { title: "Non-fossil target", metric: "318 of 500 GW by 2030", body: "SECI, NTPC, NHPC, SJVN and state agencies keep tendering solar, hybrid and round-the-clock projects; 51.7 GW of renewables came online in Jan-Nov 2026." },
    { title: "Storage build-out", metric: "₹14,500 Cr for 92 GWh", body: "New viability gap funding (Nov 2026), co-located storage in solar tenders and long pumped-storage contracts make batteries and pumped hydro bankable." },
    { title: "Thermal pipeline", metric: "97 GW more coal by FY35", body: "The Ministry of Power plans at least 97 GW of new coal and lignite capacity by FY35, reviving orders for BTG makers and capex for NTPC and private IPPs." },
  ],
  mix: {
    title: "Installed capacity by source, 31 Oct 2026 (% of ~563 GW)",
    source: "NextResearch from CEA (31 Oct 2026: 312 GW non-fossil, 251 GW fossil) and MNRE source data; approximate",
    slices: [
      { label: "Coal & lignite", value: 40 },
      { label: "Solar", value: 31 },
      { label: "Wind", value: 11 },
      { label: "Large hydro", value: 9 },
      { label: "Gas, nuclear & others", value: 9 },
    ],
  },

  pestle: {
    political: [
      { point: "Strong central backing for both energy security (97 GW of new coal) and transition (500 GW target, storage support).", impact: "pos" },
      { point: "State discoms are politically pressed to keep tariffs low, which delays payments and contract signing.", impact: "neg" },
    ],
    economic: [
      { point: "Solar-plus-storage and hybrid power now bid near ₹3-4.5/kWh, competitive with new coal.", impact: "pos" },
      { point: "Projects are capital-heavy; the repo rate rose to 5.50% in Oct and 6.00% in Dec 2026, raising borrowing costs for IPPs.", impact: "neg" },
    ],
    social: [
      { point: "Rising incomes lift air-conditioner ownership and per-capita power use from a low base (~1,400 kWh).", impact: "pos" },
      { point: "Land acquisition and local resistance slow hydro, transmission and large solar parks.", impact: "neg" },
    ],
    technological: [
      { point: "Cheaper LFP cells and TOPCon/heterojunction modules keep cutting the cost of firm renewable power.", impact: "pos" },
      { point: "Fast tech change can strand older module and cell lines within a few years.", impact: "neutral" },
    ],
    legal: [
      { point: "ALMM lists for modules and cells, proposed storage local-content rules and Renewable Consumption Obligations lock in domestic demand.", impact: "pos" },
      { point: "Tariff disputes and change-in-law claims often go to CERC, APTEL or high courts (Rajasthan's retroactive storage local-content rule was quashed in Nov 2026), delaying cash flows.", impact: "neutral" },
    ],
    environmental: [
      { point: "Non-fossil sources were about 56% of capacity by Nov 2026, well past the 50% goal for 2030; next come 500 GW of non-fossil capacity by 2030 and net zero by 2070.", impact: "pos" },
      { point: "Heatwaves, weak hydro years and coal-plant emission norms add operating and compliance risk.", impact: "neg" },
    ],
  },

  beneficiaries: [
    { key: "ntpc", tier: "core", why: "Largest generator; adding coal, renewables (NTPC Green), pumped storage and nuclear." },
    { key: "bhel", tier: "core", why: "Main supplier of coal BTG sets and hydro turbines; record thermal order book." },
    { key: "tataPowerEnergy", tier: "core", why: "Integrated across thermal, renewables, pumped storage (Bhivpuri) and solar cell/module making." },
    { key: "adaniGreenEnergy", tier: "direct", why: "One of India's largest RE IPPs; building the 30 GW Khavda park." },
    { key: "waareeEnergy", tier: "direct", why: "Largest solar module maker; adding cells as the domestic-cell rule applies." },
    { key: "suzlon", tier: "direct", why: "Market leader in wind turbines; hybrid and FDRE tenders lift wind orders." },
    { key: "jswEnergy", tier: "direct", why: "Thermal, hydro, renewables and fast-growing battery storage portfolio." },
    { key: "adaniPower", tier: "direct", why: "Largest private thermal IPP; expanding coal capacity as base-load demand rises." },
    { key: "nhpc", tier: "indirect", why: "Largest hydro PSU with a growing pumped-storage pipeline." },
    { key: "ntpcGreenEnergy", tier: "indirect", why: "NTPC's listed renewable arm (Nov 2024); one of the largest RE pipelines at a PSU cost of capital." },
  ],

  companyNews: [
    { key: "tataPowerEnergy", date: "3 Dec 2026", development: "Won 330 MW/2,640 MWh from SJVN's pumped-storage tender for its 1,000 MW Bhivpuri project, under a proposed 40-year agreement; 654 MW of Bhivpuri is now contracted (pv magazine India).", impact: "Pumped hydro is being bought on long contracts, a steady model for evening-peak supply.", tone: "pos" },
    { key: "acmeSolarEnergy", date: "1 Dec 2026", development: "Operating battery storage reached 6.98 GWh after adding 1,343 MWh in Nov 2026 across Rajasthan projects, with 3.34 GW of renewables running (pv magazine India).", impact: "Firm-power and solar-plus-storage contracts are turning into installed batteries at scale.", tone: "pos" },
    { key: "ntpcGreenEnergy", date: "9 Nov 2026", development: "Floated a 10 GW/40 GWh battery storage tender, bids due 8 Dec 2026 (TaiyangNews); in Aug 2026 it won West Bengal's 200 MW/800 MWh tender at ₹4.35 lakh/MW a month.", impact: "PSU buyers are now tendering storage at the same scale as solar.", tone: "pos" },
    { key: "waareeEnergy", date: "Oct-Nov 2026", development: "Reported a ₹59,200 Cr order book (25.6 GW of modules) at Q2 FY27, 5.4 GW of cells with a target of 15.4 GW by end-FY27, and plans to take its US module plant to 4.8 GW as US duty orders on India-made cells and modules took effect (Mercom, pv magazine India).", impact: "Domestic orders and US-made supply replace exports from India to the US.", tone: "neutral" },
    { key: "jswEnergy", date: "Mar 2025", development: "Completed the ~4.7 GW O2 Power renewable acquisition.", impact: "Shows consolidation in renewable IPPs as scale lowers capital costs.", tone: "pos" },
    { key: "bhel", date: "FY25", development: "Booked record order inflows of ~₹90,000 Cr+, mostly coal BTG sets.", impact: "Confirms the thermal revival; execution speed is now the bottleneck.", tone: "pos" },
  ],

  risks: [
    { risk: "Discom stress and unsigned power-sale agreements", mitigant: "Late-payment rules, RDSS reforms, central PSU offtakers", severity: "high" },
    { risk: "Transmission lag causes renewable curtailment", mitigant: "Green Energy Corridors, ISTS build-out, co-located storage", severity: "medium" },
    { risk: "Higher interest rates (repo 6.00% from 4 Dec 2026) squeeze fixed-tariff project returns", mitigant: "Long-dated PSU and green bond funding; regulated cost-plus tariffs for thermal and hydro", severity: "medium" },
    { risk: "Thin coal stocks, heatwaves or a weak hydro year", mitigant: "Coal supply to power plants up 5.1% in Apr-Sep 2026 (ICRA), plus storage and pumped hydro", severity: "medium" },
  ],
  outlook: {
    bull: "Demand keeps growing 8%+ a year, the 92 GWh storage programme is built on time and India passes ~750-800 GW of capacity by FY30 with domestic cells.",
    base: "Capacity reaches ~700-750 GW by FY30; coal still supplies most energy while solar-plus-storage meets new peaks; higher rates trim IPP returns but not the build-out.",
    bear: "Discom stress, grid delays and costlier capital slow contract signing, leaving manufacturers with excess capacity and IPPs with idle projects.",
  },
  reading: [
    { title: "Installed capacity reports", source: "Central Electricity Authority", url: "https://cea.nic.in/installed-capacity-report/?lang=en" },
    { title: "Quarterly energy snapshot for India: Q2 2026-27", source: "Centre for Research on Energy and Clean Air", url: "https://energyandcleanair.org/quarterly-energy-snapshot-for-india-q2-2026-27/", year: "2026" },
    { title: "India's power demand rises 11.6%, ICRA raises annual growth forecast", source: "Down To Earth (ICRA data)", url: "https://www.downtoearth.org.in/energy/indias-power-demand-rises-116-icra-raises-annual-growth-forecast", year: "2026" },
    { title: "India electricity data and insights", source: "Ember", url: "https://ember-energy.org/countries-and-regions/india/" },
    { title: "Ministry of New and Renewable Energy", source: "MNRE", url: "https://mnre.gov.in/" },
  ],
};
