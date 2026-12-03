import { test } from "node:test";
import assert from "node:assert/strict";
import { getSector, listSectors } from "../../index";
import { SECTOR_LOADERS } from "../../sectors/load";
import { INDUSTRY_ZONE, type BroadIndexSlug } from "./keys";
import { INDUSTRIES } from "./industries";
import { BROAD_INDICES } from "./define";
import { CONSTITUENTS as C500 } from "./nifty500.generated";
import { CONSTITUENTS as CMID } from "./niftymidcap150.generated";
import { CONSTITUENTS as CSMALL } from "./niftysmallcap250.generated";

const RECORDS: Record<BroadIndexSlug, { industry: string }[]> = {
  nifty500: C500, niftymidcap150: CMID, niftysmallcap250: CSMALL,
};

test("INDUSTRIES agrees with INDUSTRY_ZONE for all 20 industries", () => {
  assert.equal(Object.keys(INDUSTRY_ZONE).length, 20);
  assert.deepEqual(Object.keys(INDUSTRIES).sort(), Object.keys(INDUSTRY_ZONE).sort());
  for (const name of Object.keys(INDUSTRY_ZONE)) assert.equal(INDUSTRIES[name].id, INDUSTRY_ZONE[name], name);
});

test("BROAD_INDICES lists the three slugs", () => {
  assert.deepEqual([...BROAD_INDICES], ["nifty500", "niftymidcap150", "niftysmallcap250"]);
});

for (const slug of ["nifty500", "niftymidcap150", "niftysmallcap250"] as BroadIndexSlug[]) {
  test(`${slug}: one zone per industry, one supplier per constituent, header count`, () => {
    const s = getSector(slug)!;
    assert.ok(s, "registered");
    const recs = RECORDS[slug];
    const industries = [...new Set(recs.map((r) => r.industry))];
    assert.equal(s.zones.length, industries.length);
    assert.deepEqual(s.zones.map((z) => z.id).sort(), industries.map((i) => INDUSTRY_ZONE[i]).sort());
    for (const z of s.zones) assert.ok(Object.values(INDUSTRIES).some((i) => i.id === z.id), z.id);
    const listed = Object.values(s.suppliers).filter((x) => x.listed);
    assert.equal(listed.length, recs.length);
    assert.ok(s.headerSub.includes(String(recs.length)), s.headerSub);
    assert.equal(s.category, "index");
    assert.equal(s.stage, "heatmap");
    assert.equal(s.muted, true);
    assert.ok((s.whyNow?.length ?? 0) <= 3 && (s.thesisSummary?.length ?? 0) <= 3);
    for (const z of s.zones) for (const sup of z.suppliers) { const k = typeof sup === "string" ? sup : sup.key; assert.ok(s.suppliers[k], k); }
  });
}

test("listSectors includes all three and the loaders exist", () => {
  const slugs = listSectors().map((x) => x.id);
  for (const slug of BROAD_INDICES) {
    assert.ok(slugs.includes(slug), slug);
    assert.equal(typeof SECTOR_LOADERS[slug], "function", slug);
  }
});
