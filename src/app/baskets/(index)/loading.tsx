import { SiteHeader } from "@/components/SiteHeader";

// Shown the moment Baskets is tapped while the server reads the saved baskets and the figures. In
// the (index) group so it covers /baskets only: a loading boundary above baskets/[id] would start
// the response before that layout's 404 check (it must answer a real 404), and would stream
// /baskets/new's sign-in redirect instead of sending it.
export default function LoadingBaskets() {
  const bar = "animate-pulse bg-line/60";
  return (
    <>
      <SiteHeader />
      <main aria-busy className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-5 pt-6 pb-14 sm:py-14 lg:max-w-page">
        <span className="sr-only">Loading baskets…</span>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Baskets</h1>
          <div className="flex gap-2">
            <div className={`${bar} h-10 w-40`} />
            <div className={`${bar} h-10 w-32`} />
          </div>
        </div>
        <div className={`${bar} h-6 w-48`} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`${bar} h-28`} />
          ))}
        </div>
        <div className={`${bar} mt-4 h-12 w-full`} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${bar} h-12 w-full`} />
        ))}
      </main>
    </>
  );
}
