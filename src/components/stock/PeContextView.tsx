import { InfoTip } from "@/components/InfoTip";
import { MethodLink } from "./MethodLink";
import { SectionHead } from "./parts";
import { BAND_LABEL, MIN_MONTHS, bandOf, fewPeersLine, peerClause, peMedianLabel, peNote, versus, type PeContext } from "@/lib/valuation/pe-context";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
const x = (v: number) => `${v.toFixed(1)}x`;

/** The bar's far end: the next round figure above `v` (1, 2, 2.5 or 5 times a power of ten), so its label is a plain number. */
export function roundUp(v: number): number {
  if (!(v > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((c) => c >= v) ?? 10 * p;
}

// Price to earnings against its own history: today's P/E on a bar from 0, with the stock's usual
// range (the middle half of its past P/Es) shaded, a tick at its own median and a dotted tick at the
// primary industry's median (a lender's or insurer's: the median of covered companies of its own
// kind). The figures are named in the key under the bar, never beside their marks, so two that sit
// close together cannot run into each other. No hooks, so the company page renders it on the server
// and the pop-up inside its client tree.
export function PeContextView({
  ctx,
  ticker,
  className = "",
  small,
  as = "h3",
}: {
  ctx: PeContext;
  /** Links the "i" note to this stock's worked example; left out on the method page itself. */
  ticker?: string;
  className?: string;
  /** A narrow column (the explorer's side panel): a smaller heading. */
  small?: boolean;
  as?: "h2" | "h3";
}) {
  const { pe, history: h, industry: ind } = ctx;
  if (pe == null || (!h && !ind)) return null;
  const hi = roundUp(Math.max(pe, ...(h ? [h.p75, h.median] : []), ...(ind ? [ind.median] : [])) * 1.08);
  const at = (v: number) => (Math.min(hi, Math.max(0, v)) / hi) * 100;
  const todayAt = at(pe);
  return (
    <section className={"flex flex-col gap-3 " + className}>
      <SectionHead
        as={as}
        small={small}
        info={
          <InfoTip label="About price to earnings in context">
            {peNote(ctx.group ?? ind?.group)}
            {ticker && <MethodLink ticker={ticker} />}
          </InfoTip>
        }
      >
        {h ? "Price to earnings against its own history" : "Price to earnings against its peers"}
      </SectionHead>
      <div role="img" aria-label={`Today ${x(pe)}${h ? `, its usual range ${x(h.p25)} to ${x(h.p75)}, its own median ${x(h.median)}` : ""}${ind ? `, ${peMedianLabel(ind).toLowerCase()} ${x(ind.median)}` : ""}`}>
        {/* The label follows the marker but never runs off either end of the bar. */}
        <div className="relative h-6">
          <span className="num absolute top-0 whitespace-nowrap text-[15px] font-semibold text-ink" style={{ left: `${todayAt}%`, transform: `translateX(-${todayAt}%)` }}>
            Today {x(pe)}
          </span>
        </div>
        <div className="relative mt-1.5 h-2.5 bg-ink/10">
          {h && <span className="absolute inset-y-0 bg-chart/40" style={{ left: `${at(h.p25)}%`, width: `${Math.max(0, at(h.p75) - at(h.p25))}%` }} />}
          {h && <span className="absolute -top-1.5 h-[22px] w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${at(h.median)}%` }} />}
          {ind && <span className="absolute -top-1.5 h-[22px] -translate-x-1/2 border-l-2 border-dotted border-ink" style={{ left: `${at(ind.median)}%` }} />}
          <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-chart" style={{ left: `${todayAt}%` }} />
        </div>
        <div className="num mt-2 flex justify-between text-sm text-ink-soft">
          <span>0x</span>
          <span>{hi}x</span>
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
        {h && (
          <li className="num">
            <span aria-hidden className="mr-1.5 inline-block h-2.5 w-4 bg-chart/40 align-baseline" />
            Usual range {x(h.p25)} to {x(h.p75)}
          </li>
        )}
        {h && (
          <li className="num">
            <span aria-hidden className="mr-1.5 inline-block h-3 w-0.5 bg-ink align-baseline" />
            Own median {x(h.median)}
          </li>
        )}
        {ind && (
          <li className="num">
            <span aria-hidden className="mr-1.5 inline-block h-3 border-l-2 border-dotted border-ink align-baseline" />
            {peMedianLabel(ind)} {x(ind.median)}
          </li>
        )}
      </ul>
      <p className="text-sm leading-relaxed text-ink-soft sm:text-[15px]">
        {h && (
          <>
            <span className="font-semibold text-ink">{BAND_LABEL[bandOf(pe, h)]}</span>: {x(pe)} is {versus(pe, h.median)} its own median since {monthYear(h.from)}.{" "}
          </>
        )}
        {ind && (
          <>
            {h ? "It" : `Today's ${x(pe)}`} is {versus(pe, ind.median)} {peerClause(ind, x(ind.median))}.{" "}
          </>
        )}
        {!ind && ctx.fewPeers && <>{fewPeersLine(ctx.fewPeers)} </>}
        {!h && <>No usual range of its own yet: that needs {MIN_MONTHS / 12} years of month-end P/Es.</>}
      </p>
    </section>
  );
}
