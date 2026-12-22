// Next's unstable_cache needs a running app; scripts that call the site's cached readers import this first.
// Entries live in memory for the length of the script.
import { AsyncLocalStorage } from "node:async_hooks";

(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage ??= AsyncLocalStorage;
const kept = new Map<string, unknown>();
(globalThis as { __incrementalCache?: unknown }).__incrementalCache = {
  isOnDemandRevalidate: false,
  generateSimpleCacheKey: async (key: string) => key,
  get: async (key: string) => (kept.has(key) ? { value: kept.get(key), isStale: false } : null),
  set: async (key: string, value: unknown) => void kept.set(key, value),
};
