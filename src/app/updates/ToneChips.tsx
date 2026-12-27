import Link from "next/link";
import type { ReactNode } from "react";
import type { Tone } from "@/lib/news-tone";
import type { Period } from "@/lib/flows/periods";
import { TONE_FILL, TONE_LABEL } from "@/components/ToneLight";
import { updatesHref, TONES } from "./controls";
import { FilterRow, OPTION, OPTION_OFF } from "./FilterRow";

// Filters the headlines by their tone. A tone with no headlines right now is shown but can't be picked.
export function ToneChips({
  counts,
  active,
  sector,
  period,
  hideMoves,
  watch,
  info,
}: {
  counts: Record<Tone, number>;
  active?: Tone;
  sector?: string;
  period?: Period;
  /** Kept when the tone changes. */
  hideMoves?: boolean;
  /** Kept too: the counts are then the watchlist companies' headlines. */
  watch?: boolean;
  /** The view's "i", beside the row. */
  info?: ReactNode;
}) {
  const total = TONES.reduce((n, t) => n + counts[t], 0);
  const chips: { tone?: Tone; label: string; n: number }[] = [{ label: "All", n: total }, ...TONES.map((tone) => ({ tone, label: TONE_LABEL[tone], n: counts[tone] }))];
  return (
    <FilterRow label="Filter by tone" after={info}>
      {chips.map((c) => {
        const on = c.tone === active;
        const body = (
          <>
            {c.tone && <span aria-hidden="true" className={"h-2.5 w-2.5 flex-none " + TONE_FILL[c.tone]} />}
            {c.label}
            <span className="num font-normal text-ink-soft">{c.n}</span>
          </>
        );
        // A tone with nothing in it can't be picked; one already picked (a shared link) stays a link.
        return c.n === 0 && !on ? (
          <span key={c.label} aria-disabled="true" className={OPTION_OFF}>
            {body}
          </span>
        ) : (
          <Link key={c.label} href={updatesHref({ sector, view: "news", tone: c.tone, hideMoves, watch, period })} scroll={false} aria-current={on ? "true" : undefined} className={OPTION}>
            {body}
          </Link>
        );
      })}
    </FilterRow>
  );
}
