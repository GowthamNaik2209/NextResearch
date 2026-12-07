import { SiteHeader } from "@/components/SiteHeader";

// Shown the moment What's new is tapped while the server gathers the headlines, filings or flows.
export default function LoadingUpdates() {
  const bar = "animate-pulse rounded-lg bg-line/60";
  return (
    <>
      <SiteHeader />
      <main aria-busy className="mx-auto flex w-full max-w-page flex-1 flex-col gap-5 px-5 pt-6 pb-14 sm:py-14">
        <span className="sr-only">Loading what&rsquo;s new…</span>
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">What&rsquo;s new</h1>
          <div className={`${bar} mt-2 h-4 w-full max-w-xl`} />
        </div>
        <div className="flex flex-wrap gap-3">
          <div className={`${bar} h-10 w-48`} />
          <div className={`${bar} h-10 w-56`} />
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className={`${bar} h-20`} />
          ))}
        </div>
      </main>
    </>
  );
}
