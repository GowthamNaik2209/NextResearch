// The other names covered companies go by: tickers, and what people actually say ("Airtel", "HUL").
// Written as an answer would write them: ./check.ts matches the case, ./find.ts does not.
import { listCompanyPages } from "../sector-content/companies";

/** By ticker; names in brackets ("FSN E-Commerce Ventures (Nykaa)") are picked up without a line here. */
export const SAID_AS: Record<string, string[]> = {
  BHARTIARTL: ["Airtel"],
  HINDUNILVR: ["HUL"],
  LICI: ["LIC"],
  KOTAKBANK: ["Kotak", "Kotak Bank", "Kotak Mahindra"],
  JPL: ["Jio", "Reliance Jio"],
  DRREDDY: ["Dr Reddy", "Dr Reddys", "Dr. Reddy's"],
  DIVISLAB: ["Divis", "Divi's"],
  JIOFIN: ["Jio Financial"],
  HDFCAMC: ["HDFC AMC"],
  ICICIAMC: ["ICICI Prudential AMC"],
  SBIN: ["SBI"],
  RELIANCE: ["RIL", "Reliance"],
  LT: ["L&T"],
  "M&M": ["Mahindra"],
  IOC: ["IndianOil", "IOCL"],
  VBL: ["Varun Bev"],
  ETERNAL: ["Blinkit"],
  EICHERMOT: ["Royal Enfield"],
  TITAN: ["Titan"],
  ULTRACEMCO: ["UltraTech"],
  BANKBARODA: ["BoB"],
  UNIONBANK: ["Union Bank"],
  CENTRALBK: ["Central Bank of India"],
};
// Tickers that are also everyday market words: "NSE filings" are not about the exchange's own shares.
export const NOT_A_NAME = new Set(["NSE", "BSE", "MCX", "OIL", "IDEA", "AI", "EV", "IT", "US", "PE", "ROE", "IPO", "FII", "DII", "PSU", "EPC", "REIT", "EMS", "PLI", "RBI", "GST", "ETF", "UPS", "GPU", "API", "SEZ", "FMCG", "NBFC", "RSI", "SMA", "EMA", "IRON", "GOLD"]);

/** Company names and tickers that are also ordinary words: alone, in lower case, they name nobody. */
export const ORDINARY = new Set(
  "action amber angel automotive bank bharat brigade campus can capital care central century choice city clean coal computer concord container craftsman data diamond digital dollar easy electronics endurance eternal fact fine five flair force frog fusion galaxy garden gas general glass global gold graphite great green gulf happiest happy heritage home horizon housing idea india indian industrial intellect international just knowledge landmark latent life mold national new oil one oracle pace page park pearl persistent popular power premier prestige prime prudent quality quick rail rainbow restaurant route royal satin sapphire shipping signature solar south standard star state steel sterling stove supreme symphony tech the travel union united universal urban".split(" "),
);
// What a bracket says that is not another name for the company.
const NOT_A_BRACKET = /^(?:india|madras|maharashtra|blackstone|commercial vehicles|tacc anode)$|^(?:fka|formerly)\b/i;

/** What else a company is called, its ticker included. */
export function otherNames(ticker: string, name: string): string[] {
  const bracket = /\(([^)]+)\)/.exec(name)?.[1] ?? "";
  return [...new Set([...(NOT_A_NAME.has(ticker) ? [] : [ticker]), ...bracket.split(/,\s*/).filter((x) => x && !NOT_A_BRACKET.test(x)), ...(SAID_AS[ticker] ?? [])])].filter((x) => x.length >= 2);
}

let cache: Record<string, string[]> | null = null;
/** Every covered company by name, with what else it is called. */
export const coveredNames = (): Record<string, string[]> => (cache ??= Object.fromEntries(listCompanyPages().map((p) => [p.name, otherNames(p.ticker, p.name)])));
