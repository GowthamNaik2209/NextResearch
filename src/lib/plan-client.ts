// The reader's plan, asked from the browser. While the plan limits are off nothing is fetched.
import { limitsOn, type Access } from "./plans";

/** Null when it can't be read just now. */
export async function fetchAccess(): Promise<Access | null> {
  return fetch("/api/plan", { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<Access>) : null))
    .catch(() => null);
}

/** Whether this reader may use a Pro feature that runs in the browser (Excel downloads). Unreadable = yes. */
export async function mayUsePro(): Promise<boolean> {
  if (!limitsOn()) return true;
  return (await fetchAccess())?.pro ?? true;
}
