// How long each cached page may stand without being told its data changed. Most are rebuilt when the
// figures change (src/lib/financials/load.ts links them to it), so their own clock is only a backstop.
// A page that shows something the clock itself changes keeps the short one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { BACKSTOP_SECONDS } from "@/lib/backstop";

const APP = join(process.cwd(), "src", "app");
const files = (readdirSync(APP, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f));
const timers = new Map(files.flatMap((f) => {
  const m = readFileSync(join(APP, f), "utf8").match(/^export const revalidate = (\d+);/m);
  return m ? [[relative(APP, join(APP, f)), Number(m[1])] as const] : [];
}));

// What the clock changes on each: the day's edition and IPO status (home), the editions listed
// (sitemap, llms.txt), IPO status (the rest), the day Pro stops being free (pricing, terms), and the day's price statistics, which a page can be
// built without (the basket).
const SHORT = ["page.tsx", "sitemap.ts", "llms.txt/route.ts", "ipos/opengraph-image.tsx", "docs/page.tsx", "docs/search-index/route.ts", "baskets/industry/[slug]/page.tsx", "pricing/page.tsx", "terms/page.tsx"];

test("pages the clock changes are rebuilt every 15 minutes, every other cached page on the backstop", () => {
  assert.ok(timers.size >= 18, String(timers.size));
  for (const [f, s] of timers) assert.equal(s, SHORT.includes(f) ? 900 : BACKSTOP_SECONDS, f);
  for (const f of SHORT) assert.ok(timers.has(f), f);
});

test("a page on the backstop shows nothing the clock changes", () => {
  for (const [f, s] of timers) {
    if (s === 900) continue;
    const src = readFileSync(join(APP, f), "utf8");
    assert.ok(!/listIpos|getIpo|listIpoDecks|ipoCards|new Date\(\)|Date\.now\(\)/.test(src), f);
    assert.ok(/ensureFinancials\(/.test(src), `${f}: linked to the figures`);
  }
});
