import { SiteHeader } from "@/components/SiteHeader";

// Shown the moment the watchlist is tapped while the server reads the list and its live prices,
// so the tap answers at once (and the route can be prefetched up to here).
export default function LoadingWatchlist() {
  const bar = "animate-pulse bg-line/60";
  return (
    <>
      <SiteHeader />
      <main aria-busy className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 pt-6 pb-14 sm:py-14 lg:max-w-page">
        <span className="sr-only">Loading your watchlist…</span>
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Watchlist</h1>
          <div className={`${bar} mt-2 h-4 w-72 max-w-full`} />
        </div>
        <div className="flex gap-2">
          <div className={`${bar} h-9 w-28`} />
          <div className={`${bar} h-9 w-28`} />
        </div>
        <div className="flex flex-col gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`${bar} h-16 w-full`} />
          ))}
        </div>
      </main>
    </>
  );
}
