import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Standard Next.js dev-mode singleton so hot-reload doesn't open a new pool per edit.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const NO_DATABASE_URL = "DATABASE_URL is not set, so there is no database to query (see .env.example)";

/**
 * Without DATABASE_URL, pg would quietly connect to localhost:5432 and each query would fail later
 * with an unrelated "connection refused". Importing still works (tests and the build load modules
 * that never query), but every query fails at once with NO_DATABASE_URL, as a rejected promise like
 * any failed query. Disconnecting does nothing.
 */
export function noDatabaseClient(): PrismaClient {
  const fail = () => Promise.reject(new Error(NO_DATABASE_URL));
  // Any model, method or tagged template (prisma.company.findMany(), prisma.$queryRaw`...`) ends in a call that rejects.
  const query: object = new Proxy(fail, { get: (_, p) => (p === "then" ? undefined : query), apply: fail });
  return new Proxy({} as PrismaClient, {
    get: (_, p) => {
      if (p === "$disconnect") return async () => {};
      // Not a promise (await or Promise.resolve of the client), and inspectable (console.log, test diffs).
      if (p === "then" || typeof p === "symbol") return undefined;
      return query;
    },
  });
}

function createClient() {
  if (!process.env.DATABASE_URL) return noDatabaseClient();
  // A small pool per instance. On Vercel every function instance gets its own pool, so the total
  // number of connections is instances x max: pg's default of 10 lets a traffic spike exhaust the
  // Supabase pooler's client limit. Five covers one request's parallel queries (a page awaits two or
  // three at once). Idle connections close after 10s so a frozen or idle instance gives its slots
  // back instead of holding them until the pooler times them out; a new connection is refused after
  // 10s rather than hanging a request. Use the transaction pooler (:6543) for DATABASE_URL (.env.example).
  // `next build` collects page data in ~7 worker processes at once, each loading the company table
  // (one findMany fans out into a query per relation), so there each worker gets one connection:
  // 7 x 5 overflowed the session pooler's 15-client limit and failed the build.
  const building = process.env.NEXT_PHASE === "phase-production-build";
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    max: building ? 1 : 5,
    idleTimeoutMillis: 10_000,
    // A build queues behind the other workers for the pooler's slots, so it waits longer.
    connectionTimeoutMillis: building ? 60_000 : 10_000,
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
