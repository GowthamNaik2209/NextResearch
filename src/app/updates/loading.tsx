import { SiteHeader } from "@/components/SiteHeader";

// Shown the moment Updates is tapped while the server gathers the headlines, filings or flows.
export default function LoadingUpdates() {
  const bar = "animate-pulse bg-panel-2";
  return (
    <>
      <SiteHeader />
      <main aria-busy className="mx-auto flex w-full max-w-page flex-1 flex-col gap-6 px-5 pt-8 pb-16 sm:pt-11 sm:pb-[4.5rem]">
        <span className="sr-only">Loading updates…</span>
        <div className="max-w-[45rem]">
          <h1 className="font-display text-4xl/[1.05] font-semibold tracking-tight text-ink sm:text-[3.25rem]/[1.05]">Updates</h1>
          <div className={`${bar} mt-4 h-4 w-full max-w-xl`} />
        </div>
        <div className="flex gap-7 border-b border-line pb-3">
          <div className={`${bar} h-5 w-14`} />
          <div className={`${bar} h-5 w-16`} />
          <div className={`${bar} h-5 w-20`} />
        </div>
        <div className="border-t-2 border-ink">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="space-y-2.5 border-b border-line py-4">
              <div className={`${bar} h-3 w-1/3`} />
              <div className={`${bar} h-5 w-4/5`} />
              <div className={`${bar} h-3 w-1/5`} />
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
