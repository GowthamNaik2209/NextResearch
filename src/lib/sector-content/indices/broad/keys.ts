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
  /** The home page's sector note (co(ticker, note)) when it is about the whole company (isCompanyWideNote); the index tile carries the same note. */
  note?: string;
};

/**
 * The kinds of home-page note an index tile carries: ones about the whole company's figures, not its
 * place in the home industry ("Data centres are a small part of a diversified company", "ECMS: ..." stay
 * on the home page). One pattern a kind, so a new note is in or out by a rule anyone can check.
 */
export const COMPANY_WIDE_NOTES: { kind: string; re: RegExp }[] = [
  // A one-off year (the screens' one-off rule reads it: ESCORTS, HINDUNILVR, ZYDUSWELL, RAMCOCEM...).
  { kind: "one-off year", re: /\bone-(off|time)\b/i },
  // Whose figures they are: consolidated, group, holding-company or bank-only figures.
  { kind: "consolidation", re: /\bfigures\b|\bconsolidated\b/i },
  { kind: "rename or demerger", re: /\brenamed\b|\bname changed\b|\bdemerge/i },
  // ("Solar is not reported as a separate segment" is about the home industry, so it stays there.)
  { kind: "reporting year or basis", re: /\bcalendar-year\b|^combined ratio reported\b/i },
  // Where the profit comes from (an investment company, a holding of listed shares).
  { kind: "source of profit", re: /^(profit|earnings) (is|are)\b/i },
];

export const isCompanyWideNote = (note: string): boolean => COMPANY_WIDE_NOTES.some((k) => k.re.test(note));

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
