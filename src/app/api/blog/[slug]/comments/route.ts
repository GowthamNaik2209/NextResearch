import { cleanDisplayName } from "@/app/auth/helpers";
import { getCurrentUser } from "@/lib/auth";
import { isOwner } from "@/lib/blog/access";
import { cleanComment } from "@/lib/blog/comment-rules";
import { getPost } from "@/lib/blog/posts";
import { readJsonObject } from "@/lib/blog/request";
import { resolveDisplayName } from "@/lib/blog/display-name";
import { addComment, listComments, setDisplayName } from "@/lib/blog/store";
import { ensureProfile } from "@/lib/profile";
import { stagingSkipLogin } from "@/lib/staging-user";
import { createClient } from "@/lib/supabase/server";
import { fail, json, notFound, signinRequired } from "../../_http";

// GET → { comments, signedIn, needsName, owner }: everything the comment section needs in one call.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    if (!getPost(slug)) return notFound();
    const user = await getCurrentUser();
    const [comments, name] = await Promise.all([listComments(slug, user?.id ?? null), user ? resolveDisplayName(user) : null]);
    return json({ comments, signedIn: !!user, needsName: !!user && !name, owner: !!user && isOwner(user.email) });
  } catch (e) {
    return fail("comments read", e);
  }
}

// POST { body, name? } → the new CommentView (201). `name` is needed (and saved) only the first time.
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    if (!getPost(slug)) return notFound();
    const user = await getCurrentUser();
    if (!user) return signinRequired();

    const payload = await readJsonObject(request);
    if (!payload) return json({ error: "invalid_comment" }, 400);
    const body = typeof payload.body === "string" ? cleanComment(payload.body) : null;
    if (!body) return json({ error: "invalid_comment" }, 400);

    if (user.email) await ensureProfile(user.id, user.email);
    const existing = await resolveDisplayName(user);
    const name = payload.name === undefined ? "" : cleanDisplayName(payload.name);
    if (!existing && !name) return json({ error: "name_required" }, 400);

    if (name) {
      await setDisplayName(user.id, name);
      if (!stagingSkipLogin()) {
        // Keep the sign-in profile in step so the name survives a later login sync.
        const supabase = await createClient();
        const { error } = await supabase.auth.updateUser({ data: { display_name: name } });
        if (error) console.error("blog comments name sync failed", error);
      }
    }

    const result = await addComment(slug, user.id, body);
    if (result === "rate_limited") return json({ error: "rate_limited" }, 429);
    return json(result, 201);
  } catch (e) {
    return fail("comment add", e);
  }
}
