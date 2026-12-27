"use client";

import type { ReactNode } from "react";
import { viewUrl, type ViewId } from "@/components/charts/industry-view-url";

// Opens one of the industry's full-screen views (Stock heatmap, Industry pools, Pro tables) from a
// link on the page. It only sets ?view=&sector= on a history entry of its own, as the views' own
// buttons do (charts/IndustryHeatmap.tsx, whose host on the page draws the view), so Back closes it.
export function OpenView({ view, slug, className = "", children }: { view: ViewId; slug: string; className?: string; children: ReactNode }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => window.history.pushState({ nrView: true }, "", viewUrl(view, slug))} className={className}>
      {children}
    </button>
  );
}
