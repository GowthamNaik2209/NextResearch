import Link from "next/link";
import { proStatus } from "@/lib/plans";

/** Marks a feature that belongs to Pro and opens the pricing page. A label only: it never locks anything. */
export function ProTag({ what }: { what: string }) {
  const note = `${what}: part of Pro, ${proStatus()}`;
  return (
    <Link
      href="/pricing"
      title={note}
      aria-label={note}
      // A cached page can be read after the date passes; the server's words stand until it is rebuilt.
      suppressHydrationWarning
      className="tap-target inline-flex h-6 flex-none items-center rounded-sm border border-accent px-1.5 text-xs font-semibold text-accent hover:bg-accent/10"
    >
      Pro
    </Link>
  );
}
