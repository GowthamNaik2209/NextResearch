// Constituents of the broad indices that no industry or policy module covers yet: name and a one-line
// role only (strengths and risks follow with the index copy). Figures come from the company table.
import type { ConstituentRecord } from "./keys";

type Text = Omit<ConstituentRecord, "symbol" | "key" | "industry">;

export const NEW_COMPANIES: Record<string, Text> = {
  AIAENG: { name: "AIA Engineering", role: "Maker of high-chrome wear parts for cement, mining and power plants, sold mostly to export customers" },
  ACE: { name: "Action Construction Equipment", role: "Maker of mobile cranes, tower cranes and other construction and farm equipment in India" },
  CPPLUS: { name: "Aditya Infotech", role: "Maker of CP Plus-brand security cameras, recorders and video surveillance systems listed on NSE" },
  CARBORUNIV: { name: "Carborundum Universal", role: "Maker of abrasives, ceramics and electrominerals for industrial use, part of the Murugappa Group" },
  ELECON: { name: "Elecon Engineering", role: "Maker of industrial gearboxes and material-handling equipment for steel, cement and power plants" },
  GPIL: { name: "Godawari Power & Ispat", role: "Integrated maker of iron ore pellets, sponge iron and steel products in Chhattisgarh" },
  GRAPHITE: { name: "Graphite India", role: "Maker of graphite electrodes used by electric-arc-furnace steelmakers" },
  JINDALSAW: { name: "Jindal Saw", role: "Maker of ductile iron and steel pipes for water, oil and gas supply" },
  KSB: { name: "KSB Ltd", role: "Maker of pumps and valves for water, power and industrial use, part of Germany's KSB group" },
  RHIM: { name: "RHI Magnesita India", role: "Maker of refractory bricks and linings that line steel and cement furnaces" },
  TEGA: { name: "Tega Industries", role: "Maker of mill liners, screens and other wear-resistant products for mining and mineral processing" },
  USHAMART: { name: "Usha Martin", role: "Maker of steel wire ropes and specialty wires for mining, oil and gas and construction" },
  WELCORP: { name: "Welspun Corp", role: "Maker of large-diameter steel pipes for oil, gas and water pipelines" },
  JSL: { name: "Jindal Stainless", role: "Maker of stainless steel flat and long products sold across India and exports" },
  LLOYDSME: { name: "Lloyds Metals & Energy", role: "Iron ore miner and maker of sponge iron and pellets in Maharashtra" },
  NSLNISP: { name: "NMDC Steel", role: "Government-owned steelmaker running an integrated steel plant at Nagarnar, Chhattisgarh" },
  SARDAEN: { name: "Sarda Energy & Minerals", role: "Maker of sponge iron, ferro alloys and steel products, with its own power generation and mining" },
  ATGL: { name: "Adani Total Gas", role: "City gas distributor selling piped cooking gas and CNG in several Indian cities" },
  BHARATCOAL: { name: "Bharat Coking Coal", role: "Government-owned miner of coking coal, a subsidiary of Coal India, listed on NSE" },
  IGL: { name: "Indraprastha Gas", role: "City gas distributor selling CNG and piped cooking gas in Delhi and nearby cities" },
  MGL: { name: "Mahanagar Gas", role: "City gas distributor selling CNG and piped cooking gas in Mumbai and nearby areas" },
  SWANCORP: { name: "Swan Corp", role: "Indian company, formerly Swan Energy, listed on NSE" },
  IRB: { name: "IRB Infrastructure Developers", role: "Builder and operator of toll roads and highways in India" },
  PFOCUS: { name: "Prime Focus", role: "Visual effects and post-production services company for film and television, listed on NSE" },
  MMTC: { name: "MMTC Ltd", role: "Government-owned trading company dealing in metals, minerals and precious metals, listed on NSE" },
};

/** Constituents with no module and no entry above, with the reason (empty when the files are fully covered). */
export const NOT_YET_COVERED: Record<string, string> = {
  HEGRAPHITE: "joined the index after the plan's coverage check",
};
