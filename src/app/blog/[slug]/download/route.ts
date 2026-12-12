import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { loginHref } from "@/lib/blog/links";
import { getPost } from "@/lib/blog/posts";

const NO_STORE = { "Cache-Control": "private, no-store" };

// Signed-in only. Signed out goes to login and comes back to the post with ?download=1.
export async function GET(request: Request, ctx: RouteContext<"/blog/[slug]/download">) {
  const { slug } = await ctx.params;
  const post = getPost(slug);
  if (!post?.pdf) return new Response("Not found", { status: 404, headers: NO_STORE });

  const user = await getCurrentUser();
  if (!user) return Response.redirect(new URL(loginHref(slug, { download: true }), request.url), 302);

  try {
    // pdf.file is a bare filename (registry test); the basename guard is belt and braces.
    const file = await readFile(path.join(process.cwd(), "content", "blog", "pdfs", path.basename(post.pdf.file)));
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${post.pdf.downloadName.replace(/["\\\r\n]/g, "")}"`,
        "Content-Length": String(file.byteLength),
        "X-Content-Type-Options": "nosniff",
        ...NO_STORE,
      },
    });
  } catch (e) {
    console.error("blog download failed", e);
    return new Response("Not found", { status: 404, headers: NO_STORE });
  }
}
