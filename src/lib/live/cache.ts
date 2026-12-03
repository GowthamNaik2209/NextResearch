// Tiny in-memory TTL cache + in-flight de-dupe for upstream fetches. Per server
// instance only — the API routes additionally send s-maxage so a CDN can share.
const store = new Map<string, { at: number; value: unknown }>();
const inflight = new Map<string, { at: number; promise: Promise<unknown> }>();

// Loaders have their own timeouts, but if one ever hangs, sharing its promise would hang every
// later caller for that key too; after this long a new caller starts a fresh load instead.
export const INFLIGHT_MAX_MS = 30_000;

/** `brief`: a value it calls true for (a partial answer: some prices still loading) is held 10 s, so a re-ask soon fills it in. */
export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>, brief?: (value: T) => boolean): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const running = inflight.get(key);
  if (running && Date.now() - running.at < INFLIGHT_MAX_MS) return running.promise as Promise<T>;
  const entry = { at: Date.now(), promise: Promise.resolve() as Promise<unknown> };
  const p = load()
    .then((value) => {
      // A failed (null) load is only remembered for a minute so an upstream
      // rate-limit/blip doesn't pin "no data" for the full TTL.
      const hold = value == null ? 60_000 : brief?.(value) ? 10_000 : null;
      store.set(key, { at: hold == null ? Date.now() : Date.now() - ttlMs + Math.min(ttlMs, hold), value });
      return value;
    })
    .finally(() => {
      if (inflight.get(key) === entry) inflight.delete(key);
    });
  entry.promise = p;
  inflight.set(key, entry);
  return p;
}

/** What `cached` holds for `key` while it is fresh by `ttlMs` (as `cached` would answer it), without loading. */
export function peekCached<T>(key: string, ttlMs: number): T | undefined {
  const hit = store.get(key);
  return hit && Date.now() - hit.at < ttlMs ? (hit.value as T) : undefined;
}

// Loads running now, shared and then forgotten (shareInflight).
const sharing = new Map<string, Promise<unknown>>();

/**
 * One load at a time per key: a caller arriving while it runs shares its promise. Nothing is kept
 * once it settles (for a big answer something else already holds, as a price-store chunk's rows are).
 */
export function shareInflight<T>(key: string, load: () => Promise<T>): Promise<T> {
  const running = sharing.get(key);
  if (running) return running as Promise<T>;
  const p = load().finally(() => {
    if (sharing.get(key) === p) sharing.delete(key);
  });
  sharing.set(key, p);
  return p;
}
