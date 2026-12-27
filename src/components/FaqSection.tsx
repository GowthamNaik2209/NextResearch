import type { Faq } from "@/lib/faq";

// A page's common questions as collapsed rows: one line each until opened, so they add little to the
// page while the full answers stay in the HTML for search and answer engines (lib/faq.ts).
export function FaqSection({ faqs, headingClassName }: { faqs: Faq[]; headingClassName: string }) {
  if (!faqs.length) return null;
  return (
    <section>
      <h2 className={headingClassName}>Common questions</h2>
      <div className="mt-3 border-t-2 border-ink">
        {faqs.map((f) => (
          <details key={f.q} className="group border-b border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <h3>{f.q}</h3>
              <span aria-hidden className="flex-none text-xl leading-none font-normal text-ink-soft transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="max-w-3xl pb-4 text-[15px] leading-relaxed text-ink-soft">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
