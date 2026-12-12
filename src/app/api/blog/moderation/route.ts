import { getCurrentUser } from "@/lib/auth";
import { isOwner } from "@/lib/blog/access";
import { readJsonObject } from "@/lib/blog/request";
import { setCommentStatus } from "@/lib/blog/store";
import { fail, json, notFound } from "../_http";

const ACTIONS = { approve: "live", reject: "hidden", hide: "hidden" } as const;

// POST { id, action: "approve" | "reject" | "hide" } → owner only; anyone else gets a plain 404. A missing comment is 410.
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !isOwner(user.email)) return notFound();

    const payload = await readJsonObject(request);
    const id = typeof payload?.id === "string" ? payload.id : "";
    const action = typeof payload?.action === "string" ? payload.action : "";
    if (!id || !Object.hasOwn(ACTIONS, action)) return json({ error: "invalid_request" }, 400);

    try {
      await setCommentStatus(id, ACTIONS[action as keyof typeof ACTIONS]);
    } catch (e) {
      // The caller is the owner here, so a missing comment is "gone" (410); 404 stays "not an owner / signed out".
      if ((e as { code?: string } | null)?.code === "P2025") return json({ error: "gone" }, 410);
      throw e;
    }
    return json({ ok: true });
  } catch (e) {
    return fail("moderation", e);
  }
}
