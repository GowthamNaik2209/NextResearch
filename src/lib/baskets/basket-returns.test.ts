// The stored period figures' write and read (./basket-returns.ts), without a database: one
// statement for every row, and the read's staleness cut.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { figuresByPeriod, upsertBasketReturns } from "./basket-returns";

test("every row is written in one INSERT ... ON CONFLICT, with the write's time as updatedAt (UTC)", async () => {
  const sent: Prisma.Sql[] = [];
  const prisma = { $executeRaw: async (s: TemplateStringsArray, ...v: unknown[]) => (sent.push(Prisma.sql(s, ...v)), 2) } as unknown as PrismaClient;
  const asOf = new Date("2026-12-04T00:00:00Z");
  const rows = [
    { slug: "cables", period: "1M", ret: 4.2, maxDd: -3.1, vs: 1.2, asOf },
    { slug: "defence", period: "1D", ret: -0.5, maxDd: -0.5, vs: null, asOf },
  ];
  assert.equal(await upsertBasketReturns(prisma, rows, new Date("2026-12-07T14:30:00.123Z")), 2);
  assert.equal(sent.length, 1);
  assert.match(sent[0].text, /INSERT INTO "BasketReturn"[\s\S]*FROM unnest\([\s\S]*ON CONFLICT \("slug", "period"\) DO UPDATE SET/);
  assert.deepEqual(sent[0].values, [
    "2026-12-07 14:30:00.123",
    ["cables", "defence"],
    ["1M", "1D"],
    [4.2, -0.5],
    [-3.1, -0.5],
    [1.2, null],
    ["2026-12-04", "2026-12-04"],
  ]);
  // Nothing to write: no statement.
  assert.equal(await upsertBasketReturns(prisma, []), 0);
  assert.equal(sent.length, 1);
});

test("the read keeps known periods and leaves out rows the cron stopped refreshing", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");
  const fresh = new Date(now - 86_400_000);
  const stale = new Date(now - 5 * 86_400_000);
  assert.deepEqual(
    figuresByPeriod(
      [
        { slug: "cables", period: "1M", ret: 4.2, maxDd: -3.1, vs: 1.2, updatedAt: fresh },
        { slug: "defence", period: "1M", ret: 1, maxDd: -1, vs: null, updatedAt: stale },
        { slug: "cables", period: "2W", ret: 9, maxDd: 0, vs: null, updatedAt: fresh },
      ],
      now,
    ),
    { "1M": { cables: { ret: 4.2, maxDd: -3.1, vs: 1.2 } } },
  );
});
