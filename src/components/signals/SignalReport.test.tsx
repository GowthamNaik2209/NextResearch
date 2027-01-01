// The PDF says what the page says about hindsight rules: the warning always, the year-before check
// whenever the page has it (after a search on this visit).
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Metrics, dataGaps, type DailyBars } from "@/lib/signals/compute";
import { runSignals } from "@/lib/signals/engine";
import type { Hindsight } from "@/lib/signals/hindsight";
import { PRESETS } from "@/lib/signals/strategy";
import { HindsightNote } from "./HindsightNote";
import { ReportBody } from "./SignalReport";
import { yearRows } from "@/lib/signals/years";
import { ResultHeader } from "./ResultHeader";
import type { StockAnswer } from "./ui";
import { YEARS_PRINT, YearTable } from "./YearTable";

const t: string[] = [];
for (let d = Date.UTC(2026, 11, 31); t.length < 400; d -= 86_400_000) {
  const wd = new Date(d).getUTCDay();
  if (wd !== 0 && wd !== 6) t.unshift(new Date(d).toISOString().slice(0, 10));
}
const c = t.map((_, i) => 100 + 10 * Math.sin(i / 9));
const bars: DailyBars = { t, c, o: c, h: c, l: c, v: c.map(() => 1000) };
const gaps = dataGaps(bars);
const plain = { ...PRESETS[0].strategy, range: "1Y" as const };
const result = runSignals(new Metrics({ bars, nifty: c.map(() => 100), panel: null, panelAsked: true, gaps }), plain, 0)!;
const answer: StockAnswer = { kind: "stock", scope: "stock", target: "ABC", name: "Abc", ticker: "ABC", lastDay: t[t.length - 1], gaps, result, readings: [] };
const strategy = { ...plain, found: "2026-12-31" };
const search: Hindsight = { strategy, from: "2025-12-30", to: "2026-12-31", ret: 54.5, hold: 3.3, tried: 7_800_000, prior: { from: "2024-12-30", to: "2025-12-30", then: 99.4, after: -0.5, hold: 3.3 } };

const report = (over: Partial<Parameters<typeof ReportBody>[0]> = {}) => renderToStaticMarkup(<ReportBody answer={answer} strategy={strategy} printedOn="2027-01-01" siteUrl="https://x" {...over} />);
const LINE = "The same search a year earlier found rules that made +99.4% in that year, then −0.5% in the year after, when holding made +3.3%.";

test("the PDF and the page give the same year-before check", () => {
  for (const html of [report({ search }), renderToStaticMarkup(<HindsightNote found="2026-12-31" search={search} />)]) {
    assert.match(html, /Did it hold up\?/);
    assert.ok(html.includes(LINE));
  }
  assert.match(report({ search: { ...search, prior: null } }), /no earlier year of prices/);
});

test("without a search on this visit the PDF keeps the warning alone, and ordinary rules carry neither", () => {
  assert.match(report(), /Found in hindsight/);
  assert.doesNotMatch(report(), /Did it hold up/);
  assert.doesNotMatch(report({ strategy: plain, search }), /hindsight|Did it hold up/i);
});

// Year by year: the page and the PDF print the same rows, for hindsight rules over more than their year.
const long = runSignals(new Metrics({ bars, nifty: c.map(() => 100), panel: null, panelAsked: true, gaps }), { ...plain, range: "2Y" }, 0)!;
const over2Y = { answer: { ...answer, result: long }, strategy: { ...strategy, range: "2Y" as const } };
const years = yearRows(long, strategy.found, "2Y")!;
const figures = (html: string) => [...(html.match(/Whole range[\s\S]*?<\/tr>/)?.[0] ?? "").matchAll(/<td[^>]*>([^<]*)<\/td>/g)].map((m) => m[1]).filter(Boolean);

test("over more than a year the page and the PDF both split the return by year, with the same figures", () => {
  const html = renderToStaticMarkup(<YearTable years={years} />), pdf = report(over2Y);
  for (const x of [html, pdf]) {
    assert.match(x, /Year by year/);
    assert.match(x, /Searched year/);
    assert.match(x, /Not searched/);
  }
  assert.equal(figures(html).length, 4);
  assert.deepEqual(figures(html), figures(pdf));
  assert.ok(pdf.includes(YEARS_PRINT));
  assert.ok(pdf.indexOf("Growth of ₹100") < pdf.indexOf("Year by year") && pdf.indexOf("Year by year") < pdf.indexOf("Trades · "));
  assert.match(html, /aria-label="About the year by year table"/);
});

test("the headline result links to the table, in words that fit its rows", () => {
  const head = (y: typeof years | null) => renderToStaticMarkup(<ResultHeader rules={110} hold={105} figures={{ rules: long.rules, hold: long.hold }} closed={9} split={long.split} hindsight years={y} />);
  const id = renderToStaticMarkup(<YearTable years={years} />).match(/id="([^"]+)"/)![1];
  assert.ok(head(years).includes(`href="#${id}"`));
  const full = { ...years, rows: [years.rows[0], { ...years.rows[1], from: "2024-12-30" }] };
  assert.match(head(full), /Check previous year’s performance/);
  assert.match(head({ ...years, rows: [years.rows[0], { ...years.rows[1], from: "2025-12-10" }] }), /Check earlier performance/);
  assert.match(head({ ...years, rows: [...years.rows, years.rows[1]] }), /Check previous years’ performance/);
  assert.match(head({ ...years, rows: [{ ...years.rows[0], kind: "since" }, years.rows[0]] }), /Check performance since found/);
  assert.doesNotMatch(head(null), /performance/);
});

test("the PDF has no yearly table on the searched year alone, or for ordinary rules", () => {
  for (const html of [report(), report({ ...over2Y, strategy: { ...plain, range: "2Y" } })]) assert.doesNotMatch(html, /year by year/i);
});
