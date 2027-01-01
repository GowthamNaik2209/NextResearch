import type { ReactNode } from "react";
import Link from "next/link";
import { JsonLd, breadcrumbLd, webPageLd } from "@/components/JsonLd";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { HIDE_WHEN_HINTED_IN } from "@/lib/auth-hint";
import { faqJsonLd } from "@/lib/faq";
import { FREE_LIMITS, PRICES, PRO_LIMITS, limitsOn, planFaq, proFreeNow, proStatus, rupees } from "@/lib/plans";
import { CONTACT_EMAIL, shareMeta } from "@/lib/site";
import { ProAction } from "./ProAction";

// The plans side by side. Every price, date and limit comes from src/lib/plans.ts. No payments yet: Pro's
// button makes a free account, and Firms' button opens an email.

// The free period's wording depends on the date.
export const revalidate = 900;

const PATH = "/pricing";
const TITLE = "Pricing";
const DESCRIPTION = "NextResearch plans: Free, Pro for individual investors and seats for firms. See what each includes, what it costs and how long Pro is free.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  ...shareMeta({ title: "NextResearch pricing", line: "Free, Pro and seats for firms.", path: PATH }),
};

const LINK = "font-medium text-ink underline decoration-1 underline-offset-4 hover:text-accent";

/** The launch price, with the regular price struck through before it. */
function Price({ price, per }: { price: { launch: number; regular: number }; per: string }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <s className="num text-lg text-ink-soft">
        <span className="sr-only">Regular price </span>
        {rupees(price.regular)}
      </s>
      <span className="num text-[2rem] font-semibold leading-none text-ink">
        <span className="sr-only">Launch price </span>
        {rupees(price.launch)}
      </span>
      <span className="text-ink-soft">{per}</span>
    </span>
  );
}

function Plan({ name, who, price, note, features, main, children }: { name: string; who: string; price: ReactNode; note: string; features: string[]; main?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={`plan-${name}`} className={"flex flex-col gap-4 border bg-bg p-5 sm:p-6 " + (main ? "border-ink border-t-4" : "border-line lg:mt-[3px]")}>
      <div>
        <h2 id={`plan-${name}`} className="font-display text-2xl font-semibold tracking-tight text-ink">
          {name}
        </h2>
        <p className="text-ink-soft">{who}</p>
      </div>
      <div className="flex flex-col gap-1.5 lg:min-h-[5.5rem]">
        {price}
        <p className="text-sm text-ink-soft">{note}</p>
      </div>
      {children}
      <ul className="flex flex-col border-t border-line">
        {features.map((f) => (
          <li key={f} className="border-b border-line py-2.5 leading-snug text-ink last:border-b-0">
            {f}
          </li>
        ))}
      </ul>
    </section>
  );
}

const big = (text: string) => <span className="text-[2rem] font-semibold leading-none text-ink">{text}</span>;

export default function PricingPage() {
  const free = proFreeNow();
  const on = limitsOn();
  const status = proStatus();
  const faq = planFaq();
  const off = Math.round((1 - PRICES.firm.launch / PRICES.firm.regular) * 100);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-page flex-1 px-5 pb-16 pt-8 sm:pt-12">
        <header className="flex max-w-3xl flex-col gap-3">
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">{TITLE}</h1>
          <p className="text-lg leading-relaxed text-ink-soft">
            {on ? (
              "Explore every industry for free. Pro adds more baskets, more questions, downloads and the strategy tester."
            ) : (
              <>
                <span className="mk text-ink">Pro is {status}, for everyone.</span> No card needed, and nobody is charged automatically.
              </>
            )}
          </p>
        </header>

        <div className="mt-8 grid items-start gap-5 lg:grid-cols-3">
          <Plan
            name="Free"
            who="For exploring how industries work"
            price={big(rupees(0))}
            note="Always free."
            features={[
              "Every industry and policy map, company page and report",
              "NextResearch Daily, the blog and IPO deep dives",
              "Watchlist, followed industries and the morning brief",
              `Up to ${FREE_LIMITS.baskets} baskets of your own`,
              `${FREE_LIMITS.questions} typed questions a day to NextResearch Intel Beta`,
            ]}
          >
            <Link href="/docs" className="btn w-full">
              Start exploring
            </Link>
          </Plan>

          <Plan
            main
            name="Pro"
            who="For investors who do their own research"
            price={
              on ? (
                <Price price={PRICES.pro} per="a month" />
              ) : (
              <>
                {big(free ? `F${status.slice(1)}` : "Free for now")}
                <span className="mt-1 text-sm font-semibold text-ink">Then, at the launch price:</span>
                <Price price={PRICES.pro} per="a month" />
              </>
              )
            }
            note={on ? "Launch price." : "You choose whether to continue."}
            features={[
              "Everything in Free",
              `Up to ${PRO_LIMITS.baskets} baskets of your own`,
              `${PRO_LIMITS.questions} typed questions a day to NextResearch Intel Beta`,
              "Excel downloads of baskets and Pro tables",
              "Strategy tester with saved rules and email alerts (tablet or computer)",
            ]}
          >
            {on ? (
              <ProAction>
                <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("NextResearch Pro")}`} className="btn btn-solid w-full">
                  Write to us for Pro
                </a>
              </ProAction>
            ) : (
              <>
                <Link href="/signup" className={"btn btn-solid w-full " + HIDE_WHEN_HINTED_IN}>
                  Create a free account
                </Link>
                <p className="hidden min-h-10 items-center justify-center border border-line bg-panel px-3 text-center text-sm font-semibold text-ink [[data-auth=in]_&]:flex">
                  You have Pro, {status}
                </p>
              </>
            )}
          </Plan>

          <Plan
            name="Firms"
            who="For wealth, PMS and research teams"
            price={<Price price={PRICES.firm} per="a seat, a month" />}
            note={`Launch price, ${off}% off. Billing starts only once we have agreed terms.`}
            features={["Everything in Pro, for each person", "A set-up session on a theme your team picks", "One contact for questions and requests"]}
          >
            <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("NextResearch for our firm")}`} className="btn w-full">
              Write to us
            </a>
          </Plan>
        </div>

        <section aria-labelledby="questions-h" className="mt-12 grid gap-x-14 gap-y-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <h2 id="questions-h" className="font-display text-2xl font-semibold tracking-tight text-ink">
            Questions
          </h2>
          <dl className="border-t border-ink">
            {faq.map((f) => (
              <div key={f.q} className="border-b border-line py-4">
                <dt className="font-semibold text-ink">{f.q}</dt>
                <dd className="mt-1 max-w-[68ch] leading-relaxed text-ink-soft">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
        <p className="mt-6 max-w-[68ch] text-ink-soft lg:ml-[calc(13rem+3.5rem)]">
          The{" "}
          <Link href="/terms" className={LINK}>
            terms of use
          </Link>{" "}
          apply to every plan. Ask us before you put NextResearch content in material for clients.
        </p>
        <JsonLd graph={[webPageLd({ path: PATH, name: "NextResearch pricing", description: DESCRIPTION }), faqJsonLd(faq), breadcrumbLd([[TITLE, PATH]])]} />
      </main>
      <SiteFooter />
    </>
  );
}
