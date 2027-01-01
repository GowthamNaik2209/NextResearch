import { listSectors } from "@/lib/sector-content";
import { listCompanyPages, primaryAppearance, sectorCompanyCounts } from "@/lib/sector-content/companies";
import { buildDeck } from "@/lib/sector-content/reports";
import { dataAsOf } from "@/lib/sector-content/insights";
import { ensureFinancials } from "@/lib/financials/load";
import { companyWhere, listJoin, sentence } from "@/lib/faq";
import { ideaCatalog } from "@/lib/baskets/ideas";
import { limitsOn, proPriceLine } from "@/lib/plans";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import { listEditions } from "@/lib/daily/read";
import { dailyEnabled } from "@/lib/daily/enabled";
import { listPosts } from "@/lib/blog/posts";

/** The newest Daily editions listed here; the archive page lists every one. */
const DAILY_LISTED = 14;

// /llms.txt (llmstxt.org): a plain-text map of the site for AI assistants and answer engines - what
// NextResearch is, every industry, policy and company page with one line each, and how fresh the
// figures are. Built from the same content as the sitemap, so it never drifts from the pages.
export const revalidate = 900;

const GROUPS = [
  { category: "index", heading: "Market indices" },
  { category: "sector", heading: "Industries (supply-chain maps)" },
  { category: "policy", heading: "Government policies (supply-chain maps)" },
] as const;

export async function GET() {
  await ensureFinancials();
  const sectors = listSectors().filter((s) => !s.muted);
  const companies = listCompanyPages().sort((a, b) => a.name.localeCompare(b.name));
  const indices = sectors.filter((s) => s.category === "index");
  const themes = sectors.length - indices.length;
  // DAILY_ENABLED=0 takes the Daily off the site: no Daily section, and its editions are not read.
  const daily = dailyEnabled();
  const editions = daily
    ? await listEditions(new Date()).catch((e) => {
        console.error("[llms.txt] Daily editions could not be read", e);
        return [] as { editionDate: string; headline: string }[];
      })
    : [];
  const out: string[] = [
    `# ${SITE_NAME}`,
    "",
    // The description opens with the tagline's own words; joined, they would say it twice.
    `> ${SITE_TAGLINE}: ${SITE_DESCRIPTION.replace(/^Thematic research on India in one place: /, "")}`,
    "",
    `Coverage: ${themes} industries and policies${indices.length ? `, plus the ${listJoin(indices.map((s) => s.name))}` : ""}; ${companies.length} NSE-listed companies, each placed in the supply-chain layer(s) it serves. Company figures (market cap, price, P/E, ROCE, ROE, five years of revenue and profit) are one snapshot as of ${dataAsOf()}, refreshed after each trading day. For information only, not investment advice.`,
    "",
    "Industry pages have a Stock heatmap, Industry pools and Pro tables, a sortable table of its listed covered companies with chosen fundamentals, returns, technical readings, projections and shareholding.",
  ];
  for (const g of GROUPS) {
    const list = sectors.filter((s) => (s.category ?? "sector") === g.category);
    if (!list.length) continue;
    out.push("", `## ${g.heading}`, "");
    for (const s of list) out.push(`- [${s.name}](${SITE_URL}/sector/${s.slug}): ${s.tagline}. ${sectorCompanyCounts(s).listed} listed companies across ${s.zones.length} ${g.category === "index" ? "industries" : "layers"}.`);
  }
  const reports = sectors.filter((s) => buildDeck(s.slug));
  if (reports.length) {
    out.push("", "## Research reports", "");
    for (const s of reports) out.push(`- [${s.name}: research report](${SITE_URL}/docs/${s.slug}): a 10-slide report with its primary sources.`);
  }
  out.push(
    "",
    "## About and trust",
    "",
    `- [About NextResearch](${SITE_URL}/about): what the site is, how each kind of figure is made and how often it updates, the public sources behind the figures, why it is research and not investment advice (NextResearch is not registered with SEBI as a research analyst or investment adviser), and how to report a wrong figure.`,
    `- [Pricing](${SITE_URL}/pricing): the Free, Pro and Firms plans and what each includes. ${proPriceLine()}`,
    `- [Privacy policy](${SITE_URL}/privacy): what the site collects, which services handle it, how long it is kept, and how to see, correct or delete it.`,
    `- [Terms of use](${SITE_URL}/terms): research and not investment advice, what readers may do with the content, accounts, comments and liability.`,
  );
  out.push("", "## Stock baskets", "");
  out.push(`- [Build a basket](${SITE_URL}/baskets): mix stocks from any covered industry or policy, with past performance against the Nifty 50 and Bear, Base and Bull projections.`);
  for (const s of sectors)
    out.push(
      s.category === "index"
        ? `- [${s.name} basket](${SITE_URL}/baskets/industry/${s.slug}): today's ${s.name} stocks as one basket, held over the period and compared with the index itself.`
        : s.basketCoreOnly
          ? `- [${s.name} basket](${SITE_URL}/baskets/industry/${s.slug}): the core listed ${s.name} companies as one basket (side links on the map left out), with past performance against the Nifty 50.`
          : `- [${s.name} basket](${SITE_URL}/baskets/industry/${s.slug}): all ${sectorCompanyCounts(s).listed} listed ${s.name} stocks as one basket, with past performance against the Nifty 50.`,
    );
  out.push("", "## Rule-based baskets (re-ranked daily)", "");
  for (const i of ideaCatalog()) out.push(`- [${i.title}](${SITE_URL}/baskets/ideas/${i.id}): ${sentence(i.blurb)}`);
  out.push(
    "",
    "## Methods and guides",
    "",
    `- [How basket projections are worked out](${SITE_URL}/baskets/projections): Bear, Base and Bull 1- and 2-year ranges from a market-implied return (RBI repo rate plus beta times India's equity risk premium) and each stock's volatility, with out-of-sample checks.`,
    `- [Trend and P/E in context](${SITE_URL}/baskets/signals): a stock's past-year return ranked among covered stocks, and today's P/E against its own history and its industry's median.`,
    `- [Technical indicators guide](${SITE_URL}/signals/indicators): what each indicator in the strategy tester (moving averages, RSI, MACD and others) measures, how it is worked out and where it misleads.`,
    `- NextResearch Intel Beta (the search box on every page; in testing): answers questions about covered companies, industries, policies, fund flows and IPOs, with every figure from the site and the table behind the answer, and explains market terms and how events reach Indian industries. Signed-in readers can also ask about their own watchlist and baskets. Each page also has ready-made questions that need no account.`,
  );
  if (daily) out.push(
    "",
    "## NextResearch Daily",
    "",
    `- [NextResearch Daily](${SITE_URL}/daily): one edition per day on the previous day in Indian markets, published at midnight IST: the Nifty and Sensex close, NSE filings from covered companies sized against their own revenue, profit or market value, results, 52-week highs and volume spikes, every industry's 1-day move, FII and DII flows and the week ahead. Days with no trading carry the news, filings and an industry spotlight; the edition out on the morning trading resumes (Monday, or after a holiday) links to other publishers' outlook pieces on what to expect instead.`,
    `- [All editions](${SITE_URL}/daily/editions): every published edition, newest first; each has a permanent page that does not change once published.`,
  );
  for (const e of editions.slice(0, DAILY_LISTED)) out.push(`- [Edition of ${e.editionDate}](${SITE_URL}/daily/${e.editionDate}): ${sentence(e.headline)}`);
  out.push(
    "",
    "## Blog",
    "",
    `- [Blog](${SITE_URL}/blog): plain-words research on how India's industries work, what moves them and who gets paid at each step, starting with the India Build-Out Atlas.`,
  );
  for (const p of listPosts()) out.push(`- [${p.kicker ? `${p.title} (${p.kicker})` : p.title}](${SITE_URL}/blog/${p.slug}): ${sentence(p.summary)}`);
  out.push("", "## Companies", "");
  for (const c of companies) {
    const p = primaryAppearance(c);
    const where = companyWhere(c, p, (a) => indices.some((s) => s.slug === a.sectorSlug));
    out.push(`- [${c.name} (NSE: ${c.ticker})](${SITE_URL}/company/${c.slug}): ${where}. ${where.startsWith("In ") ? `In ${p.sectorName}: ` : ""}${sentence(p.role)}`);
  }
  out.push(
    "",
    "## Optional",
    "",
    `- [Analysis: every industry, policy and IPO deep dive, report and basket chart](${SITE_URL}/docs)`,
    `- [All companies A-Z](${SITE_URL}/companies)`,
    `- [Industry pools](${SITE_URL}/industry-pools): pick an industry, policy or index and see how its revenue, profit, margin and market value split across its supply-chain layers and the companies in them.`,
    `- [Pro tables](${SITE_URL}/pro-tables): pick an industry, policy, index, stock or basket, add others to the same table (up to 150 companies), and compare the listed covered companies on chosen fundamentals, returns, technical readings, projections and shareholding.`,
    `- [Companies in several supply chains](${SITE_URL}/connections)`,
    `- [Stock baskets, with past performance against the Nifty 50](${SITE_URL}/baskets)`,
    `- [Upcoming IPO prospectus summaries](${SITE_URL}/ipos)`,
    `- [Industry and company news](${SITE_URL}/updates)`,
    `- [Corporate filings](${SITE_URL}/updates?view=filings): the latest material NSE announcements from covered companies (results, order wins, acquisitions and stake changes, dividends and buybacks, credit ratings, management changes), by industry.`,
    `- [FII and DII flows](${SITE_URL}/updates?view=flows): daily foreign and domestic institutional cash flows, FII index-futures positioning, sector flows, quarterly stake changes and bulk and block deals.`,
    `- [Strategy tester](${SITE_URL}/signals) (${limitsOn() ? "NextResearch Pro" : "free account"}, tablet or computer): test entry and exit rules from technical indicators on any covered stock, an industry or a saved basket, or on several of these together (up to 75 stocks). Rules on a stock, an industry or a saved basket can be saved, with an email when they are met.`,
    "",
  );
  return new Response(out.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
