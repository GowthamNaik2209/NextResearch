// Rendering test for the Daily pages. Usage: npm run check:daily [baseUrl]
// Needs the dev server running with DAILY_FIXTURE=1 (default http://localhost:3000).
// Opens /daily/fixture, /daily/fixture?closed=1 and ?closed=preview at 5 widths in light and dark, saves a screenshot
// of each to .daily-render/, and exits 1 listing every problem.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const WIDTHS = [360, 375, 768, 1024, 1280];
const THEMES = ["light", "dark"] as const;
// The closed-day fixture has no market data, so by design it has no Nifty chart; the open one must.
const PAGES = [
  { name: "open", path: "/daily/fixture", chart: true },
  { name: "closed", path: "/daily/fixture?closed=1", chart: false },
  { name: "preview", path: "/daily/fixture?closed=preview", chart: false },
];
const OUT = ".daily-render";

// Runs inside the page. Returns a list of problems.
function inspect(chartExpected: boolean): string[] {
  const problems: string[] = [];
  const W = window.innerWidth;
  const label = (el: Element) => `${(el as HTMLElement).className?.toString().slice(0, 60) || el.tagName}: ${(el.textContent || "").trim().slice(0, 40)}`;
  if (document.documentElement.scrollWidth > W) problems.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${W})`);
  const spill = new Set<string>();
  const tiny = new Set<string>();
  for (const el of Array.from(document.querySelectorAll("main *, header *"))) {
    // The section chip row scrolls sideways by design; SVG text is checked separately.
    if (el.closest('nav[aria-label="In this edition"]') || el.closest("svg")) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || (el as HTMLElement).offsetParent === null) continue;
    const h = el as HTMLElement;
    // .sr-only is a 1 px clip box, not content. (.tap-target's ::after is switched off before measuring.)
    const hidden = h.matches(".sr-only, .sr-only *");
    if (!hidden && h.scrollWidth > h.clientWidth + 1 && h.clientWidth > 0 && cs.overflowX !== "auto" && cs.overflowX !== "scroll") spill.add(`content wider than its box, ${label(el)}`);
    if (el.getBoundingClientRect().right > W + 1) spill.add(`past the right edge, ${label(el)}`);
    // The shared InfoTip "i" glyph (an 11 px icon) is not text.
    const isInfoTip = el.tagName === "BUTTON" && el.hasAttribute("aria-expanded") && (el.textContent || "").trim() === "i" && /font-serif/.test(el.className);
    const own = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent || "").trim());
    if (own && !isInfoTip && parseFloat(cs.fontSize) < 12) tiny.add(`text under 12 px (${cs.fontSize}), ${label(el)}`);
  }
  problems.push(...spill, ...tiny);
  // Chart: 12 px is the floor for axis labels too, and no two labels may overlap.
  const texts = Array.from(document.querySelectorAll("main svg text")) as SVGTextElement[];
  if (chartExpected && texts.length === 0) problems.push("the Nifty chart did not render (no chart labels)");
  if (!chartExpected && (texts.length > 0 || document.querySelector('main [role="img"][aria-label^="Nifty 50 closes"]'))) problems.push("a Nifty chart rendered where none is expected");
  for (const t of texts) if (parseFloat(getComputedStyle(t).fontSize) < 12) problems.push(`chart label under 12 px: ${t.textContent}`);
  const boxes = texts.map((t) => ({ t, b: t.getBBox(), svg: t.ownerSVGElement }));
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].b, b = boxes[j].b;
      if (boxes[i].svg === boxes[j].svg && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height)
        problems.push(`chart labels overlap: "${boxes[i].t.textContent}" and "${boxes[j].t.textContent}"`);
    }
  const text = document.body.innerText;
  for (const bad of ["NaN", "undefined"]) if (text.includes(bad)) problems.push(`page text contains "${bad}"`);
  return problems;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const failures: string[] = [];
  let views = 0;
  for (const page of PAGES)
    for (const theme of THEMES)
      for (const width of WIDTHS) {
        views++;
        const id = `${page.name}-${theme}-${width}`;
        const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
        // tsx compiles with keepNames, which wraps functions in __name(); the page has no such helper.
        await ctx.addInitScript("window.__name = (f) => f;");
        await ctx.addInitScript((t) => {
          try { localStorage.setItem("nr-theme", t); } catch {}
          document.documentElement.setAttribute("data-theme", t);
        }, theme);
        const p = await ctx.newPage();
        const res = await p.goto(BASE + page.path, { waitUntil: "networkidle" });
        if (!res || res.status() !== 200) {
          failures.push(`${id}: HTTP ${res?.status()} (is the server running with DAILY_FIXTURE=1?)`);
          await ctx.close();
          continue;
        }
        const actual = await p.evaluate(() => document.documentElement.getAttribute("data-theme"));
        // The chart draws after hydration, at its measured size; give it time (a missing chart is reported by inspect).
        if (page.chart) await p.waitForSelector("main svg text", { timeout: 5000 }).catch(() => {});
        await p.addStyleTag({ content: ".tap-target::after{display:none !important}" });
        await p.waitForTimeout(400);
        const problems = actual === theme ? await p.evaluate(inspect, page.chart) : [`theme did not apply (${actual})`];
        await p.screenshot({ path: `${OUT}/${id}.png`, fullPage: true });
        for (const pr of problems) failures.push(`${id}: ${pr}`);
        await ctx.close();
      }
  await browser.close();
  if (failures.length) {
    console.error(failures.join("\n"));
    console.error(`\n${failures.length} problem(s) across ${views} views`);
    process.exit(1);
  }
  console.log(`all ${views} views clean`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
