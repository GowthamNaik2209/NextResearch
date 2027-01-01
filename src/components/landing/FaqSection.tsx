import { JsonLd } from "@/components/JsonLd";
import { faqJsonLd } from "@/lib/faq";
import { accountNeeds } from "@/lib/landing/account";
import { proPriceLine } from "@/lib/plans";

// Keep these answers accurate - they are the site's plain-language statement of what it is
// (information, not advice) and where its data comes from.
const faq = () => [
  {
    q: "Is NextResearch giving buy or sell recommendations?",
    a: "No. NextResearch maps industries and the companies in them so you can see where the opportunity and the risks sit. Everything here is for information and research only. It is not investment advice, and NextResearch is not registered with SEBI as a research analyst or investment adviser. Do your own diligence or consult a registered adviser before investing.",
  },
  {
    q: "Where does the data come from?",
    a: "Supply-chain maps and company exposure are authored from publicly available information; company financials and ratios are drawn from public filings and market data pages. Each industry, policy and company shows a data-status label, so you can tell what is verified and what is not.",
  },
  {
    q: "How is this different from a screener?",
    a: "A screener starts from numbers. We start from the industry: which layer of the chain a company actually sits in, how exposed it is, and what its peers in that layer look like. Then we give you the numbers.",
  },
  {
    q: "Do I need an account?",
    a: accountNeeds(),
  },
  {
    q: "What does it cost?",
    a: proPriceLine(),
  },
];

export function FaqSection() {
  const FAQ = faq();
  return (
    <section aria-labelledby="faq-h" className="border-t border-line">
      <div className="mx-auto grid max-w-page grid-cols-1 gap-x-12 gap-y-6 px-5 pt-12 pb-14 sm:pt-14 sm:pb-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <h2 id="faq-h" className="font-display text-[1.75rem] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[2.375rem]">
            Straight answers
          </h2>
          <p className="mt-2 text-ink-soft">What is covered, where it comes from, and what it is not. Investing involves risk, including loss of capital.</p>
        </div>
        <div className="border-t-2 border-ink">
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="flex-none text-xl leading-none font-normal text-ink-soft transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-3xl pb-4 text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
      <JsonLd graph={[faqJsonLd(FAQ)]} />
    </section>
  );
}
