"use client";

// The steps table of an industry page with the revenue bar above it. The bar splits the covered
// companies' latest-year revenue across the steps (industry-page.ts stepPool). Pointing at a slice
// names it; picking one (tap, click or Enter) brings that step to the top of the table below, and
// picking it again puts the table back in the map's order. The rows themselves are rendered on the
// server and handed in, so the table reads the same with scripts off.
import { Fragment, useState, type ReactNode } from "react";

export type PoolSlice = {
  zone: string;
  label: string;
  color: string;
  share: number;
  value: string;
};
export type StepRows = {
  id: string;
  heading: ReactNode;
  rows: { id: string; node: ReactNode }[];
};

const pct = (share: number) =>
  `${share * 100 >= 10 ? Math.round(share * 100) : (share * 100).toFixed(1)}%`;

export function StepsTable({
  pool,
  year,
  head,
  groups,
}: {
  pool: PoolSlice[] | null;
  year: string | null;
  head: ReactNode;
  groups: StepRows[];
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const shown = pool?.find((s) => s.zone === (hover ?? picked)) ?? null;
  const pickedRow = picked
    ? groups.flatMap((g) => g.rows).find((r) => r.id === picked)
    : undefined;

  return (
    <>
      {pool && (
        <div className="sr flex flex-col gap-2">
          <p className="text-sm text-ink-soft">Revenue of the covered companies by step{year ? `, ${year}` : ""}</p>
          <div
            role="group"
            aria-label="Revenue share by step"
            className="flex h-9 w-full gap-px overflow-hidden rounded-sm"
            onMouseLeave={() => setHover(null)}
          >
            {pool.map((s) => (
              <button
                key={s.zone}
                type="button"
                aria-pressed={picked === s.zone}
                aria-label={`${s.label}: ${pct(s.share)} of revenue, ${s.value}`}
                title={`${s.label}: ${pct(s.share)}`}
                onMouseEnter={() => setHover(s.zone)}
                onFocus={() => setHover(s.zone)}
                onBlur={() => setHover(null)}
                onClick={() => {
                  setPicked(picked === s.zone ? null : s.zone);
                  setHover(null);
                }}
                className={
                  "h-full min-w-[6px] transition-opacity " +
                  ((hover ?? picked) && (hover ?? picked) !== s.zone
                    ? "opacity-40"
                    : "opacity-100")
                }
                style={{ flexGrow: s.share, flexBasis: 0, background: s.color }}
              />
            ))}
          </div>
          {/* One line, always there, so the table below never jumps when a slice is named. */}
          <p aria-live="polite" className="min-h-11 text-sm sm:min-h-6">
            {shown ? (
              <>
                <span
                  aria-hidden
                  className="mr-2 inline-block size-2.5 rounded-[1px] align-baseline"
                  style={{ background: shown.color }}
                />
                <span className="font-semibold text-ink">{shown.label}</span>
                <span className="text-ink-soft">
                  {" "}
                  · {pct(shown.share)} of revenue · {shown.value}
                </span>
              </>
            ) : (
              <span className="text-ink-soft">
                Pick a slice and deep dive.
              </span>
            )}
          </p>
        </div>
      )}
      <div className="sr relative overflow-x-auto">
        <table className="ruled border-t-2 border-ink max-sm:block">
          {head}
          {pickedRow && (
            <tbody className="max-sm:block">
              <tr className="max-sm:block">
                <td colSpan={3} className="pt-5! max-sm:block">
                  <span className="eyebrow">Picked on the bar</span>{" "}
                  <button
                    type="button"
                    onClick={() => setPicked(null)}
                    className="tap-y ml-2 text-sm text-ink-soft underline decoration-1 underline-offset-4 hover:text-accent"
                  >
                    Back
                  </button>
                </td>
              </tr>
              <Fragment key={pickedRow.id}>{pickedRow.node}</Fragment>
            </tbody>
          )}
          {groups.map((g) => {
            const rows = g.rows.filter((r) => r.id !== picked);
            return rows.length === 0 ? null : (
              <tbody key={g.id} className="max-sm:block">
                {g.heading}
                {rows.map((r) => (
                  <Fragment key={r.id}>{r.node}</Fragment>
                ))}
              </tbody>
            );
          })}
        </table>
      </div>
    </>
  );
}
