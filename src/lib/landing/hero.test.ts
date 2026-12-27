// The hero's maps are typed by hand (short, chosen wording), so this holds them to the content: a
// renamed industry fails here instead of sending a first-time visitor to a 404.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { listSectors } from "@/lib/sector-content";
import { HERO_MAPS } from "./hero";

const live = new Set(listSectors().filter((s) => !s.muted).map((s) => s.slug));

test("every hero map is a live industry or policy with a picture in both themes", () => {
  assert.equal(HERO_MAPS.length, 3);
  for (const m of HERO_MAPS) {
    assert.ok(live.has(m.slug), `${m.slug} is not live`);
    const has = (theme: string, kind = "") => existsSync(join(process.cwd(), "src/components/landing", `hero-map-${m.slug}-${theme}${kind}.jpg`));
    for (const theme of ["dark", "light"]) assert.ok(has(theme), `${m.slug} has no ${theme} picture`);
    // The phone picture is optional, but never in one theme only.
    assert.equal(has("dark", "-phone"), has("light", "-phone"), `${m.slug} has a phone picture in one theme only`);
  }
});

test("each map's caption reads as one sentence after its lead", () => {
  for (const m of HERO_MAPS) {
    assert.match(m.lead, /^When it .+:$/, `${m.slug}: the lead ends in a colon`);
    assert.match(m.line, /^[a-z].+\.$/, `${m.slug}: the line carries on in lower case and ends in a full stop`);
  }
});
