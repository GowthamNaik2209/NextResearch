"use client";

import { Suspense, useState, useSyncExternalStore, type ReactNode } from "react";
import { ProTablesView } from "@/components/protables/ProTablesView";
import { viewUrl } from "@/components/charts/industry-view-url";

// The industry page's listed companies. The table itself is drawn on the server (`children`): its
// first rows show, the rest carry data-extra and stay hidden until "See all". From tablet width,
// "See all" swaps the short table for the industry's Pro table (every listed company, the columns
// the reader picks, sortable); on a phone, where Pro tables isn't offered, it shows every row of the
// same table instead.

const WIDE = "(min-width: 640px)";
function subscribeWide(onChange: () => void) {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

const H2 = "font-display text-[28px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[38px]";
const LINK = "min-h-11 font-semibold underline decoration-1 underline-offset-4 hover:text-accent";

export function ListedCompanies({
  slug,
  name,
  heading,
  total,
  shown,
  pro,
  children,
}: {
  slug: string;
  name: string;
  heading: string;
  /** Listed companies in all, and how many the short table shows. */
  total: number;
  shown: number;
  /** The industry has a Pro table. */
  pro: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  // The Pro table is only built (and fetched) at tablet width and up.
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
  const more = total > shown;
  const showPro = open && pro;
  if (!more && !pro) return <Shell heading={heading}>{children}</Shell>;
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
        <h2 className={H2}>{heading}</h2>
        <div className="flex flex-wrap items-baseline gap-x-6">
          {showPro && (
            <button type="button" aria-haspopup="dialog" onClick={() => window.history.pushState({ nrView: true }, "", viewUrl("pro", slug))} className={LINK + " hidden sm:inline-block"}>
              Full screen
            </button>
          )}
          <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={LINK + (more ? "" : " hidden sm:inline-block")}>
            {open ? (
              "Back to the short list"
            ) : !more ? (
              "Open the pro table"
            ) : pro ? (
              <>
                See all {total}
                <span className="hidden sm:inline"> in the pro table</span>
              </>
            ) : (
              `See all ${total}`
            )}
          </button>
        </div>
      </div>
      {/* data-all shows the hidden rows and the footnote that goes with them. */}
      <div data-all={open} className={"group/listed flex flex-col gap-3" + (showPro ? " sm:hidden" : "")}>
        {children}
      </div>
      {showPro && wide && (
        <div role="region" aria-label={`Pro table: ${name}`} className="hidden h-[min(78vh,760px)] min-h-[480px] flex-col border-t-2 border-ink pt-3.5 sm:flex">
          <Suspense fallback={<p className="text-sm text-ink-soft">Loading&hellip;</p>}>
            <ProTablesView slug={slug} name={name} allFirst />
          </Suspense>
        </div>
      )}
    </>
  );
}

function Shell({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <>
      <h2 className={H2}>{heading}</h2>
      <div className="flex flex-col gap-3">{children}</div>
    </>
  );
}
