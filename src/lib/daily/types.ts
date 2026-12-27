// Shapes of the shared edition sections. Everything is plain JSON data (days are "YYYY-MM-DD" strings,
// no Dates or Maps) because the edition is stored as a JSON column. Every section of EditionData is
// optional: a source that fails drops its section and the edition still publishes.

export type GlobalRow = {
  key: string;
  label: string;
  value: number | null;
  /** Change versus the previous session, percent (points for yields and the repo rate). */
  change: number | null;
  /** Day of the bar shown, "YYYY-MM-DD" (the last completed session for US rows). */
  day: string | null;
  unit: string;
};

export type MarketPart = {
  nifty: number | null;
  niftyPct: number | null;
  sensex: number | null;
  sensexPct: number | null;
  vix: number | null;
  vixPct: number | null;
  breadth: { up: number; down: number; flat: number } | null;
  fii: { day: number; month: number } | null;
  dii: { day: number; month: number } | null;
  /** Nifty closes over the past month for the lead chart. */
  niftyMonth: { day: string; close: number }[];
};

export type Story = {
  headline: string;
  source: string;
  url: string;
  publishedAt: string;
  ticker: string | null;
  companyName: string | null;
  companySlug: string | null;
  sectorSlug: string | null;
  /** Ranking score the builder assigned. */
  score: number;
};

export type SizedFiling = {
  key: string;
  ticker: string;
  companyName: string;
  slug: string;
  sectorSlug: string | null;
  type: string;
  subject: string;
  summary: string;
  url: string;
  filedAt: string;
  valueCr: number | null;
  /** The size as a percent of sizeBasis: orders of latest full-year revenue, capex of net profit (only
   *  when positive), buybacks of market value. Null means "not stated". */
  sizePct: number | null;
  sizeBasis: "revenue" | "netProfit" | "marketCap" | null;
  /** Buybacks only: offer price versus the day's close, percent. */
  premiumPct: number | null;
  /** Acquisition with a promoter counterparty, flagged as a related-party deal. */
  relatedParty: boolean;
  /** The size as one display line (sizing.ts sizeLine), or null when there is nothing to say. */
  sizeLine: string | null;
  /** Set on late arrivals: the covered day it was filed on, "YYYY-MM-DD". */
  lateOn: string | null;
};

export type ResultRow = {
  ticker: string;
  companyName: string;
  slug: string;
  quarter: string;
  revenue: number | null;
  revenueYoyPct: number | null;
  opMarginPct: number | null;
  opMarginYoyPts: number | null;
  netProfit: number | null;
  netProfitYoyPct: number | null;
  stockPct: number | null;
  volumeMultiple: number | null;
  /** Set when the results were filed late: the day it was filed, "YYYY-MM-DD" ("filed late on <day>"). */
  lateOn: string | null;
  /** False when Screener has not yet published the quarter ("figures not yet available"). */
  figuresReady: boolean;
};

export type TapePart = {
  highs: { sectorSlug: string; count: number; tickers: string[] }[];
  lows: { sectorSlug: string; count: number; tickers: string[] }[];
  spikes: { ticker: string; multiple: number; roundTrip: boolean }[];
  gainers: { ticker: string; pct: number }[];
  fallers: { ticker: string; pct: number }[];
};

export type IndustryBlock = {
  sectorSlug: string;
  name: string;
  /** The industry basket's 1-day move, percent. */
  dayPct: number | null;
  line: string;
  headlines: Story[];
  filings: SizedFiling[];
};

export type FlowsPart = {
  fii: { day: number; month: number } | null;
  dii: { day: number; month: number } | null;
  /** FII index-futures long share, percent. */
  fiiFuturesLongPct: number | null;
  /** Bulk and block deals with same-day round trips netted out. */
  deals: { ticker: string; side: "buy" | "sell"; client: string; valueCr: number }[];
};

export type AheadItem = {
  /** "YYYY-MM-DD" */
  day: string;
  kind: "ipo" | "market" | "results" | "dividend" | "record";
  label: string;
  ticker: string | null;
  slug: string | null;
};

export type SpotlightPart = {
  slug: string;
  name: string;
  /** The last close on or before the covered date, "YYYY-MM-DD". */
  asOf: string;
  returns: { period: "1W" | "1M" | "3M" | "1Y" | "3Y"; basketPct: number | null; niftyPct: number | null }[];
  largest: { ticker: string; name: string; slug: string; marketCapCr: number | null; monthPct: number | null; revenueGrowthPct: number | null }[];
  highsThisWeek: string[];
  headlines: Story[];
  filings: SizedFiling[];
};

export type PreviewPart = { session: string; articles: Story[] };

/** One saved stock on a reader's watchlist section (built per reader, not stored in the edition). */
export type PersonalStock = {
  ticker: string;
  slug: string;
  name: string;
  close: number;
  dayPct: number | null;
  monthPct: number | null;
  sincePct: number | null;
};

export type EditionData = {
  global?: GlobalRow[];
  /** When the hourly re-read last changed a figure in `global` (ISO time); absent on an edition it never touched. */
  globalAt?: string;
  market?: MarketPart;
  /** The "In 30 seconds" lines, built from the other sections. */
  brief30?: string[];
  /** `storyUrl` is set when the lead is a top story (closed days, or a market day whose market part failed): that
   *  story is then left out of Top stories and In 30 seconds, so it is said once. */
  lead?: { headline: string; dek: string; storyUrl?: string };
  stories?: Story[];
  afterBell?: SizedFiling[];
  /** Filed after the last build on the previous covered day; opens After the bell under its own heading. */
  late?: { filings: SizedFiling[]; headlines: Story[] };
  results?: { reported: ResultRow[]; clarifications: SizedFiling[]; reportedCount: number };
  tape?: TapePart;
  industries?: IndustryBlock[];
  filings?: SizedFiling[];
  flows?: FlowsPart;
  ahead?: AheadItem[];
  /** Covered companies' own dates over the next 14 days (market-wide items left out); filtered to a reader's saved stocks in the personal section. */
  companyDates?: AheadItem[];
  spotlight?: SpotlightPart;
  /** Preview editions only (out on a trading morning after a closed day: Monday, or the morning after a midweek holiday):
   *  other publishers' pieces on what to expect, published since the last close. `session` is the trading day it previews
   *  (the edition date, "YYYY-MM-DD"). An edition carries a preview or a spotlight, never both. */
  preview?: PreviewPart;
  /** Closed days only: the last close on or before the covered day, for "Markets closed on <day>; last close <date>: Nifty <x>, Sensex <y>"
   *  (`lastClose` is that close's day, "YYYY-MM-DD"). `lastEdition` is the date of the edition that covered it, set only when that
   *  edition was built and published; the page and the email link the date only then, else it is plain text. */
  closed?: { lastClose: string; lastEdition: string | null; nifty: number | null; niftyPct: number | null; sensex: number | null; sensexPct: number | null };
};

/** A stored edition as the pages read it: the row with its JSON column checked (read.ts). */
export type EditionRow = {
  /** The day covered, "YYYY-MM-DD". */
  covers: string;
  /** The day it is published under, "YYYY-MM-DD". */
  editionDate: string;
  publishAt: Date;
  marketDay: boolean;
  spotlight: string | null;
  data: EditionData;
  notes: string[];
};

/** One watchlist alert; `url` is the story or filing it is about, when there is one. */
export type PersonalAlert = { text: string; url?: string };

export type PersonalBasket = { name: string; ret: number | null; week: number | null; month: number | null };

/** The signed-in reader's "Your watchlist" section, read per request and never stored (personal.ts). */
export type PersonalPart =
  | { empty: true; line: string }
  | {
      empty: false;
      alerts: PersonalAlert[];
      stocks: PersonalStock[];
      news: Story[];
      /** `ret` is the covered day's move; null on a closed day or when it is not stored. */
      industries: { slug: string; ret: number | null }[];
      /** `ret` is the covered day's move, `week` and `month` the 1-week and 1-month returns up to `basketsAsOf`; each null when it cannot be told from stored prices. */
      baskets: PersonalBasket[];
      /** The session the baskets' 1-week and 1-month returns end on: the covered day, or on a closed day the last session before it. Null when not known. */
      basketsAsOf?: string | null;
      ahead: AheadItem[];
      /** Set on an edition that is not the newest: the section uses the reader's watchlist as it is today. */
      past?: boolean;
    };
