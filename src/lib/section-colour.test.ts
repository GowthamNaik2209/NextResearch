import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { sectionHue } from "./section-colour";

const read = (f: string) => readFileSync(path.join(import.meta.dirname, "..", f), "utf8");
const css = read("app/globals.css");

test("each page takes its section's colour, and pages outside the sections keep the brand's", () => {
  const cases: [string, string | null][] = [
    ["/docs", "gold"],
    ["/docs/datacenter", "gold"],
    ["/sector/railways", "gold"],
    ["/sector/railways/explore?maps=1", "gold"],
    ["/ipos", "gold"],
    ["/companies", "gold"],
    ["/company/bosch", "gold"],
    ["/industry-pools", "gold"],
    ["/pro-tables", "gold"],
    ["/baskets", "lavender"],
    ["/baskets/ideas/x", "lavender"],
    ["/signals/indicators", "lavender"],
    ["/connections", "sky"],
    ["/updates?view=flows", null],
    ["/daily/2026-12-23", "sand"],
    ["/", null],
    ["/watchlist", null],
    ["/blog/x", null],
    ["/login", null],
    ["/dailyfoo", null],
  ];
  for (const [p, hue] of cases) assert.equal(sectionHue(p), hue, p);
});

// ---------------------------------------------------------------- readability

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, share: number) => a.map((v, i) => v * share + b[i] * (1 - share)) as Rgb;
const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

const block = (start: string) => {
  const i = css.indexOf(start);
  assert.ok(i >= 0, `${start} not found`);
  return css.slice(i, css.indexOf("\n}", i));
};
// A value may point at another token of the same theme ("--hue-gold: var(--brand)").
const token = (src: string, name: string): Rgb => {
  const m = new RegExp(`--${name}: (?:(#[0-9a-f]{6})|var\\(--([a-z0-9-]+)\\));`).exec(src);
  assert.ok(m, `--${name} not found`);
  return m[1] ? rgb(m[1]) : token(src, m[2]);
};
const share = (src: string, name: string) => {
  const m = new RegExp(`--${name}: ([\\d.]+)%;`).exec(src);
  assert.ok(m, `--${name} not found`);
  return Number(m[1]) / 100;
};

const HUES = ["gold", "lavender", "sky", "sand", "mint"];
for (const [theme, start] of [["dark", ":root {"], ["light", ':root[data-theme="light"] {']] as const) {
  test(`${theme}: text reads at 4.5:1 or better on every section's page and cards`, () => {
    const src = block(start);
    const bg = token(src, "bg");
    for (const h of HUES) {
      const hue = token(src, `hue-${h}`);
      const surfaces = { bg, panel: mix(hue, bg, share(src, "tint")), "panel-2": mix(hue, bg, share(src, "tint-2")) };
      for (const [name, s] of Object.entries(surfaces)) {
        for (const t of ["ink", "ink-soft", "pos", "danger", "amber-ink"]) assert.ok(contrast(token(src, t), s) >= 4.5, `${h}: ${t} on ${name} is ${contrast(token(src, t), s).toFixed(2)}`);
        assert.ok(contrast(hue, s) >= 4.5, `${h}: the colour itself on ${name} is ${contrast(hue, s).toFixed(2)}`);
      }
      assert.ok(contrast(bg, hue) >= 4.5, `${h}: text on a filled button`);
    }
  });
}

// ---------------------------------------------------------------- data keeps its own colours

test("charts and heatmaps never take the section's colour", () => {
  const chartFiles = [
    "components/baskets/BasketChart.tsx",
    "components/baskets/BasketAnalysis.tsx",
    "components/baskets/ProjectionAnalysis.tsx",
    "components/signals/StockResults.tsx",
    "components/signals/BasketResults.tsx",
    "components/ipo/IpoSlides.tsx",
    "components/daily/NiftyChart.tsx",
    "components/charts/Heatmap.tsx",
  ];
  assert.doesNotMatch(read("components/stock/SummaryView.tsx"), /-translate-x-1\/2[^"]*bg-accent/, "the 52-week marker uses --chart");
  assert.doesNotMatch(read("components/NrMark.tsx"), /(bg|text)-accent/, "the logo keeps --brand");
  for (const f of chartFiles) assert.doesNotMatch(read(f), /["(]--accent|cssVar\("--accent/, `${f} draws data in --accent: use --chart`);
  // Lavender on the Baskets pages would read as DII beside the DII row.
  assert.doesNotMatch(read("components/stock/IntelligenceView.tsx"), /color="bg-accent"/, "the Promoters bars use --chart");
  for (const f of ["components/charts/Heatmap.tsx", "components/baskets/BasketAnalysis.tsx"])
    assert.match(read(f), /%, var\(--tile\)\)/, `${f}: gain and loss tiles mix with --tile, not the tinted panel`);
});
