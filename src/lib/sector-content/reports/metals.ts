import type { SectorReport } from "./types";

export const metals: SectorReport = {
  slug: "metals",
  title: "India Steel & Metals",
  subtitle: "Iron ore, coking coal and ferro alloys, the steel mills and smelters, and the pipes and building steel they feed - a chain that earns on spreads",
  asOf: "Dec 2026",

  stance: {
    label: "Positive, spread-driven",
    tone: "pos",
    line: "Steel demand is growing faster than output behind a safeguard duty, and base-metal prices are near records; Chinese exports, coking coal prices and heavy capex are the things to watch.",
  },
  keyStats: [
    { label: "Crude steel output, FY26", value: "168.4 Mt", sub: "+10.7%; 113.5 Mt in Apr-Nov 2026, +2.8% (JPC)" },
    { label: "Finished steel use, Apr-Nov 2026", value: "113.4 Mt", sub: "+7.6% YoY; India a net importer (JPC)" },
    { label: "Crude steel capacity", value: "~223 Mt", sub: "vs 300 Mt National Steel Policy target for 2030" },
    { label: "Steel use per head, FY26", value: "~116 kg", sub: "302 kg targeted by 2047 (Draft Steel Policy, Oct 2026)" },
  ],
  thesis: [
    {
      title: "Demand is running ahead of supply",
      body: "Finished steel use rose 7.6% in April-November 2026 while crude output grew 2.8%, and India imported more than it exported (JPC). Construction and infrastructure take about 67% of steel, so public capex and housing keep mills busy; the safeguard duty on flat steel imports runs until April 2028.",
    },
    {
      title: "Profit sits in the spread, and in owning the inputs",
      body: "A steel mill earns the steel price minus iron ore and coking coal; a smelter earns the metal price minus power and alumina or concentrate. India imports nearly 92% of its coking coal (Draft Steel Policy), so captive ore, coal and power separate the low-cost makers from the rest.",
    },
    {
      title: "Base metals ride grids, data centres and EVs",
      body: "Copper set records above US$14,700 a tonne in September 2026, and Hindalco, Vedanta Aluminium, Hindustan Zinc and Hindustan Copper all reported record or near-record Q2 FY27 profits. Low-cost Indian aluminium and zinc keep wide margins while prices hold.",
    },
  ],

  developments: [
    {
      date: "Dec 2026",
      title: "Steel use up 7.6% in eight months; imports up a third",
      body: "Provisional Ministry of Steel data (7 Dec) put April-November 2026 finished steel consumption at 113.4 Mt (+7.6%) and crude output at 113.5 Mt (+2.8%). Imports rose 33.3% to 5.64 Mt against exports of 4.28 Mt (+2.3%), keeping India a net importer; in November alone imports were 0.73 Mt and exports 0.30 Mt.",
      impact: "neutral",
      tag: "Demand",
    },
    {
      date: "Nov 2026",
      title: "Record quarters at the aluminium and copper majors",
      body: "Hindalco reported record Q2 FY27 profit of ₹7,533 Cr, with India aluminium upstream EBITDA of US$2,125 a tonne and record copper EBITDA (6 Nov). Vedanta Aluminium made a record 649 kt and NALCO's profit rose 28%.",
      impact: "pos",
      tag: "Non-ferrous",
    },
    {
      date: "Oct 2026",
      title: "Draft steel policy aims for 604 Mt by 2047",
      body: "The Draft National Steel Policy - Vision 2047 (11 Oct) targets 604 Mt of capacity, 302 kg of steel use per head and 45 Mt of exports by 2047, and proposes domestic coking-coal mining, washeries and a scrap ecosystem to cut import dependence and emissions.",
      impact: "pos",
      tag: "Policy",
    },
    {
      date: "Sep 2026",
      title: "Copper hits a record above US$14,700",
      body: "Three-month LME copper reached a record of about US$14,728 a tonne on 8 September 2026 on tight mine supply, US tariff fears and data-centre demand. Copper concentrate treatment charges for smelters stayed near record lows.",
      impact: "pos",
      tag: "Prices",
    },
    {
      date: "Jul 2026",
      title: "Five-year anti-dumping duty on met coke",
      body: "India confirmed anti-dumping duties of US$42.95-128.83 a tonne on low-ash met coke from six countries for five years, after removing import quotas in January 2026 - support for domestic coke makers.",
      impact: "neutral",
      tag: "Trade",
    },
    {
      date: "Jun 2026",
      title: "Vedanta's demerged companies list",
      body: "After the 1 May 2026 demerger, Vedanta Aluminium Metal, Vedanta Iron and Steel, Vedanta Oil and Gas and Vedanta Power began trading on 15 June; Vedanta Ltd keeps Hindustan Zinc, copper, nickel and ferro chrome.",
      impact: "neutral",
      tag: "Corporate",
    },
  ],

  overview: {
    headline: "India's crude steel output grew from 120 Mt to 168 Mt in four years",
    narrative: [
      "The chain runs from iron ore, coking coal, ferro alloys and scrap, through blast-furnace, sponge-iron and electric-furnace steel mills and the aluminium, zinc and copper smelters, to the pipes, tubes, sheet and bars sold to pipeline owners and builders. India made 168.4 Mt of crude steel in FY26, up 10.7% (Ministry of Steel/JPC).",
      "Capacity is about 223 Mt against the National Steel Policy's 300 Mt target for 2030, and the draft Vision 2047 policy aims for 604 Mt. Secondary producers - sponge iron and induction furnaces - hold nearly 47% of capacity across about 2,550 units.",
      "Raw materials are 65-70% of steelmaking cost, and India imports nearly 92% of its coking coal while being largely self-sufficient in iron ore (Draft Steel Policy). In non-ferrous metals, India has about 4.3 Mt a year of aluminium smelting and imports most of the copper concentrate its smelters need.",
    ],
    chart: {
      title: "India crude steel production",
      unit: "million tonnes",
      source: "Ministry of Steel / Joint Plant Committee",
      kind: "series",
      points: [
        { label: "FY22", value: 120.3 },
        { label: "FY23", value: 127.2 },
        { label: "FY24", value: 144.3 },
        { label: "FY25", value: 152.2 },
        { label: "FY26", value: 168.4 },
      ],
    },
    snapshot: [
      { label: "Finished steel use, Apr-Nov 2026 (JPC)", value: "113.4 Mt, +7.6%", tone: "pos" },
      { label: "Finished steel imports, Apr-Nov 2026 (JPC)", value: "5.64 Mt, +33.3%", tone: "neg" },
      { label: "HRC price, late Oct 2026 (JPC, incl. GST)", value: "₹77,620 a tonne", tone: "neutral" },
      { label: "Coking coal imported (Draft Steel Policy)", value: "~92%", tone: "neg" },
      { label: "Safeguard duty on flat steel imports", value: "11.5% to Apr 2027, 11% to Apr 2028", tone: "pos" },
      { label: "Primary aluminium smelting capacity", value: "~4.3 Mt a year", tone: "neutral" },
    ],
  },

  valueChain: [
    { stage: "Ores, coal & alloys", zoneIds: ["iron_ore", "coal_coke", "ferro_alloys"], margin: "High for captive, low-cost mines; cyclical for alloys", moat: "high", note: "Mining leases are scarce and auctioned; NMDC sets merchant ore prices; India imports most coking coal." },
    { stage: "Steel mills", zoneIds: ["integrated_steel", "secondary_steel", "stainless_alloy"], margin: "Cyclical spread over ore and coal", moat: "medium", note: "Scale, captive inputs and plants running full decide who earns; safeguard duty shields flat steel to Apr 2028." },
    { stage: "Non-ferrous smelting", zoneIds: ["aluminium", "zinc_silver", "copper"], margin: "High at integrated miners; thin at custom copper smelters", moat: "high", note: "Captive bauxite, ore and power make Indian aluminium and zinc among the world's cheapest; copper smelters depend on concentrate fees." },
    { stage: "Pipes & building steel", zoneIds: ["pipes_tubes", "structural_coated"], margin: "Conversion margin; steel passed through", moat: "medium", note: "Order books, approvals and brands; earnings follow orders and volumes more than steel prices." },
    { stage: "Recycling", zoneIds: ["recycling"], margin: "Thin, volume-led", moat: "low", note: "Scrap sourcing and formal-sector rules decide volumes; metal prices set revenue." },
  ],

  drivers: [
    { title: "Construction and infrastructure", metric: "~67% of steel demand", body: "Housing, roads, rail, metros and water schemes take about two-thirds of India's steel (Draft Steel Policy), feeding rebar, structural tubes, pipes and coated sheet." },
    { title: "Capacity build-out", metric: "~223 Mt now, 300 Mt targeted by 2030", body: "JSW, Tata Steel, Jindal Steel, AM/NS and SAIL are adding blast furnaces, lifting demand for ore, pellets, coal and alloys (JPC; National Steel Policy)." },
    { title: "Import protection", metric: "Safeguard 11.5% to Apr 2027", body: "The three-year safeguard duty on flat steel (notified 30 Dec 2025) tapers from 12% to 11% and ends in April 2028; met coke carries a five-year anti-dumping duty." },
    { title: "Base-metal prices", metric: "Copper record ~US$14,728/t (Sep 2026)", body: "Grid, data-centre and EV demand keep copper, aluminium and silver firm, widening margins for integrated Indian smelters and miners." },
  ],
  mix: {
    title: "Where India's steel goes: share of finished steel use",
    source: "Draft National Steel Policy - Vision 2047 (Oct 2026), via Business Today",
    slices: [
      { label: "Construction & infrastructure", value: 67 },
      { label: "Autos, engineering, appliances & packaging", value: 28 },
      { label: "Other uses", value: 5 },
    ],
  },

  pestle: {
    political: [
      { point: "Safeguard duty on flat steel imports runs to April 2028 (12%, then 11.5%, then 11%).", impact: "pos" },
      { point: "Mining auctions, royalties and state-owned miners' pricing shape ore and coal costs.", impact: "neutral" },
    ],
    economic: [
      { point: "Finished steel use rose 7.6% in April-November 2026 while crude output grew 2.8% (JPC).", impact: "pos" },
      { point: "Coking coal, nearly 92% imported, swings mill costs with seaborne prices.", impact: "neg" },
    ],
    social: [
      { point: "Steel use per head is about 116 kg against 302 kg targeted for 2047, leaving long room to grow.", impact: "pos" },
      { point: "Mining in remote and forest districts faces resettlement and security issues (Jharia, Gadchiroli).", impact: "neg" },
    ],
    technological: [
      { point: "Pellets, slurry pipelines and coal washeries cut input costs and use lower-grade ore and coal.", impact: "pos" },
      { point: "Scrap, gas-based DRI and hydrogen routes are needed to cut steel's carbon intensity.", impact: "neutral" },
    ],
    legal: [
      { point: "Quality-control orders restrict substandard steel imports; 162 semi-finished stainless grades are exempt to March 2027.", impact: "neutral" },
      { point: "Court rulings on mining leases (Goa, Karnataka) and smelters (Thoothukudi) can halt output.", impact: "neg" },
    ],
    environmental: [
      { point: "Indian steel emits about 2.54 t of CO2 per tonne vs a 1.92 t global average; the EU carbon border tax hits exports.", impact: "neg" },
      { point: "Green steel certification (108 producers by October 2026) and recycling open low-carbon premiums.", impact: "pos" },
    ],
  },

  beneficiaries: [
    { key: "jswsteel", tier: "core", why: "Largest private steel maker with the biggest expansion pipeline and coated-steel range." },
    { key: "tatasteel", tier: "core", why: "Low-cost Indian plants with captive iron ore and coal; strong rebar and roofing brands." },
    { key: "jindalsteel", tier: "core", why: "New Angul blast furnace ramping to full output lifts volumes." },
    { key: "hindalco", tier: "core", why: "Integrated aluminium and India's leading copper smelter, plus recycling." },
    { key: "vaml", tier: "direct", why: "India's largest aluminium producer, adding BALCO capacity." },
    { key: "hindzinc", tier: "direct", why: "Among the world's lowest-cost zinc miners, with silver upside." },
    { key: "nmdc", tier: "direct", why: "Largest iron ore miner; sells more ore as steel capacity grows." },
    { key: "lloydsme", tier: "direct", why: "Fast-growing iron ore and pellet producer moving into steel." },
    { key: "welspuncorp", tier: "indirect", why: "Line pipe order book about doubled in six months." },
    { key: "aplapollo", tier: "indirect", why: "Branded structural tubes growing with steel-framed construction." },
  ],

  companyNews: [
    { key: "jswsteel", date: "Oct 2026", development: "Record Q2 FY27 consolidated crude steel output of 7.27 Mt (+10% on the quarter) with Indian plants at 88% utilisation; FY27 capex of ₹22,000-24,000 Cr for Dolvi, Odisha and downstream lines.", impact: "The largest private mill is filling capacity as demand outpaces supply.", tone: "pos" },
    { key: "hindalco", date: "Nov 2026", development: "Record Q2 FY27 profit of ₹7,533 Cr (+59%); India aluminium upstream EBITDA of US$2,125 a tonne at a 52% margin and record copper EBITDA of ₹1,673 Cr.", impact: "Integrated Indian aluminium earns wide margins at current LME prices.", tone: "pos" },
    { key: "hindzinc", date: "Oct 2026", development: "Record Q2 FY27 profit of ₹6,412 Cr on revenue of ₹15,093 Cr; zinc cost of production about US$703 a tonne and silver output of 173 t (+20%).", impact: "Silver has become a second engine for India's zinc miner.", tone: "pos" },
    { key: "welspuncorp", date: "Oct 2026", development: "Order book reached about ₹50,000 Cr at end-Sep 2026, up from about ₹25,350 Cr in March, including a US order of about US$412 million for its Little Rock plant; Q2 FY27 EBITDA rose 25%.", impact: "Pipeline projects in the US and India give pipe makers years of visibility.", tone: "pos" },
    { key: "lloydsme", date: "Nov 2026", development: "Q2 FY27 standalone EBITDA rose 83% to ₹1,538 Cr after a second 4 Mtpa pellet plant started in May 2026; guides about 26 Mt of iron ore output in FY27.", impact: "Iron ore miners are moving up into pellets and steel to keep more value per tonne.", tone: "pos" },
    { key: "jsl", date: "Nov 2026", development: "Q2 FY27 revenue rose 18.2% to ₹12,874 Cr; FY27 volume growth guidance cut to 4-6% while EBITDA guidance was raised to ₹20,000-22,000 a tonne.", impact: "Stainless margins hold up even as volumes slow and imports compete.", tone: "neutral" },
  ],

  risks: [
    { risk: "Cheap Chinese and Asian steel pulls Indian prices down as the safeguard tapers", mitigant: "Safeguard to April 2028, anti-dumping duties, strong domestic demand", severity: "high" },
    { risk: "Coking coal price spikes squeeze blast-furnace spreads", mitigant: "Captive mines, washeries, sponge-iron and scrap routes", severity: "medium" },
    { risk: "LME prices fall from 2026 highs, cutting smelter and miner profits", mitigant: "Indian smelters sit low on the global cost curve", severity: "medium" },
    { risk: "Heavy capex and debt for expansions meet a downturn", mitigant: "Lower leverage than past cycles at most leaders", severity: "medium" },
  ],
  outlook: {
    bull: "Demand keeps growing near 7-8% a year, the safeguard holds imports back, new blast furnaces fill quickly, and copper, aluminium and silver stay near 2026 highs.",
    base: "Steel use grows faster than output while capacity is added, spreads hold within a cyclical band, and base-metal prices ease from records but stay firm.",
    bear: "Chinese exports push prices down as the safeguard lapses, coking coal spikes, base-metal prices fall back and leveraged expanders cut capex.",
  },
  reading: [
    { title: "Growth in steel production and demand in April-November 2026", source: "IBEF (Ministry of Steel data)", url: "https://www.ibef.org/news/growth-in-steel-production-and-demand-in-april-november-2026", year: "2026" },
    { title: "India releases draft steel policy, targets 604 million tonnes of capacity by 2047", source: "Business Today", url: "https://www.businesstoday.in/latest/economy/story/india-releases-draft-steel-policy-targets-604-million-tonnes-of-capacity-by-2047-560870-2026-10-11", year: "2026" },
    { title: "India imposes phased three-year safeguard duty on steel imports", source: "SteelOrbis", url: "https://www.steelorbis.com/steel-news/latest-news/india-imposes-phased-three-year-safeguard-duty-on-steel-imports-from-china-vietnam-nepal-1427200.htm", year: "2025" },
    { title: "Hindalco reports Q2 FY27 results", source: "Aditya Birla Group", url: "https://www.adityabirla.com/media/press-releases/hindalco-reports-q2-fy27-results/", year: "2026" },
    { title: "Vedanta Q2 FY27: aluminium EBITDA soars 83% with record 649kt output", source: "AlCircle", url: "https://www.alcircle.com/news/vedanta-q2-fy27-profit-jumps-to-62-02b-aluminium-ebitda-soars-83-with-record-649kt-output-121749", year: "2026" },
  ],
};
