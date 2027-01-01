import Link from "next/link";

const LINK = "font-medium text-ink underline decoration-1 underline-offset-4 hover:text-accent";

/** The line under the sign-up and log-in forms ("Continue with Google" on either one can create an account). */
export function PolicyConsent() {
  return (
    <p className="mt-5 text-[13px] leading-relaxed text-ink-soft">
      By creating an account you agree to the{" "}
      <Link href="/terms" className={LINK}>
        terms of use
      </Link>{" "}
      and confirm you have read the{" "}
      <Link href="/privacy" className={LINK}>
        privacy policy
      </Link>
      . New accounts get our morning brief and newsletters by email. You can switch them off at any time.
    </p>
  );
}
