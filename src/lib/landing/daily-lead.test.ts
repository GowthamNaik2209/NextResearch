import { test } from "node:test";
import assert from "node:assert/strict";
import type { EditionData, Story } from "@/lib/daily/types";
import { dailyLead, editionDay } from "./daily-lead";

const story = (over: Partial<Story>): Story => ({ headline: "H", source: "NSE filing", url: "https://x.test/a.pdf", publishedAt: "2026-12-26T10:58:24.000Z", ticker: null, companyName: null, companySlug: null, sectorSlug: null, ...over }) as Story;

test("the edition's day is written out in full", () => {
  assert.equal(editionDay("2026-12-27"), "Sunday 27 December 2026");
  assert.equal(editionDay("2027-01-01"), "Friday 1 January 2027");
});

test("a story lead names its publisher and the story's day in India", () => {
  const data = { lead: { headline: "Olectra wins an order", dek: "x", storyUrl: "https://x.test/a.pdf" }, stories: [story({})] } as EditionData;
  assert.deepEqual(dailyLead(data), { headline: "Olectra wins an order", source: "NSE filing, 26 Dec 2026" });
  // Published late in the evening UTC: already the next day in India.
  const late = { ...data, stories: [story({ publishedAt: "2026-12-26T19:00:00.000Z" })] } as EditionData;
  assert.equal(dailyLead(late)!.source, "NSE filing, 27 Dec 2026");
});

test("a market lead keeps the edition's own line; no lead, nothing", () => {
  assert.deepEqual(dailyLead({ lead: { headline: "IT lifts the Nifty", dek: "Wednesday's close." } } as EditionData), { headline: "IT lifts the Nifty", source: "Wednesday's close." });
  // The lead story is not among the stories (left out of Top stories): the edition's line again.
  assert.equal(dailyLead({ lead: { headline: "A", dek: "The line.", storyUrl: "https://x.test/gone" }, stories: [] } as EditionData)!.source, "The line.");
  assert.equal(dailyLead({ lead: { headline: "A", dek: "" } } as EditionData)!.source, null);
  assert.equal(dailyLead({} as EditionData), null);
});
