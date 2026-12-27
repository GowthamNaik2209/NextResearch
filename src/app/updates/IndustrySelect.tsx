"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_PERIOD, type Period } from "@/lib/flows/periods";
import { updatesHref, type UpdatesView } from "./controls";

type Option = { slug: string; name: string; group: "Industries" | "Policies" | "Indices" };

// The industry picker on /updates: a native select (a phone opens its own picker, which shows the
// long names in full). Picking one reloads the page for it in place; without JavaScript the form's
// Show button does the same.
export function IndustrySelect({ options, active, view, period }: { options: Option[]; active?: string; view: UpdatesView; /** Kept when the industry changes. */ period?: Period }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const groups = (["Industries", "Policies", "Indices"] as const).map((g) => [g, options.filter((o) => o.group === g)] as const).filter(([, os]) => os.length > 0);

  return (
    <form method="get" action="/updates" className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto sm:min-w-[17rem] sm:max-w-sm">
      {view !== "news" && <input type="hidden" name="view" value={view} />}
      {period && period !== DEFAULT_PERIOD && <input type="hidden" name="period" value={period} />}
      <label htmlFor="sector" className="text-sm text-ink-soft">
        Industry, policy or index
      </label>
      <select
        id="sector"
        name="sector"
        defaultValue={active ?? ""}
        aria-busy={pending}
        onChange={(e) => {
          const sector = e.target.value || undefined;
          start(() => router.replace(updatesHref({ sector, view, period }), { scroll: false }));
        }}
        className={"h-[46px] w-full cursor-pointer truncate rounded-sm border border-ink bg-bg pl-3 text-base text-ink hover:border-accent " + (pending ? "opacity-70" : "")}
      >
        <option value="">All industries and indices</option>
        {groups.map(([g, os]) => (
          <optgroup key={g} label={g}>
            {os.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <noscript>
        <button type="submit" className="btn btn-sm mt-1 self-start">
          Show
        </button>
      </noscript>
    </form>
  );
}
