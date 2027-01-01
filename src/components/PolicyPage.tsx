import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CONTACT_EMAIL } from "@/lib/site";

// The frame and text pieces shared by the privacy policy and the terms of use, in the About page's look.

export const LINK = "font-medium text-ink underline decoration-1 underline-offset-4 hover:text-accent";

/** The date both pages carry. Change it with any change to what either page says. */
export const POLICY_UPDATED = { iso: "2027-01-01", label: "1 January 2027" };

export const P = ({ children }: { children: ReactNode }) => <p className="max-w-[68ch] leading-relaxed text-ink">{children}</p>;

export const Rows = ({ children }: { children: ReactNode }) => <dl className="border-t border-line">{children}</dl>;

/** One ruled row: what it is on the left, what we do with it on the right. */
export function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[13rem_minmax(0,1fr)]">
      <dt className="font-semibold text-ink">{term}</dt>
      <dd className="max-w-[62ch] leading-relaxed text-ink-soft">{children}</dd>
    </div>
  );
}

export const Mail = ({ subject }: { subject?: string }) => (
  <a href={`mailto:${CONTACT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`} className={LINK + " [overflow-wrap:anywhere]"}>
    {CONTACT_EMAIL}
  </a>
);

export type PolicySection = { id: string; title: string; body: ReactNode };

export function PolicyPage({ title, intro, sections }: { title: string; intro: string; sections: PolicySection[] }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-page flex-1 px-5 pb-16 pt-8 sm:pt-12">
        <header className="flex max-w-3xl flex-col gap-3">
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">{title}</h1>
          <p className="text-lg leading-relaxed text-ink-soft">{intro}</p>
          <p className="text-sm text-ink-soft">
            Last updated <time dateTime={POLICY_UPDATED.iso}>{POLICY_UPDATED.label}</time>
          </p>
        </header>

        <div className="mt-8 grid gap-x-14 gap-y-8 sm:mt-12 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
            <p className="border-b border-ink pb-2 text-[13px] font-semibold text-ink-soft">On this page</p>
            <ul className="flex flex-col">
              {sections.map((s) => (
                <li key={s.id} className="border-b border-line">
                  <a href={`#${s.id}`} className="flex min-h-10 items-center text-[15px] font-medium text-ink hover:text-accent">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex min-w-0 flex-col gap-12">
            {sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="flex scroll-mt-24 flex-col gap-4 border-t border-ink pt-5">
                <h2 id={`${s.id}-h`} className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
                  {s.title}
                </h2>
                {s.body}
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
