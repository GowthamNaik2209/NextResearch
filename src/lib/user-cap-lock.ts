import type { Prisma } from "@/generated/prisma/client";

/**
 * Holds a per-user lock for the rest of the transaction (pg_advisory_xact_lock, released at commit
 * or rollback), so a "count, then insert" cap check can't be raced: a second request for the same
 * user and `scope` waits here until the first has committed, then counts the row it added.
 * Transaction-scoped, so it works through the transaction pooler (:6543).
 */
export async function lockUserCap(tx: Prisma.TransactionClient, scope: "baskets" | "signals", userId: string): Promise<void> {
  // executeRaw, not queryRaw: the function returns void, which has no column type to read back.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${scope}), hashtext(${userId}))`;
}
