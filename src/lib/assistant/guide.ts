// How NextResearch works, as fact lines NextResearch Intel answers from: baskets, projections, the
// strategy tester, the Daily and so on. The wording follows the site's own (the "i" notes in
// components/baskets/BasketDetail.tsx, /baskets/projections, /baskets/signals), and numbers come from
// the constants those pages use. When a method page changes, change its topic here too.
import { DEFAULT_BAND } from "../baskets/strategy";
import { GROWTH_FADE, IC, LONG_RUN_GROWTH, MARKET, VOL_FLOOR } from "../baskets/projection";
import { MAX_BASKET_STOCKS } from "../baskets/limits";
import { FREE_LIMITS, PRICES, PRO_LIMITS, proPriceLine, rupees } from "../plans";

export type GuideTopic = {
  id: string;
  title: string;
  /** Where the feature lives: the link under an answer. */
  href: string;
  /** Words a question about it would use (lower case; stems are fine: "rebalanc"). */
  keywords: string[];
  /** Questions the search box suggests when a search matches this topic. */
  asks: string[];
  facts: string[];
};

const pct = (v: number, d = 2) => `${(v * 100).toFixed(d)}%`;

export const GUIDE: GuideTopic[] = [
  {
    id: "overview",
    title: "How NextResearch works",
    href: "/#how",
    keywords: ["how", "work", "start", "use", "what can", "feature", "help", "guide"],
    asks: ["How does NextResearch work?", "Where should I start?"],
    facts: [
      "Pick an industry: start in Analysis on Deep dive, where every covered industry and policy is mapped end to end from raw inputs to the finished product.",
      "Explore the chain: open its 3D map. Layers, zones and bottlenecks show where value and risk concentrate, with every company ranked by exposure and segment revenue.",
      "Read and chart it: Reports sum the industry up in ten slides for investors. Charts show any of its listed stocks, picked by layer.",
      "Make it yours: copy the industry basket into your own, save companies to your watchlist and share a basket by link as the story develops.",
    ],
  },
  {
    id: "analysis",
    title: "Analysis: deep dives, reports and charts",
    href: "/docs",
    keywords: ["analysis", "deep dive", "report", "slide", "chart", "pestle", "research"],
    asks: ["What is in a ten-slide report?", "What is the difference between Deep dive and Reports?"],
    facts: [
      "Deep dive maps each industry's supply chain: the layers, who supplies them and which companies are listed. Its Charts button shows any of its listed stocks' price chart, picked by layer.",
      "Reports are ten-slide summaries for investors: latest developments, value chain, PESTLE, the listed beneficiaries and their financials, and the research behind it.",
      "Baskets backtests an industry's listed stocks together against the Nifty 50. The IPOs tab summarises the prospectus of each big upcoming issue.",
    ],
  },
  {
    id: "map",
    title: "The 3D supply-chain map",
    href: "/sector/datacenter/explore",
    keywords: ["3d", "map", "explore", "layer", "zone", "bottleneck", "supply chain", "model"],
    asks: ["How do I read the 3D supply-chain map?"],
    facts: [
      "Each industry has a 3D map of its supply chain. Layers, zones and bottlenecks show where value and risk concentrate.",
      "Picking a part of the map opens its layer and lists the companies that supply it, ranked by exposure and segment revenue; unlisted suppliers are shown too.",
    ],
  },
  {
    id: "baskets",
    title: "Baskets",
    href: "/baskets",
    keywords: ["basket", "backtest", "portfolio", "group of stocks", "create", "build", "share", "copy"],
    asks: ["How do I build a basket?", "How do I add stocks to a basket?"],
    facts: [
      "A basket is a group of stocks you test together: how it would have done against the Nifty 50, and a projection of the year ahead.",
      "Each industry has a ready-made basket of its listed stocks; copy it into your own and change it.",
      `To add stocks, pick an industry, then add its stocks one by one or all at once, or add from your watchlist. Switching industry keeps adding to the same basket, so one basket can mix several (up to ${MAX_BASKET_STOCKS} stocks).`,
      "A basket can be shared by link.",
      "NextResearch Intel Beta can read your own baskets when you ask: how each has done against the Nifty 50, or how one's stocks have done.",
    ],
  },
  {
    id: "weights",
    title: "Basket weightings and rebalancing",
    href: "/baskets",
    keywords: ["weight", "equal", "m-cap", "market cap weight", "custom", "rebalanc", "drift", "band", "monthly", "quarterly"],
    asks: ["What do Equal, M-cap and Custom weights mean?", "What does the drift band do?"],
    facts: [
      "Weightings: Equal gives every stock the same share. M-cap gives bigger companies more, by market cap. Custom lets you set each stock's %; they must total 100%.",
      "Rebalancing trades every stock back to its target weight. Never: bought on day one, then left to move with prices. Monthly / Quarterly: on the first trading day of each month or quarter. Drift: only when a stock moves more than the band above or below its target.",
      `The drift band (${DEFAULT_BAND} points unless you change it): rebalance when any stock is more than the band above or below its target weight; every stock then goes back to its target at the next day's close.`,
    ],
  },
  {
    id: "projections",
    title: "How basket projections work",
    href: "/baskets",
    keywords: ["projection", "project", "forecast", "bear", "bull", "base case", "expected return", "beta", "scenario", "next year", "1y", "2y", "likely range"],
    asks: ["How are basket projections worked out?", "What do Bear, Base and Bull mean?"],
    facts: [
      "Base is a stock's typical outcome when it earns the return the market prices in for its risk, plus a small tilt from its growth and margin. Bear and Bull are its 1-in-10 low and high years at its own volatility over the past year.",
      "Which stocks: those with at least 3 fiscal years in a row of revenue and profit and 3 years of trading. Any other stock is left out and its share is spread over the rest.",
      `Market return: the RBI repo rate (${pct(MARKET.rf)}, since ${MARKET.rfAsOf}) plus the stock's beta times India's equity risk premium (${pct(MARKET.erp)}, Damodaran, ${MARKET.erpAsOf}), less its dividend yield. Beta is from 2 years of weekly returns against the Nifty 50, pulled a third of the way to 1.`,
      `Tilt: a score from the business (revenue growth faded ${Math.round(GROWTH_FADE * 100)}% of the way to ${Math.round(LONG_RUN_GROWTH * 100)}%, net margin moving toward its usual and its industry's), times volatility times ${IC}. Loss-makers get no tilt.`,
      `Volatility never counts as lower than ${Math.round(VOL_FLOOR * 100)}% a year.`,
      "It does not foresee the market's year or rank stocks: a higher Base mostly means a higher beta. It reads only results and prices, not orders, guidance or news.",
      "The basket is bought today at your weights and held. Its likely range, drawdowns and chance of a loss come from 1,000 simulated weekly paths around Base.",
    ],
  },
  {
    id: "signals",
    title: "Trend and P/E in context",
    href: "/baskets/signals",
    keywords: ["trend", "percentile", "p/e in context", "pe in context"],
    asks: ["What does the Trend percentile mean?"],
    facts: [
      "Trend ranks a stock's past-year return among all covered stocks, from 1 to 99.",
      "P/E in context sets today's P/E against the stock's own past P/Es and its industry's median.",
    ],
  },
  {
    id: "tester",
    title: "The strategy tester",
    href: "/signals",
    keywords: ["strategy", "tester", "technical", "indicator", "rsi", "macd", "moving average", "alert", "rule"],
    asks: ["How do I test a trading rule?"],
    facts: [
      "The strategy tester runs a rule built from technical indicators over a stock's or a basket's past daily prices and shows how it would have done. Saved rules can send email alerts.",
      "+ Add puts other industries, stocks or your baskets in the same test, up to 75 stocks, as one equal-weight basket. Save the mix as a basket to get emails for it.",
      "It works on tablets and computers, not on phones yet. The indicators guide explains what each indicator measures and where it misleads.",
    ],
  },
  {
    id: "daily",
    title: "NextResearch Daily and the morning brief",
    href: "/daily",
    keywords: ["daily", "newspaper", "edition", "brief", "email", "newsletter"],
    asks: ["What is NextResearch Daily?"],
    facts: [
      "NextResearch Daily is one edition a day on the previous day in Indian markets, published at midnight IST: the close, results, filings from covered companies, every industry's move, FII and DII flows and the week ahead.",
      "Signed-up readers also get a market brief by email at 8 am on weekdays, and can turn it off at any time.",
    ],
  },
  {
    id: "connections",
    title: "Connected companies",
    href: "/connections",
    keywords: ["connection", "connected", "overlap", "more than one industry", "several industries"],
    asks: ["Which companies supply more than one industry?"],
    facts: ["Connected companies lists the listed companies that show up in more than one industry or policy supply chain, with every layer each one supplies."],
  },
  {
    id: "protables",
    title: "Pro tables",
    href: "/pro-tables",
    keywords: ["pro table", "table", "compare companies", "compare stocks", "compare industries", "two industries", "column", "excel"],
    asks: ["How do I compare an industry's companies?"],
    facts: [
      "Pro tables puts every listed covered company of one industry, policy or index side by side, with the fundamentals, returns, technical readings, projections and shareholding you choose as columns. Sort by any column.",
      "Chart tests (the ⏷ chips, such as a price above its 200-day average) keep only the companies that pass. Tick companies to open them as a new basket, or download the table to Excel.",
      "+ Add puts other industries, single stocks, your baskets or your watchlist in the same table, up to 150 companies, with a column for each company's industry.",
      "Open it from Pro tables in the top row (the menu on a phone), or from any industry page.",
    ],
  },
  {
    id: "industrytools",
    title: "Heatmaps and industry pools",
    href: "/docs",
    keywords: ["heatmap", "pool"],
    asks: ["What is on an industry page?"],
    facts: [
      "Each industry page has a stock heatmap, industry pools (which layers hold the revenue, profit and market value) and Pro tables: every listed covered company with the fundamentals, returns, technical readings, projections and shareholding you choose, sortable.",
      "Industry pools also has its own page in the top row (the menu on a phone): pick an industry, policy or index and its pools open.",
    ],
  },
  {
    id: "ideas",
    title: "Rule-based basket ideas and one-off years",
    href: "/baskets",
    keywords: ["idea", "screen", "rule", "one-off", "one off", "outlier", "excluded", "left out"],
    asks: ["How are basket ideas picked?", "Why is a company marked one-off?"],
    facts: [
      "Basket ideas are screens with a stated rule (shown in each idea's note), re-ranked daily from the latest figures.",
      "A company whose latest year is dominated by a one-off is marked one-off: left out of the rule-based baskets and screens, but you can still keep it in yours.",
    ],
  },
  {
    id: "watchlist",
    title: "Your watchlist",
    href: "/watchlist",
    keywords: ["watchlist", "watch list", "save", "follow", "heart"],
    asks: ["How do I save a company to my watchlist?"],
    facts: [
      "Save any company to your watchlist with the heart button (you need to be logged in). The watchlist page shows your companies' figures and the news on them.",
      "You can add stocks to a basket straight from your watchlist.",
      "NextResearch Intel Beta can read it when you ask: the FII and DII moves in your watchlist, which of its stocks has the lowest P/E, the latest news on it, or how each stock has done since you saved it.",
    ],
  },
  {
    id: "ipos",
    title: "IPO decks",
    href: "/ipos",
    keywords: ["ipo", "prospectus", "drhp", "listing", "deck", "subscribe", "apply"],
    asks: ["What do the IPO status labels mean?", "What is in an IPO deck?"],
    facts: [
      "Each big upcoming IPO has a 10-slide deck from its offer document: the issue, business, industry, financials, KPIs, use of proceeds and shareholding, peer valuation, strengths and risks, and the outlook with sources.",
      "Status labels: Filed (draft prospectus with SEBI), SEBI approved (cleared; 'on hold' or 'paused' means no dates yet), Upcoming (dates set), Open (you can apply), Closed (bidding ended, lists on the date shown), Listed (recently started trading).",
    ],
  },
  {
    id: "pricing",
    title: "Plans and pricing",
    href: "/pricing",
    // Whole phrases only: "pricing power" and "retail subscription" are questions about companies and IPOs.
    keywords: ["pricing page", "pricing plan", "subscription plan", "subscribe to nextresearch", "nextresearch subscription", "nextresearch pricing", "nextresearch pro", "nextresearch cost", "nextresearch free", "paid plan", "free plan", "pro plan"],
    asks: ["What does NextResearch Pro cost?"],
    // Read at each answer: the status changes with the date.
    get facts() {
      return [
      proPriceLine(),
      `The Free plan has every map, company page and report, a watchlist, up to ${FREE_LIMITS.baskets} baskets and ${FREE_LIMITS.questions} typed questions a day. Pro has up to ${PRO_LIMITS.baskets} baskets, ${PRO_LIMITS.questions} typed questions a day, Excel downloads, and the strategy tester with email alerts.`,
      `Firms pay ${rupees(PRICES.firm.launch)} a seat a month at the launch price. No payments are taken on the site yet, and nobody is moved to a paid plan automatically.`,
      ];
    },
  },
  {
    id: "data",
    title: "Where the figures come from",
    href: "/about#numbers",
    keywords: ["data", "source", "figures", "updated", "update", "as of", "accurate", "where from", "financials"],
    asks: ["Where do your figures come from?", "How often is the data updated?"],
    facts: [
      "Company figures (market cap, P/E, ROCE, revenue and profit) come from public filings and are refreshed after each trading day; share prices and returns are refreshed after the market closes. Every page shows the date its figures are as of.",
      "NextResearch Intel Beta takes every figure from here and from NextResearch's own research, and explains how things work from general public knowledge. Its answers are written by AI and are still being tested, and they are research, not investment advice.",
      "A typed question, and your saved stocks or baskets when you ask about them, go to Anthropic, whose AI writes the answer. NextResearch counts typed questions but does not store their text.",
    ],
  },
];

const byId = new Map(GUIDE.map((t) => [t.id, t]));
export const guideTopic = (id: string) => byId.get(id) ?? null;

/**
 * Guide topics a question is about, best first: a keyword counts once, longer keywords (more
 * specific) count more. The general overview ("how", "work") answers only when no specific topic
 * does: "how are bear and bull worked out" is about projections. "how do you do projections in
 * baskets" -> projections, baskets.
 */
export function matchGuide(question: string, limit = 2): GuideTopic[] {
  const q = ` ${question.toLowerCase().replace(/[^a-z0-9& -]+/g, " ").replace(/\s+/g, " ")} `;
  const scored = GUIDE.map((t) => ({
    t,
    score: t.keywords.reduce((n, k) => (q.includes(` ${k}`) ? n + (k.length >= 6 ? 2 : 1) : n), 0),
  })).filter((x) => x.score > 0);
  const specific = scored.filter((x) => x.t.id !== "overview");
  const pick = specific.length ? specific : scored.filter((x) => x.score >= 2);
  return pick
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.t);
}
