import type { ReactNode } from "react";
import Link from "next/link";

/** The Daily pages' plain message state (nothing published yet, could not be loaded): the nameplate, a line and a way on. */
export function DailyEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-page px-4 pb-16 pt-6 text-center [--daily-mast:clamp(2.125rem,9vw,5.75rem)] sm:px-5 sm:pt-8">
      <h1 className="whitespace-nowrap border-y border-t-4 border-double border-ink pb-3 pt-2 font-display text-mast font-semibold tracking-tight sm:pb-4">NextResearch Daily</h1>
      <p className="mx-auto mt-8 max-w-[60ch] text-body text-ink-soft">{children}</p>
      <p className="mt-5">
        <Link href="/daily/editions" className="btn">
          All editions
        </Link>
      </p>
    </div>
  );
}
