// For scripts and the daily IPO check (not the app, which uses ./live-load.ts): read and write the
// IpoLive table from DATABASE_URL (.env). Writes go to the live database the site reads.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { installIpoLive, type IpoLivePatch } from "./live-store";

function client(): PrismaClient {
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL (see .env.example)");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
}

export async function readIpoLiveRows(): Promise<Record<string, IpoLivePatch>> {
  const prisma = client();
  try {
    const rows = await prisma.ipoLive.findMany({ select: { slug: true, data: true } });
    return Object.fromEntries(rows.map((r) => [r.slug, r.data as IpoLivePatch]));
  } catch (e) {
    // Before the migration is applied the table does not exist: the decks show their authored values.
    if ((e as { code?: string }).code !== "P2021") throw e;
    console.warn("IpoLive table not found (migration 20261209120000_ipo_live not applied): using the authored values");
    return {};
  } finally {
    await prisma.$disconnect();
  }
}

/** Installs the stored rows into the store, as the app does; returns them. */
export async function installIpoLiveFromDatabase(): Promise<Record<string, IpoLivePatch>> {
  const rows = await readIpoLiveRows();
  installIpoLive(rows);
  return rows;
}

export async function writeIpoLiveRow(slug: string, data: IpoLivePatch): Promise<void> {
  const prisma = client();
  try {
    await prisma.ipoLive.upsert({ where: { slug }, create: { slug, data }, update: { data } });
  } finally {
    await prisma.$disconnect();
  }
}
