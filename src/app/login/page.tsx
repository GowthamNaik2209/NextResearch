import { login, loginWithGoogle } from "@/app/auth/actions";
import { SiteHeader } from "@/components/SiteHeader";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { authErrorMessage } from "@/app/auth/helpers";
import { getCurrentUser } from "@/lib/auth";
import { SignupLink } from "@/components/SignupLink";

export const metadata = { title: "Log in", robots: { index: false, follow: true } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  // ?error= is a code from the auth actions; only its fixed message is ever shown.
  const { error, next: rawNext } = await searchParams;
  const next = safeNext(rawNext);
  // Already signed in: the form has nothing to do, so go where they were heading (a safe,
  // same-site ?next=, else home).
  // (Never back to /login or /signup themselves, which would loop.)
  if (await getCurrentUser()) redirect(/^\/(login|signup)(\/|\?|$)/.test(next) ? "/" : next);
  const signupHref = next === "/" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`;

  return (
    <>
    <SiteHeader />
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-panel p-8">
        <h1 className="font-display text-xl font-semibold text-ink">Log in</h1>
        <p className="mt-1 text-sm text-ink-soft">Welcome back to NextResearch.</p>

        {error ? (
          <p className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            {authErrorMessage(error)}
          </p>
        ) : null}

        <form action={login} className="mt-6 flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          <label className="flex flex-col gap-1 text-sm text-ink-soft">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-base text-ink outline-none focus:border-accent sm:text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink-soft">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-base text-ink outline-none focus:border-accent sm:text-sm"
            />
          </label>
          <button
            type="submit"
            className="mt-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-bg hover:opacity-90"
          >
            Log in
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-ink-soft">
          <div className="h-px flex-1 bg-line" />
          or
          <div className="h-px flex-1 bg-line" />
        </div>

        <form action={loginWithGoogle}>
          <input type="hidden" name="next" value={next} />
          <button
            type="submit"
            className="w-full rounded-lg border border-btn bg-panel-2 px-3 py-2 text-sm font-semibold text-ink hover:bg-accent/10"
          >
            Continue with Google
          </button>
        </form>

        <p className="mt-6 text-sm text-ink-soft">
          No account?{" "}
          <SignupLink from="login_page" href={signupHref} className="tap-target text-accent hover:underline">
            Sign up
          </SignupLink>
        </p>
      </div>
    </main>
    </>
  );
}
