"use client";

import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { mixHref, parseMix } from "@/lib/mix/mix";
import { MixBar } from "@/components/mix/AddPicks";
import { headerHeight, subscribeResize } from "@/lib/header-height";
import { ProTablesView } from "./ProTablesView";

// The Pro table of the picks in the page's link (/pro-tables/compare). Adding or taking one off
// rewrites the link in place, so Back leaves the page rather than stepping through every change. (The
// state passed is null: given its own history state back, Next takes the call for its own and doesn't
// redraw the page.) It opens with every company showing: one picked by name mustn't be missing because a
// filter chip kept from another table left it out; Apply is beside the count.
export function MixTable() {
  const mix = parseMix(useSearchParams().get("mix"));
  const stickyTop = useSyncExternalStore(subscribeResize, headerHeight, () => 0);
  const change = (picks: string[]) => window.history.replaceState(null, "", mixHref(picks));
  if (!mix.length)
    return (
      <div className="flex min-h-[480px] flex-col gap-3">
        <MixBar tool="pro" lead="Comparing" picks={[]} onChange={change} />
        <p className="text-sm text-ink-soft">Nothing picked yet. Add an industry, a stock, one of your baskets or your watchlist.</p>
      </div>
    );
  return (
    <div className="flex flex-col sm:h-[max(560px,calc(100dvh-190px))]">
      <ProTablesView slug="mix" name="your picks" mix={mix} onMix={change} allFirst stickyTop={stickyTop} />
    </div>
  );
}
