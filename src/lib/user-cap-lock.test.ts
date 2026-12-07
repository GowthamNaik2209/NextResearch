import assert from "node:assert/strict";
import { test } from "node:test";
import type { Prisma } from "@/generated/prisma/client";
import { lockUserCap } from "./user-cap-lock";

test("lockUserCap takes a transaction-scoped advisory lock keyed by scope and user", async () => {
  const calls: { sql: string; values: unknown[] }[] = [];
  const tx = {
    $executeRaw: async (strings: TemplateStringsArray, ...values: unknown[]) => {
      calls.push({ sql: strings.join("?"), values });
      return 1;
    },
  } as unknown as Prisma.TransactionClient;
  await lockUserCap(tx, "baskets", "user-1");
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /pg_advisory_xact_lock\(hashtext\(\?\), hashtext\(\?\)\)/);
  assert.deepEqual(calls[0].values, ["baskets", "user-1"]);
});
