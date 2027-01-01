// DAILY_ENABLED="0" (the switch the crons and the email already read) also takes the Daily off the site:
// no nav entry or ⌥D shortcut, and /daily, /daily/[date] and /daily/editions are 404s.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyEnabled } from "./enabled";
import { sectionsFor } from "@/components/NavPill";
import { routesFor } from "@/components/KeyboardShortcuts";
import DailyPage from "@/app/daily/page";
import EditionsPage from "@/app/daily/editions/page";
import EditionPage, { generateMetadata as editionMetadata } from "@/app/daily/[date]/page";
import { generateMetadata as dailyMetadata } from "@/app/daily/page";
import { generateMetadata as editionsMetadata } from "@/app/daily/editions/page";
import { NOT_FOUND_METADATA } from "@/lib/site";

test("the Daily is on unless DAILY_ENABLED is \"0\"", () => {
  assert.equal(dailyEnabled(undefined), true);
  assert.equal(dailyEnabled("1"), true);
  assert.equal(dailyEnabled(""), true);
  assert.equal(dailyEnabled("0"), false);
});

test("off: no Daily in the nav pill, the phone menu (same list) or the keyboard shortcuts", () => {
  assert.ok(sectionsFor(true).some((s) => s.href === "/daily"));
  assert.ok(!sectionsFor(false).some((s) => s.href.startsWith("/daily")));
  assert.deepEqual(sectionsFor(false).map((s) => s.label), ["Analysis", "Industry pools", "Pro tables", "Strategy tester", "Baskets", "Connections", "Updates"]);
  assert.equal(routesFor(true).KeyD, "/daily");
  assert.equal(routesFor(false).KeyD, undefined);
  assert.equal(routesFor(false).KeyU, "/updates", "the other shortcuts stay");
});

/** Runs `fn` with DAILY_ENABLED="0", then puts the old value back. */
async function off<T>(fn: () => Promise<T>): Promise<T> {
  const was = process.env.DAILY_ENABLED;
  process.env.DAILY_ENABLED = "0";
  try {
    return await fn();
  } finally {
    if (was === undefined) delete process.env.DAILY_ENABLED;
    else process.env.DAILY_ENABLED = was;
  }
}

const notFound = (e: unknown) => typeof e === "object" && e !== null && String((e as { digest?: unknown }).digest).startsWith("NEXT_HTTP_ERROR_FALLBACK;404");

test("off: /daily, /daily/editions and /daily/[date] are 404s, before any read", async () => {
  await off(async () => {
    await assert.rejects(DailyPage(), notFound);
    await assert.rejects(EditionsPage({ searchParams: Promise.resolve({}) }), notFound);
    await assert.rejects(EditionPage({ params: Promise.resolve({ date: "2026-12-08" }) }), notFound);
    assert.deepEqual(await dailyMetadata(), NOT_FOUND_METADATA);
    assert.deepEqual(await editionsMetadata({ searchParams: Promise.resolve({}) }), NOT_FOUND_METADATA);
    assert.deepEqual(await editionMetadata({ params: Promise.resolve({ date: "2026-12-08" }) }), NOT_FOUND_METADATA);
  });
});
