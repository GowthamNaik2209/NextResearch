import { EXPOSURE_STRENGTH_LABEL, type ExposureStrength } from "@/lib/sector-content/core";

// The pieces the stock pop-up and the company page lay their sections out with: a serif section
// heading, the ruled key-figures table, the share-of-business marks and the 52-week range bar.
// No hooks, so the company page renders them on the server.

type HeadingTag = "h2" | "h3" | "h4";

/** A section's heading, with its one "i" button beside it and a soft line under it. */
export function SectionHead({
  as: Tag = "h3",
  children,
  info,
  sub,
  small,
  aside,
}: {
  as?: HeadingTag;
  children: React.ReactNode;
  /** The section's one InfoTip. */
  info?: React.ReactNode;
  /** A soft line under the heading (what the figures are dated). */
  sub?: React.ReactNode;
  /** A narrow column (the explorer's side panel): a smaller heading. */
  small?: boolean;
  /** A link on the heading's line, at the far end. */
  aside?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <div className="flex min-w-0 items-center gap-2">
          <Tag className={"font-display font-semibold leading-tight tracking-tight text-ink " + (small ? "text-lg" : "text-xl sm:text-[22px]")}>{children}</Tag>
          {info}
        </div>
        {aside}
      </div>
      {sub && <p className="mt-1 text-sm text-ink-soft">{sub}</p>}
    </div>
  );
}

export type FigureRow = {
  label: string;
  /** What the figure is for (its year) or why it is missing; a short one joins the label, a long one sits under it. */
  sub?: string;
  value: React.ReactNode;
  /** A text colour for the value (a gain or a loss); the ink colour without it. */
  tone?: string;
  /** The value is a short note, not a figure ("Not meaningful for lenders"). */
  note?: boolean;
  title?: string;
};

const SHORT_SUB = /^(FY|CY)\d{2}$/;

/** Label and figure, one ruled row each. */
export function KeyFigures({ rows, className = "" }: { rows: FigureRow[]; className?: string }) {
  return (
    <table className={"ruled border-t-2 border-ink " + className}>
      <tbody>
        {rows.map((r) => {
          const joined = r.sub && SHORT_SUB.test(r.sub);
          return (
            <tr key={r.label}>
              <td className="text-ink">
                {r.label}
                {joined && `, ${r.sub}`}
                {r.sub && !joined && <span className="block text-[13px] leading-snug text-ink-soft">{r.sub}</span>}
              </td>
              <td className={"r align-top " + (r.note ? "max-w-[11rem] text-[13px] leading-snug text-ink-soft" : "num whitespace-nowrap font-semibold " + (r.tone ?? "text-ink"))} title={r.title}>
                {r.value}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** How much of the company's business a link is: three squares, filled for high, two for medium, one for low. */
export function ShareMarks({ strength }: { strength: ExposureStrength }) {
  const n = strength === "high" ? 3 : strength === "medium" ? 2 : 1;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden className="inline-flex gap-[3px]">
        {[0, 1, 2].map((i) => (
          <span key={i} className={"inline-block h-[11px] w-[11px] " + (i < n ? "bg-ink" : "bg-ink/20")} />
        ))}
      </span>
      {EXPOSURE_STRENGTH_LABEL[strength]}
    </span>
  );
}

/** A bar from `low` to `high` with a round marker at `pos` (0 to 1); no marker when `pos` is null. */
export function RangeBar({ pos, low, high, label }: { pos: number | null; low: string; high: string; label: string }) {
  return (
    <div role="img" aria-label={label}>
      <div className="relative h-2.5 bg-ink/10">
        {pos != null && <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg bg-chart" style={{ left: `${pos * 100}%` }} />}
      </div>
      <div className="num mt-1.5 flex justify-between text-sm text-ink-soft">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}

/** The soft-grey band a view ends on: where its figures come from and their dates. `bleed`: out to the pop-up sheet's edges and its foot. */
export function SourceLine({ children, className = "", bleed = false }: { children: React.ReactNode; className?: string; bleed?: boolean }) {
  return <p className={"bg-panel text-[13px] leading-relaxed text-ink-soft sm:text-sm " + (bleed ? "-mx-4 -mb-8 px-4 py-4 sm:-mx-8 sm:px-8 sm:py-5 " : "px-4 py-3.5 ") + className}>{children}</p>;
}
