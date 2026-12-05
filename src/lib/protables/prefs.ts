// Pro tables: a user's saved set (prisma ProTablePref). Server only. Re-read through parsePref, so a row
// saved by an older build still loads.
import { prisma } from "@/lib/prisma";
import { parsePref, type ProPref } from "./state";

export async function getProPref(userId: string): Promise<ProPref | null> {
  const r = await prisma.proTablePref.findUnique({ where: { userId }, select: { pref: true } });
  return r ? parsePref(r.pref) : null;
}

/** Saves (or replaces) the user's set. */
export async function saveProPref(userId: string, p: ProPref): Promise<void> {
  await prisma.proTablePref.upsert({ where: { userId }, create: { userId, pref: p }, update: { pref: p } });
}
