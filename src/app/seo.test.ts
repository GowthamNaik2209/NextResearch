// The SEO / AEO gate (docs/SOP-NEW-MODULE.md, "SEO and AEO"): every page under src/app is either kept
// out of search (noindex, or a redirect) or wired for search and answer engines - its own canonical,
// link-preview tags, structured data, and a place in the sitemap and llms.txt. A new page that is none
// of these fails here, so a feature can't ship invisible to Google and AI assistants by accident.
// It reads the source files, so it runs without a database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const APP = join(process.cwd(), "src", "app");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "api" ? [] : pages(p);
    return /^page\.(tsx|ts|jsx|js|mdx)$/.test(name) ? [p] : [];
  });
}

/** Every share-card route under src/app. */
function images(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return images(p);
    return /^(opengraph|twitter)-image\.tsx$/.test(name) ? [p] : [];
  });
}

/** The file's path under src/app with "/" separators, on any OS. */
const relPath = (file: string) => relative(APP, file).split(sep).join("/");

/** "src/app/baskets/industry/[slug]/page.tsx" -> "/baskets/industry/" (a dynamic route's fixed prefix). Route groups "(x)" aren't in the URL. */
function routeOf(file: string): string {
  const parts = relPath(file)
    .split("/")
    .slice(0, -1)
    .filter((x) => !/^\(.*\)$/.test(x));
  const fixed = parts.findIndex((x) => x.startsWith("["));
  const path = `/${(fixed < 0 ? parts : parts.slice(0, fixed)).join("/")}`;
  return fixed < 0 ? path : `${path.replace(/\/$/, "")}/`;
}

// Indexable pages that meet a requirement somewhere other than their own page.tsx, each with why.
const ELSEWHERE: Record<string, { reason: string; skip: ("shareMeta" | "jsonLd" | "sitemap" | "llms")[] }> = {
  "/": { reason: "share tags in layout.tsx; structured data in layout.tsx and the landing FaqSection", skip: ["shareMeta", "jsonLd", "llms"] },
};
// A page whose canonical points at another page is a view of that page, not a page of its own.
const VIEW_OF_ANOTHER = ["/sector/[slug]/explore"];

// Comments out, so a comment that mentions "canonical" or a URL doesn't count as the thing itself.
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const sitemap = code(readFileSync(join(APP, "sitemap.ts"), "utf8"));
const llms = code(readFileSync(join(APP, "llms.txt", "route.ts"), "utf8"));

/**
 * The route's URL in a list file: a fixed page as the exact URL (followed by the closing backtick of
 * its string, or the ")" of a markdown link), so "/updates?view=flows" doesn't stand in for "/updates";
 * a dynamic route as its prefix followed by the interpolated slug.
 */
const listed = (list: string, route: string) => {
  const url = `\${SITE_URL}${route}`;
  return route.endsWith("/") ? list.includes(`${url}\${`) : ["`", ")"].some((end) => list.includes(url + end));
};

test("every page is noindex, a redirect, or wired for search and answer engines", () => {
  const problems: string[] = [];
  for (const file of pages(APP)) {
    const src = code(readFileSync(file, "utf8"));
    const rel = relPath(file);
    if (VIEW_OF_ANOTHER.some((v) => rel.startsWith(v.slice(1)))) continue;
    const canonical = /alternates:\s*\{[^}]*canonical/.test(src);
    if (/index:\s*false/.test(src) && !canonical) continue; // kept out of search
    // Only forwards elsewhere: a default export that is nothing but a redirect, and no metadata.
    if (/export default function \w*\(\)\s*\{\s*redirect\([^)]*\);?\s*\}/.test(src) && !/metadata/i.test(src)) continue;
    const route = routeOf(file);
    const skip = ELSEWHERE[route]?.skip ?? [];
    const need: [string, boolean][] = [
      ["a canonical (alternates.canonical)", canonical],
      ["link-preview tags (shareMeta)", skip.includes("shareMeta") || /shareMeta\(/.test(src)],
      ["structured data (<JsonLd> or ld+json)", skip.includes("jsonLd") || /<JsonLd|ld\+json/.test(src)],
      [`a sitemap entry for ${route}`, skip.includes("sitemap") || route === "/" || listed(sitemap, route)],
      [`an llms.txt line for ${route}`, skip.includes("llms") || listed(llms, route)],
    ];
    for (const [what, ok] of need) if (!ok) problems.push(`${rel}: missing ${what}`);
  }
  assert.deepEqual(problems, [], `Pages not wired for SEO/AEO (see docs/SOP-NEW-MODULE.md):\n${problems.join("\n")}`);
});

test("the About page is indexable, listed, and says NextResearch is not SEBI registered", () => {
  const about = code(readFileSync(join(APP, "about", "page.tsx"), "utf8"));
  assert.ok(/alternates:\s*\{[^}]*canonical/.test(about) && /shareMeta\(/.test(about) && /<JsonLd/.test(about), "/about: canonical, link-preview tags and structured data");
  assert.ok(!/index:\s*false/.test(about), "/about: indexable");
  assert.ok(listed(sitemap, "/about") && listed(llms, "/about"), "/about: sitemap and llms.txt");
  // The anchors the footer's Trust links open.
  for (const id of ["about", "numbers", "sources", "disclaimer", "corrections"]) assert.ok(about.includes(`["${id}",`), `/about#${id}`);
  const line = "not registered with SEBI as a research analyst or investment adviser";
  assert.ok(about.includes(line), "/about states it");
  assert.ok(readFileSync(join(process.cwd(), "src", "components", "SiteFooter.tsx"), "utf8").replace(/\s+/g, " ").includes(line), "the footer states it on every page");
});

test("privacy policy and terms: linked from every footer and the sign-up and log-in forms, and true to the services in use", () => {
  const read = (...p: string[]) => readFileSync(join(process.cwd(), "src", ...p), "utf8").replace(/\s+/g, " ");
  const consent = read("components", "PolicyConsent.tsx");
  for (const href of ['href="/privacy"', 'href="/terms"']) {
    assert.ok(read("components", "SiteFooter.tsx").includes(href), `footer: ${href}`);
    assert.ok(consent.includes(href), `PolicyConsent: ${href}`);
  }
  for (const p of ["signup", "login"]) assert.ok(read("app", p, "page.tsx").includes("<PolicyConsent />"), `/${p} shows the line`);
  // Every outside company that handles a reader's data is named. Adding one means adding it here and on the page.
  const privacy = read("app", "privacy", "page.tsx");
  for (const name of ["Supabase", "Vercel", "Google", "Resend", "Anthropic"]) assert.ok(privacy.includes(`<Row term="${name}">`), `/privacy names ${name}`);
  assert.ok(read("app", "terms", "page.tsx").includes("not registered with SEBI as a research analyst or investment adviser"), "/terms states the SEBI line");
});

test("robots.txt keeps account and API pages out, and nothing indexable", () => {
  const robots = readFileSync(join(APP, "robots.ts"), "utf8");
  for (const p of ["/api/", "/auth/", "/watchlist", "/login", "/signup"]) assert.ok(robots.includes(`"${p}"`), p);
  for (const p of ["/baskets", "/signals/indicators", "/updates", "/company"]) assert.ok(!robots.includes(`"${p}"`), `${p} must stay crawlable`);
});

test("each /updates view has its own canonical, sitemap entry and llms.txt line", () => {
  const page = code(readFileSync(join(APP, "updates", "page.tsx"), "utf8"));
  for (const view of ["/updates?view=filings", "/updates?view=flows"]) {
    assert.ok(page.includes(`canonical: "${view}"`), `${view}: canonical`);
    assert.ok(listed(sitemap, view), `${view}: sitemap`);
    assert.ok(listed(llms, view), `${view}: llms.txt`);
  }
});

test("llms.txt says industry pages have Pro tables (not every page: muted ones have none)", () => {
  assert.ok(llms.includes("Industry pages have a Stock heatmap, Industry pools and Pro tables"), "llms.txt: Pro tables line");
  assert.ok(!llms.includes("Every industry page has"), "llms.txt: no overclaim");
});

test("NextResearch Daily: /daily and each edition are indexable and listed (noindex only while unreadable); the fixture page is not", () => {
  const read = (p: string) => code(readFileSync(join(APP, ...p.split("/"), "page.tsx"), "utf8"));
  for (const p of ["daily", "daily/[date]", "daily/editions"]) {
    const src = read(p);
    assert.ok(/alternates:\s*\{[^}]*canonical/.test(src), `${p}: canonical`);
    assert.ok(/shareMeta\(/.test(src), `${p}: shareMeta`);
    assert.ok(/<JsonLd/.test(src), `${p}: structured data`);
    assert.ok(!/index:\s*false/.test(src.replace(/NOT_FOUND_METADATA/g, "")), `${p}: indexable`);
    // The could-not-load state is noindex through the shared UNAVAILABLE_ROBOTS, so it is not matched here.
  }
  assert.ok(listed(sitemap, "/daily") && listed(sitemap, "/daily/editions"), "sitemap: /daily and /daily/editions");
  assert.ok(listed(sitemap, "/daily/") && /listEditions\(/.test(sitemap), "sitemap: one entry per published edition, from listEditions");
  assert.ok(listed(llms, "/daily") && listed(llms, "/daily/") && /listEditions\(/.test(llms), "llms.txt: /daily and the editions, from listEditions");
  const fixture = read("daily/fixture");
  assert.ok(/index:\s*false/.test(fixture) && !/canonical/.test(fixture), "/daily/fixture is noindex with no canonical");
  assert.ok(/DAILY_FIXTURE/.test(fixture) && /notFound\(\)/.test(fixture), "/daily/fixture is 404 unless DAILY_FIXTURE=1");
  const robots = readFileSync(join(APP, "robots.ts"), "utf8");
  assert.ok(!robots.includes('"/daily'), "/daily must stay crawlable");
});

test("NextResearch Daily: DAILY_ENABLED=0 leaves /daily and its editions out of the sitemap and llms.txt, without reading them", () => {
  for (const [name, src] of [["sitemap", sitemap], ["llms.txt", llms]] as const) {
    assert.ok(/dailyEnabled\(\)/.test(src), `${name}: reads the Daily switch`);
    assert.ok(/daily\s*\?\s*await\s+[\w.]+\(/.test(src) || /if\s*\(\s*daily\s*\)/.test(src), `${name}: lists editions only when the Daily is on`);
  }
  assert.ok(/\.\.\.\(daily\s*\?/.test(sitemap), "sitemap: the /daily and /daily/editions entries only when the Daily is on");
});

test("the About page's anchors that the site links to all exist", () => {
  const about = code(readFileSync(join(APP, "about", "page.tsx"), "utf8"));
  assert.ok(about.includes('["contact",'), "/about#contact");
});

test("icons: the gold square on deep green in every size, and no letter mark", () => {
  const svg = readFileSync(join(APP, "icon.svg"), "utf8");
  assert.ok(svg.includes("#0f5c4a") && svg.includes("#f0b53f"), "icon.svg: deep green and gold");
  assert.ok(!/<path|<text/.test(svg), "icon.svg: two squares, no drawn letter");
  // A PNG's width and height are the two 4-byte numbers after its 16-byte header.
  const pngSize = (file: string) => {
    const b = readFileSync(file);
    assert.equal(b.toString("latin1", 1, 4), "PNG", `${file}: a PNG`);
    return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`;
  };
  assert.equal(pngSize(join(APP, "apple-icon.png")), "180x180", "apple-icon.png");
  const ico = readFileSync(join(APP, "favicon.ico"));
  const icoSizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico.readUInt8(6 + 16 * i));
  for (const s of [16, 32]) assert.ok(icoSizes.includes(s), `favicon.ico holds ${s}px`);
  // Every icon the manifest names is a file of the size it says; one of them is maskable.
  const manifest = readFileSync(join(APP, "manifest.ts"), "utf8");
  const icons = [...manifest.matchAll(/src: "(\/icons\/[^"]+)", sizes: "(\d+x\d+)"/g)];
  assert.ok(icons.length >= 3 && /purpose: "maskable"/.test(manifest), "manifest: 192, 512 and a maskable icon");
  for (const [, src, sizes] of icons) assert.equal(pngSize(join(process.cwd(), "public", ...src.split("/"))), sizes, src);
  for (const size of ["192x192", "512x512"]) assert.ok(icons.some((i) => i[2] === size), `manifest: ${size}`);
  // The logo search engines are given is one of those files.
  const logo = /logo: `\$\{SITE_URL\}(\/icons\/[^`]+)`/.exec(readFileSync(join(APP, "layout.tsx"), "utf8"));
  assert.ok(logo && icons.some((i) => i[1] === logo[1]), "layout.tsx: the Organization logo is a manifest icon");
  // The script that draws them and the files agree on the mark.
  const script = readFileSync(join(process.cwd(), "scripts", "make-icons.mjs"), "utf8");
  assert.ok(script.includes("#0f5c4a") && script.includes("#f0b53f"), "scripts/make-icons.mjs draws the same colours");
});

test("share cards: the white look, the wordmark with no letter tile, and plain wording", () => {
  const og = readFileSync(join(process.cwd(), "src", "lib", "og.tsx"), "utf8");
  assert.ok(!/>\s*N\s*</.test(code(og)), "og.tsx: no lone N tile");
  assert.ok(/SITE_NAME\}/.test(og) && /BRAND\.gold/.test(og), "og.tsx: the name, then the gold square");
  const site = readFileSync(join(process.cwd(), "src", "lib", "site.ts"), "utf8");
  assert.ok(/bg: "#ffffff"/.test(site) && /accent: "#0f5c4a"/.test(site) && /gold: "#f0b53f"/.test(site), "site.ts BRAND: white, deep green and gold");
  // Every card's own words (its quoted text): "industries", never "themes", and no long dashes.
  const cards = [join(process.cwd(), "src", "lib", "og.tsx"), ...images(APP)];
  assert.ok(cards.length >= 7, "og.tsx and each opengraph-image route");
  for (const file of cards) {
    const words = [...code(readFileSync(file, "utf8")).matchAll(/"([^"\n]*)"|`([^`]*)`/g)].map((m) => (m[1] ?? m[2]).replace(/\$\{[^}]*\}/g, "")).join("\n");
    assert.ok(!/\bthemes?\b/i.test(words), `${file}: says "themes"`);
    assert.ok(!/[\u2013\u2014]/.test(words), `${file}: has a long dash`);
  }
});

test("page descriptions and link-preview lines: no long dashes, no spaced hyphens, no \"themes\"", () => {
  const problems: string[] = [];
  for (const file of pages(APP)) {
    const src = code(readFileSync(file, "utf8"));
    for (const m of src.matchAll(/\b(?:description|DESCRIPTION|line|INTRO)\s*[:=]\s*(?:\n\s*)?(?:metaDescription\(\s*)?("[^"\n]*"|`[^`]*`)/g)) {
      const text = m[1];
      if (/[\u2013\u2014]| - /.test(text)) problems.push(`${relPath(file)}: a dash in ${text.slice(0, 60)}`);
      if (/\bthemes?\b/i.test(text.replace(/\$\{[^}]*\}/g, ""))) problems.push(`${relPath(file)}: "theme" in ${text.slice(0, 60)}`);
    }
  }
  assert.deepEqual(problems, []);
});

test("/updates: a filter or the watchlist view is never a page of its own", () => {
  const page = code(readFileSync(join(APP, "updates", "page.tsx"), "utf8"));
  const canonicals = [...page.matchAll(/canonical: "([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(canonicals, ["/updates", "/updates?view=filings", "/updates?view=flows"], "only the three views have a canonical");
  for (const [name, list] of [["sitemap", sitemap], ["llms.txt", llms]] as const) assert.ok(!/updates\?(?!view=(filings|flows))/.test(list), `${name}: no filtered /updates URL`);
});

test("sitemap and llms.txt list no page that is kept out of search or only forwards", () => {
  for (const [name, list] of [["sitemap", sitemap], ["llms.txt", llms]] as const)
    for (const p of ["/login", "/signup", "/watchlist", "/baskets/new", "/baskets/ideas`", "/blog/moderation", "/brief/unsubscribe", "/signals/unsubscribe", "/daily/fixture", "/api/"])
      assert.ok(!list.includes(`\${SITE_URL}${p}`), `${name}: lists ${p}`);
});
