// Constituents of the broad indices that no industry or policy module covers: name, a one-line role, two
// strengths and two risks each, in plain words and without figures (figures come from the company table).
import type { ConstituentRecord } from "./keys";

type Text = Omit<ConstituentRecord, "symbol" | "key" | "industry">;

export const NEW_COMPANIES: Record<string, Text> = {
  // Capital Goods.
  CPPLUS: {
    name: "Aditya Infotech",
    role: "Company behind the CP Plus brand of CCTV cameras, recorders and video surveillance systems for homes, businesses and government projects",
    strengths: ["CP Plus is one of India's best-known security camera brands, sold through a wide dealer network", "Stricter government testing rules for CCTV gear favour trusted, locally made products"],
    risks: ["Relies on imported chips and components", "Price competition and dealer credit tie up working capital"],
    aka: ["CP Plus"],
  },
  // Oil Gas & Consumable Fuels.
  ATGL: {
    name: "Adani Total Gas",
    role: "City gas distributor selling CNG and piped natural gas across many licence areas in India, part-owned by the Adani group",
    strengths: ["Licences for a wide spread of city gas areas", "Room to add customers as piped gas reaches new areas"],
    risks: ["Cuts in cheap domestic gas allocation raise costs", "News about the wider Adani group has moved the shares sharply"],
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
    name: "MMTC",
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
