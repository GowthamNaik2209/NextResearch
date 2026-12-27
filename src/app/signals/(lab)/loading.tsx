import { SiteHeader } from "@/components/SiteHeader";

// Shown the moment the strategy tester is tapped while the server reads the stocks and saved rules.
// In the (lab) group so the indicators guide and the unsubscribe page don't get this skeleton.
export default function LoadingSignals() {
  const bar = "animate-pulse bg-line/60";
  return (
    <>
      <SiteHeader />
      <main aria-busy className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-1 flex-col gap-3 px-4 pt-5 pb-14 sm:px-5">
        <span className="sr-only">Loading the strategy tester…</span>
        <div className={`${bar} h-4 w-40`} />
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Strategy tester</h1>
          <div className={`${bar} h-4 w-96 max-w-full`} />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className={`${bar} h-10 w-32`} />
          <div className={`${bar} h-10 w-48`} />
          <div className={`${bar} h-10 w-24`} />
        </div>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className={`${bar} h-80`} />
          <div className={`${bar} h-80`} />
        </div>
      </main>
    </>
  );
}
