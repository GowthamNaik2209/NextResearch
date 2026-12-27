import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { unsubscribe } from "./actions";

export const metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

// The email's unsubscribe link lands here and asks first: mail scanners open every link in an email,
// and a GET that unsubscribed would turn the brief off for people who never asked.
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string; done?: string; error?: string }> }) {
  const { t, done, error } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-5 pb-14 pt-10 sm:py-16">
        <h1 className="border-b-2 border-ink pb-3 font-display text-3xl font-semibold tracking-tight text-ink">Morning brief emails</h1>
        {done ? (
          <p className="leading-relaxed text-ink-soft">
            You&rsquo;re unsubscribed and won&rsquo;t get the morning brief again. You can turn it back on from your{" "}
            <Link href="/watchlist" className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-accent">
              watchlist
            </Link>
            .
          </p>
        ) : t ? (
          <>
            <p className="leading-relaxed text-ink-soft">Stop the 8 am morning brief email? Your watchlist and baskets stay as they are.</p>
            {error && <p className="text-danger">That link has expired or was already used. Turn the brief off from your watchlist page instead.</p>}
            <form action={unsubscribe}>
              <input type="hidden" name="t" value={t} />
              <button type="submit" className="btn btn-solid">
                Unsubscribe
              </button>
            </form>
          </>
        ) : (
          <p className="leading-relaxed text-ink-soft">
            Open this page from the unsubscribe link in a morning brief email, or turn the brief off from your{" "}
            <Link href="/watchlist" className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-accent">
              watchlist
            </Link>
            .
          </p>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
