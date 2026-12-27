"use client";

import { Suspense, useState, useSyncExternalStore, type ReactNode } from "react";
import { ProTablesView } from "@/components/protables/ProTablesView";
import { viewUrl } from "@/components/charts/industry-view-url";

// The industry page's listed companies. The table itself is drawn on the server (`children`): its
// first rows show, the rest carry data-extra and stay hidden until "See all". "See all" swaps the
// short table for the industry's Pro table (every listed company, the columns the reader picks,
// sortable), which is only loaded then. An industry with no Pro table shows every row of the same
// table instead. From tablet width the Pro table sits in a box of its own height that scrolls both
// ways; on a phone it runs down the page, its heading row stopping under the site header.

// The site header's height: where the phone table's heading row stops.
function subscribeResize(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}
const headerHeight = () => document.querySelector<HTMLElement>("header[data-hue]")?.offsetHeight ?? 0;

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
  const stickyTop = useSyncExternalStore(subscribeResize, headerHeight, () => 0);
  const more = total > shown;
  const showPro = open && pro;
  if (!more && !pro) return <Shell heading={heading}>{children}</Shell>;
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
        <h2 className={H2}>{heading}</h2>
        <div className="flex flex-wrap items-baseline gap-x-6">
          {showPro && (
            <button type="button" aria-haspopup="dialog" onClick={() => window.history.pushState({ nrView: true }, "", viewUrl("pro", slug))} className={LINK}>
              Full screen
            </button>
          )}
          <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={LINK}>
            {open ? (
              "Back to the short list"
            ) : !more ? (
              "Open the pro table"
            ) : pro ? (
              <>
                See all {total} in the pro table
              </>
            ) : (
              `See all ${total}`
            )}
          </button>
        </div>
      </div>
      {/* data-all shows the hidden rows and the footnote that goes with them. */}
      <div data-all={open} className={"group/listed flex flex-col gap-3" + (showPro ? " hidden" : "")}>
        {children}
      </div>
      {showPro && (
        <div role="region" aria-label={`Pro table: ${name}`} className="flex flex-col border-t-2 border-ink pt-3.5 sm:h-[min(78vh,760px)] sm:min-h-[480px]">
          <Suspense fallback={<p className="text-sm text-ink-soft">Loading&hellip;</p>}>
            <ProTablesView slug={slug} name={name} allFirst stickyTop={stickyTop} />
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
