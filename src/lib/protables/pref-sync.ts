// Pro tables: what the page does with the account's answer to GET /api/pro-tables/pref. Pure, shared
// by the route (the failed-read answer) and the browser store (pref-store.ts), and unit-tested.
import { mergePrefs, parsePref, type ProPref } from "./state";

/** The route's answer when the signed-in visitor's saved set could not be read (a database blip). */
export const READ_FAILED = { signedIn: true, pref: null, error: true } as const;

export type AccountAnswer = { signedIn?: unknown; pref?: unknown; error?: unknown } | null;

/**
 * sync: save later changes to the account on this page; show: the set to show now (null: keep what is
 * shown); put: the set to save now (null: none).
 */
export type SyncPlan = { sync: boolean; show: ProPref | null; put: ProPref | null };

const NOTHING: SyncPlan = { sync: false, show: null, put: null };

/**
 * The account's set wins; with none saved the browser's set is saved to it. A set changed on this page
 * before the answer is newer and is saved. No answer, signed out, or a failed read: the browser copy
 * stays and nothing is saved on this page, so a blip can never write an older browser set over the
 * account's.
 */
export function planAccountSync(answer: AccountAnswer, local: ProPref | null, changedOnPage: ProPref | null): SyncPlan {
  if (!answer || answer.signedIn !== true || answer.error) return NOTHING;
  if (changedOnPage) return { sync: true, show: null, put: changedOnPage };
  const merged = mergePrefs(local, answer.pref ? parsePref(answer.pref) : null);
  return { sync: true, show: merged.pref, put: merged.upload ? merged.pref : null };
}
