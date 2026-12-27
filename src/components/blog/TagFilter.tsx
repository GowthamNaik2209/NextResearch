"use client";

import { useSyncExternalStore, type ReactNode } from "react";

// The /blog tag tabs. Every card is in the server HTML; the filter only hides cards in the browser,
// so the page stays static. The chosen tag lives in ?tag= (shareable) and is read straight from the
// address bar, not useSearchParams, which would make this part render only in the browser.

const TAG_EVENT = "nr-blog-tag";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(TAG_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(TAG_EVENT, onChange);
  };
}
const readTag = () =>
  new URLSearchParams(window.location.search).get("tag") ?? "";
const serverTag = () => "";

function chooseTag(tag: string) {
  const url = new URL(window.location.href);
  if (tag) url.searchParams.set("tag", tag);
  else url.searchParams.delete("tag");
  window.history.replaceState(
    window.history.state,
    "",
    url.pathname + url.search + url.hash,
  );
  window.dispatchEvent(new Event(TAG_EVENT));
}


export function TagFilter({
  tags,
  items,
}: {
  tags: string[];
  items: { slug: string; tags: string[]; card: ReactNode }[];
}) {
  const asked = useSyncExternalStore(subscribe, readTag, serverTag);
  // An unknown tag (an old link, a typo) shows everything rather than an empty page.
  const tag = tags.includes(asked) ? asked : "";
  const shown = items.filter((i) => !tag || i.tags.includes(tag)).length;

  return (
    <>
      {/* With one tag every post carries, the tabs would change nothing: they show from the second tag on. */}
      {tags.length > 1 && (
        <div
          role="group"
          aria-label="Filter posts by tag"
          className="scrollbar-none -mx-5 flex gap-6 overflow-x-auto border-b border-line px-5 sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {["", ...tags].map((t) => (
            <button
              key={t || "all"}
              type="button"
              aria-pressed={tag === t}
              onClick={() => chooseTag(t)}
              className="tab -mb-px flex-none text-[15px]"
            >
              {t || "All"}
            </button>
          ))}
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {shown} {shown === 1 ? "post" : "posts"}
      </p>
      <ul className="grid grid-cols-1 gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <li
            key={i.slug}
            hidden={!!tag && !i.tags.includes(tag)}
            className="flex"
          >
            {i.card}
          </li>
        ))}
      </ul>
    </>
  );
}
