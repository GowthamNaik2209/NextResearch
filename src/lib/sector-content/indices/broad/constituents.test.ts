import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { INDUSTRY_ZONE, isCompanyWideNote, keyOf, type BroadIndexSlug, type ConstituentRecord } from "./keys";
import { NEW_COMPANIES, NOT_YET_COVERED, PENDING_RECORDS } from "./new-companies";
import { readConstituents } from "../../index-coverage";
import { getSector } from "../../index";
import { listCompanyPages } from "../../companies";
import { buildConstituentRecords, diffConstituents, homeLookup, leftEveryIndex } from "../../../../../scripts/build-index-constituents";
import { CONSTITUENTS as C500, AS_OF as D500 } from "./nifty500.generated";
import { CONSTITUENTS as CMID, AS_OF as DMID } from "./niftymidcap150.generated";
import { CONSTITUENTS as CSMALL, AS_OF as DSMALL } from "./niftysmallcap250.generated";
import { MEMBERS as M500 } from "./nifty500.members.generated";
import { MEMBERS as MMID } from "./niftymidcap150.members.generated";
import { MEMBERS as MSMALL } from "./niftysmallcap250.members.generated";

const FILES: Record<BroadIndexSlug, { records: ConstituentRecord[]; asOf: string; members: { key: string; zone: string }[] }> = {
  nifty500: { records: C500, asOf: D500, members: M500 },
  niftymidcap150: { records: CMID, asOf: DMID, members: MMID },
  niftysmallcap250: { records: CSMALL, asOf: DSMALL, members: MSMALL },
};
const csv = (slug: string) => readFileSync(resolve(__dirname, `../../../../../data/${slug}.csv`), "utf8");

test("keyOf lower-cases and strips non-alphanumerics", () => {
  assert.equal(keyOf("M&M"), "mm");
  assert.equal(keyOf("BAJAJ-AUTO"), "bajajauto");
  assert.equal(keyOf("HDFCBANK"), "hdfcbank");
});

test("every Nifty 50 supplier key is keyOf(its ticker)", () => {
  const sector = getSector("nifty50")!;
  let n = 0;
  for (const [key, sup] of Object.entries(sector.suppliers)) {
    if (!sup.listed || !sup.f?.ticker) continue;
    assert.equal(key, keyOf(sup.f.ticker), sup.f.ticker);
    n++;
  }
  assert.ok(n >= 50);
});

test("every constituent symbol is a covered company or a named gap", () => {
  const covered = new Set(listCompanyPages().map((p) => p.ticker));
  for (const [slug, f] of Object.entries(FILES)) {
    assert.ok(f.records.length > 0, slug);
    for (const r of f.records)
      assert.ok(covered.has(r.symbol) || r.symbol in NEW_COMPANIES || r.symbol in NOT_YET_COVERED, `${slug}: ${r.symbol} is neither covered nor named`);
  }
});

test("generated files are current", () => {
  for (const [slug, f] of Object.entries(FILES)) {
    const rebuilt = buildConstituentRecords(readConstituents(csv(slug)), homeLookup);
    assert.deepStrictEqual(f.records, rebuilt, `${slug}: run npx tsx scripts/build-index-constituents.ts`);
    assert.deepStrictEqual(f.members.map((m) => m.key), f.records.filter((r) => !(r.symbol in NOT_YET_COVERED)).map((r) => r.key), `${slug} members: run npx tsx scripts/build-index-constituents.ts`);
    assert.match(f.asOf, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("every members zone is a value of INDUSTRY_ZONE", () => {
  const zones = new Set(Object.values(INDUSTRY_ZONE));
  for (const [slug, f] of Object.entries(FILES)) for (const m of f.members) assert.ok(zones.has(m.zone), `${slug}: ${m.key} has unknown zone ${m.zone}`);
});

test("records carry text only, no figures", () => {
  for (const f of Object.values(FILES))
    for (const r of f.records) assert.deepStrictEqual(Object.keys(r).filter((k) => !["symbol", "key", "industry", "name", "role", "strengths", "risks", "aka", "note"].includes(k)), [], r.symbol);
});

test("diffConstituents names joiners and leavers", () => {
  assert.deepStrictEqual(diffConstituents(["A", "B", "C"], ["B", "C", "D", "E"]), { joined: ["D", "E"], left: ["A"] });
  assert.deepStrictEqual(diffConstituents(["A"], ["A"]), { joined: [], left: [] });
});

test("the builder names a symbol with no text", () => {
  assert.throws(() => buildConstituentRecords([{ symbol: "ZZZZ", industry: "Power", name: "Zed" }], () => null), /ZZZZ/);
});

test("every new company has a role, two strengths and two risks, and the only gap is HEGRAPHITE", () => {
  assert.deepEqual(Object.keys(NOT_YET_COVERED), ["HEGRAPHITE"]);
  assert.match(NOT_YET_COVERED.HEGRAPHITE, /FY27/);
  assert.equal(PENDING_RECORDS.HEGRAPHITE.name, "HEG Ltd");
  for (const symbol of Object.keys(NOT_YET_COVERED)) assert.ok(!(symbol in NEW_COMPANIES), `${symbol} is in both NEW_COMPANIES and NOT_YET_COVERED`);
  for (const [symbol, t] of Object.entries(NEW_COMPANIES)) {
    assert.ok(t.name && t.role.length > 20, symbol);
    assert.equal(t.strengths?.length, 2, `${symbol} strengths`);
    assert.equal(t.risks?.length, 2, `${symbol} risks`);
  }
});

test("an index tile carries only company-wide notes; one-off years still reach the screens", () => {
  for (const [slug, f] of Object.entries(FILES)) for (const r of f.records) if (r.note) assert.ok(isCompanyWideNote(r.note), `${slug}: ${r.symbol} carries a home-industry note: ${r.note}`);
  // The coverage tests' one-off rule reads these notes on the index tiles.
  const notes = new Map(Object.values(FILES).flatMap((f) => f.records.filter((r) => r.note).map((r) => [r.symbol, r.note!] as const)));
  for (const t of ["ESCORTS", "HINDUNILVR", "ZYDUSWELL", "VEDPOWER", "JSWCEMENT", "RAMCOCEM"]) assert.match(notes.get(t) ?? "", /one-off/, t);
  // Kinds that stay on the home page.
  for (const n of ["Data centres are a small part of a diversified company", "Exposure here is contract-making of ACs and washing machines", "ECMS: multi-layer PCB, camera modules, coils", "Solar is not reported as a separate segment", "Hydrogen equipment is a small share of revenue"])
    assert.equal(isCompanyWideNote(n), false, n);
  for (const n of ["Consolidated figures include REC", "Calendar-year (Jan-Dec) reporting", "Name changed from LTIMindtree on 17 Apr 2026", "Listed Jun 2026 after the Vedanta demerger", "Combined ratio reported as CISR (Ind AS)", "Earnings are its share of Bajaj Finserv and Bajaj Auto"])
    assert.equal(isCompanyWideNote(n), true, n);
});

test("every newly covered company has a company page, and a rebalance can't drop one silently", () => {
  const pages = new Set(listCompanyPages().map((p) => p.ticker));
  for (const symbol of Object.keys(NEW_COMPANIES)) assert.ok(pages.has(symbol), `${symbol} has no company page`);
  // Today every one is in an index; the builder stops on one that left them all.
  assert.deepEqual(leftEveryIndex(Object.values(FILES).flatMap((f) => f.records.map((r) => r.symbol))), []);
  assert.deepEqual(leftEveryIndex(["AIAENG"], { AIAENG: {}, ACE: {} }), ["ACE"]);
});
