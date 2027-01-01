"use client";

import { useEffect, useState } from "react";
import type { MixTool } from "@/lib/mix/mix";
import type { CoveredPicks, MyPicks } from "@/lib/mix/search";
import { onSignOut } from "@/lib/on-sign-out";

// The "+ Add" list's contents: what everyone is offered, kept for the page visit, and the reader's own
// baskets and watchlist, asked for again each time the list opens (a basket may have been made since).

const covered = new Map<MixTool, CoveredPicks>();
let mine: MyPicks | null = null;
/** Goes up at each log-out, so an answer asked for before it isn't kept after. */
let visit = 0;
onSignOut(() => {
  visit++;
  mine = null;
});

async function ask<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url);
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export type PickLists = {
  covered: CoveredPicks | null;
  mine: MyPicks | null;
  /** What couldn't be read, once asked. */
  failed: { covered: boolean; mine: boolean };
  /** Ask again for what couldn't be read. */
  again: () => void;
};

/** The two lists, asked for while the caller wants them. */
export function usePickLists(tool: MixTool, want: { covered: boolean; mine: boolean }): PickLists {
  const [failed, setFailed] = useState({ covered: false, mine: false });
  // The lists live outside the component: this redraws it when one lands.
  const [, redraw] = useState(0);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!want.covered || covered.has(tool)) return;
    let live = true;
    void ask<CoveredPicks>(`/api/picks/covered?for=${tool}`).then((d) => {
      if (d) covered.set(tool, d);
      if (!live) return;
      setFailed((f) => ({ ...f, covered: !d }));
      redraw((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [tool, want.covered, tries]);
  useEffect(() => {
    if (!want.mine) return;
    let live = true;
    const asked = visit;
    void ask<MyPicks>("/api/picks/mine").then((d) => {
      if (asked !== visit) return;
      if (d) mine = d;
      if (!live) return;
      setFailed((f) => ({ ...f, mine: !d }));
      redraw((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [want.mine, tries]);
  return { covered: covered.get(tool) ?? null, mine, failed, again: () => setTries((n) => n + 1) };
}
