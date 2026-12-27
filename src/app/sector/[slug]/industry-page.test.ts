// The industry page's own arithmetic, against every sector and the live company table (read only).
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";
import { getSector, listSectorSlugs } from "@/lib/sector-content";
import { sectorCompanies } from "@/lib/sector-content/companies";
import { dataAsOf } from "@/lib/sector-content/insights";
import { buildDeck } from "@/lib/sector-content/reports";
import { sentence } from "@/lib/faq";
import { SHORT_LIST, SHORT_POINTS, STEP_COMPANIES, TOP_BOTTLENECKS, bottleneckSplit, hasMore, headerStats, inShort, listedRows, sharedYear, stepGroups, tableLayout } from "./industry-page";

before(installFinancialsFromDatabase);
const sectors = () => listSectorSlugs().map((slug) => getSector(slug)!);

test("In short keeps every line of the write-up: the lead plus Read more is the whole text", () => {
  for (const s of sectors()) {
    const short = inShort(s);
    assert.ok(short.lead.length > 0 && short.lead.length <= SHORT_POINTS, s.slug);
    const thesis = (s.thesisSummary ?? []).map(sentence);
    if (thesis.length) {
      assert.deepEqual([...short.lead, ...short.more], thesis, s.slug);
      assert.deepEqual(short.whyNow, (s.whyNow ?? []).map(sentence), s.slug);
    } else assert.deepEqual(short.whyNow, [], s.slug);
    assert.deepEqual(short.watch, s.featuredSignals ?? [], s.slug);
    assert.equal(hasMore(short), short.more.length + short.whyNow.length + short.watch.length > 0, s.slug);
  }
});

test("In short falls back to Why now when a sector has no summary, and says so once", () => {
  const short = inShort({ thesisSummary: [], whyNow: ["Orders are rising", "Capacity is short."], featuredSignals: [] });
  assert.deepEqual(short.lead, ["Orders are rising.", "Capacity is short."]);
  assert.deepEqual(short.whyNow, []);
  assert.equal(hasMore(short), false);
  assert.deepEqual(inShort({ thesisSummary: undefined, whyNow: undefined, featuredSignals: undefined }).lead, []);
});

test("the header blocks are the report's own figures, or counted from the covered companies", () => {
  for (const s of sectors()) {
    const deck = buildDeck(s.slug);
    const stats = headerStats(s, deck, dataAsOf());
    assert.ok(stats.length <= 4, s.slug);
    for (const st of stats) assert.ok(st.value && st.label, `${s.slug}: ${JSON.stringify(st)}`);
    if (deck) assert.deepEqual(stats.map((x) => [x.value, x.label, x.source]), deck.report.keyStats.slice(0, 4).map((k) => [k.value, k.label, k.sub ?? null]), s.slug);
    else assert.equal(stats[0].value, String(listedRows(s).length), s.slug);
  }
});

test("every step appears once, in its area, and no company is lost from a step without a count", () => {
  for (const s of sectors()) {
    const groups = stepGroups(s);
    const steps = groups.flatMap((g) => g.steps);
    assert.deepEqual(steps.map((x) => x.id).sort(), s.zones.map((z) => z.id).sort(), s.slug);
    for (const step of steps) {
      const zone = s.zones.find((z) => z.id === step.id)!;
      assert.ok(step.companies.length <= STEP_COMPANIES, `${s.slug}/${step.id}`);
      const tickers = new Set(step.companies.map((c) => c.ticker ?? c.key));
      assert.equal(tickers.size, step.companies.length, `${s.slug}/${step.id}: a company twice`);
      assert.ok(step.companies.length + step.hidden <= (zone.suppliers ?? []).length, `${s.slug}/${step.id}`);
      if ((zone.suppliers ?? []).length > 0) assert.ok(step.companies.length > 0, `${s.slug}/${step.id}`);
      // Listed companies come before unlisted ones.
      const firstUnlisted = step.companies.findIndex((c) => !c.listed);
      if (firstUnlisted >= 0) assert.ok(step.companies.slice(firstUnlisted).every((c) => !c.listed), `${s.slug}/${step.id}`);
    }
  }
});

test("the listed table has every listed company once, largest first", () => {
  for (const s of sectors()) {
    const rows = listedRows(s);
    const listed = sectorCompanies(s).filter((c) => c.supplier.listed && c.supplier.f?.ticker);
    assert.deepEqual(rows.map((r) => r.ticker).sort(), listed.map((c) => c.ticker).sort(), s.slug);
    const caps = rows.map((r) => r.mcapCr ?? -1);
    assert.deepEqual(caps, [...caps].sort((a, b) => b - a), s.slug);
    for (const r of rows) assert.ok(r.name && r.step, `${s.slug}/${r.ticker}`);
  }
});

test("the table's columns follow what the companies are", () => {
  assert.equal(tableLayout(listedRows(getSector("banks")!)), "lender");
  assert.equal(tableLayout(listedRows(getSector("insurance")!)), "financial");
  assert.equal(tableLayout(listedRows(getSector("datacenter")!)), "operating");
  assert.equal(tableLayout([]), "operating");
  assert.equal(tableLayout([{ kind: "lender" }, { kind: "operating" }]), "operating");
});

test("the growth column names a year only when every shown figure is for that year", () => {
  assert.equal(sharedYear([{ fy: "FY26", revGrowth: 4 }, { fy: "FY26", revGrowth: -2 }, { fy: "FY25", revGrowth: null }]), "FY26");
  assert.equal(sharedYear([{ fy: "FY26", revGrowth: 4 }, { fy: "FY25", revGrowth: 1 }]), null);
  assert.equal(sharedYear([]), null);
});

test("bottlenecks: a few on top, every other one behind More bottlenecks, none twice", () => {
  for (const s of sectors()) {
    const b = bottleneckSplit(s);
    const all = new Set(s.zones.flatMap((z) => z.bottlenecks ?? []));
    assert.ok(b.top.length <= TOP_BOTTLENECKS, s.slug);
    const shown = [...b.top.map((t) => t.text), ...b.rest.flatMap((r) => r.items)];
    assert.equal(shown.length, new Set(shown).size, s.slug);
    assert.deepEqual([...shown].sort(), [...all].sort(), s.slug);
    assert.equal(b.restCount, shown.length - b.top.length, s.slug);
  }
  assert.deepEqual(bottleneckSplit({ zones: [] }), { top: [], rest: [], restCount: 0 });
});

test("the short list is shorter than a screen", () => assert.ok(SHORT_LIST >= 5 && SHORT_LIST <= 10));
