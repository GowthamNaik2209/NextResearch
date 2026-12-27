import type { ReactNode } from "react";

// The building blocks of the method pages (/baskets/projections, /baskets/signals): headings,
// paragraphs, formula boxes and tables that scroll sideways inside their own box on a phone.
export function H2({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-20 border-t border-ink pt-3 font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">
      {children}
    </h2>
  );
}
export const H3 = ({ id, children }: { id?: string; children: ReactNode }) => (
  <h3 id={id} className="scroll-mt-20 text-base font-semibold text-ink">
    {children}
  </h3>
);
export const P = ({ children }: { children: ReactNode }) => <p className="max-w-3xl text-[15px] leading-relaxed text-ink-soft">{children}</p>;
export const B = ({ children }: { children: ReactNode }) => <b className="text-ink">{children}</b>;
export const Note = ({ children }: { children: ReactNode }) => <p className="max-w-3xl text-[13px] leading-relaxed text-ink-soft">{children}</p>;
export const Formula = ({ children }: { children: ReactNode }) => (
  <p className="max-w-3xl overflow-x-auto border-l-2 border-ink bg-panel px-3 py-2 font-mono text-[13px] leading-relaxed text-ink">{children}</p>
);
export const Bullets = ({ children }: { children: ReactNode }) => <ul className="flex max-w-3xl list-disc flex-col gap-1 pl-5 text-[15px] leading-relaxed text-ink-soft">{children}</ul>;
/** `hide`: a column left out on a phone, so the ones that matter fit. */
export const Th = ({ children, left, hide }: { children: ReactNode; left?: boolean; hide?: boolean }) => (
  <th scope="col" className={"whitespace-nowrap px-2 py-1.5 font-semibold " + (left ? "text-left" : "text-right") + (hide ? " max-sm:hidden" : "")}>
    {children}
  </th>
);
export const Td = ({ children, left, tone, wrap, hide }: { children: ReactNode; left?: boolean; tone?: number; wrap?: boolean; hide?: boolean }) => (
  <td
    className={
      (wrap ? "" : "whitespace-nowrap ") +
      "px-2 py-1.5 num " +
      (left ? "text-left font-sans" : "text-right") +
      (tone == null ? "" : tone >= 0 ? " text-pos" : " text-danger") +
      (hide ? " max-sm:hidden" : "")
    }
  >
    {children}
  </td>
);
/** A table that scrolls sideways inside its own box on a phone, never the page. `tall`: a long list
 * that also scrolls down between two rules, its column labels staying in view. As wide as the text column. */
export const Table = ({ min, head, children, tall }: { min: string; head: ReactNode; children: ReactNode; tall?: boolean }) => (
  <div className={"max-w-3xl overflow-x-auto" + (tall ? " max-h-[28rem] overflow-y-auto border-t border-b border-line border-t-ink" : "")}>
    <table className={`w-full ${min} border-collapse text-[13px]/[18px]`}>
      <thead className={"border-b border-ink text-[13px] text-ink-soft" + (tall ? " sticky top-0 z-10 bg-bg shadow-[0_1px_0_var(--ink)]" : "")}>
        <tr>{head}</tr>
      </thead>
      <tbody className="text-ink">{children}</tbody>
    </table>
  </div>
);
export const Row = ({ children, last }: { children: ReactNode; last?: boolean }) => <tr className={last ? "" : "border-b border-line"}>{children}</tr>;
