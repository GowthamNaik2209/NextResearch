"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type IndexCompany = { slug: string; name: string; sectors: string[] };

const letterOf = (name: string) => (/[A-Z]/i.test(name[0]) ? name[0].toUpperCase() : "#");
const LETTERS = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

// The A-Z list with a filter box and a sticky letter bar: 280 names ran ~7,900px with nothing to
// jump with. Every company is still in the server HTML (crawlers read the whole list); filtering
// only hides rows. The filter matches the name or an industry ("defence" finds every defence name).
export function CompanyIndex({ companies }: { companies: IndexCompany[] }) {
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const shown = useMemo(
    () => (term ? companies.filter((c) => c.name.toLowerCase().includes(term) || c.sectors.some((s) => s.toLowerCase().includes(term))) : companies),
    [companies, term]
  );
  const byLetter = useMemo(() => {
    const m = new Map<string, IndexCompany[]>();
    for (const c of shown) m.set(letterOf(c.name), [...(m.get(letterOf(c.name)) ?? []), c]);
    return m;
  }, [shown]);

  return (
    <>
      {/* Sticks under the site header while the list scrolls. The letter headings' scroll-margin
          clears header + this bar (two rows on phones), so a jump lands in view. */}
      <div className="sticky top-[56px] z-30 -mx-5 flex flex-col gap-2 border-b border-line bg-bg px-5 py-3 sm:top-[60px] sm:flex-row sm:items-center sm:gap-5 lg:top-[68px]">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter by name or industry"
          aria-label="Filter companies by name or industry"
          className="min-h-10 w-full rounded-sm border border-line bg-bg px-3 py-2 text-base text-ink outline-none placeholder:text-ink-soft focus:border-accent sm:w-64 sm:flex-none sm:text-[15px]"
        />
        <nav aria-label="Jump to letter" className="-mx-1 flex gap-0.5 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
          {LETTERS.map((l) =>
            byLetter.has(l) ? (
              <a key={l} href={`#letter-${l === "#" ? "num" : l}`} className="num flex h-10 min-w-9 flex-none items-center justify-center text-[15px] font-semibold text-ink underline-offset-4 hover:text-accent hover:underline sm:h-8 sm:min-w-7 sm:text-sm pointer-coarse:h-10">
                {l}
              </a>
            ) : (
              <span key={l} aria-hidden className="num flex h-10 min-w-9 flex-none items-center justify-center text-[15px] text-ink-soft/50 sm:h-8 sm:min-w-7 sm:text-sm pointer-coarse:h-10">
                {l}
              </span>
            )
          )}
        </nav>
      </div>
      {term && (
        <p className="text-sm text-ink-soft" role="status">
          {shown.length === 0 ? `No company matches “${q.trim()}”.` : `${shown.length} of ${companies.length} companies`}
        </p>
      )}
      {[...byLetter.entries()].map(([letter, list]) => (
        <section key={letter} id={`letter-${letter === "#" ? "num" : letter}`} className="scroll-mt-[190px] sm:scroll-mt-[150px]">
          <h2 className="border-b-2 border-ink pb-1.5 font-display text-2xl font-semibold text-ink">{letter}</h2>
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((c) => (
              <li key={c.slug} className="border-b border-line py-2.5">
                <Link href={`/company/${c.slug}`} className="tap-y text-[15px] font-semibold text-ink underline-offset-2 hover:text-accent hover:underline">
                  {c.name}
                </Link>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-soft sm:text-sm">{c.sectors.join(" · ")}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
