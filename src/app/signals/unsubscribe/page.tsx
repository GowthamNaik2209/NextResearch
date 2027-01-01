import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { limitsOn } from "@/lib/plans";
import { unsubscribe } from "./actions";

export const metadata = { title: "Strategy alerts", robots: { index: false, follow: false } };

// The alert email's unsubscribe link lands here and asks first: mail scanners open every link in an
// email, and a GET that unsubscribed would turn alerts off for people who never asked. Works on
// phones too (it isn't behind the Signals phone gate): the email is often read on one.
export default async function SignalAlertsUnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string; done?: string; error?: string }> }) {
  const { t, done, error } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-5 pt-10 pb-14 sm:py-16">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Strategy alert emails</h1>
        {done ? (
          <p className="text-base leading-relaxed text-ink-soft">Alerts are off for all your saved strategies. Your saved rules stay. {limitsOn() ? "With Pro, you" : "You"} can turn alerts back on in the strategy tester on a tablet or computer.</p>
        ) : t && error ? (
          <p className="text-base leading-relaxed text-ink-soft">
            This link no longer matches a saved strategy: the strategy it came with may have been deleted. You can turn alerts off in the strategy tester on a tablet or computer, from the email switch in My strategies.
          </p>
        ) : t ? (
          <>
            <p className="text-base leading-relaxed text-ink-soft">Stop alert emails for all your saved strategies? The saved rules stay as they are.</p>
            <form action={unsubscribe}>
              <input type="hidden" name="t" value={t} />
              <button type="submit" className="btn btn-solid">
                Stop alert emails
              </button>
            </form>
          </>
        ) : (
          <p className="text-base leading-relaxed text-ink-soft">Open this page from the link in a strategy alert email, or turn alerts off in the strategy tester on a tablet or computer.</p>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
