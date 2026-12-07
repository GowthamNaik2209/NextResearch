// Without DATABASE_URL the shared client (./prisma.ts) still imports, but every query fails at once
// with a message that says why, instead of trying localhost.
import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_DATABASE_URL, noDatabaseClient } from "./prisma";

test("with no DATABASE_URL every query rejects with a clear message, and disconnecting does nothing", async () => {
  const prisma = noDatabaseClient();
  await assert.rejects(prisma.company.findMany(), { message: NO_DATABASE_URL });
  await assert.rejects(prisma.$queryRaw`SELECT 1`, { message: NO_DATABASE_URL });
  await assert.rejects(prisma.$transaction([]), { message: NO_DATABASE_URL });
  await prisma.$disconnect();
  // Not taken for a promise when awaited or returned from an async function.
  assert.equal(await Promise.resolve(prisma), prisma);
});
