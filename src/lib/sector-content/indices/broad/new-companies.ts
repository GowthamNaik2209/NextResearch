// Constituents of the broad indices that no industry or policy module covers: name, a one-line role, two
// strengths and two risks each, in plain words and without figures (figures come from the company table).
import type { ConstituentRecord } from "./keys";

type Text = Omit<ConstituentRecord, "symbol" | "key" | "industry">;

export const NEW_COMPANIES: Record<string, Text> = {
  // Capital Goods.
  AIAENG: {
    name: "AIA Engineering",
    role: "Maker of high-chrome wear parts - mill liners and grinding media - for cement, mining and power plants, sold mostly to customers abroad",
    strengths: ["One of the world's leading makers of high-chrome grinding media and mill internals", "Wear parts are consumed and reordered, so most sales repeat"],
    risks: ["Mining customers switch from older parts to its products slowly, so growth there is lumpy", "Exports expose it to currency swings and to global mining and cement cycles"],
  },
  ACE: {
    name: "Action Construction Equipment",
    role: "Maker of mobile and tower cranes, construction equipment and tractors, best known for pick-and-carry cranes used on Indian building sites",
    strengths: ["Leader in India's pick-and-carry crane market", "Sells to road, rail, port and factory projects, with some defence and export orders"],
    risks: ["Demand rises and falls with the construction and infrastructure cycle", "Steel prices and stricter emission rules for construction equipment raise costs"],
  },
  CPPLUS: {
    name: "Aditya Infotech",
    role: "Company behind the CP Plus brand of CCTV cameras, recorders and video surveillance systems for homes, businesses and government projects",
    strengths: ["CP Plus is one of India's best-known security camera brands, sold through a wide dealer network", "Stricter government testing rules for CCTV gear favour trusted, locally made products"],
    risks: ["Relies on imported chips and components", "Price competition and dealer credit tie up working capital"],
    aka: ["CP Plus"],
  },
  CARBORUNIV: {
    name: "Carborundum Universal",
    role: "Murugappa Group maker of abrasives, industrial ceramics and electrominerals such as silicon carbide, sold to many industries in India and abroad",
    strengths: ["Long-standing position in Indian abrasives and industrial ceramics", "Sells to many end-industries, so no single customer cycle dominates"],
    risks: ["Its Russian subsidiary is exposed to sanctions and the rouble", "Power and raw-material costs swing the electrominerals business"],
    aka: ["CUMI"],
  },
  ELECON: {
    name: "Elecon Engineering",
    role: "Maker of industrial gearboxes and material-handling equipment for steel, cement, power, sugar and other plants",
    strengths: ["One of India's leading industrial gear makers, with overseas units (Benzlers, Radicon) selling abroad", "A large installed base brings replacement and service demand"],
    risks: ["Orders follow the industrial capex cycle", "Material-handling projects are lumpier and earn lower margins than gears"],
  },
  GPIL: {
    name: "Godawari Power & Ispat",
    role: "Chhattisgarh-based maker of iron ore pellets, sponge iron, steel billets and wire, with its own iron ore mines and power plants",
    strengths: ["Own iron ore mines keep raw-material costs low", "Captive power plants cut energy costs"],
    risks: ["Earnings swing with pellet and steel prices", "Changes to mining leases, royalties or iron ore export duties"],
  },
  GRAPHITE: {
    name: "Graphite India",
    role: "Maker of graphite electrodes, which electric-arc-furnace steelmakers use to melt scrap, with plants in India and Germany",
    strengths: ["One of the larger graphite-electrode makers outside China", "Steel's move to cleaner electric-arc furnaces supports long-run electrode demand"],
    risks: ["Electrode prices swing widely with the steel cycle and Chinese supply", "Needle coke, its main raw material, is costly and volatile"],
  },
  JINDALSAW: {
    name: "Jindal Saw",
    role: "Maker of ductile iron pipes, large-diameter steel pipes and seamless tubes for water supply, oil and gas, with plants in India and abroad",
    strengths: ["A leading Indian maker of ductile iron pipes for drinking-water schemes", "Wide range of pipe types serves water, energy and industrial buyers"],
    risks: ["Orders depend on government water schemes and pipeline projects", "Iron ore, coking coal and steel cost swings"],
  },
  KSB: {
    name: "KSB Ltd",
    role: "Indian arm of Germany's KSB group, making pumps and valves for farms, water supply, industry, power plants and nuclear plants",
    strengths: ["Parent's pump technology and brand", "Qualified supplier of pumps for nuclear power plants"],
    risks: ["Large project orders are lumpy", "Farm pump demand swings with the monsoon and government solar-pump schemes"],
  },
  RHIM: {
    name: "RHI Magnesita India",
    role: "Indian arm of global refractory maker RHI Magnesita, making the heat-resistant bricks and linings inside steel, cement and glass furnaces",
    strengths: ["Parent's global technology and raw-material sourcing", "One of India's leading refractory makers, enlarged by acquisitions"],
    risks: ["Demand is tied to steel output", "Imported raw materials and Chinese price competition"],
  },
  TEGA: {
    name: "Tega Industries",
    role: "Maker of mill liners, screens and other wear parts, plus some equipment, for mining and mineral processing, sold mostly abroad",
    strengths: ["Most revenue from customers abroad, with plants in several countries", "Wear parts are replaced regularly, giving recurring sales"],
    risks: ["Demand tied to global mining activity and metal prices", "The equipment business is lumpier and earns lower margins than wear parts"],
  },
  USHAMART: {
    name: "Usha Martin",
    role: "Maker of steel wire ropes and specialty wires for oil and gas, mining, cranes, elevators and fishing, sold in India and abroad",
    strengths: ["One of the larger wire-rope makers globally, with plants and distribution abroad", "Higher-value ropes for offshore oil, cranes and elevators"],
    risks: ["Demand tied to oil and gas and mining activity", "Steel wire-rod cost swings"],
  },
  WELCORP: {
    name: "Welspun Corp",
    role: "Maker of large-diameter steel pipes for oil, gas and water pipelines from plants in India, the US and Saudi Arabia, plus ductile iron pipes and other products",
    strengths: ["Plants in India, the US and Saudi Arabia serve markets that favour local supply", "Large order book from oil, gas and water pipeline projects"],
    risks: ["Orders depend on pipeline projects and energy prices", "Changes in US trade and energy policy affect its US business"],
  },
  // Metals & Mining.
  JSL: {
    name: "Jindal Stainless",
    role: "India's largest stainless steel maker, selling flat and long products for kitchenware, railways, vehicles, construction and export",
    strengths: ["Largest stainless steel maker in India, with a wide product range", "Growing use of stainless steel in railways, metros and process plants"],
    risks: ["Nickel and ferro-chrome price swings", "Cheap stainless imports from China and Indonesia"],
  },
  LLOYDSME: {
    name: "Lloyds Metals & Energy",
    role: "Iron ore miner at Surjagarh in Gadchiroli, Maharashtra, also making sponge iron and expanding into pellets and steel",
    strengths: ["Owns a large, high-grade iron ore mine", "Moving into pellets and steel to earn more per tonne mined"],
    risks: ["The mine sits in a remote, security-sensitive district, so logistics and local issues can disrupt output", "Large expansion spending raises execution and funding risk"],
  },
  NSLNISP: {
    name: "NMDC Steel",
    role: "Government-owned steelmaker running the integrated steel plant at Nagarnar, Chhattisgarh, demerged from the iron ore miner NMDC",
    strengths: ["A new, large integrated steel plant", "Iron ore from NMDC's nearby mines"],
    risks: ["Earnings rest on a single plant running at steady, high output", "A possible government stake sale could change its ownership and strategy"],
  },
  SARDAEN: {
    name: "Sarda Energy & Minerals",
    role: "Raipur-based maker of sponge iron, ferro alloys, billets and wire rods, with its own coal and iron ore mines and hydro and thermal power",
    strengths: ["Captive mines and power plants lower costs", "Hydro power plants add steadier income"],
    risks: ["Ferro alloy and steel prices are cyclical", "Mining and power projects carry approval and execution risk"],
  },
  // Oil Gas & Consumable Fuels.
  ATGL: {
    name: "Adani Total Gas",
    role: "City gas distributor selling CNG and piped natural gas across many licence areas in India, part-owned by the Adani group",
    strengths: ["Licences for a wide spread of city gas areas", "Room to add customers as piped gas reaches new areas"],
    risks: ["Cuts in cheap domestic gas allocation raise costs", "News about the wider Adani group has moved the shares sharply"],
  },
  BHARATCOAL: {
    name: "Bharat Coking Coal",
    role: "Coal India subsidiary mining coking coal and other coal in the Jharia and Raniganj coalfields of Jharkhand and West Bengal",
    strengths: ["India's main domestic source of coking coal, which steelmakers otherwise import", "Backing of its parent, Coal India"],
    risks: ["Old mines with underground fires in Jharia raise costs and resettlement issues", "Coal prices and sales terms are shaped by government policy"],
    aka: ["BCCL"],
  },
  IGL: {
    name: "Indraprastha Gas",
    role: "City gas distributor selling CNG and piped natural gas in Delhi and nearby cities",
    strengths: ["Long-established gas network and customer base in the Delhi region", "Little or no debt and steady dividends"],
    risks: ["Electric buses, taxis and autos eating into CNG demand", "Cuts in cheap domestic gas allocation raise costs"],
  },
  MGL: {
    name: "Mahanagar Gas",
    role: "City gas distributor selling CNG and piped natural gas in Mumbai and nearby areas of Maharashtra",
    strengths: ["Long-established gas network and customer base in the Mumbai region", "Little or no debt and new licence areas elsewhere in Maharashtra"],
    risks: ["Electric vehicles reducing CNG demand", "Cuts in cheap domestic gas allocation raise costs"],
  },
  // Chemicals (NSE's classification).
  SWANCORP: {
    name: "Swan Corp",
    role: "Indian group, formerly Swan Energy, whose businesses include an LNG import terminal in Gujarat, a stake in a shipyard, textiles and real estate",
    strengths: ["Holds large infrastructure assets: an LNG terminal and a shipyard", "Several businesses, so no single market decides its results"],
    risks: ["Big projects with long and uncertain payback", "A complex structure and changing business mix make results hard to read"],
  },
  // Construction.
  IRB: {
    name: "IRB Infrastructure Developers",
    role: "Builder and operator of toll roads and highways under long concessions, with many of its road assets held through infrastructure investment trusts (InvITs)",
    strengths: ["Large portfolio of toll-road concessions", "Earns both from building roads and from running them"],
    risks: ["Traffic and toll-rate changes drive income", "High debt across its road projects"],
  },
  // Media Entertainment & Publication.
  PFOCUS: {
    name: "Prime Focus",
    role: "Media services group whose DNEG studios do visual effects and animation for Hollywood films and series, with much of the work done in India",
    strengths: ["DNEG is a well-known global visual-effects studio with Oscar-winning work", "Lower-cost Indian studios behind global projects"],
    risks: ["Depends on Hollywood studio budgets and is hit by strikes and cutbacks", "High debt and a history of losses"],
    aka: ["DNEG"],
  },
  // Services.
  MMTC: {
    name: "MMTC Ltd",
    role: "Government-owned trading company that once handled much of India's state-run trade in minerals, metals and gold",
    strengths: ["Government ownership", "Decades of experience in metals, minerals and bullion trade"],
    risks: ["Its trading business has shrunk sharply as the government ended its role in state-run trade", "Results swing on one-off items such as asset sales"],
  },
};

/** Constituents with no module and no entry above, with the reason (empty when the files are fully covered). */
export const NOT_YET_COVERED: Record<string, string> = {
  HEGRAPHITE: "Listed Sep 2026 after the HEG demerger; no annual results yet, so no company figures until its FY27 results",
};

/** Drafted records for NOT_YET_COVERED symbols, kept for when their figures arrive: move one into NEW_COMPANIES then. Nothing renders this map. */
export const PENDING_RECORDS: Record<string, Text> = {
  HEGRAPHITE: {
    name: "HEG Ltd",
    role: "Maker of graphite electrodes for electric-arc-furnace steelmakers at its plant in Madhya Pradesh; it took over HEG's electrode business in the Sep 2026 demerger, while the old listed company, renamed HEG Advanced Materials, kept the TACC anode project",
    strengths: ["Runs one of the world's largest single-site graphite-electrode plants", "Sells to steelmakers in India and many export markets"],
    risks: ["Electrode prices swing with the steel cycle and Chinese supply, while needle coke and power costs squeeze margins", "No share in the graphite-anode business, which stayed with HEG Advanced Materials"],
  },
};
