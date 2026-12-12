import { getCurrentUser } from "@/lib/auth";
import { parseSlugs } from "@/lib/blog/request";
import { getCounts } from "@/lib/blog/store";
import { fail, json } from "../_http";

// GET ?slugs=a,b → { counts, signedIn }. Signed out is fine: counts without "liked".
export async function GET(request: Request) {
  try {
    const slugs = parseSlugs(new URL(request.url).searchParams.get("slugs"));
    const user = await getCurrentUser();
    const counts = await getCounts(slugs, user?.id ?? null);
    return json({ counts, signedIn: !!user });
  } catch (e) {
    return fail("counts", e);
  }
}
