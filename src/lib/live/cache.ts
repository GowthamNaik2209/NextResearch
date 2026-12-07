// Tiny in-memory TTL cache + in-flight de-dupe for upstream fetches. Per server
// instance only — the API routes additionally send s-maxage so a CDN can share.
//
// Bounded: least recently used entries go first once it holds MAX_ENTRIES, or about MAX_BYTES by a
// rough estimate of each value's size (sizeOf). A stale entry is dropped when it is read, and every
// so often a sweep drops the ones past their own expiry that nobody asked for again (a key with
// yesterday's date in it, a backtest's one-off custom weights).

// The price store's 5-year series are the bulk (~150 KB each, two per stock for ~940 stocks): the
// byte budget is what bites, and evicting one only costs a read from Next's shared data cache.
// The count bounds a flood of small entries (one per arbitrary query a visitor can make up).
export const MAX_ENTRIES = 5000;
export const MAX_BYTES = 256 * 1024 * 1024;
// How often (sets) the expiry sweep runs.
const SWEEP_EVERY = 500;

// Loaders have their own timeouts, but if one ever hangs, sharing its promise would hang every
// later caller for that key too; after this long a new caller starts a fresh load instead.
export const INFLIGHT_MAX_MS = 30_000;

type Entry = { at: number; expires: number; bytes: number; value: unknown };

/**
 * Roughly how many bytes a value holds in memory, quickly: a long array is measured from a sample
 * of its items. Good enough to keep the cache's total in check, not an exact heap size.
 */
export function sizeOf(v: unknown, depth = 0): number {
  if (v == null || typeof v === "boolean") return 8;
  if (typeof v === "number" || typeof v === "bigint") return 8;
  if (typeof v === "string") return 16 + v.length * 2;
  if (typeof v !== "object" || depth > 6) return 16;
  if (v instanceof Date) return 32;
  const sampled = (items: unknown[]) => {
    const n = items.length;
    if (n <= 16) return items.reduce<number>((s, x) => s + sizeOf(x, depth + 1), 0);
    // First, middle and last few: items of one array are usually alike.
    const pick = [0, 1, 2, 3, n >> 1, (n >> 1) + 1, n - 2, n - 1].map((i) => items[i]);
    return (pick.reduce<number>((s, x) => s + sizeOf(x, depth + 1), 0) / pick.length) * n;
  };
  if (Array.isArray(v)) return 16 + 8 * v.length + sampled(v);
  if (v instanceof Map) return 32 + 16 * v.size + sampled([...v.keys()]) + sampled([...v.values()]);
  if (v instanceof Set) return 32 + 16 * v.size + sampled([...v]);
  if (ArrayBuffer.isView(v)) return 16 + v.byteLength;
  let s = 32;
  for (const k in v) s += 8 + k.length * 2 + sizeOf((v as Record<string, unknown>)[k], depth + 1);
  return s;
}

export type TtlCacheOptions = { maxEntries: number; maxBytes: number; now?: () => number; sizeOf?: (v: unknown) => number };

/** An LRU TTL cache with shared in-flight loads; the module's `cached` / `peekCached` use one with the caps above. */
export function createTtlCache(o: TtlCacheOptions) {
  // Read through each call, so a test mocking Date sees it.
  const now = o.now ?? (() => Date.now());
  const measure = o.sizeOf ?? ((v: unknown) => sizeOf(v));
  // A Map iterates in insertion order: re-inserting on each use keeps the least recently used first.
  const store = new Map<string, Entry>();
  const inflight = new Map<string, { at: number; promise: Promise<unknown> }>();
  let bytes = 0;
  let sets = 0;

  function drop(key: string) {
    const e = store.get(key);
    if (!e) return;
    store.delete(key);
    bytes -= e.bytes;
  }

  function sweep() {
    const t = now();
    for (const [key, e] of store) if (e.expires <= t) drop(key);
  }

  function put(key: string, entry: Entry) {
    drop(key);
    // One value bigger than a quarter of the budget would push out most of the rest: not kept.
    if (entry.bytes > o.maxBytes / 4) return;
    if (++sets % SWEEP_EVERY === 0) sweep();
    store.set(key, entry);
    bytes += entry.bytes;
    for (const k of store.keys()) {
      if (store.size <= o.maxEntries && bytes <= o.maxBytes) break;
      drop(k);
    }
  }

  /** The value while fresh by `ttlMs`, marked as just used; a stale one is dropped. */
  function fresh(key: string, ttlMs: number): Entry | undefined {
    const hit = store.get(key);
    if (!hit) return undefined;
    if (now() - hit.at >= ttlMs) {
      drop(key);
      return undefined;
    }
    store.delete(key);
    store.set(key, hit);
    return hit;
  }

  async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>, brief?: (value: T) => boolean): Promise<T> {
    const hit = fresh(key, ttlMs);
    if (hit) return hit.value as T;
    const running = inflight.get(key);
    if (running && now() - running.at < INFLIGHT_MAX_MS) return running.promise as Promise<T>;
    const entry = { at: now(), promise: Promise.resolve() as Promise<unknown> };
    const p = load()
      .then((value) => {
        // A failed (null) load is only remembered for a minute so an upstream
        // rate-limit/blip doesn't pin "no data" for the full TTL.
        const hold = value == null ? 60_000 : brief?.(value) ? 10_000 : null;
        const t = now();
        const kept = hold == null ? ttlMs : Math.min(ttlMs, hold);
        put(key, { at: t - ttlMs + kept, expires: t + kept, bytes: measure(value) + key.length * 2 + 64, value });
        return value;
      })
      .finally(() => {
        if (inflight.get(key) === entry) inflight.delete(key);
      });
    entry.promise = p;
    inflight.set(key, entry);
    return p;
  }

  function peekCached<T>(key: string, ttlMs: number): T | undefined {
    return fresh(key, ttlMs)?.value as T | undefined;
  }

  return {
    cached,
    peekCached,
    sweep,
    get size() {
      return store.size;
    },
    get bytes() {
      return bytes;
    },
    has: (key: string) => store.has(key),
  };
}

const shared = createTtlCache({ maxEntries: MAX_ENTRIES, maxBytes: MAX_BYTES });

/** `brief`: a value it calls true for (a partial answer: some prices still loading) is held 10 s, so a re-ask soon fills it in. */
export const cached: <T>(key: string, ttlMs: number, load: () => Promise<T>, brief?: (value: T) => boolean) => Promise<T> = shared.cached;

/** What `cached` holds for `key` while it is fresh by `ttlMs` (as `cached` would answer it), without loading. */
export const peekCached: <T>(key: string, ttlMs: number) => T | undefined = shared.peekCached;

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
