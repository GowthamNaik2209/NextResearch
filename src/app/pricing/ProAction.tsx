"use client";

import { useEffect, useState, type ReactNode } from "react";
import { fetchAccess } from "@/lib/plan-client";
import { planLine, type Access } from "@/lib/plans";

/** Pro's button once the plan limits are on: an account that already has Pro sees its plan instead. The page itself is cached. */
export function ProAction({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<Access | null>(null);
  useEffect(() => {
    let on = true;
    void fetchAccess().then((a) => on && setAccess(a));
    return () => {
      on = false;
    };
  }, []);
  if (!access?.enforced || !access.pro) return <>{children}</>;
  return <p className="flex min-h-10 items-center justify-center border border-line bg-panel px-3 text-center text-sm font-semibold text-ink">You have {planLine(access)}</p>;
}
