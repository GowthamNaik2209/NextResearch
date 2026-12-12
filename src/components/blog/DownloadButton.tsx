"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { track } from "@/lib/analytics";
import { pdfSize } from "@/lib/blog/format";
import { loginHref } from "@/lib/blog/links";
import { loadCounts } from "./counts-client";

const BTN = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-btn px-5 py-2.5 text-sm font-semibold transition";
const QUIET = "bg-panel text-ink hover:bg-accent/10";
// One page can show the button more than once (the page and the reader pop-up): the start after logging
// in must happen once per page load, not once per button.
let autoStarted = false;

/**
 * The post's PDF. Signed in (or not known yet: the route itself sends a signed-out visitor to log
 * in): a link to /blog/<slug>/download. Signed out: "Log in to download", which comes back here
 * with ?download=1; once the counts call says they are signed in, the file starts once and the
 * parameter leaves the address bar. `quiet`: the outlined style, beside a bigger main button.
 */
export function DownloadButton({ slug, bytes, quiet = false }: { slug: string; bytes: number; quiet?: boolean }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const href = `/blog/${slug}/download`;

  useEffect(() => {
    let live = true;
    void loadCounts([slug]).then((s) => {
      if (!live || s === "error") return;
      setSignedIn(s.signedIn);
      const url = new URL(window.location.href);
      if (!s.signedIn || url.searchParams.get("download") !== "1" || autoStarted) return;
      autoStarted = true;
      url.searchParams.delete("download");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      track("blog_download", { post: slug });
      // An attachment response: the browser saves the file and this page stays put. No `download`
      // attribute, so a session that expired meanwhile follows the route's redirect to log in
      // instead of saving the login page as a file.
      const a = document.createElement("a");
      a.href = href;
      a.click();
    });
    return () => {
      live = false;
    };
  }, [slug, href]);

  if (signedIn === false) {
    return (
      <Link href={loginHref(slug, { download: true })} className={`${BTN} ${QUIET}`}>
        Log in to download
      </Link>
    );
  }
  return (
    // A plain link, not next/link: the route answers with a file, not a page.
    <a href={href} onClick={() => track("blog_download", { post: slug })} className={`${BTN} ${quiet ? QUIET : "bg-accent text-bg hover:opacity-90"}`}>
      <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
      </svg>
      Download the PDF ({pdfSize(bytes)})
    </a>
  );
}
