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
import type { StockAnswer } from "./ui";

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
