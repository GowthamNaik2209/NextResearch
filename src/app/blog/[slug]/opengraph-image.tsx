import { notFound } from "next/navigation";
import { getPost, listPosts, readingMinutes } from "@/lib/blog/posts";
import { fmtDay } from "@/lib/format";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og";

// The post's link preview: the cover is an A4 page (1200x1697), which share cards crop badly, so
// each post gets the site's branded 1200x630 card instead. Static, like the post page.
export const alt = "A post on the NextResearch blog";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export function generateStaticParams() {
  return listPosts().map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  return renderOgCard({
    kicker: post.kicker ?? post.tags[0] ?? "Blog",
    title: post.title,
    subtitle: `${fmtDay(post.date)} · ${readingMinutes(post)} min read`,
  });
}
