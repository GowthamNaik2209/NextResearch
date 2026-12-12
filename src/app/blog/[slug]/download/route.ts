import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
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
    const file = path.join(process.cwd(), "content", "blog", "pdfs", path.basename(post.pdf.file));
    const { size } = await stat(file);
    // Streamed, not read whole: Vercel caps a buffered function response at 4.5 MB and the PDFs are larger.
    return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${post.pdf.downloadName.replace(/["\\\r\n]/g, "")}"`,
        "Content-Length": String(size),
        "X-Content-Type-Options": "nosniff",
        ...NO_STORE,
      },
    });
  } catch (e) {
    console.error("blog download failed", e);
    return new Response("Not found", { status: 404, headers: NO_STORE });
  }
}
