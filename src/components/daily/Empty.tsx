import type { ReactNode } from "react";
import Link from "next/link";

/** The Daily pages' plain message state (nothing published yet, could not be loaded): a title, a line and a way on. */
export function DailyEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-page px-4 py-16 text-center sm:px-5">
      <h1 className="font-display text-mast font-bold tracking-tight">NextResearch Daily</h1>
      <p className="mx-auto mt-4 max-w-[60ch] text-body text-ink-soft">{children}</p>
      <p className="mt-4">
        <Link href="/daily/editions" className="tap-target inline-block rounded-full border border-accent px-4 py-2 text-label font-medium text-accent hover:underline">
          All editions
        </Link>
      </p>
    </div>
  );
}
