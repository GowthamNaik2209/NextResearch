"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { returnToStockPath } from "@/lib/safe-next";

type Props = { ticker: string; className?: string; title?: string; children: React.ReactNode };

// A company name that opens its stock pop-up in place. It only adds ?stock=TICKER to the URL
// (pushState: no server round trip, and Back closes the pop-up - expected on phones, where it
// fills the screen); ReturnToStock in the root layout opens it. The href keeps the page's
// other params, so a new-tab click lands on the same view with the pop-up open.
//
// The page's params can only be read in the browser on a cached (static) page, so there the
// server HTML carries the same link without them (the name stays in the HTML for search engines)
// and the browser swaps in the full one. A page rendered per request has them at once.
export function StockLink(props: Props) {
  return (
    <Suspense fallback={<PlainStockLink {...props} />}>
      <LiveStockLink {...props} />
    </Suspense>
  );
}

function LiveStockLink({ ticker, className, title, children }: Props) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const href = returnToStockPath(pathname, search, ticker);
  return (
    <a
      href={href}
      className={className}
      title={title}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        // Marks the entry so closing the pop-up steps back instead of stacking history.
        window.history.pushState({ nrStock: true }, "", href);
      }}
    >
      {children}
    </a>
  );
}

function PlainStockLink({ ticker, className, title, children }: Props) {
  const href = returnToStockPath(usePathname(), "", ticker);
  return (
    <a href={href} className={className} title={title}>
      {children}
    </a>
  );
}
