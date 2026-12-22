"use client";

import dynamic from "next/dynamic";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { AskStatus } from "@/lib/assistant/types";
import { pageKeyFor } from "@/lib/assistant/question";
import { dropKeptQuestion, keptQuestion, onAsk } from "./ask-bus";
import { SparkIcon } from "./SparkIcon";

// Ask NextResearch on every page: a small button from tablet width up (phones have the tab bar there, and
// ask from the header's search), and the answer panel, whose code loads the first time it is opened.
const AskPanel = dynamic(() => import("./AskPanel").then((m) => m.AskPanel), { ssr: false });

// The 3D explorer fills the screen with its own controls; the sign-in pages stay plain.
const HIDDEN = [/^\/sector\/[^/]+\/explore/, /^\/(login|signup|auth)(\/|$)/];
const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export function AskLauncher() {
  const pathname = usePathname();
  const params = useSearchParams();
  const hidden = HIDDEN.some((re) => re.test(pathname));
  // `loaded` keeps the panel, and the conversation in it, once it has been opened.
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  // Opened by hover and not used yet: leaving it closes it. A click, a question or typing keeps it.
  const [pinned, setPinned] = useState(false);
  // A question from the search box; `n` tells two of the same apart.
  const [sent, setSent] = useState<{ n: number; q: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);

  const show = (pin: boolean) => {
    setLoaded(true);
    setOpen(true);
    if (pin) setPinned(true);
  };
  const close = () => {
    setOpen(false);
    setPinned(false);
    refocus.current = true;
  };
  // The button comes back once the panel has gone; the keyboard goes back to it.
  useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    button.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(
    () =>
      onAsk((q) => {
        setLoaded(true);
        setOpen(true);
        setPinned(true);
        setSent((s) => ({ n: (s?.n ?? 0) + 1, q }));
      }),
    [],
  );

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
        setSent((x) => ({ n: (x?.n ?? 0) + 1, q }));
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

  if (hidden) return null;
  return (
    <div onMouseEnter={stay} onMouseLeave={() => canHover() && open && !pinned && later(450, () => setOpen(false))}>
      {!open && (
        <button
          ref={button}
          type="button"
          onClick={() => show(true)}
          onMouseEnter={() => canHover() && later(150, () => show(false))}
          onMouseLeave={stay}
          aria-label="Ask NextResearch"
          aria-haspopup="dialog"
          className="fixed bottom-5 right-5 z-[60] hidden h-12 w-12 items-center justify-center rounded-full border border-btn bg-panel text-accent shadow-lg hover:bg-panel-2 md:flex"
        >
          <SparkIcon size={24} />
        </button>
      )}
      {loaded && <AskPanel open={open} pageKey={pageKeyFor(pathname, params)} sent={sent} pinned={pinned} onUse={() => setPinned(true)} onClose={close} />}
    </div>
  );
}
