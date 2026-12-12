import { getCurrentUser } from "@/lib/auth";
import { getPost } from "@/lib/blog/posts";
import { toggleLike } from "@/lib/blog/store";
import { ensureProfile } from "@/lib/profile";
import { fail, json, notFound, signinRequired } from "../../_http";

// POST → toggle the signed-in user's like on a post: { liked, likes }.
export async function POST(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    if (!getPost(slug)) return notFound();
    const user = await getCurrentUser();
    if (!user) return signinRequired();
    if (user.email) await ensureProfile(user.id, user.email);
    return json(await toggleLike(slug, user.id));
  } catch (e) {
    return fail("like", e);
  }
}
