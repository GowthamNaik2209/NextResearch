import { getCurrentUser } from "@/lib/auth";
import { isOwner } from "@/lib/blog/access";
import { parseSlugs } from "@/lib/blog/request";
import { getCounts, getDisplayName } from "@/lib/blog/store";
import { fail, json } from "../_http";

// GET ?slugs=a,b → { counts, signedIn, needsName, owner }. Signed out is fine: counts without "liked".
export async function GET(request: Request) {
  try {
    const slugs = parseSlugs(new URL(request.url).searchParams.get("slugs"));
    const user = await getCurrentUser();
    const [counts, name] = await Promise.all([getCounts(slugs, user?.id ?? null), user ? getDisplayName(user.id) : null]);
    return json({ counts, signedIn: !!user, needsName: !!user && !name, owner: !!user && isOwner(user.email) });
  } catch (e) {
    return fail("counts", e);
  }
}
