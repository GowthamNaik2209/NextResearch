import assert from "node:assert/strict";
import { before, test } from "node:test";
import { authoredIpo, getIpo, listIpoDecks, listIpos, priceBandTop } from "./index";
import { expandLive } from "./live";
import { combinePatches, installIpoLive, mergeIpoLive } from "./live-store";
import { validateIpo } from "./validate";
import { liveIpoStatus } from "./status";
import { companyFinancials, parseCrore } from "../sector-content";
import { installFinancialsFromDatabase } from "@/lib/financials/test-db";

// Company figures come from the database (DATABASE_URL), as in the app.
before(installFinancialsFromDatabase);

test("every IPO deck is well formed", () => {
  for (const r of listIpos()) assert.deepEqual(validateIpo(r), [], r.slug);
});

test("IPO slugs are unique", () => {
  const slugs = listIpos().map((r) => r.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

test("IPOs are listed nearest-to-listing first", () => {
  const order = { open: 0, upcoming: 1, approved: 2, filed: 3, listed: 4 } as const;
  const stages = listIpos().map((r) => order[r.status.stage]);
  assert.deepEqual(stages, [...stages].sort((a, b) => a - b));
});

test("a peer with an NSE ticker we cover resolves to its supplier record", () => {
  for (const d of listIpoDecks())
    for (const p of d.peers) if (p.supplier) assert.equal(p.supplier.f?.ticker, p.ticker, `${d.slug}: ${p.name}`);
});

test("an NSE peer shows the same figures as its industry and policy pages", () => {
  for (const d of listIpoDecks())
    for (const p of d.peers) {
      if (!p.ticker) continue;
      const f = companyFinancials(p.ticker);
      assert.ok(f, `${d.slug}: ${p.ticker} is not in the company table`);
      assert.deepEqual([p.mcapCr, p.revenueCr, p.pe, p.asOf], [parseCrore(f.mcap), f.rev?.[4] ?? null, f.kpi?.[0] ?? null, f.asOf], `${d.slug}: ${p.ticker}`);
      if (p.supplier) assert.deepEqual(p.supplier.f && { ...p.supplier.f, note: null }, { ...f, note: null }, `${d.slug}: ${p.ticker} pop-up record`);
    }
});

// The authored chip ("Opens 21 Oct") is written once; the stage must follow the dated timeline.
const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));

// A deck as authored before it opened (Paras Healthcare's, Oct 2026), so the test doesn't move when a
// live deck is updated to listed.
const authored = {
  status: { stage: "upcoming" as const, label: "Opens 21 Oct", detail: "" },
  timeline: [
    { date: "19 Oct 2026", event: "Anchor investor bidding", done: false },
    { date: "21 Oct 2026", event: "Issue opens", done: false },
    { date: "23 Oct 2026", event: "Issue closes; allotment 26 Oct (tentative)", done: false },
    { date: "28 Oct 2026", event: "Listing on BSE and NSE (tentative)", done: false },
  ],
};

test("an IPO's stage and chip follow its dates, not the authored text", () => {
  const paras = (d: string) => liveIpoStatus(authored, day(d)).status;
  assert.deepEqual([paras("2026-10-20").stage, paras("2026-10-20").label], ["upcoming", "Opens 21 Oct"]);
  assert.deepEqual([paras("2026-10-22").stage, paras("2026-10-22").label], ["open", "Open · closes 23 Oct"]);
  assert.deepEqual([paras("2026-10-25").stage, paras("2026-10-25").label], ["upcoming", "Closed · lists 28 Oct"]);
  assert.equal(paras("2026-10-29").stage, "listed");
  // No dated window to go by: the authored stage stays.
  assert.equal(getIpo("phonepe", day("2027-06-01"))!.status.stage, "approved");
});

test("no IPO chip promises an opening date that has passed", () => {
  for (const d of ["2026-10-22", "2026-10-24", "2026-11-15"])
    for (const r of listIpos(day(d))) {
      const m = r.status.label.match(/^Opens (\d{1,2}) (\w{3})/);
      if (m) assert.ok(Date.parse(`${m[1]} ${m[2]} 2026 UTC`) >= day(d), `${r.slug} on ${d}: "${r.status.label}"`);
    }
  // Sorted on the live stage.
  const order = { open: 0, upcoming: 1, approved: 2, filed: 3, listed: 4 } as const;
  const stages = listIpoDecks(day("2026-10-22")).map((r) => order[r.status.stage]);
  assert.deepEqual(stages, [...stages].sort((a, b) => a - b));
});

test("a listed deck shows its own current figures from the company table, against its issue price", () => {
  const listed = listIpoDecks().filter((d) => d.ticker);
  assert.ok(listed.some((d) => d.slug === "nse") && listed.some((d) => d.slug === "manipal-hospitals"));
  for (const d of listed) {
    const f = companyFinancials(d.ticker!);
    assert.ok(f && d.now, `${d.slug}: ${d.ticker} is not in the company table`);
    const price = parseFloat(f.price!.replace(/[^\d.]/g, ""));
    assert.deepEqual([d.now.price, d.now.mcapCr, d.now.pe, d.now.asOf], [price, parseCrore(f.mcap), f.kpi?.[0] ?? null, f.asOf ?? null], d.slug);
    // A just-listed deck may name its ticker before its final issue price is confirmed (Zetwerk):
    // then it is compared with the top of its price band, and says so.
    const base = d.issue.issuePrice ?? priceBandTop(d.issue.priceBand);
    assert.equal(d.now.vsBasis, d.issue.issuePrice ? "issue" : base ? "band-top" : null, d.slug);
    assert.equal(d.now.vsIssuePct, base ? (price / base - 1) * 100 : null, d.slug);
  }
});

test("the top of a price band is its highest figure", () => {
  assert.equal(priceBandTop("₹143 - 151"), 151);
  assert.equal(priceBandTop("₹1,700 - 1,785 (priced at ₹1,785)"), 1785);
  assert.equal(priceBandTop(null), null);
  assert.equal(priceBandTop("Not yet set"), null);
});

// --- The live block: dated facts in one place, the timeline rows and status sentence built from it ---

test("a live deck's timeline and status sentence follow its dates", () => {
  const oyo = authoredIpo("oyo")!;
  const before = expandLive(oyo, day("2026-12-08"));
  assert.deepEqual(before.timeline.slice(-5).map((t) => t.event), ["Anchor book bidding", "Issue opens", "Issue closes", "Basis of allotment", "Listing on NSE and BSE"]);
  assert.match(before.status.detail, /^Price band ₹12 - 13 for the all-fresh ₹3,350 Cr issue/);
  assert.match(before.status.detail, /the issue opens on 11 Dec and closes on 15 Dec, allotment is on 16 Dec and listing on NSE and BSE is on 18 Dec/);
  const sub = { ...oyo, live: { ...oyo.live!, subscription: { asOf: "15 Dec", final: true, overall: 12.5, qib: 20.1, nii: 8, retail: 3.2 }, listing: { nse: 14.3, bse: 14.3 } } };
  const listed = expandLive(sub, day("2026-12-19"));
  assert.match(listed.status.detail, /closed at 12.5x \(QIB 20.1x, NII 8x, retail 3.2x\) and listed on 18 Dec at ₹14.3 on NSE and BSE \(\+10.0%\)/);
  assert.equal(listed.timeline.at(-1)!.event, "Listed at ₹14.3 on NSE and BSE (+10.0%)");
  assert.equal(listed.timeline.at(-3)!.event, "Issue closes: 12.5x subscribed (QIB 20.1x, NII 8x, retail 3.2x)");
  // A deck without live is untouched.
  const zepto = authoredIpo("zepto")!;
  assert.equal(expandLive(zepto, day("2026-12-08")), zepto);
});

test("the validator catches prose the live facts have overtaken", () => {
  const oyo = authoredIpo("oyo")!;
  const deck = (patch: (d: typeof oyo) => void) => {
    const d = structuredClone({ ...oyo, slug: "test-deck" });
    patch(d);
    return validateIpo(d).join("\n");
  };
  assert.equal(deck(() => {}), "");
  assert.match(deck((d) => { d.stance.line = "Hard to judge until the price band is set."; }), /until the price band/);
  assert.match(deck((d) => { d.valuationNote = "At the ₹10-11 band it looks cheap."; }), /₹10-11 band/);
  assert.match(deck((d) => { d.live!.subscription = { asOf: "15 Dec", final: true, overall: 12.5 }; d.keyStats[0].sub = "subscribed 9x"; }), /prose says 9x/);
  // A source's headline is not our prose: a day-1 story keeps its day-1 figure.
  assert.doesNotMatch(deck((d) => { d.live!.subscription = { asOf: "15 Dec", final: true, overall: 12.5 }; d.sources[0].title = "Day 1: 0.44x Subscribed"; }), /prose says/);
  assert.match(deck((d) => { d.timeline.push({ date: "11 Dec 2026", event: "Issue opens", done: false }); }), /built from live.dates/);
  assert.match(deck((d) => { d.live!.dates.close = "9 Dec 2026"; }), /out of order/);
  // A stored row that dates a deck with no opening or closing day is ignored, not shown broken.
  const zepto = authoredIpo("zepto")!;
  assert.equal(mergeIpoLive(zepto, { checked: "8 Dec 2026", live: { dates: { listing: "17 Dec 2026" } } }).live, undefined);
});

// --- Moving facts from the database (IpoLive) laid over the authored decks ---

test("the database's facts win over the code's and date an approved deck", () => {
  const zepto = authoredIpo("zepto")!;
  const p = {
    checked: "8 Dec 2026",
    issue: { priceBand: "₹400 - 420", lotSize: "35 shares (₹14,700 at the upper band)", valuationCr: 42000 },
    live: { dates: { open: "10 Dec 2026", close: "12 Dec 2026", listing: "17 Dec 2026" } },
    sources: [{ title: "Zepto price band", source: "Example", url: "https://example.com/zepto-band" }],
  };
  const m = mergeIpoLive(zepto, p);
  assert.equal(m.issue.priceBand, "₹400 - 420");
  assert.equal(m.issue.valuationCr, 42000);
  assert.equal(m.issue.leadManagers, zepto.issue.leadManagers);
  assert.equal(m.status.stage, "upcoming");
  assert.ok(m.timeline.every((t) => t.done), "the authored launch window still to come is dropped");
  assert.equal(m.sources[0], zepto.sources[0]);
  assert.equal(m.sources.at(-1)!.url, "https://example.com/zepto-band");
  assert.ok(m.sources.length <= 8);
  const shown = liveIpoStatus(expandLive(m, day("2026-12-11")), day("2026-12-11"));
  assert.equal(shown.status.label, "Open · closes 12 Dec");
  assert.ok(m.timeline.length + 3 <= 8);
  // Installed rows reach every reader; an empty install restores the code's values.
  installIpoLive({ zepto: p });
  assert.equal(getIpo("zepto", day("2026-12-11"))!.issue.priceBand, "₹400 - 420");
  installIpoLive({});
  assert.equal(getIpo("zepto", day("2026-12-11"))!.issue.priceBand, null);
});

test("updates combine with the stored row: dates merge, sources add up", () => {
  const a = { checked: "7 Dec 2026", issue: { priceBand: "₹12 - 13" }, live: { dates: { open: "11 Dec 2026", close: "15 Dec 2026" } }, sources: [{ title: "a", source: "A", url: "https://a.example" }] };
  const b = { checked: "8 Dec 2026", live: { dates: { listing: "18 Dec 2026" }, subscription: { asOf: "11 Dec", final: false, overall: 1.2 } }, sources: [{ title: "a", source: "A", url: "https://a.example" }, { title: "b", source: "B", url: "https://b.example" }] };
  const c = combinePatches(a, b);
  assert.equal(c.checked, "8 Dec 2026");
  assert.deepEqual(c.live!.dates, { open: "11 Dec 2026", close: "15 Dec 2026", listing: "18 Dec 2026" });
  assert.equal(c.issue!.priceBand, "₹12 - 13");
  assert.deepEqual(c.sources!.map((s) => s.url), ["https://a.example", "https://b.example"]);
});
