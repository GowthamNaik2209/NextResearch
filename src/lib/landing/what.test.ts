import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { whatRows } from "./what";

test("seven rows, industries first; six with the Daily switched off", () => {
  assert.deepEqual(whatRows(true).map((r) => r.name), ["Analysis", "Industry pools", "Pro tables", "Strategy tester", "Baskets", "IPOs", "Daily"]);
  assert.deepEqual(whatRows(false).map((r) => r.name), ["Analysis", "Industry pools", "Pro tables", "Strategy tester", "Baskets", "IPOs"]);
});

test("every row opens a page of the site", () => {
  const app = join(process.cwd(), "src/app");
  for (const r of whatRows(true)) {
    const dir = join(app, r.href);
    // The page itself, or in a route group such as signals/(lab).
    const dirs = [dir, ...readdirSync(dir).filter((d) => /^\(.+\)$/.test(d)).map((d) => join(dir, d))];
    assert.ok(dirs.some((d) => existsSync(join(d, "page.tsx"))), r.href);
  }
});

test("every row but Analysis (the hero's map) has its picture, light and dark, wide and phone", () => {
  for (const r of whatRows(true)) {
    if (r.id === "analysis") continue;
    for (const theme of ["light", "dark"]) for (const kind of ["", "-phone"]) assert.ok(existsSync(join(process.cwd(), `src/components/landing/what-${r.id}-${theme}${kind}.jpg`)), `${r.id} ${theme}${kind}`);
  }
});
