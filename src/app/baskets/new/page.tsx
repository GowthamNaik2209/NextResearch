import { redirect } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BasketDetail } from "@/components/baskets/BasketDetail";
import { getCurrentUser } from "@/lib/auth";
import { getIdea } from "@/lib/baskets/ideas-data";
import { MAX_BASKET_STOCKS, basketStock, dominantIndustry, getIndustryBasket, type BasketStock } from "@/lib/baskets/industry";
import { getVisibleBasket } from "@/lib/baskets/store";
import { parseWeights } from "@/lib/baskets/strategy";
import { compareProps, pickerProps, pickerUniverse } from "@/lib/baskets/page-props";
import { decodeStrategy, encodeStrategy } from "@/lib/signals/strategy";
import { ensureFinancials } from "@/lib/financials/load";
import { mixHref, parseMix, whereOf } from "@/lib/mix/mix";
import { ensureRiskStats, riskStatsLoading } from "@/lib/baskets/projection-risk-data";
import { ProjectionStatsPending } from "@/components/baskets/ProjectionStatsPending";
import { categoryWord, getSector, primarySector } from "@/lib/sector-content";

export const metadata = { title: "Create a basket", robots: { index: false, follow: false } };

type Search = { with?: string; idea?: string; from?: string; src?: string; rules?: string; wt?: string; cw?: string };

// Create basket: the basket page itself, unsaved. Pick an industry or the watchlist on top, add
// stocks, take some off; the returns and chart follow; "Create basket" saves it. Nothing is saved
// before that, so every "start from" path opens here prefilled rather than saving a basket first:
//   ?from=industry:<slug>  an industry or policy basket's "Copy to my baskets"
//   ?from=idea:<id>        a rule-based basket's "Copy to my baskets" (also the older ?idea=<id>)
//   ?from=basket:<id>      a shared basket's "Copy to my baskets"
//   ?from=pick:<T1,T2,..>  the stocks ticked in a Pro table (&src=<slug>: the industry or index it was open on,
//                          or mix:<picks>, several put together), or a mix from the Strategy tester (&src=test:<picks>,
//                          with &rules=, the rules tested on it: creating it goes back there with them)
//   ?from=watchlist        the watchlist's "Save as a basket" (also the older ?with=watchlist)
//   ?with=<slug>           opens empty on that industry
// A link with custom weights (wt=custom&cw=...) starts from those stocks, so a reload or a shared
// link keeps them. A start with more stocks than a basket holds takes the first ones and says so.
export default async function NewBasketPage({ searchParams }: { searchParams: Promise<{ [K in keyof Search]: string | string[] }> }) {
  await ensureFinancials();
  await ensureRiskStats();
  // Read now: the load can finish during the awaits below, after the stocks were built on stand-ins.
  const statsLoading = riskStatsLoading();
  // A parameter given twice counts once.
  const sp = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as Search;
  const user = await getCurrentUser();
  if (!user) {
    // Back to the same draft after signing in, with every parameter it had.
    const back = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string" && !!e[1])).toString();
    redirect(`/login?next=${encodeURIComponent(`/baskets/new${back ? `?${back}` : ""}`)}`);
  }
  const from = sp.from ?? (sp.idea ? `idea:${sp.idea}` : sp.with === "watchlist" ? "watchlist" : "");
  const cut = from.indexOf(":");
  const kind = cut < 0 ? from : from.slice(0, cut);
  const ref = cut < 0 ? "" : from.slice(cut + 1);

  const picker = await pickerProps(user.id).catch((e: unknown) => {
    console.error("[baskets/new] loading the watchlist failed", e);
    return null;
  });
  const universe = picker?.universe ?? pickerUniverse();
  const watchlist = picker?.watchlist ?? [];
  const listed = (tickers: string[]) => tickers.map((t) => basketStock(t)).filter((s): s is BasketStock => s !== null);

  const idea = kind === "idea" && ref ? ((await getIdea(ref).catch(() => null))?.idea ?? null) : null;
  const ind = kind === "industry" ? getIndustryBasket(ref) : null;
  const src = kind === "basket" && ref ? await getVisibleBasket(ref, user.id).catch(() => null) : null;
  const linked = sp.wt === "custom" ? Object.keys(parseWeights(sp.cw ?? null) ?? {}) : [];

  let all: BasketStock[] = [];
  let name = "";
  let description: string | null = null;
  let back = { href: "/baskets", label: "Baskets" };
  let industry: string | null = getIndustryBasket(sp.with ?? "")?.slug ?? null;
  let unlistedLeft = 0;
  let testRules: string | undefined;
  if (idea) {
    all = listed(idea.stocks.map((s) => s.ticker));
    name = idea.title;
    description = `Starting from the ${idea.title} rule-based basket. Add stocks from any industry or policy, take off the ones you don’t want, then create it as your basket.`;
    back = { href: `/baskets/ideas/${idea.id}`, label: idea.title };
    industry = dominantIndustry(all.map((s) => s.ticker));
  } else if (ind) {
    const word = categoryWord(ind.category);
    all = ind.stocks;
    name = `My ${ind.name} basket`;
    description = `Starting from the ${ind.name} ${word} basket. Take off the stocks you don’t want, add others, then create it as your basket.`;
    back = { href: `/baskets/industry/${ind.slug}`, label: `${ind.name} ${word} basket` };
    industry = ind.slug;
  } else if (src) {
    all = listed(src.items.map((i) => i.ticker));
    unlistedLeft = src.items.length - all.length;
    name = (src.isOwner ? `${src.name} (copy)` : src.name).slice(0, 60);
    description = `Starting from “${src.name}”. Change it as you like, then create it as your basket.`;
    back = { href: `/baskets/${src.id}`, label: src.name };
    industry = src.sourceSector ?? dominantIndustry(all.map((s) => s.ticker));
  } else if (kind === "watchlist") {
    all = listed(watchlist);
    name = "My watchlist basket";
    description = "Starting from your watchlist. Take off the stocks you don’t want, add others, then create it as your basket.";
    back = { href: "/watchlist", label: "Watchlist" };
    industry = dominantIndustry(all.map((s) => s.ticker));
  } else if (kind === "pick") {
    // Ticked in a Pro table. Unknown tickers drop out in listed(); the name and the way back come from the table's page.
    const tickers = [...new Set(ref.split(",").map((t) => t.trim().toUpperCase()).filter((t) => /^[A-Z0-9&.\-]{1,20}$/.test(t)))];
    const mix = sp.src?.match(/^(mix|test):(.+)$/);
    const table = sp.src && !mix ? getSector(sp.src) : null;
    all = listed(tickers);
    name = table ? `My ${table.name} picks`.slice(0, 60) : "My picks";
    const where = table ? ` in the ${table.name} Pro table` : mix ? (mix[1] === "mix" ? " in a Pro table" : " in the strategy tester") : "";
    description = `Starting from the ${all.length === 1 ? "company" : `${all.length} companies`} you picked${where}. Add or take off stocks, then create it as your basket.${mix?.[1] === "test" && decodeStrategy(sp.rules) ? " You then go back to the tester with your rules, to save them or turn on emails." : ""}`;
    if (table) back = { href: `/sector/${table.slug}?view=pro&sector=${table.slug}`, label: `${table.name} Pro table` };
    else if (mix?.[1] === "mix") back = { href: mixHref(parseMix(mix[2])), label: "Pro table" };
    else if (mix) {
      const w = whereOf(parseMix(mix[2]));
      const rules = decodeStrategy(sp.rules);
      testRules = rules ? encodeStrategy(rules) : undefined;
      if (w) back = { href: `/signals?${new URLSearchParams({ [w.scope === "stock" ? "t" : "b"]: w.target, ...(testRules ? { s: testRules } : {}) })}`, label: "Strategy tester" };
    }
    industry = getIndustryBasket(sp.src ?? "")?.slug ?? dominantIndustry(all.map((s) => s.ticker));
  } else if (linked.length) {
    all = listed(linked);
  }
  const stocks = all.slice(0, MAX_BASKET_STOCKS);
  const notice = [
    all.length > stocks.length ? `Added ${stocks.length} of ${all.length}: a basket holds up to ${MAX_BASKET_STOCKS} stocks.` : null,
    unlistedLeft > 0 ? `${unlistedLeft} stock${unlistedLeft === 1 ? "" : "s"} no longer among covered companies ${unlistedLeft === 1 ? "was" : "were"} left out.` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl lg:max-w-page flex-1 flex-col gap-4 px-5 pt-6 pb-14 sm:py-14">
        {statsLoading && <ProjectionStatsPending />}
        <Link href={back.href} className="-my-1 inline-flex min-h-8 items-center self-start text-sm text-ink-soft underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
          &larr; {back.label}
        </Link>
        <BasketDetail
          mode="draft"
          id="new"
          name={name}
          description={description}
          stocks={stocks}
          addPrices={{}}
          weighting={src?.weighting ?? "equal"}
          customWeights={src?.weights ?? null}
          isOwner
          isPublic={false}
          signedIn
          universe={universe}
          watchlist={watchlist}
          // A saved basket backtests every stock from the period's first day (it doesn't keep "from
          // listing"), so a copy of Recent listings opens on the usual 1Y rather than its 2Y range.
          initialRange={idea && !idea.joinAtListing ? idea.range : undefined}
          sourceSector={ind?.slug ?? src?.sourceSector ?? null}
          // From the watchlist each stock keeps its home industry, the one its watchlist card names
          // (primarySector), rather than reading as a role in whichever industry most of them share.
          pickedFrom={
            src
              ? Object.fromEntries(src.items.flatMap((i) => (i.pickedFrom ? [[i.ticker, i.pickedFrom]] : [])))
              : kind === "watchlist"
                ? Object.fromEntries(stocks.flatMap((s) => [[s.ticker, primarySector(s.ticker)] as const].filter((e): e is [string, string] => e[1] != null)))
                : undefined
          }
          notice={notice || null}
          testRules={testRules}
          {...compareProps(industry)}
        />
      </main>
      <SiteFooter />
    </>
  );
}
