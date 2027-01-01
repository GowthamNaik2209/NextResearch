import type { Hindsight } from "@/lib/signals/hindsight";
import { fmtDay, signedPct } from "@/lib/format";
import { Badge, num } from "./ui";

// Over the results of hindsight rules (docs/SIGNALS.md section 4d): what they are, and how the year
// before's held up. The label shows wherever such rules open (Strategy.found); the check and the count
// only after a search on this visit, which is where they come from.

/** "7.5 million", "640,000". */
const count = (n: number) => (n >= 1e6 ? `${num(n / 1e6)} million` : (Math.round(n / 1000) * 1000).toLocaleString("en-IN"));

/** How the year before's rules held up, in words: the page and the PDF say the same. */
export const heldUp = (p: NonNullable<Hindsight["prior"]>) =>
  `The same search a year earlier found rules that made ${signedPct(p.then, 1)} in that year, then ${signedPct(p.after, 1)} in the year after, when holding made ${signedPct(p.hold, 1)}.`;
export const NO_PRIOR = "This stock has no earlier year of prices that can be searched, so there is no check of how such rules held up.";

export function HindsightNote({ found, search }: { /** The last close the rules were found on. */ found: string; search: Hindsight | null }) {
  const p = search?.prior;
  return (
    <div className="flex flex-col gap-1 border-l-2 border-amber bg-panel px-3 py-2 text-[13px]/[18px] text-ink">
      <p>
        <span className="mr-1.5 inline-block">
          <Badge kind="warn">Found in hindsight</Badge>
        </span>
        The rules with the highest return {search ? `from ${fmtDay(search.from, { short: true })} to ${fmtDay(search.to, { short: true })}` : `over up to a year ending ${fmtDay(found, { short: true })}`}
        {search ? `, out of ${count(search.tried)} combinations tried` : ""}, found by looking back. They may not work again. Not investment advice.
      </p>
      {search &&
        (p ? (
          <p className="num">
            <span className="font-semibold">Did it hold up?</span> {heldUp(p)}
          </p>
        ) : (
          <p className="text-ink-soft">{NO_PRIOR}</p>
        ))}
    </div>
  );
}
