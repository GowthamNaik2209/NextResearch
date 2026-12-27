import { test } from "node:test";
import assert from "node:assert/strict";
import type { CompanyFootprint } from "@/lib/sector-content/exposure";
import { chainRows, homeChain, sectorOfPath } from "./chains";
import { roundUp } from "./PeContextView";

type Sector = CompanyFootprint["sectors"][number];
const sector = (slug: string, zones: Sector["zones"], isIndex = false): Sector => ({ sectorSlug: slug, sectorName: slug.toUpperCase(), href: `/sector/${slug}/explore`, zones, ...(isIndex ? { isIndex: true } : {}) }) as Sector;
const fp = (sectors: Sector[]) => ({ sectors }) as CompanyFootprint;

const footprint = fp([
  sector("telecom", [{ id: "ems", label: "EMS", exposureType: "indirect_supplier", exposureStrength: "medium" }]),
  sector("components", [
    { id: "cam", label: "Camera modules", exposureType: "emerging_entrant", exposureStrength: "low" },
    { id: "pcb", label: "Multi-layer PCBs", exposureType: "direct_supplier", exposureStrength: "high" },
    { id: "hdi", label: "HDI PCBs", exposureType: "direct_supplier", exposureStrength: "high" },
  ]),
  sector("nifty-500", [{ id: "cg", label: "Capital Goods" }], true),
]);

test("chainRows splits supply chains from indices and keeps the site's order", () => {
  const { chains, indices } = chainRows(footprint);
  assert.deepEqual(chains.map((c) => c.slug), ["telecom", "components"]);
  assert.deepEqual(indices.map((c) => c.slug), ["nifty-500"]);
  assert.equal(chains[0].href, "/sector/telecom/explore");
});

test("chainRows lists a chain's steps strongest link first, equal links in the chain's order", () => {
  const { chains } = chainRows(footprint);
  assert.deepEqual(chains[1].steps, ["Multi-layer PCBs", "HDI PCBs", "Camera modules"]);
  assert.equal(chains[1].strength, "high");
});

test("chainRows names each role once, strongest first", () => {
  const { chains } = chainRows(footprint);
  assert.deepEqual(chains[1].roles, ["Direct supplier", "Emerging entrant"]);
  assert.deepEqual(chains[0].roles, ["Indirect supplier"]);
});

test("chainRows gives an index no role and no share", () => {
  const { indices } = chainRows(footprint);
  assert.deepEqual(indices[0].roles, []);
  assert.equal(indices[0].strength, null);
  assert.deepEqual(indices[0].steps, ["Capital Goods"]);
});

test("chainRows copes with a chain that has no roles written and with no footprint", () => {
  const { chains } = chainRows(fp([sector("ports", [{ id: "a", label: "Terminals" }])]));
  assert.deepEqual(chains[0].roles, []);
  assert.equal(chains[0].strength, null);
  assert.deepEqual(chainRows(null), { chains: [], indices: [] });
  assert.deepEqual(chainRows(undefined), { chains: [], indices: [] });
});

test("homeChain is the chain the pop-up was opened from when the company is in it", () => {
  const rows = chainRows(footprint);
  const home = homeChain(rows, "telecom");
  assert.equal(home?.row.slug, "telecom");
  assert.equal(home?.fromHere, true);
  assert.equal(home?.isIndex, false);
  const idx = homeChain(rows, "nifty-500");
  assert.equal(idx?.row.slug, "nifty-500");
  assert.equal(idx?.isIndex, true);
  assert.equal(idx?.fromHere, true);
});

test("homeChain falls back to the strongest supply chain, never claiming it is the page's own", () => {
  const rows = chainRows(footprint);
  for (const here of [undefined, null, "solar"]) {
    const home = homeChain(rows, here);
    assert.equal(home?.row.slug, "components");
    assert.equal(home?.fromHere, false);
  }
});

test("homeChain keeps the first chain on a tie, then the first index, then nothing", () => {
  const tie = chainRows(fp([sector("a", [{ id: "1", label: "One", exposureStrength: "medium" }]), sector("b", [{ id: "2", label: "Two", exposureStrength: "medium" }])]));
  assert.equal(homeChain(tie)?.row.slug, "a");
  const onlyIndex = chainRows(fp([sector("nifty-50", [{ id: "it", label: "IT" }], true)]));
  assert.deepEqual([homeChain(onlyIndex)?.row.slug, homeChain(onlyIndex)?.isIndex], ["nifty-50", true]);
  assert.equal(homeChain(chainRows(null)), null);
});

test("sectorOfPath reads the sector from a sector page's path only", () => {
  assert.equal(sectorOfPath("/sector/datacenter"), "datacenter");
  assert.equal(sectorOfPath("/sector/datacenter/explore"), "datacenter");
  assert.equal(sectorOfPath("/company/kaynes"), null);
  assert.equal(sectorOfPath("/"), null);
  assert.equal(sectorOfPath(null), null);
});

test("roundUp ends the P/E scale on a round figure at or above the largest value", () => {
  assert.equal(roundUp(197.2), 200);
  assert.equal(roundUp(21), 25);
  assert.equal(roundUp(26), 50);
  assert.equal(roundUp(50), 50);
  assert.equal(roundUp(8.3), 10);
  assert.equal(roundUp(0), 1);
  assert.equal(roundUp(NaN), 1);
});
