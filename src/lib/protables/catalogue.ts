// The Pro tables metric catalogue: which columns a visitor can pick, in which group, how each is shown
// and which ones are yes/no filters. Pure and client-safe: it imports nothing from the server side.
// The ids are shared with the server builder, so do not rename them.

export type ProGroupId = "fund" | "ret" | "tfilter" | "tread" | "proj" | "own" | "lend" | "ind";

export const PRO_GROUPS: { id: ProGroupId; name: string; question: string }[] = [
  { id: "fund", name: "Fundamentals", question: "Is the business growing, and what does the market pay for it?" },
  { id: "ret", name: "Returns & risk", question: "How has the share done, and how bumpy was it?" },
  { id: "tfilter", name: "Technical filters", question: "Keep only the stocks that pass (yes / no on the last close)" },
  { id: "tread", name: "Technical readings", question: "Where each indicator sits on the last close" },
  { id: "proj", name: "Projections", question: "The site's bear / base / bull range, 1 and 2 years" },
  { id: "own", name: "Ownership", question: "Who holds the shares, and who is adding" },
  { id: "lend", name: "Lenders & insurers", question: "Ratios that only mean something for a lender or an insurer" },
  { id: "ind", name: "Industry", question: "Where the company sits in this industry" },
];

export type ProFormat = "signedPct" | "signedPts" | "pct" | "pct2" | "multiple" | "crore" | "num" | "num2" | "int" | "ordinal" | "text" | "yesNo";
export type ProValue = number | boolean | string | null;

export type ProMetric = {
  id: string;
  group: ProGroupId;
  label: string;
  note: string;
  format: ProFormat;
  /** First tap sorts low to high (cheaper, safer or smaller is better). */
  lowFirst?: boolean;
  /** Present = a filter chip: the company passes when this is true. A missing reading never passes. */
  pass?: (v: ProValue) => boolean;
};

const num = (f: (n: number) => boolean) => (v: ProValue) => typeof v === "number" && Number.isFinite(v) && f(v);
const isTrue = (v: ProValue) => v === true;

const m = (
  id: string, group: ProGroupId, label: string, format: ProFormat, note: string,
  extra: { lowFirst?: boolean; pass?: (v: ProValue) => boolean } = {},
): ProMetric => ({ id, group, label, note, format, ...extra });

const ABOVE = (id: string, label: string, what: string) =>
  m(id, "tfilter", label, "signedPct", `Close above its ${what}. Column: how far above (+) or below (−).`, { pass: num((v) => v > 0) });

export const PRO_METRICS: ProMetric[] = [
  m("mcap", "fund", "Market cap", "crore", "Latest snapshot."),
  m("pe", "fund", "P/E", "multiple", "Price over the last year's earnings per share.", { lowFirst: true }),
  m("pb", "fund", "P/B", "multiple", "Price over book value per share.", { lowFirst: true }),
  m("ps", "fund", "Price to sales", "multiple", "Market cap over the latest year's revenue. Works for loss-makers too.", { lowFirst: true }),
  m("earningsYield", "fund", "Earnings yield", "pct", "Earnings over price: 100 ÷ P/E."),
  m("peg3", "fund", "PEG (3Y)", "num2", "P/E over the 3-year profit growth rate.", { lowFirst: true }),
  m("divYield", "fund", "Dividend yield", "pct2", "Last year's dividends over today's price."),
  m("payout", "fund", "Dividend payout", "pct", "Share of profit paid out as dividends: dividend yield × P/E."),
  m("roce", "fund", "ROCE", "pct", "Return on capital employed, latest year."),
  m("roe", "fund", "ROE", "pct", "Return on equity, latest year."),
  m("revGrowth", "fund", "Revenue growth 1Y", "signedPct", "Latest fiscal year over the one before."),
  m("profitGrowth", "fund", "Profit growth 1Y", "signedPct", "Net profit, latest fiscal year over the one before."),
  m("revGrowth3", "fund", "Revenue growth 3Y", "signedPct", "Yearly rate over the last 3 fiscal years."),
  m("profitGrowth3", "fund", "Profit growth 3Y", "signedPct", "Yearly rate over the last 3 fiscal years."),
  m("revGrowth4", "fund", "Revenue growth 4Y", "signedPct", "Yearly rate over the last 4 reported years."),
  m("profitGrowth4", "fund", "Profit growth 4Y", "signedPct", "Yearly rate over the last 4 reported years."),
  m("growthYears", "fund", "Years revenue grew (of 4)", "int", "In how many of the last 4 fiscal years revenue grew."),
  m("growthAccel", "fund", "Growth speed-up", "signedPct", "1-year revenue growth less the 3-year rate, in percentage points. Above 0: growth picking up."),
  m("netMargin", "fund", "Net margin", "pct", "Net profit over revenue, latest year."),
  m("marginChange", "fund", "Net margin change", "signedPct", "Latest year's net margin less the year before's, in percentage points."),
  m("margin3", "fund", "Net margin 3Y average", "pct", "Average net margin over the last 3 fiscal years."),
  m("profitYears", "fund", "Profit years (of 5)", "int", "In how many of the last 5 fiscal years there was a net profit."),
  m("revenue", "fund", "Revenue (latest FY)", "crore", "Latest fiscal year, ₹ crore."),
  m("netProfit", "fund", "Net profit (latest FY)", "crore", "Latest fiscal year, ₹ crore."),

  m("ret1d", "ret", "Return 1D", "signedPct", "Change on the last trading day."),
  m("ret1w", "ret", "Return 1W", "signedPct", "Change over the last week."),
  m("ret1m", "ret", "Return 1M", "signedPct", "Change over the last month."),
  m("ret3m", "ret", "Return 3M", "signedPct", "Change over the last 3 months."),
  m("ret6m", "ret", "Return 6M", "signedPct", "Change over the last 6 months."),
  m("ret1y", "ret", "Return 1Y", "signedPct", "Change over the last year, to the figures' date (the stock pop-up's 1Y price return)."),
  m("retYtd", "ret", "Return YTD", "signedPct", "Change since the last close of last year."),
  m("ret3y", "ret", "Return 3Y (yearly)", "signedPct", "Yearly rate (CAGR) over 3 years."),
  m("ret5y", "ret", "Return 5Y (yearly)", "signedPct", "Yearly rate (CAGR) over 5 years."),
  m("vsNifty", "ret", "1Y vs Nifty 50", "signedPts", "1-year return less the Nifty 50's, in percentage points."),
  m("fromHigh52", "ret", "From 52W high", "signedPct", "How far the close is below the 52-week high."),
  m("fromLow52", "ret", "Above 52W low", "signedPct", "How far the close is above the 52-week low."),
  m("maxFall1y", "ret", "Largest fall 1Y", "signedPct", "Deepest peak-to-trough drop in the last year."),
  m("maxFall3y", "ret", "Largest fall 3Y", "signedPct", "Deepest peak-to-trough drop in the last 3 years."),
  m("vol", "ret", "Volatility 1Y", "pct", "Yearly swing of daily returns over the last year (the projections' volatility).", { lowFirst: true }),
  m("beta", "ret", "Beta (2Y weekly)", "num2", "Sensitivity to the Nifty 50 from 2 years of weekly returns, pulled a third of the way to 1 (Blume), as the projections use.", { lowFirst: true }),
  m("sharpe1y", "ret", "Sharpe 1Y", "num2", "1-year return above the RBI repo rate, per unit of 1-year volatility."),

  ABOVE("aboveSma20", "Above SMA 20", "20-day average"),
  ABOVE("aboveSma50", "Above SMA 50", "50-day average"),
  ABOVE("aboveSma200", "Above SMA 200", "200-day average"),
  ABOVE("aboveEma21", "Above EMA 21", "21-day exponential average"),
  ABOVE("aboveEma50", "Above EMA 50", "50-day exponential average"),
  m("goldenCross", "tfilter", "SMA 50 above SMA 200", "signedPct", "The 'golden cross' state. Column: the gap between the two averages.", { pass: num((v) => v > 0) }),
  m("supertrendUp", "tfilter", "Supertrend up", "yesNo", "Price above its Supertrend 10,3 line.", { pass: isTrue }),
  m("macdUp", "tfilter", "MACD above signal", "yesNo", "MACD line 12,26 above its 9-day signal.", { pass: isTrue }),
  m("trending", "tfilter", "Trending (ADX above 25)", "num", "ADX 14 above 25, either way. Column: the ADX.", { pass: num((v) => v > 25) }),
  m("aboveCloud", "tfilter", "Above Ichimoku cloud", "yesNo", "Close above the cloud plotted for today.", { pass: isTrue }),
  m("near52High", "tfilter", "Within 5% of 52W high", "signedPct", "Close within 5% of the 52-week high. Column: the distance.", { pass: num((v) => v >= -5) }),
  m("break20", "tfilter", "New 20-day high", "yesNo", "Closed above the 20-day high (a breakout).", { pass: isTrue }),
  m("volSpike", "tfilter", "Volume 1.5× average", "num2", "The day's volume at least 1.5× its 20-day average. Column: the ratio.", { pass: num((v) => v >= 1.5) }),
  m("rsiAbove70", "tfilter", "RSI above 70", "num", "RSI 14 above 70. Column: the RSI.", { pass: num((v) => v > 70) }),
  m("rsiBelow30", "tfilter", "RSI below 30", "num", "RSI 14 below 30. Column: the RSI.", { pass: num((v) => v < 30) }),

  m("rsi14", "tread", "RSI 14", "num", "0 to 100; above 70 is usually read as stretched up, below 30 as stretched down."),
  m("adx14", "tread", "ADX 14", "num", "Trend strength either way; above 25 is usually read as trending."),
  m("bbPctB", "tread", "Bollinger %B", "num2", "0 at the lower band, 1 at the upper."),
  m("atrPct", "tread", "ATR 14 %", "pct", "Average daily range as % of the close."),
  m("volRatio", "tread", "Volume vs 20D average", "num2", "The day's volume over its 20-day average."),
  m("trendPct", "tread", "Trend percentile", "ordinal", "1-year return ranked among all covered companies, 1 to 99."),
  m("rsInd63", "tread", "RS vs industry 3M", "signedPct", "3-month return less this industry's median, in percentage points."),
  m("rsNifty63", "tread", "RS vs Nifty 50 3M", "signedPct", "3-month return less the Nifty 50's, in percentage points."),
  m("mansfield", "tread", "Mansfield RS", "signedPct", "Price over the Nifty 50, against its own 52-week average."),
  m("mom12_1", "tread", "Momentum 12-1", "signedPct", "Return from 12 months ago to 1 month ago."),
  m("stochK", "tread", "Stochastic %K 14,3", "num", "Where the close sits in the 14-day range."),
  m("mfi14", "tread", "Money flow index 14", "num", "RSI weighted by volume."),

  m("bear1", "proj", "Bear 1Y", "signedPct", "Low end of the site's 1-year range."),
  m("base1", "proj", "Base 1Y", "signedPct", "Middle of the site's 1-year range."),
  m("bull1", "proj", "Bull 1Y", "signedPct", "High end of the site's 1-year range."),
  m("base2", "proj", "Base 2Y", "signedPct", "Middle of the site's 2-year range, total."),

  m("promoters", "own", "Promoter holding", "pct", "Latest quarter."),
  m("dPromoters", "own", "Promoter change QoQ", "signedPct", "Percentage points over the quarter before."),
  m("fii", "own", "FII holding", "pct", "Latest quarter."),
  m("dFii", "own", "FII change QoQ", "signedPct", "Percentage points over the quarter before."),
  m("dii", "own", "DII holding", "pct", "Latest quarter."),
  m("dDii", "own", "DII change QoQ", "signedPct", "Percentage points over the quarter before."),
  m("dPromoters1y", "own", "Promoter change 1Y", "signedPct", "Percentage points over the same quarter a year before."),
  m("dFii1y", "own", "FII change 1Y", "signedPct", "Percentage points over the same quarter a year before."),
  m("public", "own", "Public holding", "pct", "Latest quarter."),
  m("shareholders", "own", "Shareholders", "int", "Number of shareholders, latest quarter."),
  m("dShareholders1y", "own", "Shareholders change 1Y", "signedPct", "Change in the number of shareholders over the same quarter a year before, %."),

  m("gnpa", "lend", "Gross NPA", "pct2", "Lenders only; latest quarter.", { lowFirst: true }),
  m("nnpa", "lend", "Net NPA", "pct2", "Lenders only; latest quarter.", { lowFirst: true }),
  m("finMargin", "lend", "Financing margin", "pct2", "Lenders only; latest full year."),
  m("roa", "lend", "Return on assets", "pct2", "Lenders only; latest full year."),
  m("depositGrowth", "lend", "Deposit growth", "signedPct", "Banks only."),
  m("bsGrowth", "lend", "Balance sheet growth", "signedPct", "Lenders only; total assets over the year before."),
  m("vnbMargin", "lend", "VNB margin", "pct2", "Life insurers only."),
  m("pev", "lend", "P/EV", "multiple", "Life insurers only; price over embedded value."),
  m("combinedRatio", "lend", "Combined ratio", "pct2", "General and health insurers only.", { lowFirst: true }),
  m("solvency", "lend", "Solvency", "num2", "Insurers only; solvency ratio."),

  m("layer", "ind", "Layer", "text", "The part of this industry's map the company plays in."),
  m("exposure", "ind", "Exposure", "text", "How it relates to this industry: supplier, operator, owner, enabler."),
  m("strength", "ind", "Exposure strength", "text", "High, medium or low."),
  m("kind", "ind", "Company kind", "text", "Operating company, lender, insurer or trust."),
  m("index", "ind", "Index", "text", "The broad index it belongs to, if any."),
  m("revShare", "ind", "Share of revenue", "pct2", "Its share of the latest-year revenue of all the listed covered companies in the table (the layer, when one is open)."),
  m("sizeRank", "ind", "Size rank", "int", "1 = the largest market cap in the table (the layer, when one is open).", { lowFirst: true }),
];

/** The column a mix of picks adds after the company's name (./mix.ts). Not one of the metrics to pick: a single industry's table would read the same on every row. */
export const INDUSTRY_COLUMN: ProMetric = m("industry", "ind", "Industry", "text", "The company's main industry. Its layer, exposure and strength are read there too.");

export const PRO_METRIC_BY_ID: ReadonlyMap<string, ProMetric> = new Map(PRO_METRICS.map((x) => [x.id, x]));
