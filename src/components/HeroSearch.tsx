"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { SearchEntry } from "@/lib/sector-content/stats";
import { track } from "@/lib/analytics";
import { looksLikeQuestion, noPanelOn } from "@/lib/assistant/question";
import { MAX_QUESTION_CHARS } from "@/lib/assistant/types";
import { askAssistant } from "./assistant/ask-bus";
import { SparkIcon } from "./assistant/SparkIcon";

// Lower is better. The label leads: an exact name, then a name that starts with the term, then
// one with a word that does ("steel" -> "Tata Steel"), then anywhere in it. Aliases (ticker,
// "l&t") count as a whole match or, from three letters on, a prefix: "be" should not surface every
// company whose initials happen to start with B-E. The sub-line (sector names) comes last.
function score(e: SearchEntry, term: string): number {
  const l = e.label.toLowerCase();
  if (l === term || e.aliases?.includes(term)) return 0;
  if (l.startsWith(term)) return 1;
  if (l.split(/[\s/&(),.-]+/).some((w) => w.startsWith(term))) return 2;
  if (l.includes(term) || (term.length >= 3 && e.aliases?.some((a) => a.startsWith(term)))) return 3;
  if (e.sub.toLowerCase().includes(term)) return 4;
  return 9;
}

// Within a score: themes (industries and policies), then IPOs, then companies (listed first); then A-Z.
const KIND_ORDER: Record<SearchEntry["kind"], number> = { sector: 0, ipo: 1, company: 2 };
const KIND_LABEL: Record<SearchEntry["kind"], string> = { sector: "Theme", ipo: "IPO", company: "Company" };
// Listed companies before unlisted ones in the same tier: "tata" should lead with Tata Steel and
// Tata Motors, not Tata 1mg. The index marks unlisted companies in the sub-line (buildSearchIndex).
const unlisted = (e: SearchEntry) => (e.kind === "company" && e.sub.startsWith("Unlisted") ? 1 : 0);
/** Results shown before "Show all": enough to scan, short enough to fit under the box on a phone. */
const FIRST = 8;
/** `active` when no row is highlighted, and when the "NextResearch Intel" row is. */
const NONE = -1;
const ASK = -2;

// The index (~1,000 entries) is fetched the first time the box is touched or focused, not built
// into the page: one request per visit, shared by every box on the page.
let indexReq: Promise<SearchEntry[] | null> | null = null;
function loadIndex(): Promise<SearchEntry[] | null> {
  indexReq ??= fetch("/docs/search-index")
    .then((r) => (r.ok ? (r.json() as Promise<SearchEntry[]>) : null))
    .catch(() => null)
    .then((x) => {
      // A failed load is tried again on the next focus.
      if (!x) indexReq = null;
      return x;
    });
  return indexReq;
}

export function HeroSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const warm = () => {
    if (index) return;
    void loadIndex().then((x) => {
      setFailed(!x);
      if (x) setIndex(x);
    });
  };
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(NONE);
  // "Show all N results" lifts the cap until the term changes.
  const [all, setAll] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const term = q.trim().toLowerCase();
  const matches = useMemo(() => {
    if (term.length < 2 || !index) return [];
    return index
      .map((e) => ({ e, score: score(e, term) }))
      .filter((x) => x.score < 9)
      .sort((a, b) => a.score - b.score || KIND_ORDER[a.e.kind] - KIND_ORDER[b.e.kind] || unlisted(a.e) - unlisted(b.e) || a.e.label.localeCompare(b.e.label))
      .map((x) => x.e);
  }, [term, index]);
  // Any text can be asked, except on pages with no answer panel. A question puts its row first and Enter
  // asks it; a name keeps the row last; text no name matches ("HAL news") leaves only the row, so Enter asks it.
  const askable = term.length >= 3 && !noPanelOn(pathname);
  const question = useMemo(() => askable && looksLikeQuestion(q, { loaded: !!index || failed, best: matches.length ? score(matches[0], term) : null }), [askable, q, term, index, failed, matches]);
  const enterAsks = question || (askable && !!index && !matches.length);
  const results = all ? matches : matches.slice(0, FIRST);
  const hidden = matches.length - results.length;
  const showList = open && term.length >= 2;

  // Close on a click or tap anywhere outside the box and its results.
  useEffect(() => {
    if (!showList) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [showList]);

  const send = () => {
    setOpen(false);
    setActive(NONE);
    askAssistant(q.trim());
    setQ("");
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (showList) {
        e.preventDefault();
        setOpen(false);
        setActive(NONE);
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!showList) setOpen(true);
      // The rows in the order they are drawn; ASK is the "NextResearch Intel" row.
      const rows = [...(askable && question ? [ASK] : []), ...results.map((_, i) => i), ...(askable && !question ? [ASK] : [])];
      if (!rows.length) return;
      const at = rows.indexOf(active);
      setActive(e.key === "ArrowDown" ? rows[(at + 1) % rows.length] : rows[at <= 0 ? rows.length - 1 : at - 1]);
      return;
    }
    if (e.key === "Enter" && askable && (active === ASK || (active === NONE && enterAsks))) {
      e.preventDefault();
      send();
      return;
    }
    if (e.key === "Enter" && showList && results.length) {
      e.preventDefault();
      const pick = results[active >= 0 ? active : 0];
      setOpen(false);
      trackPick(pick);
      router.push(pick.href);
    }
  };

  // Funnel: which result a search led to (not the typed text: see analytics.ts).
  const trackPick = (r: SearchEntry) => track("search", { result_type: r.kind, result: r.label, term_length: q.trim().length });

  const optionId = (i: number) => `${listId}-opt-${i}`;
  // Keep the arrow-key highlight in view once the list scrolls ("Show all").
  useEffect(() => {
    if (active !== NONE) document.getElementById(`${listId}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  const askRow = (
    <li id={optionId(ASK)} role="option" aria-selected={active === ASK}>
      <button
        type="button"
        tabIndex={-1}
        onClick={send}
        onMouseEnter={() => setActive(ASK)}
        className={"flex w-full items-center gap-3 px-4 py-2.5 text-left " + (active === ASK || (enterAsks && active === NONE) ? "bg-accent/10 shadow-[inset_3px_0_0_var(--accent)]" : "hover:bg-panel-2")}
      >
        <SparkIcon size={18} className="flex-none text-accent" />
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-ink">Ask NextResearch Intel Beta</span>
          <span className="block truncate text-xs text-ink-soft">{q.trim()}</span>
        </span>
      </button>
    </li>
  );

  return (
    <div ref={rootRef} className="relative w-full max-w-xl">
      <div className="flex items-center gap-3 rounded-xl border border-line bg-panel px-4 shadow-sm focus-within:border-accent">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="flex-none text-ink-soft" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        {/* 16px on phones so iOS Safari does not zoom the page on focus; the placeholder is
            short enough to fit a 360px screen at that size. */}
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(NONE);
            setAll(false);
          }}
          onFocus={() => {
            warm();
            setOpen(true);
          }}
          onPointerDown={warm}
          onKeyDown={onKeyDown}
          type="search"
          enterKeyHint="go"
          autoComplete="off"
          maxLength={MAX_QUESTION_CHARS}
          placeholder="Search a name or ask a question"
          role="combobox"
          aria-label="Search companies, industries, policies and IPOs, or ask a question"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active !== NONE ? optionId(active) : undefined}
          className="w-full min-w-0 bg-transparent py-3 text-base text-ink outline-none placeholder:text-ink-soft sm:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
      </div>
      {showList && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-line bg-panel shadow-xl">
        <ul id={listId} role="listbox" aria-label="Search results" className="max-h-[min(60vh,32rem)] overflow-y-auto overscroll-contain">
          {askable && question && askRow}
          {results.length === 0 && !question && (
            <li role="presentation" className="px-4 py-3 text-sm text-ink-soft">
              {index
                ? askable
                  ? "No name matches. Press Enter to ask it, or try a ticker or part of a company name."
                  : "No name matches. Try a ticker or part of a company name."
                : failed
                  ? "Search couldn’t load. Check your connection and tap the box again."
                  : "Loading…"}
            </li>
          )}
          {results.map((r, i) => (
            <li key={r.href} id={optionId(i)} role="option" aria-selected={i === active}>
              <Link
                href={r.href}
                tabIndex={-1}
                onClick={() => {
                  trackPick(r);
                  setOpen(false);
                }}
                onMouseEnter={() => setActive(i)}
                className={"flex items-center justify-between gap-3 px-4 py-2.5 " + (i === active ? "bg-accent/10 shadow-[inset_3px_0_0_var(--accent)]" : "hover:bg-panel-2")}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{r.label}</span>
                  <span className="block truncate text-xs text-ink-soft">{r.sub}</span>
                </span>
                <span className="flex-none rounded-full border border-line px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                  {r.kind === "sector" && r.sub === "Index" ? "Index" : KIND_LABEL[r.kind]}
                </span>
              </Link>
            </li>
          ))}
          {askable && !question && askRow}
        </ul>
        {hidden > 0 && (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="block w-full border-t border-line px-4 py-2.5 text-left text-xs font-semibold text-accent hover:bg-panel-2"
          >
            Show all {matches.length} results
          </button>
        )}
        </div>
      )}
    </div>
  );
}
