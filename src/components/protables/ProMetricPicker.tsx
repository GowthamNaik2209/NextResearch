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
    search.current?.focus();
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
      {open && (
        <div
          role="dialog"
          aria-label="Add metrics"
          className="absolute left-0 top-full z-30 mt-1.5 flex max-h-[min(540px,calc(100dvh-180px))] w-[560px] max-w-[calc(100vw-40px)] flex-col rounded-xl border border-line bg-panel shadow-[0_18px_50px_rgba(0,0,0,.35)]"
        >
          <div className="flex flex-col gap-2 border-b border-line p-2.5">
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
              className="min-h-9 w-full rounded-lg border border-line bg-bg px-2.5 text-[13px] text-ink outline-none focus:border-accent"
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
                  className={
                    "min-h-[26px] flex-none whitespace-nowrap rounded-full border px-2.5 text-[11.5px] font-semibold transition pointer-coarse:min-h-8 " +
                    (tab === t.id ? "border-accent bg-accent text-bg" : "border-btn text-ink-soft hover:text-ink")
                  }
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
          <div ref={list} className="min-h-0 flex-1 overflow-y-auto pb-2">
            {groups.length === 0 && <p className="p-4 text-sm text-ink-soft">No metric matches “{q.trim()}”.</p>}
            {groups.map(({ g, ms }) => (
              <section key={g.id} aria-label={g.name}>
                <div className="sticky top-0 z-[1] flex items-baseline justify-between gap-2 border-b border-line bg-panel-2 px-3 py-1.5">
                  <b className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">{g.name}</b>
                  <span className="text-right text-[11px] italic text-ink-soft">{g.question}</span>
                </div>
                {ms.map((m) => {
                  const on = picked.has(m.id);
                  const na = none.has(m.id) && !on;
                  return (
                    <label
                      key={m.id}
                      className={"flex items-start gap-2.5 border-b border-line/50 px-3 py-[7px] " + (na ? "cursor-not-allowed opacity-55" : "cursor-pointer hover:bg-accent/5")}
                    >
                      <input type="checkbox" checked={on} disabled={na} onChange={(e) => tick(m.id, e.target.checked)} className="mt-[3px] size-[15px] flex-none accent-accent" />
                      <span className="min-w-0">
                        <span className="text-[13px] font-semibold text-ink">{m.label}</span>
                        {m.pass && <span className="ml-1.5 inline-block rounded border border-current px-1 align-[1px] font-mono text-[9.5px] font-semibold text-accent">⏷ filter</span>}
                        {none.has(m.id) && <span className="ml-1.5 inline-block rounded border border-current px-1 align-[1px] font-mono text-[9.5px] font-semibold text-ink-soft">none in this industry</span>}
                        <span className="block text-[11.5px] text-ink-soft">{m.note}</span>
                      </span>
                    </label>
                  );
                })}
              </section>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2 text-xs text-ink-soft">
            <span>
              {pref.chips.length} picked · {pref.chips.filter((c) => c.on).length} shown
            </span>
            <button type="button" onClick={() => setOpen(false)} className="min-h-[30px] rounded-lg border border-btn bg-panel-2 px-3 text-[13px] font-semibold text-ink hover:bg-accent/10">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
