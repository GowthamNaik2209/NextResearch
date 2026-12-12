import { getCurrentUser } from "@/lib/auth";
import { deleteComment } from "@/lib/blog/store";
import { fail, json, notFound, signinRequired } from "../../_http";

// DELETE → remove your own comment: 403 if it is someone else's, 404 if it does not exist.
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!user) return signinRequired();
    const result = await deleteComment(id, user.id);
    if (result === "missing") return notFound();
    if (result === "forbidden") return json({ error: "forbidden" }, 403);
    return json({ ok: true });
  } catch (e) {
    return fail("comment delete", e);
  }
}
