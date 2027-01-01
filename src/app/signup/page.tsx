import Link from "next/link";
import { signup, loginWithGoogle } from "@/app/auth/actions";
import { SiteHeader } from "@/components/SiteHeader";
import { PolicyConsent } from "@/components/PolicyConsent";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { authErrorMessage } from "@/app/auth/helpers";
import { getCurrentUser } from "@/lib/auth";
import { TrackOnMount } from "@/components/TrackOnMount";

export const metadata = { title: "Create an account", robots: { index: false, follow: true } };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; checkEmail?: string; next?: string }>;
}) {
  // ?error= is a code from the auth actions; only its fixed message is ever shown.
  const { error, checkEmail, next: rawNext } = await searchParams;
  const next = safeNext(rawNext);
  // Already signed in: the form has nothing to do, so go where they were heading (a safe,
  // same-site ?next=, else home).
  // (Never back to /login or /signup themselves, which would loop.)
  if (await getCurrentUser()) redirect(/^\/(login|signup)(\/|\?|$)/.test(next) ? "/" : next);
  const loginHref = next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`;

  return (
    <>
    <SiteHeader />
    <main className="flex flex-1 justify-center px-5 py-10 sm:items-center sm:py-16">
      <div className="w-full max-w-sm border-t-2 border-ink pt-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Create an account</h1>
        <p className="mt-2 text-[15px] text-ink-soft">Free to start exploring.</p>

        {checkEmail ? (
          <p role="status" className="mt-4 border-l-2 border-gold bg-panel px-3 py-2 text-sm font-medium text-ink">
            Check your email to confirm your account.
            <TrackOnMount name="sign_up" params={{ method: "email" }} />
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-4 border-l-2 border-danger bg-panel px-3 py-2 text-sm font-medium text-danger">
            {authErrorMessage(error)}
          </p>
        ) : null}

        <form action={signup} className="mt-6 flex flex-col gap-4">
          <input type="hidden" name="next" value={next} />
          <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="h-11 rounded-sm border border-btn bg-bg px-3 text-base font-normal text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
            Password
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              required
              minLength={6}
              className="h-11 rounded-sm border border-btn bg-bg px-3 text-base font-normal text-ink outline-none focus:border-accent"
            />
          </label>
          <button
            type="submit"
            className="btn btn-solid mt-1 w-full"
          >
            Sign up
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[13px] text-ink-soft">
          <div className="h-px flex-1 bg-line" />
          or
          <div className="h-px flex-1 bg-line" />
        </div>

        <form action={loginWithGoogle}>
          <input type="hidden" name="next" value={next} />
          <button
            type="submit"
            className="btn w-full"
          >
            Continue with Google
          </button>
        </form>

        <PolicyConsent />

        <p className="mt-6 border-t border-line pt-4 text-sm text-ink-soft">
          Already have an account?{" "}
          <Link href={loginHref} className="tap-target font-semibold text-ink underline decoration-1 underline-offset-4 hover:text-accent">
            Log in
          </Link>
        </p>
      </div>
    </main>
    </>
  );
}
