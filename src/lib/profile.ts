import { prisma } from "@/lib/prisma";

// Mirrors a Supabase auth user into our own Profile table, called right after
// login/signup/OAuth-callback (see src/app/auth/) rather than via a DB trigger,
// so the sync logic stays in application code we can read and change directly.
// displayName: undefined leaves the column alone (most callers); a string or null is written on create and update.
export async function ensureProfile(id: string, email: string, displayName?: string | null) {
  const name = displayName === undefined ? {} : { displayName };
  await prisma.profile.upsert({
    where: { id },
    create: { id, email, ...name },
    update: { email, ...name },
  });
}
