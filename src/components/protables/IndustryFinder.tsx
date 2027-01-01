"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-session";
import { mixHref } from "@/lib/mix/mix";
import { exactFirst, searchPicks, type PickItem } from "@/lib/mix/search";
import { usePickLists } from "@/components/mix/use-picks";
import { filterGroups, poolsHref, proTableHref, type FinderGroup } from "@/lib/protables/finder-search";

// The Pro tables page's picker: a search box over every industry, policy and index, each a link to its
// table. All of them are in the page's HTML, so it works before the script loads and can be read by search
// engines. Signed in, the reader's own baskets and watchlist come first; single stocks are found by
// name or ticker once something is typed (their list is fetched when the box is first used). Anything
// opened here can have more put beside it in the table ("+ Add").
type Row = { key: string; name: string; /** As PickItem's, for a name or ticker typed in full. */ id?: string; also?: string; note: string; href: string };
const companies = (n: number) => `${n} ${n === 1 ? "company" : "companies"}`;
const mixRow = (i: PickItem): Row => ({ key: i.id, id: i.id, also: i.also, name: i.name, note: i.id.startsWith("stock:") ? i.also! : companies(i.tickers.length), href: mixHref([i.id]) });

export function IndustryFinder({ groups }: { groups: FinderGroup[] }) {
  const [q, setQ] = useState("");
  const [used, setUsed] = useState(false);
  const signedIn = useSession().status === "in";
  const { covered, mine, failed, again } = usePickLists("pro", { covered: used, mine: signedIn || used });
  const own = searchPicks(mine?.groups ?? [], covered?.stocks ?? [], q);
  const shown: { label: string; items: Row[] }[] = exactFirst([
    ...own.filter((g) => g.label !== "Stocks").map((g) => ({ label: g.label, items: g.items.map(mixRow) })),
    ...filterGroups(groups, q).map((g) => ({ label: g.label, items: g.items.map((i) => ({ key: i.slug, name: i.name, note: companies(i.count), href: proTableHref(i.slug) })) })),
    ...own.filter((g) => g.label === "Stocks").map((g) => ({ label: g.label, items: g.items.map(mixRow) })),
  ], q);
  // Only a search needs the stock list; the industries are in the page already.
  const noStocks = !!q.trim() && !covered && failed.covered;
  return (
    <Finder
      id="industry-finder"
      label="Search an industry, stock or basket"
      placeholder="Try defence, Tata Power or Nifty 50"
      hint="Start with one. You can add more industries, stocks or your baskets once the table opens."
      q={q}
      onSearch={setQ}
      onUse={() => setUsed(true)}
      shown={shown}
    >
      {noStocks && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="status" className="text-ink-soft">
            Single stocks couldn&rsquo;t load right now.
          </p>
          <button type="button" onClick={again} className="btn btn-sm min-h-10 font-semibold">
            Try again
          </button>
        </div>
      )}
      {!shown.length && !noStocks && <p className="text-ink-soft">{q.trim() && !covered ? "Searching…" : `Nothing covered matches “${q.trim()}”.`}</p>}
    </Finder>
  );
}

/** The Industry pools page's picker: the industries, policies and indices that have pools, each a link to them. */
export function PoolsFinder({ groups }: { groups: FinderGroup[] }) {
  const [q, setQ] = useState("");
  const shown = filterGroups(groups, q).map((g) => ({ label: g.label, items: g.items.map((i) => ({ key: i.slug, name: i.name, note: companies(i.count), href: poolsHref(i.slug) })) }));
  return (
    <Finder id="pools-finder" label="Search an industry, policy or index" placeholder="Try defence, power or Nifty 50" hint="You can switch to another one once it opens." q={q} onSearch={setQ} shown={shown}>
      {!shown.length && <p className="text-ink-soft">{`Nothing covered matches “${q.trim()}”.`}</p>}
    </Finder>
  );
}

function Finder({ id, label, placeholder, hint, q, onSearch, onUse, shown, children }: { id: string; label: string; placeholder: string; hint: string; q: string; onSearch: (q: string) => void; /** The box was first used. */ onUse?: () => void; shown: { label: string; items: Row[] }[]; /** What to say when something couldn't be listed or found. */ children: ReactNode }) {
  const found = shown.reduce((n, g) => n + g.items.length, 0);
  return (
    <div className="flex flex-col gap-8">
      <div className="max-w-2xl">
        <label htmlFor={id} className="mb-2 block font-semibold text-ink">
          {label}
        </label>
        <input
          id={id}
          type="search"
          value={q}
          onFocus={onUse}
          onChange={(e) => {
            onUse?.();
            onSearch(e.target.value);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="min-h-12 w-full rounded-sm border border-btn bg-bg px-4 text-base text-ink placeholder:text-ink-soft focus:border-accent focus:outline-none"
        />
        <p className="mt-2 text-[15px] leading-snug text-ink-soft">{hint}</p>
        <p role="status" className="sr-only">
          {q.trim() ? `${found} found` : ""}
        </p>
      </div>
      {shown.map((g) => (
        <section key={g.label} aria-label={g.label}>
          <h2 className="border-b border-ink pb-2 font-display text-2xl font-semibold tracking-tight text-ink">{g.label}</h2>
          <ul className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((i) => (
              <li key={i.key} className="border-b border-line">
                {/* No prefetch: some 40 industry pages would load for the one that gets opened. */}
                <Link href={i.href} prefetch={false} className="group flex min-h-12 items-baseline justify-between gap-4 py-3">
                  <span className="min-w-0 font-semibold text-ink group-hover:text-accent group-hover:underline group-hover:underline-offset-4">{i.name}</span>
                  <span className="flex-none text-sm text-ink-soft">{i.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {children}
    </div>
  );
}
