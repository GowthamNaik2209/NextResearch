import { before, test } from "node:test";
import assert from "node:assert/strict";
import { HOME_OVERRIDES, INDEX_HOME_RANK, coveredOnlyInPassing, findSupplierByTicker, getSector, homesFor, isSideLink, linkWeight, listSectors, primaryLink, primarySector, type SectorDef } from "./index";
import { PRODUCTS as PRODUCTS_RAW } from "./products";
import { NEW_COMPANIES } from "./indices/broad/new-companies";
import { CONSTITUENTS as C_MID } from "./indices/broad/niftymidcap150.generated";
import { CONSTITUENTS as C_SMALL } from "./indices/broad/niftysmallcap250.generated";
import { listCompanyPages, primaryAppearance, primaryIndustry } from "./companies";
import { listCompanyMetrics } from "./insights";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { companyKind } from "@/lib/financials/kinds";
import { industryPe, pePeers } from "@/lib/valuation/pe-data";

before(installFinancialsFromDatabase);

test("link weights: strength first, side links half a step down", () => {
  assert.equal(linkWeight({ key: "x", exposureStrength: "high", exposureType: "enabler" }) > linkWeight({ key: "x", exposureStrength: "medium" }), true);
  assert.equal(linkWeight({ key: "x", exposureStrength: "medium", exposureType: "direct_supplier" }) > linkWeight({ key: "x", exposureStrength: "medium", exposureType: "enabler" }), true);
  assert.equal(linkWeight("x"), linkWeight({ key: "x", exposureStrength: "high" }));
});

// The stock pop-up (findSupplierByTicker), the company page (primaryAppearance) and the landing
// screens (listCompanyMetrics) once picked a company's home with three different weightings, so
// AVALON, CYIENT and SRF read as different industries depending on where you looked.
test("every listed company has the same home sector on every surface", () => {
  const metrics = new Map(listCompanyMetrics().map((c) => [c.ticker, c]));
  const pages = listCompanyPages();
  assert.ok(pages.length > 100);
  for (const p of pages) {
    const home = primaryLink(p.ticker);
    assert.ok(home, p.ticker);
    assert.equal(primarySector(p.ticker), home.slug);
    assert.equal(findSupplierByTicker(p.ticker), getSector(home.slug)!.suppliers[home.key], `${p.ticker}: pop-up record`);
    const a = primaryAppearance(p);
    assert.equal(a.sectorSlug, home.slug, `${p.ticker}: company page`);
    assert.equal(p.supplier, getSector(home.slug)!.suppliers[a.companyKey], `${p.ticker}: company page record`);
    const m = metrics.get(p.ticker);
    if (m) assert.equal(m.sectorSlug, home.slug, `${p.ticker}: landing screens`);
  }
});

test("a company's home is its strongest link in a live sector (hand-set homes aside)", () => {
  // An index (the Nifty 50) is a home only for a company no industry or policy maps (homes() in index.ts).
  for (const s of listSectors().filter((x) => !x.muted && x.category !== "index"))
    for (const z of s.zones)
      for (const link of z.suppliers) {
        const sup = s.suppliers[typeof link === "string" ? link : link.key];
        if (!sup?.listed || !sup.f?.ticker || sup.f.ticker in HOME_OVERRIDES) continue;
        const home = primaryLink(sup.f.ticker)!;
        const homeSector = getSector(home.slug)!;
        const homeWeight = Math.max(
          ...homeSector.zones.flatMap((hz) => hz.suppliers.filter((l) => (typeof l === "string" ? l : l.key) === home.key).map(linkWeight)),
        );
        assert.ok(homeWeight >= linkWeight(link), `${sup.f.ticker}: ${s.slug}/${z.id} outranks its home ${home.slug}`);
      }
});

test("the Nifty 50 is a company's home iff it holds the company and no industry or policy maps it in the chain itself", () => {
  const nifty = getSector("nifty50")!;
  const direct = new Set<string>();
  for (const x of listSectors().filter((x) => !x.muted && x.category !== "index"))
    for (const z of x.zones)
      for (const link of z.suppliers) {
        const sup = x.suppliers[typeof link === "string" ? link : link.key];
        if (sup?.listed && sup.f?.ticker && !isSideLink(link)) direct.add(sup.f.ticker);
      }
  for (const sup of Object.values(nifty.suppliers)) {
    const t = sup.f!.ticker;
    assert.equal(primarySector(t) === "nifty50", !direct.has(t), `${t}: home ${primarySector(t)}`);
  }
  // Nothing outside the Nifty 50 ever has it as a home.
  const held = new Set(Object.values(nifty.suppliers).map((s) => s.f!.ticker));
  for (const p of listCompanyPages()) if (!held.has(p.ticker)) assert.notEqual(primarySector(p.ticker), "nifty50", p.ticker);
});

// A broad index is a home only for a company no live industry or policy lists at all and the Nifty 50
// doesn't hold; the smallest index wins (Midcap 150 / Smallcap 250 over the Nifty 500). The rule must
// hold while the broad indices are muted and after they are unmuted.
const PRODUCTS = PRODUCTS_RAW as unknown as Record<string, SectorDef>;
const NEW_TICKERS = Object.keys(NEW_COMPANIES);
const unmutedBroad = () => {
  const copy: Record<string, SectorDef> = { ...PRODUCTS };
  for (const slug of ["nifty500", "niftymidcap150", "niftysmallcap250"]) copy[slug] = { ...PRODUCTS[slug], muted: false };
  return copy;
};
const smallestIndexOf = (t: string) => {
  if (C_MID.some((c) => c.symbol === t)) return "niftymidcap150";
  if (C_SMALL.some((c) => c.symbol === t)) return "niftysmallcap250";
  return "nifty500";
};
for (const [label, homeOf] of [
  ["muted (as registered)", (t: string) => primarySector(t)],
  ["unmuted", (t: string) => homesFor(unmutedBroad()).get(t)?.slug],
] as const)
  test(`broad indices (${label}): a company nothing else lists is homed in the smallest index holding it`, () => {
    for (const t of NEW_TICKERS) assert.equal(homeOf(t), smallestIndexOf(t), t);
  });

test("broad indices unmuted: no covered company changes home", () => {
  const unmuted = homesFor(unmutedBroad(), HOME_OVERRIDES);
  for (const p of listCompanyPages()) {
    if (NEW_TICKERS.includes(p.ticker)) continue;
    assert.equal(unmuted.get(p.ticker)?.slug, primarySector(p.ticker), p.ticker);
  }
});

// P/E in context compares a stock with its primary industry: an industry it is mapped in directly
// beats a policy or index home (Tata Power under the ALMM solar policy is compared with energy), a
// side link never does (SBI's home-loan link in real estate never makes it a real-estate stock), and a
// company with no direct industry keeps its home.
test("primary industry: a direct industry link over a policy or index home, never a side link", () => {
  const byTicker = new Map(listCompanyPages().map((p) => [p.ticker, p]));
  const of = (t: string) => primaryIndustry(byTicker.get(t)!).sectorSlug;
  assert.equal(of("TATAPOWER"), "energy");
  assert.equal(of("TMPV"), "autos"); // a carmaker's home is Automobiles; its EV link is one of its industries
  assert.equal(of("SBIN"), "banks"); // mapped directly in Banks & NBFCs; its real-estate home-loan link stays a side link
  assert.equal(of("BHARATFORG"), "autos"); // hand-set home (HOME_OVERRIDES): a forgings maker, mostly for vehicles
  // L&T is a medium link in railways, real estate and transmission EPC alike; its hand-set home is
  // railways, so its P/E sits beside railway contractors, not property developers.
  assert.equal(of("LT"), "railways");
  assert.equal(of("20MICRONS"), "rareearth");
  for (const p of byTicker.values()) {
    const home = primaryAppearance(p);
    const ind = primaryIndustry(p);
    if (!getSector(home.sectorSlug)!.category) assert.equal(ind, home, p.ticker);
    else if (ind !== home) assert.ok(!ind.side && !getSector(ind.sectorSlug)!.category, p.ticker);
  }
});

// A company that falls back to the Nifty 50 is compared within its bracket of the index.
test("P/E peers: a Nifty 50 fallback is compared within its bracket", () => {
  // ONGC's industry (oil and gas) isn't mapped as a deep dive, so it keeps its Nifty 50 bracket.
  const ongc = pePeers("ONGC")!;
  assert.equal(ongc.name, "Oil Gas & Consumable Fuels (Nifty 50)");
  assert.ok(ongc.peers.some((s) => s.ticker === "COALINDIA"));
  assert.ok(!ongc.peers.some((s) => s.ticker === "HDFCBANK"));
  assert.equal(industryPe("ONGC")?.name, "Oil Gas & Consumable Fuels (Nifty 50)");
  // Once its industry is mapped (FMCG, Wave 3), a former fallback is compared with that industry.
  assert.equal(pePeers("HINDUNILVR")!.name, getSector("fmcg")!.name);
  // Once its industry is mapped, a former fallback is compared with that industry instead.
  assert.equal(pePeers("TCS")!.name, getSector("itservices")!.name);
  assert.ok(pePeers("TCS")!.peers.some((s) => s.ticker === "INFY"));
  assert.equal(pePeers("TATAPOWER")!.name, getSector("energy")!.name);
});

// A lender or an insurer is compared with covered companies of its own kind, not its industry.
test("P/E peers: lenders against covered lenders, insurers against covered insurers", () => {
  const sbi = pePeers("SBIN")!;
  assert.equal(sbi.group, "lender");
  assert.ok(sbi.peers.some((s) => s.ticker === "RECLTD") && sbi.peers.some((s) => s.ticker === "HDFCBANK"));
  assert.ok(!sbi.peers.some((s) => s.ticker === "TCS" || s.ticker === "HDFCLIFE"));
  const rec = pePeers("RECLTD")!;
  assert.ok(rec.peers.every((s) => s.ticker !== "KEI" && s.ticker !== "POLYCAB"), "no cable makers");
  const life = pePeers("HDFCLIFE")!;
  assert.equal(life.group, "insurer");
  assert.ok(life.peers.length > 5 && life.peers.every((s) => companyKind(s.ticker) === "insurer"), "insurers only");
  assert.ok(life.peers.some((s) => s.ticker === "LICI") && life.peers.some((s) => s.ticker === "GODIGIT"));
  assert.equal(industryPe("SBIN")?.group, "lender");
});

test("every index has a home rank (no silent 0, which would rank it with the Nifty 50)", () => {
  const indices = listSectors().filter((x) => x.category === "index").map((x) => x.slug);
  assert.ok(indices.length >= 4);
  for (const slug of indices) assert.ok(Object.hasOwn(INDEX_HOME_RANK, slug), `${slug} has no INDEX_HOME_RANK`);
});

test("hand-set homes: each target already lists the company, and the examples land where the owner approved", () => {
  for (const [t, slug] of Object.entries(HOME_OVERRIDES)) {
    assert.equal(primarySector(t), slug, `${t}: ${slug} does not list it, so the override was skipped`);
    assert.ok(findSupplierByTicker(t), `${t}: home record`);
  }
  const want: Record<string, string> = {
    TATAPOWER: "energy", NTPCGREEN: "energy", KARAMTARA: "transmission", SUNDRMFAST: "autos", PRICOLLTD: "autos", VGUARD: "consumerbrands",
    VOLTAS: "consumerbrands", APLAPOLLO: "metals", CGPOWER: "machinery", RELIANCE: "chemicals", BPCL: "chemicals", MEDIASSIST: "insurance", DIXON: "ecms", LT: "railways",
  };
  for (const [t, slug] of Object.entries(want)) assert.equal(primarySector(t), slug, t);
  // Left by the rule, on purpose: module makers on the solar page, Sona BLW in EV 4-wheelers, suppliers in the industry they serve.
  for (const [t, slug] of Object.entries({ WAAREEENER: "solarmodules", PREMIERENE: "solarmodules", SONACOMS: "ev4w", ASIANPAINT: "realestate", UFLEX: "fmcg", PIIND: "chemicals" }))
    assert.equal(primarySector(t), slug, t);
});

test("covered only in passing: a company the industries name only as a low or medium side link, with no hand-set home", () => {
  for (const t of ["JSWINFRA", "GESHIP", "SCI", "ONGC", "ADANIPORTS", "ENGINERSIN"]) assert.ok(coveredOnlyInPassing(t), t);
  // A high side link (RITES in Railways), a direct link, or a hand-set home keeps the company's industry.
  for (const t of ["RITES", "RELIGARE", "MEDIASSIST", "HDFCBANK", "ASIANPAINT", "TATAPOWER"]) assert.ok(!coveredOnlyInPassing(t), t);
});
