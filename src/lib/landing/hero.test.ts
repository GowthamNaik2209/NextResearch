// The hero's links are typed by hand (short, chosen wording), so this holds them to the content: a
// renamed industry or scenario fails here instead of sending a first-time visitor to a 404.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { listSectors } from "@/lib/sector-content";
import { SCENARIOS } from "@/lib/sector-content/scenarios";
import { HERO_MAPS, HERO_QUESTIONS } from "./hero";

const live = new Set(listSectors().filter((s) => !s.muted).map((s) => s.slug));

test("every hero map is a live industry or policy with a picture in both themes", () => {
  assert.equal(HERO_MAPS.length, 3);
  for (const m of HERO_MAPS) {
    assert.ok(live.has(m.slug), `${m.slug} is not live`);
    for (const theme of ["dark", "light"]) assert.ok(existsSync(join(process.cwd(), "src/components/landing", `hero-map-${m.slug}-${theme}.jpg`)), `${m.slug} has no ${theme} picture`);
  }
});

test("every hero question leads to a page that exists", () => {
  assert.equal(HERO_QUESTIONS.length, 3);
  for (const { href } of HERO_QUESTIONS) {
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
