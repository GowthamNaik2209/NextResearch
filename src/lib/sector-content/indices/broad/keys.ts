// Shared vocabulary of the broad-market index pages (Nifty 500, Midcap 150, Smallcap 250).
// Tiny and dependency-free on purpose: the browser-side scenario code imports it.

export type BroadIndexSlug = "nifty500" | "niftymidcap150" | "niftysmallcap250";

/** The key a company has in an index's supplier list: lower-case ticker with everything but letters and digits removed. */
export const keyOf = (symbol: string): string => symbol.toLowerCase().replace(/[^a-z0-9]/g, "");

/** One constituent's text, as written in its home module (or in new-companies.ts). Figures are never stored here. */
export type ConstituentRecord = {
  symbol: string;
  key: string;
  industry: string;
  name: string;
  role: string;
  strengths?: string[];
  risks?: string[];
  aka?: string[];
  /** The home page's sector note (co(ticker, note)), e.g. a one-off year; the index tile carries the same note. */
  note?: string;
};

/** NSE industry name -> zone id on the broad index pages. */
export const INDUSTRY_ZONE: Record<string, string> = {
  "Financial Services": "fin",
  "Information Technology": "it",
  "Oil Gas & Consumable Fuels": "oilgas",
  "Automobile and Auto Components": "auto",
  "Fast Moving Consumer Goods": "fmcg",
  "Telecommunication": "telecom",
  "Construction": "construction",
  "Healthcare": "health",
  "Metals & Mining": "metals",
  "Power": "power",
  "Consumer Durables": "durables",
  "Consumer Services": "consvc",
  "Construction Materials": "constmat",
  "Capital Goods": "capgoods",
  "Services": "services",
  "Chemicals": "chem",
  "Realty": "realty",
  "Textiles": "textiles",
  "Media Entertainment & Publication": "media",
  "Diversified": "diversified",
};
