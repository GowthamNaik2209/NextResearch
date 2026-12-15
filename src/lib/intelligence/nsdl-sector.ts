// A company's NSE sector -> the name NSDL reports FPI flows under. NSE's classification has the same 22
// sectors as BSE's list that NSDL uses, so the match is exact. Screener names only the company's
// industry now, but its industry link carries NSE's sector code (/market/IN02/IN0202/... - "IN0202" is
// Consumer Durables), read in src/lib/live/screener-company.ts. Codes as Screener's /market/ pages name
// them (15 Dec 2026). A company with no code shows no "Sector money" rather than a guessed sector.
const BY_CODE: Record<string, string> = {
  IN0101: "Chemicals",
  IN0102: "Construction Materials",
  IN0103: "Metals & Mining",
  IN0104: "Forest Materials",
  IN0201: "Automobile and Auto Components",
  IN0202: "Consumer Durables",
  IN0203: "Textiles",
  IN0204: "Media, Entertainment & Publication",
  IN0205: "Realty",
  IN0206: "Consumer Services",
  IN0301: "Oil, Gas & Consumable Fuels",
  IN0401: "Fast Moving Consumer Goods",
  IN0501: "Financial Services",
  IN0601: "Healthcare",
  IN0701: "Construction",
  IN0702: "Capital Goods",
  IN0801: "Information Technology",
  IN0901: "Services",
  IN1001: "Telecommunication",
  IN1101: "Power",
  IN1102: "Utilities",
  IN1201: "Diversified",
};
const NAMES = new Set(Object.values(BY_CODE));

/** The NSDL sector for a Screener classification: its sector code, else its sector name when that is one of NSDL's. */
export function nsdlSectorFor(cls: { sectorCode?: string; sector?: string } | null | undefined): string | null {
  if (!cls) return null;
  if (cls.sectorCode && BY_CODE[cls.sectorCode]) return BY_CODE[cls.sectorCode];
  return cls.sector && NAMES.has(cls.sector) ? cls.sector : null;
}
