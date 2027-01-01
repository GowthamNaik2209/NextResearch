"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKey } from "react";
import Link from "next/link";
import { track } from "@/lib/analytics";
import { MIX_LIMIT, WATCHLIST, overLimit, type MixTool } from "@/lib/mix/mix";
import { enterPick, pickState, searchPicks, stockItem, type PickItem } from "@/lib/mix/search";
import { usePickLists } from "./use-picks";

// "+ Add": one more industry, policy, index, stock, basket or the watchlist beside what a Pro table or
// the Strategy tester is open on. One search over all of them; each row says how many companies it
// holds and, when it can't be added, why. Single stocks are listed once something is typed. Picking one
// closes the list. Arrow keys move through it, Enter in the search box takes the name or
// ticker typed in full, else the first match that can be added, Esc or a tap outside closes it (the list only, not a full-screen view around it). On a phone
// it is a sheet across the bottom of the screen, as the metrics list is.

const companies = (n: number) => `${n} ${n === 1 ? "company" : "companies"}`;
/** Puts the keyboard on "+ Add" once a pick is added or taken off: what it was on is gone, and the row may be drawn by another component now. */
const toAddButton = () => requestAnimationFrame(() => document.querySelector<HTMLButtonElement>("button[data-add-picks]")?.focus({ preventScroll: true }));
const kindOf = (id: string) => (id === WATCHLIST ? id : id.slice(0, id.indexOf(":")));

export function AddPicks({
  tool,
  current,
  known,
  onAdd,
  label = "+ Add",
  className,
}: {
  tool: MixTool;
  /** The picks there already. */
  current: string[];
  /** The companies showing, where the caller has them: counts a basket shared by someone else, which isn't in the reader's lists. */
  known?: string[];
  onAdd: (id: string) => void;
  label?: string;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { covered, mine, failed } = usePickLists(tool, { covered: open, mine: open });

  useEffect(() => {
    if (!open) return;
    if (!window.matchMedia("(max-width: 639px)").matches) search.current?.focus();
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  // The list hangs from the button's left edge, moved left as far as it takes to stay on screen: the
  // button sits anywhere along the row, after however many picks there are.
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const el = panel.current;
      const from = box.current?.getBoundingClientRect().left ?? 0;
      el?.style.setProperty("--shift", `${Math.min(0, document.documentElement.clientWidth - 20 - el.offsetWidth - from)}px`);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  const groups = useMemo(() => [...(mine?.groups ?? []), ...(covered?.groups ?? [])], [mine, covered]);
  const have = useMemo(() => {
    const all = new Map(groups.flatMap((g) => g.items).map((i) => [i.id, i.tickers]));
    return new Set([...(known ?? []), ...current.flatMap((id) => all.get(id) ?? (id.startsWith("stock:") ? [id.slice("stock:".length)] : []))]);
  }, [groups, current, known]);
  const shown = useMemo(() => (covered ? searchPicks(groups, covered.stocks, q) : []), [groups, covered, q]);
  const limit = MIX_LIMIT[tool];
  // Nothing fits beside an industry this big (Nifty 500): said once, above the list.
  const full = current.length > 0 && overLimit([...current, "stock:-"], have.size + 1, tool);

  const pick = (i: PickItem) => {
    setOpen(false);
    setQ("");
    track("mix_add", { tool, kind: kindOf(i.id), picks: current.length + 1 });
    onAdd(i.id);
    toAddButton();
  };
  const matched = shown.reduce((n, g) => n + g.items.length, 0);
  const onKey = (e: ReactKey) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const rows = [...(list.current?.querySelectorAll<HTMLButtonElement>("button[data-pick]:not(:disabled)") ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === "ArrowDown" ? Math.min(rows.length - 1, at + 1) : at - 1;
    if (next < 0) search.current?.focus();
    else rows[next]?.focus();
  };

  return (
    <div ref={box} className="relative flex-none">
      <button ref={button} data-add-picks type="button" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)} className={className}>
        {label}
      </button>
      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-[159] bg-black/45 sm:hidden" />}
      {open && (
        <div
          ref={panel}
          role="dialog"
          style={{ "--shift": "0px" } as CSSProperties}
          aria-label="Add an industry, stock or basket"
          onKeyDown={onKey}
          className="absolute left-[var(--shift)] top-full z-30 mt-1.5 flex max-h-[min(480px,calc(100dvh-180px))] w-[420px] max-w-[calc(100vw-40px)] flex-col rounded-sm border border-btn bg-bg text-left max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:z-[160] max-sm:mt-0 max-sm:max-h-[82dvh] max-sm:w-auto max-sm:max-w-none max-sm:border-x-0 max-sm:border-b-0 max-sm:border-t-2 max-sm:pb-[env(safe-area-inset-bottom,0px)]"
        >
          <div className="relative flex flex-col gap-2.5 border-b border-line p-3">
            <div className="flex items-center justify-between gap-3 sm:hidden">
              <b className="font-display text-lg font-semibold text-ink">Add to this {tool === "pro" ? "table" : "test"}</b>
              <button type="button" onClick={() => setOpen(false)} className="btn btn-sm min-h-10 font-semibold">
                Close
              </button>
            </div>
            <input
              ref={search}
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                list.current?.scrollTo({ top: 0 });
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                const first = q.trim() && enterPick(shown, q, (i) => pickState(i, current, have, tool));
                if (first) pick(first);
              }}
              placeholder="Search an industry, stock or basket"
              autoComplete="off"
              aria-label="Search an industry, stock or basket"
              className="min-h-10 w-full rounded-sm border border-line bg-bg px-3 text-sm text-ink outline-none placeholder:text-ink-soft focus:border-accent max-sm:min-h-11 max-sm:text-base"
            />
            <p role="status" className="sr-only">
              {covered && q.trim() ? `${matched} found` : ""}
            </p>
            {full && (
              <p className="text-[13px] leading-snug text-ink-soft">
                {companies(have.size)} here already. Several picks together can hold up to {limit}, so nothing more fits.
              </p>
            )}
          </div>
          <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2">
            {!covered && <p className="p-4 text-sm text-ink-soft">{failed.covered ? "The list couldn’t load right now. Close it and try again." : "Loading…"}</p>}
            {covered && !q.trim() && <p className="border-b border-line px-3 py-2 text-[13px] leading-snug text-ink-soft">For a single stock, type its name or ticker.</p>}
            {covered && mine && !mine.signedIn && (
              <p className="border-b border-line px-3 py-2 text-[13px] leading-snug text-ink-soft">
                <Link href="/login" onClick={(e) => (e.currentTarget.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)} className="tap-y font-semibold text-ink underline underline-offset-4 hover:text-accent">
                  Sign in
                </Link>{" "}
                to add your own baskets or watchlist.
              </p>
            )}
            {covered && failed.mine && !mine && <p className="border-b border-line px-3 py-2 text-[13px] leading-snug text-ink-soft">Your baskets and watchlist couldn&rsquo;t load right now.</p>}
            {covered && shown.length === 0 && <p className="p-4 text-sm text-ink-soft">Nothing covered matches &ldquo;{q.trim()}&rdquo;.</p>}
            {shown.map((g) => (
              <section key={g.label} aria-label={g.label}>
                <b className="sticky top-0 z-[1] block border-b border-line bg-panel px-3 py-2 text-[13px] font-semibold text-ink">{g.label}</b>
                {g.items.map((i) => {
                  const state = pickState(i, current, have, tool);
                  const size = i.id.startsWith("stock:") ? i.also : companies(i.tickers.length);
                  return (
                    <button
                      key={i.id}
                      type="button"
                      data-pick
                      disabled={state !== "ok"}
                      onClick={() => pick(i)}
                      className="flex min-h-10 w-full items-baseline justify-between gap-3 border-b border-line px-3 py-2 text-left text-sm enabled:hover:bg-panel enabled:focus-visible:bg-panel disabled:cursor-not-allowed max-sm:min-h-12 max-sm:py-3"
                    >
                      <span className={"min-w-0 " + (state === "ok" ? "font-semibold text-ink" : "text-ink-soft")}>{i.name}</span>
                      <span className="flex-none text-right text-[13px] text-ink-soft">
                        {state === "added" ? "Added" : state === "inside" ? "Already here" : state === "over" && !full ? `${size} · over ${limit}` : size}
                      </span>
                    </button>
                  );
                })}
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** The picks as chips, each with a ✕, and "+ Add" after them. */
export function MixBar({ tool, lead, picks, names, known, onChange }: { tool: MixTool; /** "Comparing", "Testing". */ lead: string; picks: string[]; /** Names already known, by pick. */ names?: ReadonlyMap<string, string>; known?: string[]; onChange: (picks: string[]) => void }) {
  const unnamed = picks.some((p) => !names?.has(p));
  const lists = usePickLists(tool, { covered: unnamed, mine: unnamed && picks.some((p) => p.startsWith("basket:")) });
  const [said, setSaid] = useState("");
  const change = (next: string[], what: string) => {
    setSaid(what);
    onChange(next);
  };
  const nameOf = (id: string) => {
    const known = names?.get(id);
    if (known) return known;
    if (id === WATCHLIST) return "Your watchlist";
    const ref = id.slice(id.indexOf(":") + 1);
    if (id.startsWith("stock:")) return stockItem(lists.covered?.stocks.find(([t]) => t === ref) ?? [ref, ref]).name;
    return [...(lists.mine?.groups ?? []), ...(lists.covered?.groups ?? [])].flatMap((g) => g.items).find((i) => i.id === id)?.name ?? (lists.covered && (lists.mine || lists.failed.mine || !id.startsWith("basket:")) ? (id.startsWith("basket:") ? "A basket" : ref) : "…");
  };
  return (
    <div role="group" aria-label={lead} className="relative flex min-w-0 flex-wrap items-center gap-2">
      <span className="text-[13px] text-ink-soft">{lead}</span>
      {picks.map((id) => (
        <span key={id} className="inline-flex min-h-9 min-w-0 max-w-full items-stretch rounded-sm border border-btn bg-bg text-sm">
          <span title={nameOf(id)} className="max-w-[16rem] self-center truncate pl-3 font-semibold text-ink max-sm:max-w-[12rem]">
            {nameOf(id)}
          </span>
          <button type="button" onClick={() => {
            change(picks.filter((p) => p !== id), `${nameOf(id)} taken off`);
            toAddButton();
          }} aria-label={`Take off ${nameOf(id)}`} className="flex w-9 flex-none items-center justify-center text-ink-soft hover:text-ink pointer-coarse:min-h-10 pointer-coarse:w-10">
            <span aria-hidden>✕</span>
          </button>
        </span>
      ))}
      <AddPicks tool={tool} current={picks} known={known} onAdd={(id) => change([...picks, id], `Added. ${picks.length + 1} picks together`)} className="btn min-h-9 flex-none px-3 text-sm font-semibold pointer-coarse:min-h-10" />
      <span role="status" className="sr-only">
        {said}
      </span>
    </div>
  );
}
