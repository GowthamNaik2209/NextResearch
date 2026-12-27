"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { FollowIndustryButton } from "./FollowIndustryButton";
import { HIDE_WHEN_HINTED_IN } from "@/lib/auth-hint";
import { signedPct } from "@/lib/format";
import { toneText } from "./flows/parts";

// Phones only: tapping an industry or policy tile (home page) or card (Analysis) opens this sheet
// instead of leaving the page: what it is, who supplies it (its supply-chain systems, each opening
// the 3D map there), and the next steps - follow it, make a basket from it, open the map or the
// overview. Wider screens keep the plain links. A visitor who isn't signed in also sees the
// three-step line (pick an industry, see who supplies it, track it).

export type SheetIndustry = {
  slug: string;
  name: string;
  word: "industry" | "policy";
  zones: { id: string; label: string }[];
};
type Figure = { value: number | null; period: string } | undefined;
/** Opens the sheet for `slug`; false (nothing opened) when it has no sheet, e.g. an index. */
type Open = (slug: string, figure?: Figure) => boolean;

const Ctx = createContext<Open | null>(null);
const PHONE = "(max-width: 767.98px)";
const ZONES_SHOWN = 6;

export function IndustrySheetProvider({ items, children }: { items: SheetIndustry[]; children: ReactNode }) {
  const bySlug = useMemo(() => new Map(items.map((i) => [i.slug, i])), [items]);
  const [open, setOpen] = useState<{ item: SheetIndustry; figure: Figure; path: string } | null>(null);
  const pathname = usePathname();
  const show = useCallback<Open>(
    (slug, figure) => {
      const item = bySlug.get(slug);
      if (item) setOpen({ item, figure, path: pathname });
      return !!item;
    },
    [bySlug, pathname],
  );
  // Leaving the page (a link in the sheet) closes it.
  const current = open && open.path === pathname ? open : null;

  return (
    <Ctx.Provider value={show}>
      {children}
      {current && <Sheet item={current.item} figure={current.figure} onClose={() => setOpen(null)} />}
    </Ctx.Provider>
  );
}

/**
 * Wraps a list of industry links: on a phone, a tap on a link to an industry's overview
 * (/sector/<slug>, nothing after it) opens the sheet instead. `figureFor` adds the tile's return.
 */
export function IndustrySheetLinks({ children, figureFor, className }: { children: ReactNode; figureFor?: (slug: string) => Figure; className?: string }) {
  const open = useContext(Ctx);
  return (
    <div
      className={className}
      onClickCapture={(e) => {
        if (!open || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        if (!window.matchMedia(PHONE).matches) return;
        const a = (e.target as Element).closest?.("a[href]");
        const m = a?.getAttribute("href")?.match(/^\/sector\/([^/?#]+)$/);
        // Not an industry or policy (an index card, say): the link opens its page as before.
        if (!m || !open(decodeURIComponent(m[1]), figureFor?.(m[1]))) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {children}
    </div>
  );
}

function Sheet({ item, figure, onClose }: { item: SheetIndustry; figure: Figure; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    // Focus goes back to the card or tile that opened the sheet when it closes.
    const from = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // An Escape a dialog above (the Follow prompt) already handled is not for the sheet.
      if (e.key === "Escape" && !e.defaultPrevented) onClose();
    };
    document.addEventListener("keydown", onKey);
    const html = document.documentElement;
    html.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = "";
      if (from?.isConnected) from.focus({ preventScroll: true });
    };
  }, [onClose]);

  const zones = all ? item.zones : item.zones.slice(0, ZONES_SHOWN);
  const map = `/sector/${item.slug}/explore`;
  return (
    <div className="fixed inset-0 z-[70]">
      <button type="button" aria-label="Close" onClick={onClose} className="nr-sheet-shade absolute inset-0 h-full w-full cursor-default bg-black/45" />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="industry-sheet-h"
        className="nr-sheet absolute inset-x-0 bottom-0 max-h-[82dvh] overflow-y-auto border-t-2 border-ink bg-bg px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] outline-none"
      >
        <ol aria-label="Steps" className={"mb-4 grid grid-cols-3 gap-2 text-[13px] leading-snug " + HIDE_WHEN_HINTED_IN}>
          <li className="border-t-2 border-accent pt-1.5 font-semibold text-ink">1 · Pick an industry</li>
          <li className="border-t-2 border-accent pt-1.5 font-semibold text-ink">2 · See suppliers</li>
          <li className="border-t-2 border-line pt-1.5 text-ink-soft">3 · Track</li>
        </ol>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="industry-sheet-h" className="font-display text-[26px] font-semibold leading-tight tracking-tight text-ink">
              {item.name}
            </h2>
            <p className="mt-1 text-[13px] text-ink-soft">
              {item.word === "policy" ? "Policy" : "Industry"}
              {figure?.value != null && (
                <>
                  {" · "}
                  <span className={"num font-semibold " + toneText(figure.value)}>{signedPct(figure.value)}</span> over{" "}
                  {figure.period}
                </>
              )}
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn btn-sm flex-none">
            Close
          </button>
        </div>

        {item.zones.length > 0 && (
          <>
            <h3 className="eyebrow mt-5">{item.word === "policy" ? "Who benefits" : "Who supplies it"}</h3>
            <ul className="mt-1.5 divide-y divide-line border-t border-b border-t-ink border-b-line">
              {zones.map((z) => (
                <li key={z.id}>
                  <Link href={`${map}?zone=${encodeURIComponent(z.id)}`} className="flex min-h-11 items-center gap-3 py-2 text-sm text-ink">
                    <span aria-hidden className="h-1.5 w-1.5 flex-none bg-accent" />
                    <span className="min-w-0 flex-1">{z.label}</span>
                    <span className="flex-none text-[13px] text-ink-soft">See stocks →</span>
                  </Link>
                </li>
              ))}
            </ul>
            {item.zones.length > ZONES_SHOWN && !all && (
              <button type="button" onClick={() => setAll(true)} className="btn btn-sm mt-3">
                Show all {item.zones.length}
              </button>
            )}
          </>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2 [&>*]:w-full">
          <FollowIndustryButton slug={item.slug} name={item.name} word={item.word} next={`/sector/${item.slug}`} />
          <Link href={`/baskets/industry/${item.slug}`} className="btn btn-solid">
            Make a basket
          </Link>
          <Link href={map} className="btn">
            Open the 3D map
          </Link>
          <Link href={`/sector/${item.slug}`} className="btn">
            Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
