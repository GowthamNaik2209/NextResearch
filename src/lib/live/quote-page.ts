// Quote, profile and data pages that Google News indexes as articles. One list for where news is fetched (so
// Updates, watchlists, stock pop-ups and the Daily's stored headlines all drop the same pages) and where it is
// shown. A page says where a price is; a story says what happened, so "LG Electronics India share price falls 8%
// to mark biggest fall on record" and live-update blogs are kept. Pure: safe for any bundle.
const RULES: RegExp[] = [
  // "Tata Motors Limited (TMCV.NS) Stock Price, News, Quote & History", "... Share Price Live Today", "Live Stock Price | NSE/BSE".
  // Dec 2026: Yahoo's "interactive stock chart" pages for foreign funds and options, crypto "tokenized stock" profiles.
  /\binteractive stock chart\b|\bstock (?:chart|major holders)\b|\bequity in earnings of\b|\bshare price$|\btokeni[sz]ed stock\b|\bcryptocurrency profile\b|\((?:NSE|BSE)?:?\s*[A-Z0-9&-]+\.(?:NS|BO)\)|\b(stock|share) price,? (news|quote|chart|live(?! updates?\b| blog\b)|today)\b|\bquote (&|and) history\b|\b(live|real[- ]time) (stock|share) price\b|\bstock quote\b|\bshare price (&|and) (chart|news)\b|(&|and) history$|\bis rated (strong )?(buy|sell|hold)\b/i,
  // Broker quote and product pages: "Max Healthcare Share Price - Live NSE: MAXHEALTH Stock Price & Chart", "BPCL Share
  // Price", an ETF's "Share Price, NAV, Returns", "Invest in US Stocks on Groww".
  /\b(?:share|stock) price(?:\s+today)?\s*(?:$|[-–—|(]\s*(?:live|nse|bse|today|chart|nav|latest|stock price)\b)/i,
  /\blive (?:nse|bse)\s*:/i,
  /\bstock price (?:&|and) (?:chart|data)\b/i,
  /\b(?:share price|nav)\s*,\s*(?:nav|returns|chart|share price|fundamentals)\b|\bfundamentals (?:&|and) ratios\b/i,
  /^(?:invest|trade) in\b.*\bon (?:groww|zerodha|upstox|angel one|dhan|paytm money)\b/i,
  // Dec 2026: option chains, corporate-action lists, mutual fund plan pages, P/E data pages.
  /\boption chain\b|\bcorporate actions:\s*latest updates\b|\bIDCW\b|\b(?:regular|direct) plan\s*-?\s*growth\b|\bprice[- ]to[- ]earnings ratio\b|\bwhat the data shows for\b/i,
  // Machine-written price notes: "Share Price Fall Streak, Valuation View", "52 Week Low Streak", "Data Check",
  // "Surges 5.75% to Day's High of Rs 201.85", "9,014 Call Contracts Traded", "Open Interest Surge".
  /\bshare price (?:rise|fall) streak\b|\b52[- ]week (?:high|low) streak\b|\bdata check\b|\b(?:valuation|peer) view\b|\bshare price update with\b|\bshare price:\s*price action\b|\bkey analysis$|\bto day's (?:high|low) of\b|\b(?:call|put) contracts traded\b|\b(?:calls?|puts?) draw over\b|\bopen interest surge\b/i,
];

/** A headline that is a quote, profile, data or fund page rather than a story. */
export const isQuotePage = (headline: string): boolean => RULES.some((r) => r.test(headline));
