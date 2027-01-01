"use client";

import { PRESETS } from "@/lib/signals/strategy";
import { FIELD, ctlLabel } from "./ui";

// "Start from an idea": the ready-made rules as one dropdown in the settings row (owner, 28 Dec 2026:
// the cards pushed the results too far down). Each option names the idea and the rule; the Rules
// panel beside the results spells the picked rules out. Edited rules read as "Your own rules".
const IDEA: Record<string, string> = {
  "trend-200": "Ride the long trend",
  "golden-cross": "Ride the long trend",
  supertrend: "Ride the trend",
  "trend-top-fifth": "Follow the strongest stocks",
  "rsi-pullback": "Dips within an uptrend",
  "breakout-20": "Catch breakouts",
  "bb-squeeze": "Catch breakouts",
  "macd-adx": "Momentum turning up",
};

export function StarterCards({ active, hindsight = false, onPick }: { active: string; /** The rules on screen are hindsight rules. */ hindsight?: boolean; onPick: (id: string) => void }) {
  const note = PRESETS.find((p) => p.id === active)?.note;
  return (
    <label className="flex min-w-0 items-center gap-1.5">
      <span className={ctlLabel}>Start from an idea</span>
      <select value={active} title={note} onChange={(e) => e.target.value && onPick(e.target.value)} className={FIELD + " max-w-full min-w-0"}>
        {!active && <option value="">{hindsight ? "Hindsight rules" : "Your own rules"}</option>}
        {PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label} · {IDEA[p.id] ?? "Idea"}
          </option>
        ))}
      </select>
    </label>
  );
}
