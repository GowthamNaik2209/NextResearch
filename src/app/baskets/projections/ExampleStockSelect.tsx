"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

// The worked example's stock list: picking a stock shows its working at once (the page reads the
// stock from ?t=), keeping the reader where they are. Without JavaScript the form's Show button does it.
export function ExampleStockSelect({ stocks, value, path = "/baskets/projections" }: { stocks: { ticker: string; name: string }[]; value: string | undefined; /** The method page it sits on. */ path?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form method="get" action={`${path}#example`} className="flex flex-wrap items-center gap-2">
      <label htmlFor="t" className="text-sm font-semibold text-ink">
        Stock
      </label>
      <select
        id="t"
        name="t"
        defaultValue={value}
        onChange={(e) => {
          const t = e.target.value;
          start(() => router.replace(`${path}?t=${encodeURIComponent(t)}#example`, { scroll: false }));
        }}
        className="min-h-10 max-w-full rounded-sm border border-line bg-bg px-2 text-base text-ink sm:text-sm"
      >
        {stocks.map((s) => (
          <option key={s.ticker} value={s.ticker}>
            {s.name} ({s.ticker})
          </option>
        ))}
      </select>
      <span role="status" className="text-[13px]/[18px] text-ink-soft">
        {pending ? "Working it out…" : ""}
      </span>
      <noscript>
        <button type="submit" className="btn">
          Show
        </button>
      </noscript>
    </form>
  );
}
