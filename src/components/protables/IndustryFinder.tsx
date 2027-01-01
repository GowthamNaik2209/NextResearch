"use client";

import { useState } from "react";
import Link from "next/link";
import { filterGroups, proTableHref, type FinderGroup } from "@/lib/protables/finder-search";

// The Pro tables page's picker: a search box over every industry, policy and index, each a link to its
// table. All of them are in the page's HTML, so it works before the script loads and can be read by search engines.
export function IndustryFinder({ groups }: { groups: FinderGroup[] }) {
  const [q, setQ] = useState("");
  const shown = filterGroups(groups, q);
  const found = shown.reduce((n, g) => n + g.items.length, 0);
  return (
    <div className="flex flex-col gap-8">
      <div className="max-w-2xl">
        <label htmlFor="industry-finder" className="mb-2 block font-semibold text-ink">
          Search an industry, policy or index
        </label>
        <input
          id="industry-finder"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Try defence, railways or Nifty 50"
          autoComplete="off"
          className="min-h-12 w-full rounded-sm border border-btn bg-bg px-4 text-base text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none"
        />
        <p role="status" className="sr-only">
          {q.trim() ? `${found} found` : ""}
        </p>
      </div>
      {shown.map((g) => (
        <section key={g.label} aria-label={g.label}>
          <h2 className="border-b border-ink pb-2 font-display text-2xl font-semibold tracking-tight text-ink">{g.label}</h2>
          <ul className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((i) => (
              <li key={i.slug} className="border-b border-line">
                {/* No prefetch: some 40 industry pages would load for the one that gets opened. */}
                <Link href={proTableHref(i.slug)} prefetch={false} className="group flex min-h-12 items-baseline justify-between gap-4 py-3">
                  <span className="font-semibold text-ink group-hover:text-accent group-hover:underline group-hover:underline-offset-4">{i.name}</span>
                  <span className="flex-none text-sm text-ink-soft">
                    {i.count} {i.count === 1 ? "company" : "companies"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!shown.length && <p className="text-ink-soft">No industry, policy or index matches &ldquo;{q.trim()}&rdquo;. This search doesn&rsquo;t cover single stocks: try the kind of business instead.</p>}
    </div>
  );
}
