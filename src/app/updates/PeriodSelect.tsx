"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PERIODS, PERIOD_LABEL, type Period } from "@/lib/flows/periods";
import { updatesHref } from "./controls";

// The FII / DII view's period: one choice for every block. Picking one reloads the view in place;
// without JavaScript the form's Show button does the same.
export function PeriodSelect({ period, sector }: { period: Period; sector?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form method="get" action="/updates" className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <input type="hidden" name="view" value="flows" />
      {sector && <input type="hidden" name="sector" value={sector} />}
      <label htmlFor="period" className="text-sm text-ink-soft">
        Period
      </label>
      <select
        id="period"
        name="period"
        defaultValue={period}
        aria-busy={pending}
        onChange={(e) => start(() => router.replace(updatesHref({ sector, view: "flows", period: e.target.value as Period }), { scroll: false }))}
        className={"h-10 cursor-pointer rounded-sm border border-ink bg-bg pl-3 text-base text-ink hover:border-accent sm:text-[15px] " + (pending ? "opacity-70" : "")}
      >
        {PERIODS.map((p) => (
          <option key={p} value={p}>
            {p} · {PERIOD_LABEL[p]}
          </option>
        ))}
      </select>
      <span role="status" className="text-[13px] text-ink-soft">
        {pending ? "Updating…" : ""}
      </span>
      <noscript>
        <button type="submit" className="btn btn-sm">
          Show
        </button>
      </noscript>
    </form>
  );
}
