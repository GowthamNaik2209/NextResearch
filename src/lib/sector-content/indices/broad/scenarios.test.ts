import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { getSector } from "../../index";
import { listScenarioSections, listScenarios, type StockImpact } from "../../scenarios";
import { NIFTY50_KEYS, NIFTY50_TWEAKS, NIFTY50_ZONE_IDS } from "../nifty50.extras";
import { SHARED_SCENARIOS, SHARED_SECTIONS, resolveScenarios, sectionsFor, type IndexTweaks, type SharedScenario } from "./scenarios";
import { STOCK_NOTES } from "./stock-notes";
import { NIFTY500_TWEAKS, NIFTYMIDCAP150_TWEAKS, NIFTYSMALLCAP250_TWEAKS } from "./tweaks";
import { keyOf, type BroadIndexSlug } from "./keys";
import { MEMBERS as N500 } from "./nifty500.members.generated";
import { MEMBERS as M150 } from "./niftymidcap150.members.generated";
import { MEMBERS as S250 } from "./niftysmallcap250.members.generated";
import { CONSTITUENTS as N500_FULL } from "./nifty500.generated";
import { CONSTITUENTS as M150_FULL } from "./niftymidcap150.generated";
import { CONSTITUENTS as S250_FULL } from "./niftysmallcap250.generated";

const fixture = JSON.parse(readFileSync(resolve(__dirname, "../../__fixtures__/nifty50-scenarios.json"), "utf8"));
const json = <T>(x: T): T => JSON.parse(JSON.stringify(x));

const N50 = { zones: new Set(NIFTY50_ZONE_IDS), keys: new Set(NIFTY50_KEYS) };
const sets = (m: { key: string; zone: string }[]) => ({ zones: new Set(m.map((x) => x.zone)), keys: new Set(m.map((x) => x.key)) });
const BROAD: Record<BroadIndexSlug, { zones: Set<string>; keys: Set<string>; tweaks: IndexTweaks }> = {
  nifty500: { ...sets(N500), tweaks: NIFTY500_TWEAKS },
  niftymidcap150: { ...sets(M150), tweaks: NIFTYMIDCAP150_TWEAKS },
  niftysmallcap250: { ...sets(S250), tweaks: NIFTYSMALLCAP250_TWEAKS },
};
const nifty50 = (tweaks: IndexTweaks = NIFTY50_TWEAKS) => resolveScenarios("nifty50", N50.zones, N50.keys, tweaks);
const broad = (slug: BroadIndexSlug, tweaks?: IndexTweaks) => resolveScenarios(slug, BROAD[slug].zones, BROAD[slug].keys, tweaks ?? BROAD[slug].tweaks);

test("the Nifty 50 resolves to its frozen scenarios", () => {
  assert.deepStrictEqual(json(nifty50()), fixture);
  assert.deepStrictEqual(json(listScenarios("nifty50")), fixture);
  assert.deepStrictEqual(listScenarioSections("nifty50"), SHARED_SECTIONS);
});

test("the library holds the Nifty 50's 9 sections and 26 scenarios, in order", () => {
  assert.equal(SHARED_SECTIONS.length, 9);
  const everyIndex = SHARED_SCENARIOS.filter((s) => !s.only);
  assert.equal(everyIndex.length, 26);
  assert.deepEqual(everyIndex.map((s) => s.id), fixture.map((s: { id: string }) => s.id));
  for (const s of SHARED_SCENARIOS) assert.equal("stocks" in s, false, s.id);
});

test("size scenarios skip the Nifty 50 and each carry a dated episode", () => {
  const sized = SHARED_SCENARIOS.filter((s) => s.only);
  assert.ok(sized.length >= 3 && sized.length <= 5, `${sized.length} size scenarios`);
  for (const s of sized) {
    assert.ok(s.only!.length > 0 && !s.only!.includes("nifty50"), s.id);
    assert.ok(s.episode && s.episode.from < s.episode.to, s.id);
    assert.ok(SHARED_SECTIONS.some((x) => x.id === s.section), s.id);
  }
});

test("the broad indices take their scenarios and sections from the resolver", () => {
  for (const slug of Object.keys(BROAD) as BroadIndexSlug[]) {
    const own = broad(slug);
    assert.deepStrictEqual(listScenarios(slug), own, slug);
    assert.deepStrictEqual(listScenarioSections(slug), sectionsFor(own), slug);
    for (const sc of own) for (const imp of sc.impacts) assert.ok(BROAD[slug].zones.has(imp.zone), `${slug} ${sc.id} ${imp.zone}`);
  }
});

test("a stock reads the same on every index", () => {
  const big = new Map(broad("nifty500").map((s) => [s.id, s]));
  let compared = 0;
  for (const sc of nifty50()) {
    const other = big.get(sc.id);
    assert.ok(other, sc.id);
    for (const a of sc.stocks ?? []) {
      const b: StockImpact[] = (other.stocks ?? []).filter((x) => x.key === a.key);
      assert.equal(b.length, 1, `${sc.id} ${a.key}`);
      assert.deepStrictEqual(b[0], a, `${sc.id} ${a.key}`);
      compared++;
    }
  }
  assert.ok(compared > 100, `compared ${compared}`);
});

test("an impact override changes only the field it sets", () => {
  const base = nifty50({});
  const tweaked = nifty50({ impacts: { "rbi-cuts": { fin: { severity: 3 } } } });
  const i = base.findIndex((s) => s.id === "rbi-cuts");
  const fin = base[i].impacts.findIndex((x) => x.zone === "fin");
  assert.equal(base[i].impacts[fin].severity, 2);
  assert.deepStrictEqual(tweaked[i].impacts[fin], { ...base[i].impacts[fin], severity: 3 });
  // Everything else is untouched.
  const strip = (all: typeof base) => all.map((s) => ({ ...s, impacts: s.impacts.filter((x, j) => !(s.id === "rbi-cuts" && j === fin)) }));
  assert.deepStrictEqual(strip(tweaked), strip(base));
});

test("a story override replaces only that index's story", () => {
  const story = { "crude-spike": "A different telling." };
  const mid = broad("niftymidcap150", { story });
  const midBase = broad("niftymidcap150", {});
  const spike = mid.find((s) => s.id === "crude-spike")!;
  assert.equal(spike.story, "A different telling.");
  assert.deepStrictEqual({ ...spike, story: "" }, { ...midBase.find((s) => s.id === "crude-spike")!, story: "" });
  assert.deepStrictEqual(mid.filter((s) => s.id !== "crude-spike"), midBase.filter((s) => s.id !== "crude-spike"));
  // Other indices keep the shared story.
  const shared = SHARED_SCENARIOS.find((s) => s.id === "crude-spike")!.story;
  assert.equal(broad("nifty500").find((s) => s.id === "crude-spike")!.story, shared);
  assert.equal(broad("niftysmallcap250").find((s) => s.id === "crude-spike")!.story, shared);
});

test("a scenario with `only` shows on those indices and nowhere else", () => {
  const lib: SharedScenario[] = [
    { ...SHARED_SCENARIOS[0] },
    { id: "small-only", section: "rates", title: "T", blurb: "B", story: "S", effect: "headwind", impacts: [{ zone: "fin", severity: 1, why: "w" }], only: ["niftysmallcap250"] },
  ];
  const ids = (slug: "nifty50" | BroadIndexSlug) =>
    resolveScenarios(slug, slug === "nifty50" ? N50.zones : BROAD[slug].zones, slug === "nifty50" ? N50.keys : BROAD[slug].keys, {}, lib).map((s) => s.id);
  assert.deepEqual(ids("niftysmallcap250"), [SHARED_SCENARIOS[0].id, "small-only"]);
  for (const slug of ["nifty50", "nifty500", "niftymidcap150"] as const) assert.deepEqual(ids(slug), [SHARED_SCENARIOS[0].id], slug);
  // `only` never leaks into the resolved scenario.
  for (const sc of resolveScenarios("niftysmallcap250", BROAD.niftysmallcap250.zones, BROAD.niftysmallcap250.keys, {}, lib)) assert.equal("only" in sc, false);
});

test("a note for a stock not in the index is dropped; no notes leaves no stocks property", () => {
  const notes = STOCK_NOTES["rbi-cuts"].map((t) => t.key).filter((k) => N50.keys.has(k));
  assert.ok(notes.includes("bajfinance"));
  assert.ok(STOCK_NOTES["rbi-cuts"].some((t) => !N50.keys.has(t.key)), "rbi-cuts also has notes on stocks outside the Nifty 50");
  const without = new Set([...N50.keys].filter((k) => k !== "bajfinance"));
  const sc = resolveScenarios("nifty50", N50.zones, without, NIFTY50_TWEAKS).find((s) => s.id === "rbi-cuts")!;
  assert.deepEqual(sc.stocks!.map((t) => t.key), notes.filter((k) => k !== "bajfinance"));
  // Bajaj Finance is not a smallcap: its note never shows there.
  for (const s of broad("niftysmallcap250")) assert.ok(!(s.stocks ?? []).some((t) => t.key === "bajfinance"), s.id);
  const none = resolveScenarios("nifty50", N50.zones, new Set(), NIFTY50_TWEAKS);
  for (const s of none) assert.equal("stocks" in s, false, s.id);
});

test("new-industry impacts are dropped where the index has no such zone, keeping order", () => {
  const extra: SharedScenario = { ...SHARED_SCENARIOS[0], impacts: [...SHARED_SCENARIOS[0].impacts, { zone: "realty", severity: 2, why: "Cheaper home loans" }] };
  const [n50] = resolveScenarios("nifty50", N50.zones, N50.keys, {}, [extra]);
  assert.equal(fixture[0].id, SHARED_SCENARIOS[0].id);
  assert.deepStrictEqual(json(n50.impacts), fixture[0].impacts);
  const [n500] = resolveScenarios("nifty500", BROAD.nifty500.zones, BROAD.nifty500.keys, {}, [extra]);
  assert.equal(n500.impacts.at(-1)!.zone, "realty");
});

test("sectionsFor keeps the sections that have a scenario, in library order", () => {
  assert.deepStrictEqual(sectionsFor(nifty50()), SHARED_SECTIONS);
  const some = nifty50().filter((s) => s.section === "global" || s.section === "rates");
  assert.deepStrictEqual(sectionsFor(some).map((s) => s.id), ["rates", "global"]);
  assert.deepStrictEqual(sectionsFor([]), []);
});

test("stock notes: keyed by an index member's key, for scenarios in the library", () => {
  const ids = new Set(SHARED_SCENARIOS.map((s) => s.id));
  const members = new Set([...N500_FULL, ...M150_FULL, ...S250_FULL].map((c) => keyOf(c.symbol)));
  for (const [id, notes] of Object.entries(STOCK_NOTES)) {
    assert.ok(ids.has(id), id);
    for (const t of notes) assert.ok(members.has(t.key), `${id} ${t.key}`);
  }
});

// Shared text shows on every index, so it names no company; an index that wants a named company
// says so in its own tweaks. Scans each shared story and impact `why`, matched whole-word: the
// record's name without its legal suffix (case-sensitive), its aka names (any case), its NSE
// symbol, the short forms below that the records spell out in full, and "the airline" (the Nifty
// 50's one airline, which most indices don't hold).
const SHORT_FORMS = ["L&T", "Adani Ports", "the airline"];
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (s: string, flags = "") => new RegExp(`(?<![A-Za-z0-9])${esc(s)}(?![A-Za-z0-9])`, flags);
/** Every shared story and impact `why`, labelled. */
const sharedText = () =>
  SHARED_SCENARIOS.flatMap((sc) => [
    { where: `${sc.id} story`, text: sc.story },
    ...sc.impacts.map((imp) => ({ where: `${sc.id} ${imp.zone} why`, text: imp.why })),
  ]);

test("shared stories and impact whys name no constituent company", () => {
  const all = [...N500_FULL, ...M150_FULL, ...S250_FULL];
  const checks = [
    ...all.map((c) => ({ re: word(c.name.replace(/\s+(Ltd\.?|Limited)$/, "")), what: c.name })),
    ...all.flatMap((c) => (c.aka ?? []).map((a) => ({ re: word(a, "i"), what: `${a} (${c.symbol})` }))),
    ...all.map((c) => ({ re: word(c.symbol), what: c.symbol })),
    ...SHORT_FORMS.map((s) => ({ re: word(s), what: s })),
  ];
  const hits: string[] = [];
  for (const t of sharedText()) for (const c of checks) if (c.re.test(t.text)) hits.push(`${t.where}: ${c.what}`);
  assert.deepEqual(hits, []);
});

// Wording that only fits one index (the Nifty 50's own size, membership or weights). Episode notes
// are not scanned: they report what the Nifty itself did in that window, which holds on every page.
const ONE_INDEX_PHRASES = ["the Nifty", "Nifty 50", "Nifty's", "the index's", "outside the index"];
test("shared stories and impact whys use no phrasing that fits only one index", () => {
  const hits: string[] = [];
  for (const t of sharedText()) for (const p of ONE_INDEX_PHRASES) if (word(p, "i").test(t.text)) hits.push(`${t.where}: ${p}`);
  assert.deepEqual(hits, []);
});

test("every index tweak names a real scenario, and an impact tweak a zone that scenario touches", () => {
  const byId = new Map(SHARED_SCENARIOS.map((s) => [s.id, s]));
  const all: Record<string, IndexTweaks> = { nifty50: NIFTY50_TWEAKS, nifty500: NIFTY500_TWEAKS, niftymidcap150: NIFTYMIDCAP150_TWEAKS, niftysmallcap250: NIFTYSMALLCAP250_TWEAKS };
  const bad: string[] = [];
  for (const [slug, t] of Object.entries(all)) {
    for (const id of Object.keys(t.story ?? {})) if (!byId.has(id)) bad.push(`${slug} story ${id}`);
    for (const [id, zones] of Object.entries(t.impacts ?? {})) {
      const sc = byId.get(id);
      if (!sc) { bad.push(`${slug} impacts ${id}`); continue; }
      for (const zone of Object.keys(zones ?? {})) if (!sc.impacts.some((i) => i.zone === zone)) bad.push(`${slug} impacts ${id} ${zone}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("Nifty 50 zone ids and keys match the Nifty 50 sector", () => {
  const sector = getSector("nifty50")!;
  assert.deepEqual([...NIFTY50_ZONE_IDS], sector.zones.map((z) => z.id));
  assert.equal(NIFTY50_ZONE_IDS.length, 15);
  const listed = Object.entries(sector.suppliers).filter(([, s]) => s.listed).map(([k]) => k);
  assert.deepEqual([...NIFTY50_KEYS], listed);
  assert.equal(NIFTY50_KEYS.length, 50);
});

// The browser's scenario code must stay light: walk scenarios.ts's runtime imports (type-only
// imports are erased) and refuse full constituent records, the registry and sector definitions.
test("scenarios.ts pulls in no generated records, registry or sector definition", () => {
  const root = resolve(__dirname, "../..");
  const seen = new Set<string>();
  const bad: string[] = [];
  const walk = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const rel = file.slice(root.length + 1);
    if (/\.generated\.ts$/.test(rel) && !/\.members\.generated\.ts$/.test(rel)) bad.push(rel);
    if (rel === "index.ts" || rel === "products.ts" || /^indices\/[^/]+\.ts$/.test(rel) && !/\.extras\.ts$/.test(rel)) bad.push(rel);
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/^import\s+(?!type\s)[^;]*?from\s+"(\.[^"]+)"/gm)) {
      const base = resolve(dirname(file), m[1].replace(/\.js$/, ""));
      const next = [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((p) => existsSync(p));
      if (next) walk(next);
    }
  };
  walk(resolve(root, "scenarios.ts"));
  assert.ok(seen.has(resolve(root, "indices/broad/scenarios.ts")));
  assert.deepEqual(bad, []);
});

test("a mixed industry reads severity 1, and its text says the way its badge leans", () => {
  const bad: string[] = [];
  for (const slug of Object.keys(BROAD) as BroadIndexSlug[])
    for (const sc of broad(slug))
      for (const imp of sc.impacts) {
        if (!/^Mixed\b/.test(imp.why)) continue;
        const effect = imp.effect ?? sc.effect;
        const lean = effect === "tailwind" ? "leaning up" : "leaning down";
        if (imp.severity !== 1 || !imp.why.startsWith(`Mixed, ${lean}:`)) bad.push(`${slug} ${sc.id} ${imp.zone}: ${effect} ${imp.severity} "${imp.why}"`);
      }
  assert.deepEqual(bad, []);
});

test("Nifty 500: crude and rupee what-ifs don't paint its mixed Services or Oil & Gas whole", () => {
  const scs = new Map(broad("nifty500").map((s) => [s.id, s]));
  for (const id of ["crude-spike", "crude-slump", "rupee-slide", "rupee-rebound", "middle-east-war"]) {
    for (const imp of scs.get(id)!.impacts.filter((i) => i.zone === "services" || i.zone === "oilgas")) {
      assert.ok(imp.severity < 3, `${id} ${imp.zone} at severity 3`);
      assert.doesNotMatch(imp.why, /^(Jet fuel and freight costs|Producers earn more per barrel|Dollar costs at airlines)/, `${id} ${imp.zone} keeps the Nifty 50's reading`);
    }
  }
});

test("a stock note that argues for relief reads as relief (Netweb under a US tech slowdown)", () => {
  const n = STOCK_NOTES["us-tech-slowdown"].find((t) => t.key === "netweb")!;
  assert.equal(n.effect, "tailwind");
  assert.equal(n.severity, 1);
});
