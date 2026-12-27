"use client";

// Any page that fails while rendering (a client crash, a data read that threw) lands here, in the
// site's own frame, instead of the framework's bare "This page couldn't load" screen.
import Link from "next/link";
import { useEffect } from "react";

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[page error]", error);
  }, [error]);
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col justify-center px-5 py-16 sm:py-24">
      <div className="flex max-w-xl flex-col items-start gap-4 border-t-2 border-ink pt-6">
        <p className="eyebrow">Something went wrong</p>
        <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">This page didn&rsquo;t load</h1>
        <p className="text-lg leading-relaxed text-ink-soft">It may be a brief hiccup while figures refresh. Try again, or pick up from the home page.</p>
        <div className="mt-2 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn btn-solid">
            Try again
          </button>
          <Link href="/" className="btn">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
