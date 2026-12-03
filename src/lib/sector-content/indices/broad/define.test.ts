import { test } from "node:test";
import assert from "node:assert/strict";
import { getSector, listSectors } from "../../index";
import { SECTOR_LOADERS } from "../../sectors/load";
import { INDUSTRY_ZONE, type BroadIndexSlug } from "./keys";
import { BROAD_DOMAINS, DOMAINS, INDUSTRIES } from "./industries";
import { NEW_COMPANIES, NOT_YET_COVERED } from "./new-companies";
import { BROAD_INDICES } from "./define";
import { CONSTITUENTS as C500 } from "./nifty500.generated";
import { CONSTITUENTS as CMID } from "./niftymidcap150.generated";
import { CONSTITUENTS as CSMALL } from "./niftysmallcap250.generated";

const RECORDS: Record<BroadIndexSlug, { symbol: string; industry: string }[]> = {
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
    const recs = RECORDS[slug].filter((r) => !(r.symbol in NOT_YET_COVERED));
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

test("a NOT_YET_COVERED symbol (HEGRAPHITE) gets no tile; listed suppliers = constituents minus NOT_YET_COVERED", () => {
  assert.ok("HEGRAPHITE" in NOT_YET_COVERED);
  for (const slug of BROAD_INDICES) {
    const s = getSector(slug)!;
    const all = RECORDS[slug];
    const gaps = all.filter((r) => r.symbol in NOT_YET_COVERED).length;
    assert.ok(!("hegraphite" in s.suppliers), slug);
    assert.ok(!JSON.stringify(s.zones).includes("hegraphite"), slug);
    assert.equal(Object.values(s.suppliers).filter((x) => x.listed).length, all.length - gaps, slug);
  }
  assert.ok(RECORDS.nifty500.some((r) => r.symbol === "HEGRAPHITE"), "HEGRAPHITE is still a Nifty 500 constituent");
});

test("listSectors includes all three and the loaders exist", () => {
  const slugs = listSectors().map((x) => x.id);
  for (const slug of BROAD_INDICES) {
    assert.ok(slugs.includes(slug), slug);
    assert.equal(typeof SECTOR_LOADERS[slug], "function", slug);
  }
});

test("BROAD_DOMAINS keeps DOMAINS' ids, titles and colours with its own size-neutral descriptions", () => {
  const frame = (d: (typeof DOMAINS)[number]) => JSON.stringify({ ...d, description: undefined });
  assert.deepEqual(BROAD_DOMAINS.map(frame), DOMAINS.map(frame));
  for (const [i, d] of BROAD_DOMAINS.entries()) assert.notEqual(d.description, DOMAINS[i].description, d.id);
  for (const slug of BROAD_INDICES) assert.deepEqual(getSector(slug)!.domains, BROAD_DOMAINS, slug);
});

test("no broad-index text is a placeholder", () => {
  const texts = [
    ...BROAD_INDICES.map((slug) => ({ where: slug, text: JSON.stringify(getSector(slug)) })),
    { where: "INDUSTRIES", text: JSON.stringify(INDUSTRIES) },
    { where: "BROAD_DOMAINS", text: JSON.stringify(BROAD_DOMAINS) },
    { where: "NEW_COMPANIES", text: JSON.stringify(NEW_COMPANIES) },
  ];
  for (const t of texts) assert.doesNotMatch(t.text, /placeholder/i, t.where);
});

// Shared copy must read right on every broad index: no company names, no wording tied to one index.
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (s: string, flags = "") => new RegExp(`(?<![A-Za-z0-9])${esc(s)}(?![A-Za-z0-9])`, flags);
const sharedCopy = () => [
  ...Object.entries(INDUSTRIES).flatMap(([name, c]) =>
    [c.desc, c.roleInSystem, c.whyItMatters, c.valuePoolDescription, ...c.bottlenecks, ...c.keyDrivers, ...c.keyRisks, ...c.investorMetrics].map((text) => ({ where: name, text }))),
  ...BROAD_DOMAINS.map((d) => ({ where: `domain ${d.id}`, text: d.description })),
];

test("industry and domain copy names no constituent company and fits every broad index", () => {
  const all = [...C500, ...CMID, ...CSMALL] as unknown as { symbol: string; name: string; aka?: string[] }[];
  const checks = [
    ...all.map((c) => ({ re: word(c.name.replace(/\s+(Ltd\.?|Limited)$/, "")), what: c.name })),
    ...all.flatMap((c) => (c.aka ?? []).map((a) => ({ re: word(a, "i"), what: `${a} (${c.symbol})` }))),
    ...all.map((c) => ({ re: word(c.symbol), what: c.symbol })),
    ...["Nifty 50", "Nifty 500", "Midcap", "Smallcap", "the index's", "our companies"].map((p) => ({ re: word(p, "i"), what: p })),
  ];
  const hits: string[] = [];
  for (const t of sharedCopy()) for (const c of checks) if (c.re.test(t.text)) hits.push(`${t.where}: ${c.what}`);
  assert.deepEqual(hits, []);
});

test("related industries are real zone ids, never the zone itself, and pages keep only the zones they have", () => {
  const ids = new Set(Object.values(INDUSTRY_ZONE));
  for (const c of Object.values(INDUSTRIES)) for (const r of c.relatedComponents) { assert.ok(ids.has(r), `${c.id} -> ${r}`); assert.notEqual(r, c.id); }
  for (const slug of BROAD_INDICES) {
    const s = getSector(slug)!;
    const zones = new Set(s.zones.map((z) => z.id));
    for (const z of s.zones) for (const r of z.relatedComponents ?? []) assert.ok(zones.has(r), `${slug} ${z.id} -> ${r}`);
  }
});
