import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SavedTheme } from "@/components/SavedTheme";
import type { Metadata } from "next";
import { NOT_FOUND_METADATA } from "@/lib/site";

// Applies to URLs no route matches; dynamic routes return NOT_FOUND_METADATA themselves.
export const metadata: Metadata = NOT_FOUND_METADATA;

export default function NotFound() {
  return (
    <>
      <SavedTheme />
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col justify-center px-5 py-16 sm:py-24">
        <div className="flex max-w-xl flex-col items-start gap-4 border-t-2 border-ink pt-6">
          <p className="eyebrow">
            Page not found <span className="num">(404)</span>
          </p>
          <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">We couldn&rsquo;t find that page</h1>
          <p className="text-lg leading-relaxed text-ink-soft">The link may be old, or the page may have moved. Pick up from the home page.</p>
          <Link href="/" className="btn btn-solid mt-2">
            Back to home
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
