import type { ReactNode } from "react";
import { InfoTip } from "@/components/InfoTip";

/**
 * One block of the FII / DII view: a heading with its "i", then a line saying where the figures come
 * from and the dates they cover (every block says so), then the block itself.
 */
export function FlowCard({
  title,
  info,
  source,
  className = "",
  children,
}: {
  title: string;
  info: ReactNode;
  /** Source, dates, unit and scope, joined into one line ("NSE provisional · 25 Nov to 24 Dec 2026 · ₹ crore"). */
  source: (string | null | undefined | false)[];
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className={"flex min-w-0 flex-col gap-3 " + className}>
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{title}</h2>
          <InfoTip label={`About ${title}`}>{info}</InfoTip>
        </div>
        <p className="mt-1 text-sm text-ink-soft">{source.filter(Boolean).join(" · ")}</p>
      </div>
      {children}
    </section>
  );
}

/** What a block shows before its data has been collected for the first time. */
export function NotYet({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-ink-soft">{children}</p>;
}
