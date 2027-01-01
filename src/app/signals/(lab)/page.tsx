import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ensureFinancials } from "@/lib/financials/load";
import { isMixTarget, mixOf, picksOf, whereOf } from "@/lib/mix/mix";
import { decodeStrategy, DEFAULT_STRATEGY } from "@/lib/signals/strategy";
import { listSaved, type SavedSignal } from "@/lib/signals/saved";
import { listTargets, resolveTarget, type Scope } from "@/lib/signals/targets";
import { SignupLink } from "@/components/SignupLink";
import { ProTag } from "@/components/ProTag";
import { KeptStrategies } from "@/components/signals/KeptStrategies";
import { SignalLab } from "@/components/signals/SignalLab";
import { SignalsGate } from "@/components/signals/SignalsGate";
import { safeNext } from "@/lib/safe-next";
import { accessOf } from "@/lib/plan";
import { SITE_URL } from "@/lib/site";

// Signal backtests (docs/SIGNALS.md): entry and exit rules from technical indicators, backtested on a
// covered stock or a basket. Signed-in only (signed out, the bare page says what it is; a link to a stock,
// basket or rules goes to the log-in page and back), and tablets and computers only (SignalsGate). `?t=` picks
// a stock, `?b=` a basket (an industry "industry:<slug>" or the user's own basket id), `?s=` carries
// the rules (strategy.ts). With neither, it opens the user's most recently saved signal where they
// left it; a stock or basket with saved rules opens with them unless the link carries rules.
// `?from=` (a same-site path, the stock pop-up's or basket page's) means it was opened for that one
// stock or basket: no Stock/Basket switch or picker, and Back returns there. A basket runs at its
// saved weighting (lib/signals/targets.ts), never rebalanced, unless the rules carry other choices.
// Kept out of search: it is a signed-in tool, and the indicators guide (/signals/indicators) is the page for searchers.
export const metadata = { title: "Strategy tester", robots: { index: false, follow: false } };

const DEFAULT_TICKER = "BEL";

export default async function SignalsPage({ searchParams }: { searchParams: Promise<Record<"t" | "b" | "s" | "from", string | string[] | undefined>> }) {
  // A parameter given twice counts once.
  const sp = await searchParams;
  const [t, b, s, from] = [sp.t, sp.b, sp.s, sp.from].map((v) => (Array.isArray(v) ? v[0] : v));
  const user = await getCurrentUser();
  if (!user) {
    if (!t && !b && !s && !from) return <SignedOut />;
    const q = new URLSearchParams(Object.entries({ t, b, from }).filter((e): e is [string, string] => !!e[1]));
    redirect(`/login?next=${encodeURIComponent(`/signals${q.size ? `?${q}` : ""}`)}`);
  }
  const back = from ? safeNext(from, "") : "";
  if (!(await accessOf(user.id)).pro) return <NeedsPro saved={(await listSaved(user.id).catch((): SavedSignal[] => [])).map(({ id, name }) => ({ id, name }))} />;
  await ensureFinancials();
  // Saved signals are a nice-to-have on this page: if they can't load, it still works without them.
  const [choices, saved] = await Promise.all([listTargets(user.id), listSaved(user.id).catch((e): SavedSignal[] => (console.error("signals: saved read failed", e), []))]);

  // A mix's link ("b=mix:...") with one pick left opens as that pick where the menus have it. One that
  // can't run (over 75 stocks together, or a basket that is gone) still opens, so the picks can be taken
  // off: the run says what is wrong.
  const mix = !t && b && isMixTarget(b) ? whereOf(picksOf({ scope: "basket", target: b })) : null;
  const asked: { scope: Scope; target: string } | null = t ? { scope: "stock", target: t } : b ? (mix ?? { scope: "basket", target: b }) : null;
  const plain = asked && !isMixTarget(asked.target) ? await resolveTarget(asked.scope, asked.target, user.id).catch(() => null) : null;
  const target = plain ?? (mix ? { scope: "basket" as const, target: isMixTarget(mix.target) ? mix.target : mixOf(picksOf(mix)).target } : null);
  const resume = !target && !asked ? (saved[0] ?? null) : null;
  const where = target ? { scope: target.scope, target: target.target } : resume ? { scope: resume.scope, target: resume.target } : { scope: "stock" as const, target: choices.stocks.find((x) => x.ticker === DEFAULT_TICKER)?.ticker ?? choices.stocks[0].ticker };
  const mine = saved.find((x) => x.scope === where.scope && x.target === where.target);
  // Hindsight rules were found on one stock's past: a link whose stock isn't here opens another without
  // that label. The opened stock's own saved rules keep theirs.
  const linked = decodeStrategy(s);
  const strategy = (linked && asked && !target ? { ...linked, found: undefined } : linked) ?? mine?.strategy ?? DEFAULT_STRATEGY;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-1 flex-col gap-3 px-4 pt-5 pb-14 sm:px-5">
        <nav aria-label="Back" className="-my-1 flex flex-wrap items-center gap-x-5 text-sm text-ink-soft">
          <Link href={back && target ? back : "/baskets"} className="inline-flex min-h-8 items-center underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
            &larr; {back && target ? "Back" : "Baskets"}
          </Link>
          <Link href="/signals/indicators" className="inline-flex min-h-8 items-center underline underline-offset-4 hover:text-ink pointer-coarse:min-h-10">
            Indicators guide
          </Link>
        </nav>
        <header className="flex flex-col gap-1">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="flex items-center gap-3">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Strategy tester</h1>
              <ProTag what="Strategy tester" />
            </div>
            {/* The tester puts its Download PDF button here once it is running (SignalLab). */}
            <div id="signal-tools" className="flex min-h-8 items-center gap-2 sm:pt-1.5" />
          </div>
          <p className="max-w-3xl text-base text-ink-soft">Test entry and exit rules on a stock, a basket, or several put together.</p>
        </header>
        <SignalsGate>
          <SignalLab key={`${where.scope}:${where.target}:${back}`} choices={choices} initial={where} initialStrategy={strategy} initialSaved={saved} notFound={asked && !target ? asked.target : null} locked={!!back && !!target && !isMixTarget(where.target)} siteUrl={SITE_URL} />
        </SignalsGate>
      </main>
      <SiteFooter />
    </>
  );
}

/** The page for a signed-out visitor who came from the top row: what the tester does, and the way in. */
function SignedOut() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-8 px-5 pt-8 pb-14 sm:pt-11 sm:pb-[72px]">
        <header className="flex max-w-[760px] flex-col gap-2.5">
          <p className="flex items-center gap-2 font-semibold text-accent">
            Strategy tester <ProTag what="Strategy tester" />
          </p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance text-ink sm:text-5xl">Select a stock or basket and test your strategy</h1>
          <p className="text-pretty text-[17px] leading-normal text-ink-soft sm:text-[19px]">See how entry and exit rules would have done on past prices, against simply holding.</p>
        </header>
        <div className="flex max-w-[680px] flex-col gap-3 border-t border-ink pt-6 text-[17px] leading-relaxed text-ink">
          <p>Choose a covered stock, an industry or your own basket, or add them together in one test. Start from a ready-made idea or set your own rules, such as getting in when the price crosses above its 200-day average.</p>
          <p>You see every trade, the largest fall and how the rules compared with holding. Save them, and turn on email alerts to hear when they are met.</p>
          <p className="text-[15px] text-ink-soft">
            Past results don&rsquo;t say what comes next. This is for research, not investment advice.<span className="sm:hidden"> The tester works on a tablet or computer for now.</span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <SignupLink from="tester" href="/signup?next=%2Fsignals" className="btn btn-solid">
              Sign up free
            </SignupLink>
            <Link href="/login?next=%2Fsignals" className="btn">
              Log in
            </Link>
            <Link href="/signals/indicators" className="tap-y font-semibold text-ink underline underline-offset-4 hover:text-accent">
              Read the indicators guide
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

/** The page for someone on the Free plan, once the plan limits are on. */
function NeedsPro({ saved }: { saved: { id: string; name: string }[] }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-3 px-4 pt-8 pb-14 sm:px-5">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Strategy tester</h1>
        <p className="max-w-3xl text-base text-ink-soft">The strategy tester, saved strategies and their email alerts are part of NextResearch Pro.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href="/pricing" className="btn btn-solid">
            See Pro
          </Link>
          <Link href="/baskets" className="btn">
            Go to Baskets
          </Link>
        </div>
        <KeptStrategies initial={saved} />
      </main>
      <SiteFooter />
    </>
  );
}
