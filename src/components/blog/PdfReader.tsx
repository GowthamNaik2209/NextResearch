"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Image from "next/image";
import { CloseButton, ModalShell } from "@/components/stock/StockModal";
import { track } from "@/lib/analytics";
import { pagePath } from "@/lib/blog/posts/paths";
import { DownloadButton } from "./DownloadButton";

const READ = "read";
const READ_EVENT = "nr-blog-read";
type HistoryMark = { nrBlogRead?: true };

// Open or not is read from the address (?read=1), so Back, Forward, a shared link and a reload all agree.
function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(READ_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(READ_EVENT, onChange);
  };
}
const readOpen = () =>
  new URL(window.location.href).searchParams.get(READ) === "1";
const serverOpen = () => false;

/** The address with ?read=1 added or taken away, keeping everything else. */
function withRead(on: boolean): string {
  const url = new URL(window.location.href);
  if (on) url.searchParams.set(READ, "1");
  else url.searchParams.delete(READ);
  return url.pathname + url.search + url.hash;
}

/**
 * A PDF issue read in a pop-up, like the stock pop-ups: every page as an image, for anyone, with
 * "Download the PDF" in the pop-up (an account needed, see DownloadButton). It opens from the cover
 * or the Read button, or straight away when the address carries ?read=1 (the /blog cards link there).
 * Opening adds a history entry, so a phone's Back closes it.
 */
export function PdfReader({
  slug,
  title,
  pages,
  bytes,
  cover,
  children,
}: {
  slug: string;
  title: string;
  pages: number;
  bytes: number;
  cover: ReactNode;
  children?: ReactNode;
}) {
  const open = useSyncExternalStore(subscribe, readOpen, serverOpen);
  const [at, setAt] = useState(1);
  const body = useRef<HTMLDivElement>(null);

  const show = useCallback(() => {
    window.history.pushState(
      { ...window.history.state, nrBlogRead: true } satisfies HistoryMark,
      "",
      withRead(true),
    );
    window.dispatchEvent(new Event(READ_EVENT));
  }, []);

  const close = useCallback(() => {
    // Opened here: step back off the entry it added. Arrived with ?read=1 (a /blog card): drop it in place.
    if ((window.history.state as HistoryMark | null)?.nrBlogRead)
      window.history.back();
    else {
      window.history.replaceState(window.history.state, "", withRead(false));
      window.dispatchEvent(new Event(READ_EVENT));
    }
  }, []);

  // Each opening counts once for the funnel, however it was opened.
  useEffect(() => {
    if (open) track("blog_read", { post: slug });
  }, [open, slug]);

  // "Page 3 of 28": the page nearest the top of the scroll area.
  useEffect(() => {
    if (!open || !body.current) return;
    const root = body.current;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting)
            setAt(Number((e.target as HTMLElement).dataset.page));
      },
      { root, rootMargin: "0px 0px -70% 0px" },
    );
    root.querySelectorAll("[data-page]").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={`Read ${title}, ${pages} pages`}
        className="group block w-full text-left"
      >
        {cover}
      </button>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={show}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-btn bg-accent px-5 py-2.5 text-sm font-semibold text-bg transition hover:opacity-90"
        >
          <svg
            viewBox="0 0 24 24"
            width={16}
            height={16}
            aria-hidden
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z" />
          </svg>
          Read the issue ({pages} pages)
        </button>
        <DownloadButton slug={slug} bytes={bytes} quiet />
      </div>

      {open && (
        <ModalShell label={`${title}, the full issue`} onClose={close}>
          {(closeRef) => (
            <>
              <div className="flex flex-none items-center gap-3 border-b border-line bg-panel px-4 py-3 sm:px-6">
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-display text-base font-bold sm:text-lg">
                    {title}
                  </h2>
                  <p
                    className="font-mono text-xs text-ink-soft"
                    aria-live="polite"
                  >
                    Page {at} of {pages}
                  </p>
                </div>
                <div className="max-sm:hidden">
                  <DownloadButton slug={slug} bytes={bytes} quiet />
                </div>
                <CloseButton closeRef={closeRef} onClose={close} />
              </div>
              <div
                ref={body}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-panel-2 px-2 py-3 sm:px-6 sm:py-5"
              >
                <ol className="mx-auto flex max-w-[860px] flex-col gap-3 sm:gap-4">
                  {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                    <li
                      key={n}
                      data-page={n}
                      className="overflow-hidden rounded-md border border-line bg-white shadow-sm"
                    >
                      <Image
                        src={pagePath(slug, n)}
                        alt={`${title}, page ${n} of ${pages}`}
                        width={1200}
                        height={1697}
                        sizes="(min-width: 920px) 860px, 100vw"
                        loading={n <= 2 ? "eager" : "lazy"}
                        className="h-auto w-full"
                      />
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex flex-none items-center justify-between gap-3 border-t border-line bg-panel px-4 py-2.5 sm:hidden">
                <p className="text-xs text-ink-soft">Pinch to zoom</p>
                <DownloadButton slug={slug} bytes={bytes} quiet />
              </div>
            </>
          )}
        </ModalShell>
      )}
    </>
  );
}
