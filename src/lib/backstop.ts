// How long a cached page, and the company table behind it, may stand when nothing says the data
// changed. Pages are rebuilt when it does: the price and company jobs expire the table as they write,
// and every 15 minutes the data check (src/lib/data-check.ts) expires it for anything else (a figure
// corrected by hand, the nightly IPO facts). The clock only catches what both missed.
import { unstable_cache } from "next/cache";

/** 12 hours. Pages write it out as a number (Next reads `export const revalidate` without running it). */
export const BACKSTOP_SECONDS = 43_200;

/**
 * unstable_cache under a name of its own, for a read more than one route relies on being the same
 * entry. Next adds the function's text to the key, and the text differs from one route's bundle to the
 * next (the minifier names things separately), so each would keep, and be told of, its own copy. A
 * bound function's text is always the same. So the name alone tells entries apart: no two the same,
 * and a new one (v2, v3) whenever what is kept changes shape.
 */
export function cachedByName<A extends unknown[], R>(load: (...args: A) => Promise<R>, name: string, opts: { revalidate?: number | false; tags?: string[] }): (...args: A) => Promise<R> {
  return unstable_cache(load.bind(null) as (...args: A) => Promise<R>, [name], opts);
}

const SOON_SECONDS = 900;
// A cached page lives no longer than the shortest-lived thing it read: this is that thing.
const soon = cachedByName(async () => true, "rebuild-soon-v1", { revalidate: SOON_SECONDS });

/**
 * Called where a page goes out with something missing or older than it should be (a read that
 * failed): it is then rebuilt in 15 minutes instead of standing until the data next changes. Never
 * throws; outside a Next server it does nothing.
 */
export async function rebuildSoon(): Promise<void> {
  await soon().catch(() => undefined);
}
