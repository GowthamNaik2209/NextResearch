// Signing in or out must not throw away the site's cached pages: none of them holds anything about
// the reader (the header fills itself in the browser), and re-rendering them all is most of a day's work.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const code = readFileSync(join(process.cwd(), "src", "app", "auth", "actions.ts"), "utf8").replace(/\/\/.*$/gm, "");

test("no auth action expires cached pages", () => {
  assert.ok(!/revalidatePath|revalidateTag|updateTag/.test(code));
});

test("each one that changes who is signed in, or their name, refreshes the reader's own view", () => {
  for (const name of ["login", "signup", "logout", "updateDisplayName"]) {
    const from = code.slice(code.indexOf(`export async function ${name}(`));
    assert.ok(/\brefresh\(\)/.test(from.slice(0, from.indexOf("\n}\n"))), name);
  }
});
