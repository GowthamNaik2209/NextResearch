// Steel & Metals: what-if scenarios and the curated reading list.
// Wired into ../scenarios.ts (SCENARIOS.metals) and ../docs.ts (SECTOR_DOCS.metals).
import type { Scenario, ScenarioImpact } from "../scenarios";
import type { ResearchLink } from "../docs";

const S = (zone: string, severity: 1 | 2 | 3, why: string, effect?: "headwind" | "tailwind"): ScenarioImpact => ({ zone, severity, why, effect });

export const METALS_SCENARIOS: Scenario[] = [
  {
    id: "steel-demand-outruns-capacity",
    title: "Steel demand keeps outrunning supply",
    blurb: "Infrastructure and housing keep steel use growing faster than output",
    story:
      "Finished steel use rose 7.5% in April-October 2026 while crude steel output grew 2.6% (JPC), and India stayed a net importer. If public capex and housing keep demand growing near this pace into FY28 and the safeguard duty holds imports back, Indian mills run fuller and steel spreads widen. Integrated makers with captive ore gain most; iron ore, pellet and ferro alloy suppliers sell more tonnes, and branded tube and rebar makers grow with construction.",
    effect: "tailwind",
    impacts: [
      S("integrated_steel", 3, "Mills run fuller and earn a wider spread over ore and coal"),
      S("secondary_steel", 3, "Rebar and structural demand lifts long-steel prices"),
      S("iron_ore", 2, "More ore and pellets for every extra tonne of steel"),
      S("structural_coated", 2, "Branded tubes, roofing and TMT grow with building activity"),
      S("ferro_alloys", 2, "Manganese alloys go into every heat of steel"),
      S("coal_coke", 1, "More coking coal and coke for blast furnaces"),
      S("pipes_tubes", 1, "Water and gas pipeline projects add pipe orders"),
    ],
  },
  {
    id: "china-steel-flood",
    title: "Cheap Chinese steel floods back",
    blurb: "China pushes more steel abroad as its home market shrinks",
    story:
      "China exported 95.5 Mt of finished steel in January-October 2026, slightly less than a year earlier, but its exports of semi-finished steel rose about 45% (GACC data via SteelOrbis). India's safeguard duty on flat steel falls to 11% in April 2027 and expires in April 2028. If Chinese mills cut prices further, Indian steel prices fall, mill spreads narrow and expansions slow. Stainless, outside the safeguard, is exposed to Chinese and Indonesian imports; tube and pipe makers that buy coil gain from cheaper input.",
    effect: "headwind",
    impacts: [
      S("integrated_steel", 3, "Import parity pricing pulls down flat-steel prices and margins"),
      S("stainless_alloy", 2, "Stainless is outside the safeguard and competes with Chinese and Indonesian imports"),
      S("secondary_steel", 2, "Cheaper billets and semis undercut long-steel prices"),
      S("iron_ore", 2, "Lower steel prices feed back into iron ore and pellet prices"),
      S("ferro_alloys", 1, "Weaker steel margins squeeze alloy prices"),
      S("structural_coated", 1, "Tube and sheet makers buy coil cheaper", "tailwind"),
      S("pipes_tubes", 1, "Pipe makers pass through lower plate and coil costs", "tailwind"),
    ],
  },
  {
    id: "coking-coal-spike",
    title: "Coking coal prices spike",
    blurb: "A supply shock in Australia or Russia lifts imported coking coal",
    story:
      "India imports nearly 92% of its coking coal (Draft Steel Policy, October 2026), mostly from Australia, the US, Russia and Mozambique. A cyclone in Queensland or a supply disruption can lift seaborne prices sharply within weeks. Blast-furnace makers without captive coal see costs jump before steel prices follow, while domestic coking-coal miners and coke makers protected by the met coke anti-dumping duty gain. Sponge-iron and scrap-based mills, which do not use coking coal, gain share.",
    effect: "headwind",
    impacts: [
      S("integrated_steel", 3, "Coking coal is the largest and most volatile blast-furnace cost"),
      S("coal_coke", 3, "Domestic coking coal and coke become more valuable", "tailwind"),
      S("secondary_steel", 2, "DRI and induction mills avoid coking coal and gain on cost", "tailwind"),
      S("recycling", 1, "Scrap-based steelmaking becomes more competitive", "tailwind"),
      S("pipes_tubes", 1, "Integrated DI-pipe makers with their own blast furnaces see costs rise"),
    ],
  },
  {
    id: "base-metals-supercycle",
    title: "Copper and silver stay at records",
    blurb: "Grid, data-centre and EV demand keep base-metal prices high",
    story:
      "Copper set records above US$14,700 a tonne in September 2026 as grids, data centres and EVs pulled demand, while silver earned Hindustan Zinc a record quarter. If prices stay near these levels, miners with their own ore (Hindustan Copper, Hindustan Zinc) and integrated aluminium smelters earn wide margins. Custom copper smelters gain less, because the same concentrate shortage keeps their treatment charges near record lows; recyclers gain as scrap becomes more valuable.",
    effect: "tailwind",
    impacts: [
      S("copper", 3, "The only listed miner earns the full price; smelters still face low fees"),
      S("zinc_silver", 3, "Low-cost zinc and silver output earns a wide margin"),
      S("aluminium", 2, "Integrated smelters with captive power gain from firm LME prices"),
      S("recycling", 2, "Copper, aluminium and lead scrap is worth more"),
      S("structural_coated", 1, "Zinc costs for galvanised sheet rise", "headwind"),
    ],
  },
];

export const METALS_DOCS: ResearchLink[] = [
  { title: "India's finished steel consumption nears 100 million tonnes in April-October", source: "DD News (5 Nov 2026)", url: "https://ddindia.co.in/2026/11/indias-finished-steel-consumption-nears-100-million-tonnes-in-april-october/" },
  { title: "India releases draft steel policy, targets 604 million tonnes of capacity by 2047", source: "Business Today (11 Oct 2026)", url: "https://www.businesstoday.in/latest/economy/story/india-releases-draft-steel-policy-targets-604-million-tonnes-of-capacity-by-2047-560870-2026-10-11" },
  { title: "India imposes phased three-year safeguard duty on steel imports", source: "SteelOrbis (31 Dec 2025)", url: "https://www.steelorbis.com/steel-news/latest-news/india-imposes-phased-three-year-safeguard-duty-on-steel-imports-from-china-vietnam-nepal-1427200.htm" },
  { title: "Hindalco reports Q2 FY27 results", source: "Aditya Birla Group (6 Nov 2026)", url: "https://www.adityabirla.com/media/press-releases/hindalco-reports-q2-fy27-results/" },
  { title: "Steel: healthy demand and better realisations to support FY2027 profitability", source: "ICRA (26 Nov 2026)", url: "https://www.icra.in/Research/ViewResearchReport/7213" },
  { title: "Coking coal conundrum: tighter seaborne supply to weigh on steelmakers' margins in Q4 FY2027", source: "ICRA (2 Dec 2026)", url: "https://www.icra.in/Research/ViewResearchReport/7236" },
];
