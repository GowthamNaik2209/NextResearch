// How the site is used, in three plain steps. The account menu, the "/" shortcut and the assistant's
// guide link to /#how, so the id stays. `themes` is the number of live industries and policies.
export function HowPeopleUseIt({ themes }: { themes: number }) {
  const steps = [
    { title: "Start from an industry", body: `Open data centres, railways or any of ${themes} industries and policies, and see the steps money passes through.` },
    { title: "See who supplies each step", body: "Each step lists its listed companies, how directly they are exposed, and their results, peers and risks." },
    { title: "Shortlist, then track a basket", body: "Save the names you want to follow and see how they did together against the Nifty 50, drawdowns included." },
  ];
  return (
    <section id="how" aria-labelledby="how-h" className="scroll-mt-20">
      <div className="mx-auto flex max-w-page flex-col gap-6 px-5 pt-12 pb-14 sm:pt-14 sm:pb-16">
        <h2 id="how-h" className="sr font-display text-[1.75rem] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[2.375rem]">
          How NextResearchers use it
        </h2>
        <ol className="sr grid grid-cols-1 gap-x-12 gap-y-7 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.title} className="flex flex-col gap-1.5 border-t-2 border-ink pt-3.5">
              <h3 className="font-display text-[1.4375rem] leading-tight font-semibold text-ink">{s.title}</h3>
              <p className="text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
