import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Every table lives in the public schema that Supabase's REST API serves. Since the
// 20261207120000_enable_rls migration all of them have Row Level Security on; a later migration that
// creates a table must turn it on for that table too.
const DIR = join(process.cwd(), "prisma", "migrations");
const SINCE = "20261207120000_enable_rls";

test("every table created after the RLS migration enables Row Level Security", () => {
  const later = readdirSync(DIR).filter((d) => /^\d{14}_/.test(d) && d > SINCE);
  for (const name of later) {
    const sql = readFileSync(join(DIR, name, "migration.sql"), "utf8");
    for (const [, table] of sql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?(?:"?public"?\.)?"?(\w+)"?/gi)) {
      const enabled = new RegExp(`ALTER TABLE (?:"?public"?\\.)?"?${table}"? ENABLE ROW LEVEL SECURITY`, "i").test(sql);
      assert.ok(enabled, `${name} creates "${table}" without ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY`);
    }
  }
});

test("the RLS migration is present", () => {
  assert.ok(readdirSync(DIR).includes(SINCE));
});
