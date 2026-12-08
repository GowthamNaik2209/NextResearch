// Short names for the newspaper's industry bars and headlines. Bar names come
// from the approved mock-up; `headline` is the very short form used in headlines.
export type ShortName = { bar: string; headline: string };

const NAMES: Record<string, ShortName> = {
  ev4w: { bar: "Electric 4-Wheeler", headline: "Electric cars" },
  semiconductors: { bar: "Semiconductors", headline: "Semiconductors" },
  datacenter: { bar: "Data Center & AI", headline: "Data centers" },
  railways: { bar: "Railways & Metro", headline: "Railways" },
  naval: { bar: "Naval Shipbuilding", headline: "Shipbuilding" },
  aerospace: { bar: "Aerospace Components & MRO", headline: "Aerospace" },
  telecom5g: { bar: "5G/6G Telecom", headline: "Telecom" },
  solarmodules: { bar: "Solar Modules (ALMM)", headline: "Solar" },
  energy: { bar: "Energy Generation", headline: "Power" },
  realestate: { bar: "Real Estate", headline: "Real estate" },
  pharma: { bar: "Pharmaceuticals", headline: "Pharma" },
  hospitals: { bar: "Hospitals & Healthcare", headline: "Hospitals" },
  capmarkets: { bar: "Capital Markets", headline: "Capital markets" },
  transmission: { bar: "Power Transmission", headline: "Power grids" },
  consumerinternet: { bar: "Consumer Internet", headline: "Internet" },
  banks: { bar: "Banks & NBFCs", headline: "Banks" },
  insurance: { bar: "Insurance", headline: "Insurance" },
  hotels: { bar: "Hotels & Travel", headline: "Hotels" },
  itservices: { bar: "IT Services & GCCs", headline: "IT" },
  autos: { bar: "Automobiles", headline: "Autos" },
  chemicals: { bar: "Chemicals & Agrochem", headline: "Chemicals" },
  fmcg: { bar: "FMCG", headline: "FMCG" },
  consumerbrands: { bar: "Retail & Consumer Brands", headline: "Retail" },
  machinery: { bar: "Industrial Machinery", headline: "Machinery" },
  metals: { bar: "Steel & Metals", headline: "Metals" },
  semicon2: { bar: "Semicon 2.0 + Phones (MPMS)", headline: "Phones & chips" },
  rareearth: { bar: "Critical Minerals", headline: "Critical minerals" },
  defenceproc: { bar: "Defence Procurement (DAC)", headline: "Defence" },
  ecms: { bar: "Electronic Components (ECMS)", headline: "Electronics" },
  pliacc: { bar: "Battery Storage (PLI-ACC)", headline: "Batteries" },
  greenh2: { bar: "Green Hydrogen", headline: "Green hydrogen" },
};

/** Falls back to the given module name (or slug) for a slug not in the map. */
export function shortName(slug: string, fallbackName?: string): ShortName {
  const hit = NAMES[slug];
  if (hit) return hit;
  const n = fallbackName ?? slug;
  return { bar: n, headline: n };
}
