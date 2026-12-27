"use client";

import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AskStatus } from "@/lib/assistant/types";
import { noPanelOn, pageKeyFor } from "@/lib/assistant/question";
import { dropKeptQuestion, keptQuestion, onAsk, onPopUpGone } from "./ask-bus";
import { SparkIcon } from "./SparkIcon";

// NextResearch Intel on every page: its button from tablet width up (phones have the tab bar there, and ask from the
// header's search), and the answer panel, whose code loads the first time it is opened. The button never sits over
// the page's content: where the window is wider than the page it is a squared button in the margin beside the page;
// on narrower windows it is a slim tab on the right edge, inside the 20px gutter every page keeps clear.
const AskPanel = dynamic(() => import("./AskPanel").then((m) => m.AskPanel), { ssr: false });

const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export function AskLauncher() {
  const pathname = usePathname();
  const params = useSearchParams();
  const hidden = noPanelOn(pathname);
  // `loaded` keeps the panel, and the conversation in it, once it has been opened.
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  // Opened by hover and not used yet: leaving it closes it. A click, a question or typing keeps it.
  const [pinned, setPinned] = useState(false);
  // A question from the search box, until the panel takes it.
  const [sent, setSent] = useState<{ q: string } | null>(null);
  // Opened from a stock pop-up: what it is about, on top of the pop-up, until it is closed or the page changes.
  const [over, setOver] = useState<{ about: string; path: string } | null>(null);
  const about = over && over.path === pathname ? over.about : null;
  const opener = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  // Closing puts the button back, perhaps right under the pointer: that is not a hover.
  const quietUntil = useRef(0);

  const show = (pin: boolean) => {
    setLoaded(true);
    setOpen(true);
    if (pin) setPinned(true);
  };
  const close = () => {
    setOpen(false);
    setPinned(false);
    if (over) {
      setOver(null);
      if (opener.current?.isConnected) opener.current.focus({ preventScroll: true });
      return;
    }
    refocus.current = true;
    quietUntil.current = Date.now() + 600;
  };
  // The button comes back once the panel has gone; the keyboard goes back to it.
  useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    button.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(
    () =>
      onAsk(({ question, about }) => {
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setLoaded(true);
        setOpen(true);
        setPinned(true);
        setOver(about ? { about, path: window.location.pathname } : null);
        if (question) setSent({ q: question });
      }),
    [],
  );

  useEffect(() => onPopUpGone(() => setOver(null)), []);

  // Back from signing up with a question waiting: ask it.
  useEffect(() => {
    if (hidden) return;
    const q = keptQuestion();
    if (!q) return;
    let gone = false;
    fetch("/api/assistant/ask", { cache: "no-store" })
      .then((r) => r.json() as Promise<AskStatus>)
      .then((s) => {
        if (gone || !s.signedIn || !keptQuestion()) return;
        dropKeptQuestion();
        setLoaded(true);
        setOpen(true);
        setPinned(true);
        setSent({ q });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [hidden, pathname]);

  const later = (ms: number, f: () => void) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(f, ms);
  };
  const stay = () => {
    if (timer.current) clearTimeout(timer.current);
  };

  // On a page without it the panel is only put away: the conversation is there on the next page.
  return (
    <div onMouseEnter={stay} onPointerDown={() => open && setPinned(true)} onMouseLeave={() => canHover() && open && !pinned && later(450, () => setOpen(false))}>
      {!open && !hidden && (
        <button
          ref={button}
          type="button"
          onClick={() => show(true)}
          onMouseEnter={() => canHover() && Date.now() > quietUntil.current && later(150, () => show(false))}
          onMouseLeave={stay}
          aria-label="Ask NextResearch Intel Beta"
          aria-haspopup="dialog"
          title="Ask NextResearch Intel Beta"
          className="fixed right-0 bottom-24 z-[60] hidden h-20 w-5 items-center justify-center rounded-none border border-r-0 border-btn bg-bg text-accent hover:bg-panel md:flex min-[1400px]:right-2 min-[1400px]:bottom-5 min-[1400px]:h-11 min-[1400px]:w-11 min-[1400px]:rounded-sm min-[1400px]:border-r"
        >
          <span className="min-[1400px]:hidden">
            <SparkIcon size={14} />
          </span>
          <span className="hidden min-[1400px]:block">
            <SparkIcon size={22} />
          </span>
        </button>
      )}
      {loaded && <AskPanel open={open && (!hidden || !!about)} over={!!about} pageKey={about ?? pageKeyFor(pathname, params)} sent={sent} onTaken={() => setSent(null)} pinned={pinned} onUse={() => setPinned(true)} onClose={close} />}
    </div>
  );
}
