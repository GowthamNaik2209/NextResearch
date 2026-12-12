import { prisma } from "@/lib/prisma";

// Mirrors a Supabase auth user into our own Profile table, called right after
// login/signup/OAuth-callback (see src/app/auth/) rather than via a DB trigger,
// so the sync logic stays in application code we can read and change directly.
// displayName: undefined leaves the column alone (most callers). On create a string or null is written;
// on update only a non-empty string is, so a missing name in the sign-in metadata never wipes a saved one.
export async function ensureProfile(id: string, email: string, displayName?: string | null) {
  const create = displayName === undefined ? {} : { displayName };
  const update = typeof displayName === "string" && displayName !== "" ? { displayName } : {};
  await prisma.profile.upsert({
    where: { id },
    create: { id, email, ...create },
    update: { email, ...update },
  });
}
