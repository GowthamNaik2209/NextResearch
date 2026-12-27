"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { connectionKindLabel, type ConnectionsSearchEntry } from "@/lib/connections-search";

// Lower is better: exact name or ticker, then a name or ticker that starts with the term, then a
// word in the name that does ("power" -> "CG Power"), then anywhere in it, then the sub-line
// (a company's industries), so "steel" also finds companies that supply steel.
function score(e: ConnectionsSearchEntry, term: string): number {
  const l = e.label.toLowerCase();
  const t = e.kind === "company" ? e.ticker.toLowerCase() : "";
  if (l === term || t === term) return 0;
  if (l.startsWith(term) || (t && t.startsWith(term))) return 1;
  if (l.split(/[\s/&(),.-]+/).some((w) => w.startsWith(term))) return 2;
  if (l.includes(term)) return 3;
  if (term.length >= 2 && e.sub.toLowerCase().includes(term)) return 4;
  return 9;
}

// Industries first within a tier: there are few of them, and one letter would otherwise
// fill the list with companies and push them under "Show all".
const KIND_ORDER = { sector: 0, company: 1 } as const;
const FIRST = 8;

// The Connections page's own search. A pick is handed to the grid: a company's row is brought into
// view and opened, an industry narrows the grid to the companies that earn in it.
export function ConnectionsSearch({ index, onPick }: { index: ConnectionsSearchEntry[]; onPick: (entry: ConnectionsSearchEntry) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [all, setAll] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const term = q.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!term) return [];
    return index
      .map((e) => ({ e, score: score(e, term) }))
      .filter((x) => x.score < 9)
      .sort((a, b) => a.score - b.score || KIND_ORDER[a.e.kind] - KIND_ORDER[b.e.kind] || a.e.label.localeCompare(b.e.label))
      .map((x) => x.e);
  }, [term, index]);
  const results = all ? matches : matches.slice(0, FIRST);
  const hidden = matches.length - results.length;
  const showList = open && term.length > 0;

  const close = () => {
    setOpen(false);
    setActive(-1);
    setAll(false);
  };

  // Close on a click or tap anywhere outside the box and its results.
  useEffect(() => {
    if (!showList) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [showList]);

  const pick = (r: ConnectionsSearchEntry) => {
    close();
    onPick(r);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (showList) {
        e.preventDefault();
        close();
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!showList) setOpen(true);
      if (!results.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      // Past the last row while some are hidden: show them all and step into the next one.
      if (step === 1 && hidden > 0 && active === results.length - 1) {
        setAll(true);
        setActive(results.length);
        return;
      }
      setActive((i) => (i + step + results.length) % results.length);
      return;
    }
    if (e.key === "Enter" && showList && results.length) {
      e.preventDefault();
      pick(results[active >= 0 ? active : 0]);
    }
  };

  const optionId = (i: number) => `${listId}-opt-${i}`;
  useEffect(() => {
    if (active >= 0) document.getElementById(`${listId}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  return (
    <div
      ref={rootRef}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) close();
      }}
      className="relative w-full"
    >
      <div className="flex items-center gap-3 rounded-md border border-line bg-bg px-4 focus-within:border-accent">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="flex-none text-ink-soft" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        {/* 16px at every width: iOS and iPadOS Safari zoom the page on focus below that. */}
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
            setAll(false);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          type="search"
          enterKeyHint="go"
          autoComplete="off"
          placeholder="Search company or industry"
          role="combobox"
          aria-label="Search connected companies and industries"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          className="w-full min-w-0 bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-ink-soft [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQ("");
              setActive(-1);
              inputRef.current?.focus();
            }}
            className="-mr-3 flex h-10 w-10 flex-none items-center justify-center text-ink-soft hover:text-ink"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {showList ? (matches.length ? `${matches.length} ${matches.length === 1 ? "result" : "results"}` : "No match") : ""}
      </p>
      {showList && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-sm border border-ink bg-bg">
          <ul id={listId} role="listbox" aria-label="Search results" tabIndex={-1} className="max-h-[min(45dvh,28rem)] overflow-y-auto overscroll-contain">
            {results.length === 0 && (
              <li role="presentation" className="px-4 py-3 text-sm text-ink-soft">
                No match among connected companies. Try a ticker or an industry name.
              </li>
            )}
            {results.map((r, i) => (
              <li key={r.key} id={optionId(i)} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => pick(r)}
                  onMouseEnter={() => setActive(i)}
                  className={"flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left " + (i === active ? "bg-panel shadow-[inset_3px_0_0_var(--gold)]" : "hover:bg-panel")}
                >
                  <span className="min-w-0">
                    <span className={"block text-[15px] font-semibold text-ink " + (r.kind === "sector" ? "leading-snug" : "truncate")}>{r.label}</span>
                    <span className="block truncate text-[13px] text-ink-soft">{r.sub}</span>
                  </span>
                  <span className="flex-none text-[13px] text-ink-soft">{connectionKindLabel(r)}</span>
                </button>
              </li>
            ))}
          </ul>
          {hidden > 0 && (
            <button
              type="button"
              tabIndex={-1}
              // Keep focus (and the phone keyboard) in the box so arrows and Escape still work.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                setAll(true);
                inputRef.current?.focus();
              }}
              className="block min-h-10 w-full border-t border-line px-4 py-2.5 text-left text-sm font-semibold text-ink underline underline-offset-2 hover:bg-panel"
            >
              Show all {matches.length} results
            </button>
          )}
        </div>
      )}
    </div>
  );
}
