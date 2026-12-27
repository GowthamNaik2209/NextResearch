import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd, breadcrumbLd, itemListLd, webPageLd } from "@/components/JsonLd";
import { PostCard } from "@/components/blog/PostCard";
import { TagFilter } from "@/components/blog/TagFilter";
import { listPosts, listTags, postLength } from "@/lib/blog/posts";
import { shareMeta } from "@/lib/site";

// Static: the posts are files in the registry. Likes and comment counts load in the browser.
const TITLE = "Blog: India industry research and the Build-Out Atlas";
const INTRO = "How India's industries work, what moves them and who gets paid at each step, in plain words.";
const DESCRIPTION = `${INTRO} Starting with the India Build-Out Atlas, issued a few industries at a time.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/blog" },
  ...shareMeta({ title: TITLE, line: INTRO, path: "/blog" }),
};

export default function BlogIndexPage() {
  const posts = listPosts();
  const slugs = posts.map((p) => p.slug);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col gap-8 px-5 pt-6 pb-14 sm:pt-14">
        <header className="flex max-w-3xl flex-col gap-3">
          <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight text-ink sm:text-5xl">Blog</h1>
          <p className="text-base leading-relaxed text-ink-soft sm:text-lg">{INTRO}</p>
        </header>
        <TagFilter
          tags={listTags()}
          items={posts.map((p, i) => ({
            slug: p.slug,
            tags: p.tags,
            card: <PostCard post={p} length={postLength(p)} slugs={slugs} eager={i < 3} />,
          }))}
        />
        <JsonLd
          graph={[
            breadcrumbLd([["Blog", "/blog"]]),
            webPageLd({ type: "CollectionPage", path: "/blog", name: "Blog", description: DESCRIPTION, dateModified: posts[0]?.date }),
            itemListLd(
              "Blog posts",
              posts.map((p) => ({ name: p.title, path: `/blog/${p.slug}` })),
            ),
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
