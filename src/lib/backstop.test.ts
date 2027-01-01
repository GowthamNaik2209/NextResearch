import { AsyncLocalStorage } from "node:async_hooks";
import { afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Next's shared cache, as unstable_cache reaches it outside a request: enough of it to see the keys asked for.
const g = globalThis as { __incrementalCache?: unknown; AsyncLocalStorage?: unknown };
let cachedByName: typeof import("./backstop").cachedByName;
before(async () => {
  // Next takes this global when it loads, as its own server sets it.
  g.AsyncLocalStorage ??= AsyncLocalStorage;
  ({ cachedByName } = await import("./backstop"));
});
afterEach(() => void delete g.__incrementalCache);
function fakeCache() {
  const kept = new Map<string, unknown>();
  g.__incrementalCache = {
    generateSimpleCacheKey: async (k: string) => k,
    get: async (k: string) => (kept.has(k) ? { isStale: false, value: kept.get(k) } : null),
    set: async (k: string, v: unknown) => void kept.set(k, v),
  };
  return kept;
}

test("two bundles' copies of one cached read share one entry, however each was minified", async () => {
  const kept = fakeCache();
  const inPages = cachedByName(async () => "the pages' copy", "figures-v1", { revalidate: 60, tags: ["t"] });
  const inTheCheck = cachedByName(async () => { const e = "the check's copy"; return e; }, "figures-v1", { revalidate: 60, tags: ["t"] });
  assert.equal(await inPages(), "the pages' copy");
  assert.equal(await inTheCheck(), "the pages' copy");
  assert.equal(kept.size, 1);
});

test("different names and different arguments are different entries", async () => {
  fakeCache();
  const a = cachedByName(async (n: number) => `a${n}`, "a", {});
  const b = cachedByName(async (n: number) => `b${n}`, "b", {});
  assert.deepEqual([await a(1), await b(1), await a(2)], ["a1", "b1", "a2"]);
});

test("the build starts from the database, not from figures an earlier build kept", () => {
  const { scripts } = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
  assert.match(scripts.build, /^rm -rf \.next\/cache\/fetch-cache && next build$/);
});
