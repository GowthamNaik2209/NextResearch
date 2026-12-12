import { metadataDisplayName } from "@/app/auth/helpers";
import { getDisplayName, setDisplayName } from "./store";

/**
 * The commenter's saved name. People who set a name at sign-up before the blog existed have it only
 * in Supabase metadata: copy it into the Profile once, so they are not asked again.
 */
export async function resolveDisplayName(user: { id: string; user_metadata?: Record<string, unknown> | null }): Promise<string | null> {
  const saved = await getDisplayName(user.id);
  if (saved) return saved;
  const fromMetadata = metadataDisplayName(user.user_metadata?.display_name);
  if (!fromMetadata) return null;
  await setDisplayName(user.id, fromMetadata);
  return fromMetadata;
}
