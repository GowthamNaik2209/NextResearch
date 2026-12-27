import type { ReactNode } from "react";

/**
 * A row of filter options, as text tabs: the chosen one is underlined. The row wraps onto a second
 * line where the options do not fit (a phone), so none is ever off screen. `after` stays put at its
 * end (the "i").
 */
export function FilterRow({ label, children, after }: { label: string; children: ReactNode; after?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <nav aria-label={label} className="flex min-w-0 flex-wrap gap-x-5 sm:gap-x-6">
        {children}
      </nav>
      {after && <div className="flex min-h-10 flex-none items-center">{after}</div>}
    </div>
  );
}

/** The look of one option: underlined when chosen; greyed, and not a link, when it would show nothing. */
export const OPTION = "tab gap-1.5";
export const OPTION_OFF = OPTION + " pointer-events-none opacity-60";
