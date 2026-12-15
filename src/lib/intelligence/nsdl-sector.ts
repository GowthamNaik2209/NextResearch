// A company's home industry -> the sector NSDL reports FPI flows under (BSE's 22-sector classification,
// the names stored in SectorFpiFlow). Hand-set: an industry with no fair single match (the indices, a
// policy that spans sectors) is left out, and the Intelligence tab then shows no "Sector money".
const MAP: Record<string, string> = {
  aerospace: "Capital Goods",
  autos: "Automobile and Auto Components",
  ev4w: "Automobile and Auto Components",
  banks: "Financial Services",
  capmarkets: "Financial Services",
  insurance: "Financial Services",
  chemicals: "Chemicals",
  consumerbrands: "Consumer Services",
  consumerinternet: "Consumer Services",
  hotels: "Consumer Services",
  datacenter: "Information Technology",
  itservices: "Information Technology",
  energy: "Power",
  transmission: "Power",
  solarmodules: "Capital Goods",
  greenh2: "Capital Goods",
  fmcg: "Fast Moving Consumer Goods",
  hospitals: "Healthcare",
  pharma: "Healthcare",
  machinery: "Capital Goods",
  railways: "Capital Goods",
  naval: "Capital Goods",
  defenceproc: "Capital Goods",
  ecms: "Capital Goods",
  semiconductors: "Capital Goods",
  semicon2: "Capital Goods",
  pliacc: "Capital Goods",
  metals: "Metals & Mining",
  rareearth: "Metals & Mining",
  realestate: "Realty",
  telecom5g: "Telecommunication",
};

export function nsdlSectorFor(industrySlug: string | null | undefined): string | null {
  return (industrySlug && MAP[industrySlug]) || null;
}
