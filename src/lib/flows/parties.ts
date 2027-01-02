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

// Foreign names the domestic list below would take for Indian ones, so these are checked first.
const FII_FIRST: RegExp[] = [
  /^ EMPLOYEES PROVIDENT FUND (?!ORGANI[SZ]ATION )/, // Malaysia's; India's is the "Organisation"
  /^ EMPLOYEES PROV FUND MANAGED BY/, // Malaysia's again
  / MOTHER FUND /, // a Japanese fund of funds, also "(MF INDIA)"
  /^ CBJ /, // Custody Bank of Japan
  /^ (SANLAM|NEW YORK) LIFE INSURANCE /,
];

// Domestic institutions.
const DII: RegExp[] = [
  / MUTUAL FUN(D[A-Z]*)? /, // also cut short ("MUTUAL FUN") or run into the scheme's name ("MUTUAL FUNDADITYA BIRLA...")
  / MUTUL FUND /, // NSE's own typo for 360 ONE's fund
  /(?<! AVS) MF /, // "AVS-MF" is no fund house we know
  // AMC trustee companies that hold a fund's units ("NIPPON LIFE INDIA TRUSTEE LTD A/C ...").
  / (NIPPON LIFE INDIA|HDFC|ICICI PRUDENTIAL|SBI|KOTAK MAHINDRA|AXIS|UTI|ADITYA BIRLA SUN ?LIFE|DSP|TATA|MIRAE ASSET|INVESCO|FRANKLIN TEMPLETON|EDELWEISS|MOTILAL OSWAL|PPFAS|QUANT|BANDHAN|CANARA ROBECO|BARODA BNP PARIBAS|HSBC|WHITEOAK CAPITAL|360 ONE|SUNDARAM|LIC) (MUTUAL FUND )?TRUSTEE(?! SERVICES)/, // "AXIS TRUSTEE SERVICES" holds lenders' collateral
  / ASSET MANAGEMENT (COMPANY|CO) (LIMITED|LTD) A ?C /,
  / RELIANCE (CAPITAL TRUSTEE|CAP ASSET MGMT) /, // Nippon India Mutual Fund under its old name
  // Insurers.
  / LIFE INSUR[A-Z]* /,
  /(SUNLIFE|KOTAKMAHINDRALIFE) ?INSUR[A-Z]* /, // run together and misspelt the way NSE prints them, like "LIFE INSURNACE" above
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

// Indian mutual fund schemes printed without the words "Mutual Fund" ("AXIS MIDCAP FUND"; added 2 Jan 2027).
// The name must open with the fund house and go straight on to a kind of scheme: the same houses run
// alternative funds ("MOTILAL OSWAL FOUNDERS FUND SERIES V") and funds abroad ("UTI INDIA DYNAMIC EQUITY FUND").
const SCHEME_KINDS = [
  "(SMALL|MID|LARGE|MULTI|FLEXI|LARGE (AND|&) MID) ?CAP( 30| EQUITY| OPPORTUNITIES)?",
  "(BALANCED?|EQUITY) ADVANTAGE",
  "(AGGRESSIVE|BALANCED|EQUITY) HYBRID( 95)?",
  "MULTI ASSET( ALLOCATION)?",
  "DYNAMIC ASSET ALLOCATION",
  "(EQUITY|REGULAR|TAX|RETIREMENT) SAVINGS",
  "(ELSS )?TAX SAVER",
  "DIVIDEND YIELD( EQUITY)?",
  "(PURE )?VALUE( DISCOVERY)?",
  "FOCUSED( EQUITY| [0-9]+)?",
  "BUSINESS CYCLES?",
  "(BANKING (AND|&) )?FINANCIAL SERVICES",
].join("|");
const SCHEMES: RegExp[] = [
  new RegExp(
    "^ (ADITYA BIRLA SUN ?LIFE|AXIS|BANDHAN|BANK OF INDIA|BARODA BNP PARIBAS|BIRLA SUN ?LIFE|CANARA ROBECO|DSP|EDELWEISS|FRANKLIN INDIA|HDFC|HSBC|ICICI PRUDENTIAL|INVESCO INDIA|ITI|KOTAK" +
      `|MIRAE ASSET|MOTILAL OSWAL|NIPPON INDIA|NJ|PGIM INDIA|SBI|SUNDARAM|TATA|UTI|WHITEOAK CAPITAL) (${SCHEME_KINDS}) FUND `,
  ),
  // Names only one house uses, or that are an alternative fund's at another house.
  /^ ICICI PRUDENTIAL (BHARAT CONSUMPTION|EQUITY & DEBT|EQUITY AND DERIVATIVES|EQUITY MINIMUM VARIANCE|EXPORTS AND SERVICES|INDIA OPPORTUNITIES|INNOVATION|LONG TERM EQUITY|PHARMA HEALTHCARE & DIAGNOSTICS( PHD)?|RETIREMENT|TECHNOLOGY) FUND /,
  /^ AXIS (CHILDREN S GIFT|GROWTH OPPORTUNITIES|INDIA MANUFACTURING|SPECIAL SITUATIONS) FUND /,
  /^ (ADITYA BIRLA SUN LIFE|WHITEOAK CAPITAL) SPECIAL OPPORTUNITIES FUND /,
  /^ DSP (EQUITY & BOND|EQUITY OPPORTUNITIES|TOP 100 EQUITY) FUND /,
  /^ BANDHAN CORE EQUITY FUND /,
  /^ KOTAK EMERGING EQUITY SCHEME /,
  /^ FRANKLIN INDIA TAXSHIELD /,
];
// Words an alternative fund, a portfolio service or a fund abroad carries, and a scheme doesn't.
const NOT_SCHEME = / (ABSOLUTE|ALTERNATIVE|CATEGORY|CLASS|GIFT CITY|LONG SHORT|MASTER|PMS|PORTFOLIO|SERIES|TRUST) | [IVX]+ $/;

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
  / ABU DHABI INVESTMENT /, // the Authority, also printed cut short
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
  / (FIAM|FIDILITY|STRAT ADV FIDE|VARIABLE INSURANCE PRODUCTS FUND) /, // all Fidelity
  / (VFTC|VFTR) /, // Vanguard's trust company
  / (WTCNAM|WTCNAMC|WELLINGTON (EMERGING|GLOBAL|INTERNATIONAL)) /,
  / SEI TRUST COMPANY /,
  / (JUPITER (INDIA|GLOBAL) FUND|KOTAK FUNDS INDIA MIDCAP) /, // Kotak Funds is the group's Luxembourg fund
  / MATTHEWS (INDIA|PACIFIC|EMERGING) /,
  / (ABERDEEN|ALLIANZ GLOBAL INVESTORS|AMUNDI|CARMIGNAC|EASTSPRING|FIRST SENTIER|GRANDEUR PEAK|NINETY ONE|NORDEA) /,
  / (PABRAI|PICTET|REDWHEEL|ROBECO CAPITAL GROWTH|STEWART INVESTORS|WASATCH|WELLS FARGO|WILLIAM BLAIR|WISDOMTREE) /,
  // Pension funds, central banks and the trust banks that hold shares for them.
  /^ TCSBL /, // Trust & Custody Services Bank, Japan
  / MTBJ /, // the Master Trust Bank of Japan, for the government's pension fund
  / CUSTODY BANK OF JAPAN /,
  / (CANADA PENSION PLAN|PUBLIC SECTOR PENSION INVESTMENT BOARD|CAISSE DE DEPOT|OMERS) /,
  / GOVERNMENT PENSION FUND GLOBAL /,
  / (ABUDHABI INVESTMENT AUTHORITY|SAUDI CENTRAL BANK|SAUDI ARABIAN MONETARY AUTHORITY|INTERNATIONAL MONETARY FUND) /,
  / (AUSTRALIANSUPER|AWARE SUPER|UNISUPER|HOSTPLUS) /,
  / UNIVERSITIES SUPERANNUATION SCHEME /,
  / (RETIREMENT SYSTEM|COMMON RETIREMENT FUND) /, // US states and cities; "RETIREMENT FUND" alone is an Indian scheme
  / PLATINUM (JASMINE|ILLUMINATION) A 2018 TRUST /, // Abu Dhabi Investment Authority's
  / (SOCIAL INSURANCE|GENERAL PENSION AND SOCIAL SECURITY AUTHORITY|NATIONAL PENSION (SERVICE|INSURANCE)|BUREAU OF LABOR FUNDS|PUBLIC SEC PEN INV BO) /,
  / (SEB|DEFENCE|INDUSTRY) PENSION FUND /, // "PENSION FUND" alone can be an Indian company's for its staff
  / (PENSIONS? (PLAN|RESERVES|TRUST)|PENSIONSKASSE|SUPERANNUATION (BOARD|TRUST)|RETIREMENT (PLANS?|MASTER TRUST)|THRIFT SAVINGS PLAN) /,
  / (CITY OF NEW YORK GROUP TRUST|COLLEGE RETIREMENT EQUITY FUND|REGENTS OF THE UNIVERSITY OF CALIFORNIA|INTERNATIONAL BANK FOR RECONSTRUCTION AND DEVELOPMENT) /,
  // Insurers.
  / (PRUDENTIAL ASSURANCE|PRUDENTIAL RETIREMENT INSURANCE|FACTORY MUTUAL INSURANCE) /,
  /^ INCOME INSURANCE /, // Singapore's NTUC Income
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
  if (FII_FIRST.some((re) => re.test(n))) return "FII";
  if (DII.some((re) => re.test(n))) return "DII";
  if (isScheme(n)) return "DII";
  if (FII_BRANDS.some((re) => re.test(n))) return "FII";
  if (FII_STRONG.some((re) => re.test(n))) return "FII";
  if (INDIAN_FORM.test(n)) return "OTHER";
  if (FII_FUNDS.some((re) => re.test(n))) return "FII";
  if (FII_WEAK.some((re) => re.test(n))) return "FII";
  return "OTHER";
}

const isScheme = (n: string) => SCHEMES.some((re) => re.test(n)) && !NOT_SCHEME.test(n) && !INDIAN_FORM.test(n) && !FII_STRONG.some((re) => re.test(n));

/** An Indian mutual fund's house, by the first word of its name or its scheme's; null for anyone else. */
function mutualFundHouse(clientName: string): string | null {
  const n = normalise(clientName);
  if (!/ (MUTUA?L FUN(D[A-Z]*)?|MF|TRUSTEE|RELIANCE CAP|ASSET MANAGEMENT (COMPANY|CO) (LIMITED|LTD) A ?C) /.test(n) && !isScheme(n)) return null;
  if (classifyParty(clientName) !== "DII") return null;
  // Two houses' old names: Reliance's fund is Nippon India's now, and IDFC's is Bandhan's.
  return n.replace(/^ ADITYA /, " ").replace(/^ RELIANCE /, " NIPPON ").replace(/^ IDFC /, " BANDHAN ").split(" ")[1];
}

/** The house a deal's client belongs to, so its rows can be added up: an Indian mutual fund's, or a foreign
 * bank's or fund house's among the names we know. Anyone else is a house of one. */
export function dealHouse(clientName: string): string {
  const n = normalise(clientName);
  const fund = mutualFundHouse(clientName);
  return fund ? `${fund} MF` : ([...HOUSES, ...FII_BRANDS].find((re) => re.test(n))?.source ?? n);
}

// Accounts of one fund house, bank or pension fund that hand shares to each other: iShares moved about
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
  // Banks' desks that hold shares against clients' offshore notes.
  / GOLDMAN SACHS (SINGAPORE PTE|BANK EUROPE)/,
  / UBS (AG|PRINCIPAL CAPITAL ASIA) /,
  / CITIGROUP GLOBAL MARKETS /,
  / (BANK OF AMERICA NATIONAL ASSOCIATION|BOFA SECURITIES EUROPE) /,
  / VALIANT /,
  / EAST BRIDGE CAPITAL /,
  / STEADVIEW CAPITAL /,
  / KOTAK .*REAL ESTATE FUND /,
  // Dutch and Danish pension funds changing who runs the money.
  / STICHTING (DEPOSITARY APG|PENSIOENFONDS ABP) /,
  / STICHTING (CUST ROBECO|PENSIOENFONDS RAIL) /,
  / KAPITALFORENINGEN (PENSAM|INVESTIN PRO) /,
];

/** Whether two client names are one name, or belong to one house among those known to move shares between their own accounts. */
export function sameHouse(a: string, b: string): boolean {
  const [x, y] = [normalise(a), normalise(b)];
  return x === y || HOUSES.some((re) => re.test(x) && re.test(y));
}
