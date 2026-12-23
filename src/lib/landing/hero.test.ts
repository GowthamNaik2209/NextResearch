// The hero's links are typed by hand (short, chosen wording), so this holds them to the content: a
// renamed industry or scenario fails here instead of sending a first-time visitor to a 404.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { listSectors } from "@/lib/sector-content";
import { SCENARIOS } from "@/lib/sector-content/scenarios";
import { HERO_MAPS, HERO_QUESTION_LISTS, featuredThesis, heroQuestions } from "./hero";

const live = new Set(listSectors().filter((s) => !s.muted).map((s) => s.slug));

test("every hero map is a live industry or policy with a picture in both themes", () => {
  assert.equal(HERO_MAPS.length, 3);
  for (const m of HERO_MAPS) {
    assert.ok(live.has(m.slug), `${m.slug} is not live`);
    for (const theme of ["dark", "light"]) assert.ok(existsSync(join(process.cwd(), "src/components/landing", `hero-map-${m.slug}-${theme}.jpg`)), `${m.slug} has no ${theme} picture`);
  }
});

const DAY = 86_400_000;
const NOON = Date.UTC(2026, 11, 23, 6, 30);
const days = (n: number) => Array.from({ length: n }, (_, i) => NOON + i * DAY);

test("every hero question leads to a page that exists", () => {
  for (const { href } of HERO_QUESTION_LISTS.flat()) {
    const url = new URL(href, "https://x.test");
    const [, section, slug, view] = url.pathname.split("/");
    if (section !== "sector") {
      assert.ok(existsSync(join(process.cwd(), "src/app", section, "page.tsx")), `${href}: no such page`);
      continue;
    }
    assert.ok(live.has(slug), `${href}: ${slug} is not live`);
    const scenario = url.searchParams.get("scenario");
    if (scenario) {
      assert.equal(view, "explore");
      assert.ok(SCENARIOS[slug]?.some((s) => s.id === scenario), `${href}: no such scenario`);
    }
  }
});

test("the three questions all change every day, and never ask about one industry twice", () => {
  const seen = days(400).map((t) => heroQuestions(t));
  const slug = (href: string) => (href.startsWith("/sector/") ? href.split(/[/?]/)[2] : href);
  seen.forEach((qs, i) => {
    assert.equal(new Set(qs.map((q) => slug(q.href))).size, 3);
    if (i) qs.forEach((q, n) => assert.notEqual(q.text, seen[i - 1][n].text));
  });
});

test("a new thesis is featured each day, and every industry and policy gets a turn before one repeats", () => {
  const all = listSectors();
  const pool = all.filter((s) => s.category !== "index" && !s.muted && s.thesisSummary?.length && s.whyNow?.length);
  const round = days(pool.length).map((t) => featuredThesis(all, t)!.slug);
  assert.deepEqual([...round].sort(), pool.map((s) => s.slug).sort());
  assert.equal(featuredThesis(all, NOON + pool.length * DAY)!.slug, round[0]);
  // The day turns at midnight in India, 18:30 UTC.
  const midnight = Date.UTC(2026, 11, 23, 18, 30);
  assert.equal(featuredThesis(all, midnight - 1), featuredThesis(all, NOON));
  assert.notEqual(featuredThesis(all, midnight), featuredThesis(all, NOON));
  assert.equal(featuredThesis([], NOON), undefined);
});
