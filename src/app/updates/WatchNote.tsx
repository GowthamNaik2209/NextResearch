import Link from "next/link";
import type { Tone } from "@/lib/news-tone";
import type { Period } from "@/lib/flows/periods";
import { updatesHref } from "./controls";
import { OPTION } from "./FilterRow";

/**
 * What the Watchlist option of the News view has to show: nobody signed in, a list that could not be read,
 * nothing saved yet, or the reader's saved companies (`saved` of them, headlines read for `read`).
 */
export type WatchState = { kind: "signedOut" } | { kind: "failed" } | { kind: "empty" } | { kind: "on"; saved: number; read: number };

type Kept = { sector?: string; tone?: Tone; hideMoves: boolean; period: Period };

const LINK = "font-semibold text-ink underline decoration-ink/40 underline-offset-[3px] hover:text-accent hover:decoration-accent";

/** The Watchlist option in the filter row: a link like its neighbours, so it works without JavaScript and can be shared. */
export function WatchToggle({ on, ...kept }: Kept & { on: boolean }) {
  return (
    <Link href={updatesHref({ ...kept, view: "news", watch: !on })} scroll={false} aria-current={on ? "true" : undefined} aria-label={on ? "Showing your watchlist only. Show the selection at the top instead." : "Show only stories on your watchlist companies"} className={OPTION + " min-h-10 px-3.5 text-sm"}>
      Watchlist
    </Link>
  );
}

/**
 * The line under the filter row while Watchlist is on. It says that the list is the reader's saved
 * companies and not the industry picked at the top, with the way back to that pick; or, when there is no
 * list to show, why and what to do.
 */
export function WatchNote({ state, selection, ...kept }: Kept & { state: WatchState; /** The pick at the top, as the link back names it: "all industries", "Defence". */ selection: string }) {
  const back = (
    <Link href={updatesHref({ ...kept, view: "news" })} scroll={false} className={"tap-y " + LINK}>
      Show {selection} instead
    </Link>
  );
  const row = "flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-ink-soft";
  if (state.kind === "signedOut")
    return (
      <div className={row + " border-y border-line py-5"}>
        <p>Sign in to see news on the companies you have saved.</p>
        <Link href={`/login?next=${encodeURIComponent(updatesHref({ ...kept, view: "news", watch: true }))}`} className="btn">
          Sign in
        </Link>
        {back}
      </div>
    );
  if (state.kind === "failed")
    return (
      <div className={row + " border-y border-line py-5"}>
        <p>Your watchlist could not be loaded just now. Please try again in a few minutes.</p>
        {back}
      </div>
    );
  if (state.kind === "empty")
    return (
      <div className={row + " border-y border-line py-5"}>
        <p>
          Your watchlist is empty. Open any{" "}
          <Link href="/#themes" className={LINK}>
            industry
          </Link>{" "}
          and tap the heart beside a covered company to save it. Its news then shows here.
        </p>
        {back}
      </div>
    );
  return (
    <div className={row}>
      <p>
        Showing your watchlist: <span className="num">{state.saved}</span> {state.saved === 1 ? "company" : "companies"}
        {state.read < state.saved ? `, news for the ${state.read} saved most recently` : ""}. The industry picked at the top does not filter this list.
      </p>
      {back}
    </div>
  );
}
