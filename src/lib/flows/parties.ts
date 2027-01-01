// Who a bulk or block deal's client is, guessed from the name NSE prints (upper case): a foreign
// institution (FII), a domestic one (DII: mutual funds, insurers, pension and provident funds, Indian
// banks) or anyone else (OTHER: domestic brokers and prop desks, companies, individuals). NSE says
// nothing about the client type, so this is a name match. It is deliberately conservative: a name
// it is unsure of is OTHER, and the FII / DII view only counts what it is confident about.
//
// Order matters: domestic-institution names are checked first ("HSBC MUTUAL FUND" is a DII although
// HSBC is a foreign bank), then foreign brands, then foreign legal forms and places. An Indian legal
// form ("PRIVATE LIMITED", "LLP") beats the foreign fund houses and the weaker foreign hints ("ASIA", a trailing "SA").
import type { PartyType } from "./types";

// Dots and brackets out, everything else that isn't a letter, digit or & to a space, padded with
// spaces so every pattern can match on whole words: "J.P. MORGAN SECURITIES (ASIA) PTE. LTD." becomes
// " JP MORGAN SECURITIES ASIA PTE LTD ".
function normalise(name: string): string {
  const s = name.toUpperCase().replace(/\./g, "").replace(/[^A-Z0-9&]+/g, " ").trim();
  return ` ${s} `;
}

// Domestic institutions.
const DII: RegExp[] = [
  / MUTUAL FUND /,
  / MUTUL FUND /, // NSE's own typo for 360 ONE's fund
  / MF /,
  // AMC trustee companies that hold a fund's units ("NIPPON LIFE INDIA TRUSTEE LTD A/C ...").
  / (NIPPON LIFE INDIA|HDFC|ICICI PRUDENTIAL|SBI|KOTAK MAHINDRA|AXIS|UTI|ADITYA BIRLA SUN ?LIFE|DSP|TATA|MIRAE ASSET|INVESCO|FRANKLIN TEMPLETON|EDELWEISS|MOTILAL OSWAL|PPFAS|QUANT|BANDHAN|CANARA ROBECO|BARODA BNP PARIBAS|HSBC|WHITEOAK CAPITAL|360 ONE|SUNDARAM|LIC) (MUTUAL FUND )?TRUSTEE/,
  / ASSET MANAGEMENT (COMPANY|CO) (LIMITED|LTD) A ?C /,
  // Insurers.
  / LIFE INSURANCE /,
  / GENERAL INSURANCE /,
  / (NEW INDIA|UNITED INDIA|ORIENTAL|NATIONAL) ASSURANCE /,
  / (HDFC ERGO|ICICI LOMBARD|BAJAJ ALLIANZ|TATA AIG|SBI GENERAL|STAR HEALTH) /,
  // Pension and provident funds.
  / EMPLOYEES PROVIDENT FUND /,
  / EPFO /,
  / NPS TRUST /,
  / NATIONAL PENSION SYSTEM /,
  / (SBI|UTI|LIC|HDFC|ICICI PRUDENTIAL|KOTAK MAHINDRA|ADITYA BIRLA SUN ?LIFE|TATA|AXIS|DSP|MAX LIFE) PENSION /,
  // Indian banks trading for their own book.
  / (STATE BANK OF INDIA|HDFC BANK|ICICI BANK|AXIS BANK|KOTAK MAHINDRA BANK|INDUSIND BANK|YES BANK|IDFC FIRST BANK|IDBI BANK|BANK OF BARODA|BANK OF INDIA|BANK OF MAHARASHTRA|PUNJAB NATIONAL BANK|CANARA BANK|UNION BANK OF INDIA|INDIAN OVERSEAS BANK|CENTRAL BANK OF INDIA|UCO BANK|PUNJAB & SIND BANK|INDIAN BANK|FEDERAL BANK|RBL BANK|BANDHAN BANK|KARUR VYSYA BANK|SOUTH INDIAN BANK|CITY UNION BANK|KARNATAKA BANK) (LIMITED |LTD )?$/,
  / SMALL FINANCE BANK (LIMITED|LTD) $/,
];

// Foreign banks, brokers, asset managers and sovereign funds, by name.
const FII_BRANDS: RegExp[] = [
  / GOLDMAN SACHS /,
  / MORGAN STANLEY /,
  / SOCIETE GENERALE /,
  / BNP PARIBAS /,
  / CITIGROUP /,
  / CITIBANK /,
  / J ?P ?MORGAN /,
  / BOFA /,
  / BANK OF AMERICA /,
  / MERRILL LYNCH /,
  / NOMURA /,
  / UBS /,
  / CLSA /,
  / BARCLAYS /,
  / HSBC /,
  / HONGKONG AND SHANGHAI BANKING /,
  / CREDIT SUISSE /,
  / DEUTSCHE /,
  / MACQUARIE /,
  / VANGUARD /,
  / BLACKROCK /,
  / FIDELITY /,
  / ABU DHABI INVESTMENT AUTHORITY /,
  / KUWAIT INVESTMENT AUTHORITY /,
  / GOVERNMENT OF SINGAPORE /,
  / MONETARY AUTHORITY OF SINGAPORE /,
  / NORGES /,
  / T ROWE PRICE /,
  / FRANKLIN TEMPLETON INVESTMENT FUNDS /,
  / STANDARD CHARTERED BANK /,
  / SUMITOMO MITSUI BANKING CORPORATION /,
  / GOLDMANSACHS /, // NSE's spelling of Goldman's India fund
];

// Foreign fund houses, pension funds and central banks (added 1 Jan 2027). An Indian company form beats these,
// so a house's Indian arm ("... INDIA PRIVATE LIMITED") stays out. Where a house also runs Indian mutual
// funds (Invesco, Manulife, Templeton), only the names its funds abroad carry.
const FII_FUNDS: RegExp[] = [
  / ISHARES /,
  / GQG /,
  / RELIANCE TRUST INSTITUTIONAL RETIREMENT /, // the US trustee that held GQG's pension trusts, not Reliance Mutual Fund's
  / MARSHALL WACE /,
  / WF ASIAN /,
  /^ SCHRODER /,
  / INVESCO (ASIAN|DEVELOPING|EMERGING|EQV|GLOBAL|INTERNATIONAL|OPPENHEIMER) /,
  / MANULIFE (GLOBAL|PROVIDENT) /,
  / TEMPLETON (ASIAN|DEVELOPING|EMERGING|GLOBAL|INTERNATIONAL) /,
  / (AMERICAN (FUNDS?|FDS)|EURO ?PACIFIC GROWTH|CAPITAL GROUP (EMERGING|EUPAC|EUROPACIFIC|GLOBAL|NEW)|CAPITAL INCOME BUILDER) /, // all Capital Group
  / (FIAM|FIDILITY|VARIABLE INSURANCE PRODUCTS FUND) /, // all Fidelity
  / (VFTC|VFTR) /, // Vanguard's trust company
  / (WTCNAM|WTCNAMC|WELLINGTON (EMERGING|GLOBAL|INTERNATIONAL)) /,
  / SEI TRUST COMPANY /,
  / (JUPITER (INDIA|GLOBAL) FUND|KOTAK FUNDS INDIA MIDCAP) /, // Kotak Funds is the group's Luxembourg fund
  / MATTHEWS (INDIA|PACIFIC|EMERGING) /,
  / (ABERDEEN|ALLIANZ GLOBAL INVESTORS|AMUNDI|CARMIGNAC|EASTSPRING|FIRST SENTIER|GRANDEUR PEAK|NINETY ONE|NORDEA) /,
  / (PABRAI|PICTET|REDWHEEL|ROBECO CAPITAL GROWTH|STEWART INVESTORS|WASATCH|WELLS FARGO|WILLIAM BLAIR|WISDOMTREE) /,
  // Pension funds, central banks and the trust banks that hold shares for them.
  / MTBJ /, // the Master Trust Bank of Japan, for the government's pension fund
  / CUSTODY BANK OF JAPAN /,
  / (CANADA PENSION PLAN|PUBLIC SECTOR PENSION INVESTMENT BOARD|CAISSE DE DEPOT|OMERS) /,
  / GOVERNMENT PENSION FUND GLOBAL /,
  / (ABUDHABI INVESTMENT AUTHORITY|SAUDI CENTRAL BANK|SAUDI ARABIAN MONETARY AUTHORITY|INTERNATIONAL MONETARY FUND) /,
  / (AUSTRALIANSUPER|AWARE SUPER|UNISUPER|HOSTPLUS) /,
  / UNIVERSITIES SUPERANNUATION SCHEME /,
  / (RETIREMENT SYSTEM|COMMON RETIREMENT FUND) /, // US states and cities; "RETIREMENT FUND" alone is an Indian scheme
  // Legal forms and words only a foreign fund carries.
  / PTY /, // an Australian company
  / (STICHTING|KAPITALFORENINGEN|INVESTERINGSFORENINGEN) /, // Dutch and Danish funds
  / ICVC /,
  / EMERGING (MARKETS?|MKTS) /, // India is the emerging market, so the fund is from outside it
];

// Foreign legal forms and places that settle it even next to "LIMITED".
const FII_STRONG: RegExp[] = [
  / SINGAPORE /,
  / MAURITIUS /,
  / CAYMAN /,
  / LUXEMBOURG /,
  / IRELAND /,
  / PTE(LTD|LIMITED)? /, // also "PTE.LTD", written without a space
  / PLC /,
  / LLC /,
  / LP /,
  / LIMITED PARTNERSHIP /,
  / BV /,
  / GMBH /,
  / SICAV /,
  / ICAV /,
  / UCITS /,
  / PCC /,
  / VCC /, // a Singapore variable capital company
  / INC /,
  / INCORPORATED /,
  / IFSC /, // GIFT City funds invest as FPIs
  / MASTER FUND /,
];

// Weaker hints, only when the name carries no Indian legal form.
const FII_WEAK: RegExp[] = [/ ASIA /, / EUROPE /, / (SA|SE|AG|NV|APS) $/];

// Indian legal forms: a domestic broker, prop desk, company or alternative investment fund unless a strong foreign mark says otherwise.
const INDIAN_FORM = / (PRIVATE LIMITED|PRIVATE LTD|PVT LIMITED|PVT LTD|LLP|SHARE BROKERS?|HUF|AIF) /;

/** FII, DII or OTHER for a deal's client name; OTHER when unsure. */
export function classifyParty(clientName: string): PartyType {
  const n = normalise(clientName);
  if (n.trim() === "") return "OTHER";
  if (DII.some((re) => re.test(n))) return "DII";
  if (FII_BRANDS.some((re) => re.test(n))) return "FII";
  if (FII_STRONG.some((re) => re.test(n))) return "FII";
  if (INDIAN_FORM.test(n)) return "OTHER";
  if (FII_FUNDS.some((re) => re.test(n))) return "FII";
  if (FII_WEAK.some((re) => re.test(n))) return "FII";
  return "OTHER";
}

// Accounts of one fund house, or of one pension fund, that hand shares to each other: iShares moved about
// ₹52,000 crore from its Mauritius companies to its US funds in 2022, and nobody bought or sold anything.
const HOUSES: RegExp[] = [
  / ISHARES /,
  / (GQG|RELIANCE TRUST INSTITUTIONAL RETIREMENT) /,
  / MTBJ .*PENSION INV/,
  / WF ASIAN /,
  / SCHRODER /,
  / INVESCO (?!INDIA |MUTUAL |TRUSTEE )/,
  / CAPITAL GROUP /,
  / PABRAI /,
  / OMERS /,
  / (WELLS FARGO|ALLSPRING) /, // the same fund, renamed and under a new trustee
  / (FS INV|FIRST ST|STEWART INVESTORS) /,
  // Dutch and Danish pension funds changing who runs the money.
  / STICHTING (DEPOSITARY APG|PENSIOENFONDS ABP) /,
  / STICHTING (CUST ROBECO|PENSIOENFONDS RAIL) /,
  / KAPITALFORENINGEN (PENSAM|INVESTIN PRO) /,
];

/** Whether two client names belong to the same fund house, among those known to move shares between their own accounts. */
export function sameHouse(a: string, b: string): boolean {
  const [x, y] = [normalise(a), normalise(b)];
  return HOUSES.some((re) => re.test(x) && re.test(y));
}
