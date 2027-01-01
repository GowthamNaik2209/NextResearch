"use client";

import type { SavedSignal } from "@/lib/signals/saved";
import { describeStrategy } from "@/lib/signals/describe";
import { Panel } from "@/components/baskets/Panel";
import { fmtDay } from "@/lib/format";

// "My signals": every saved set of rules, newest first. Opening one loads its stock or basket with
// its rules; the switch turns its alert email on or off; × deletes it.

export function SavedPanel({ saved, current, onOpen, onAlerts, onDelete }: { saved: SavedSignal[]; current: string | null; onOpen: (s: SavedSignal) => void; onAlerts: (s: SavedSignal, on: boolean) => void; onDelete: (s: SavedSignal) => void }) {
  return (
    <Panel title={`My strategies · ${saved.length}`} info="Rules you saved, one set per stock or basket. They open where you left them. With the email switch on, you get an email when a saved rule is met on a close.">
      {saved.length ? (
        <ul className="flex flex-col">
          {saved.map((s) => {
            const on = s.id === current;
            return (
              <li key={s.id} className={"flex items-start gap-2 border-b border-line px-2.5 py-2 last:border-b-0 " + (on ? "bg-panel" : "")}>
                <button type="button" onClick={() => onOpen(s)} className="min-w-0 flex-1 text-left">
                  <span className="block text-[13px]/[18px] font-semibold text-ink">
                    {s.name}
                    <span className="ml-1 font-normal text-ink-soft">
                      {s.scope === "stock" ? s.target : "basket"}
                      {s.strategy.found ? " · hindsight rules" : ""}
                    </span>
                  </span>
                  <span className="line-clamp-2 block text-[13px] leading-snug text-ink-soft">{describeStrategy(s.strategy).entry}</span>
                  <span className="num block text-[13px] text-ink-soft">saved {fmtDay(s.updatedAt, { short: true })}</span>
                </button>
                <label className="flex min-h-8 flex-none items-center gap-1 text-[13px] font-semibold text-ink-soft" title={s.strategy.found ? "Hindsight rules have no email alerts" : "Email me when these rules are met on a close"}>
                  <input type="checkbox" checked={s.alerts} disabled={!!s.strategy.found && !s.alerts} onChange={(e) => onAlerts(s, e.target.checked)} className="size-4 accent-[var(--accent)]" />
                  Email
                </label>
                <button type="button" onClick={() => onDelete(s)} aria-label={`Delete saved strategy for ${s.name}`} className="inline-flex min-h-8 min-w-8 flex-none items-center justify-center rounded-sm border border-btn text-ink-soft hover:text-ink pointer-coarse:min-h-10 pointer-coarse:min-w-10">
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-3 py-3 text-[13px]/[18px] text-ink-soft">Save the rules for a stock or basket and they open where you left them next time. Turn on its email to hear when they trigger.</p>
      )}
    </Panel>
  );
}
