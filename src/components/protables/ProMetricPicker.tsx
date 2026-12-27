"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { PRO_GROUPS, PRO_METRICS, type ProGroupId } from "@/lib/protables/catalogue";
import { addChip, removeChip, type ProPref } from "@/lib/protables/state";

// Pro tables: "+ Add metrics" and its list. Searchable; group tabs scroll sideways; each group has a
// heading that stays at the top while its metrics scroll under it. Ticking a metric adds its chip and
// column; unticking removes the chip. A metric with no figure for any company in this industry is
// listed greyed ("none in this industry") unless it is already picked, so it can still be unticked.
// An outside tap or Esc closes the list (Esc only the list, not the full-screen view around it).
// On a phone the list is a sheet across the bottom of the screen, over a dimmed page, with taller rows;
// the search box is not focused on opening there, so the keyboard does not cover the list.

type Tab = "all" | ProGroupId;
const TABS: { id: Tab; name: string }[] = [{ id: "all", name: "All" }, ...PRO_GROUPS];

export function ProMetricPicker({ pref, onChange, none, className }: { pref: ProPref; onChange: (p: ProPref) => void; none: ReadonlySet<string>; className: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (!window.matchMedia("(max-width: 639px)").matches) search.current?.focus();
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const picked = new Set(pref.chips.map((c) => c.id));
  const needle = q.trim().toLowerCase();
  const groups = PRO_GROUPS.filter((g) => tab === "all" || tab === g.id)
    .map((g) => ({ g, ms: PRO_METRICS.filter((m) => m.group === g.id && (!needle || `${m.label} ${m.note} ${g.name}`.toLowerCase().includes(needle))) }))
    .filter((x) => x.ms.length);

  const tick = (id: string, on: boolean) => {
    onChange(on ? addChip(pref, id) : removeChip(pref, id));
    track("pro_table_metric", { metric: id, on });
  };

  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)} className={className}>
        + Add metrics
      </button>
      {open && <div aria-hidden onClick={() => setOpen(false)} className="fixed inset-0 z-[159] bg-black/45 sm:hidden" />}
      {open && (
        <div
          role="dialog"
          aria-label="Add metrics"
          className="absolute left-0 top-full z-30 mt-1.5 flex max-h-[min(540px,calc(100dvh-180px))] w-[560px] max-w-[calc(100vw-40px)] flex-col rounded-sm border border-btn bg-bg max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:z-[160] max-sm:mt-0 max-sm:max-h-[82dvh] max-sm:w-auto max-sm:max-w-none max-sm:border-x-0 max-sm:border-b-0 max-sm:border-t-2 max-sm:pb-[env(safe-area-inset-bottom,0px)]"
        >
          <div className="flex flex-col gap-2.5 border-b border-line p-3">
            <div className="flex items-center justify-between gap-3 sm:hidden">
              <b className="font-display text-lg font-semibold text-ink">Add metrics</b>
              <button type="button" onClick={() => setOpen(false)} className="btn btn-sm min-h-10 font-semibold">
                Done
              </button>
            </div>
            <input
              ref={search}
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                if (e.target.value) setTab("all");
              }}
              placeholder="Search metrics, e.g. ROCE, 200, promoter, RSI"
              autoComplete="off"
              aria-label="Search metrics"
              className="min-h-10 w-full rounded-sm border border-line bg-bg px-3 text-sm text-ink max-sm:min-h-11 max-sm:text-base outline-none placeholder:text-ink-soft focus:border-accent"
            />
            <div role="tablist" aria-label="Metric groups" className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => {
                    setTab(t.id);
                    list.current?.scrollTo({ top: 0 });
                  }}
                  className="seg flex-none max-sm:min-h-10"
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
          <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2">
            {groups.length === 0 && <p className="p-4 text-sm text-ink-soft">No metric matches “{q.trim()}”.</p>}
            {groups.map(({ g, ms }) => (
              <section key={g.id} aria-label={g.name}>
                <div className="sticky top-0 z-[1] flex items-baseline justify-between gap-3 border-b border-line bg-panel px-3 py-2">
                  <b className="flex-none text-[13px] font-semibold text-ink">{g.name}</b>
                  <span className="text-right text-[13px] leading-snug text-ink-soft">{g.question}</span>
                </div>
                {ms.map((m) => {
                  const on = picked.has(m.id);
                  const na = none.has(m.id) && !on;
                  return (
                    <label
                      key={m.id}
                      className={"flex items-start gap-2.5 border-b border-line px-3 py-2 max-sm:gap-3 max-sm:py-3 " + (na ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-panel")}
                    >
                      <input type="checkbox" checked={on} disabled={na} onChange={(e) => tick(m.id, e.target.checked)} className="mt-[3px] size-4 flex-none accent-accent max-sm:size-5" />
                      <span className="min-w-0">
                        <span className="text-sm font-semibold text-ink">{m.label}</span>
                        {m.pass && <span className="ml-1.5 inline-block rounded-sm border border-line px-1.5 text-[13px] font-medium text-accent">⏷ filter</span>}
                        {none.has(m.id) && <span className="ml-1.5 inline-block rounded-sm border border-line px-1.5 text-[13px] font-medium text-ink-soft">none in this industry</span>}
                        <span className="block text-[13px] leading-snug text-ink-soft">{m.note}</span>
                      </span>
                    </label>
                  );
                })}
              </section>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-[13px] text-ink-soft">
            <span>
              {pref.chips.length} picked · {pref.chips.filter((c) => c.on).length} shown
            </span>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-sm font-semibold max-sm:hidden">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
