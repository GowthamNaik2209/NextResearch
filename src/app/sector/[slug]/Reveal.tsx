"use client";

import { useId, useState, type ReactNode } from "react";

// A "Read more" style control: the children are in the page's HTML from the server (so search
// engines and the reader's find-in-page get them) and stay hidden until the button under them is
// pressed.
export function Reveal({
  more,
  less,
  className = "",
  buttonClassName = "",
  after,
  wideOpen = false,
  children,
}: {
  more: ReactNode;
  less: ReactNode;
  /** The hidden block's own classes (its layout once shown). */
  className?: string;
  buttonClassName?: string;
  /** Shown beside the button, on its row (a link that goes with it). */
  after?: ReactNode;
  /** On desktop widths the block is always shown and the button is not offered (there is room for it). */
  wideOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <div id={id} hidden={wideOpen ? undefined : !open} className={wideOpen && !open ? `max-lg:hidden ${className}` : className}>
        {children}
      </div>
      <div className={"flex flex-wrap items-center gap-x-7 gap-y-2" + (wideOpen ? " lg:hidden" : "")}>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={buttonClassName}>
          {open ? less : more}
        </button>
        {after}
      </div>
    </>
  );
}
