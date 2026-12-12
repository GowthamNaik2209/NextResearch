import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd, breadcrumbLd } from "@/components/JsonLd";
import { COVER_SCENE } from "@/components/blog/PostCard";
import { Comments } from "@/components/blog/Comments";
import { DownloadButton } from "@/components/blog/DownloadButton";
import { LikeButton } from "@/components/blog/LikeButton";
import { pdfSize } from "@/lib/blog/format";
import { getPost, listPosts, readingMinutes } from "@/lib/blog/posts";
import { fmtDay } from "@/lib/format";
import { NOT_FOUND_METADATA, SITE_URL, shareMeta } from "@/lib/site";

// Static: one page per post in the registry, built ahead. Likes, comments and the download's
// signed-in state load in the browser from no-store APIs.
export function generateStaticParams() {
  return listPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return NOT_FOUND_METADATA;
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/blog/${slug}` },
    // image: null leaves the preview to this route's opengraph-image (a 1200x630 card, not the A4 cover).
    ...shareMeta({ title: post.title, line: post.summary, path: `/blog/${slug}`, type: "article", image: null }),
  };
}

const DISCLAIMER = "For research and education only; not a recommendation to buy or sell any security.";
const H2 = "font-display text-xl font-bold leading-snug text-ink sm:text-2xl";
const LABEL = "text-[10px] font-bold uppercase tracking-wider text-ink-soft";

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const posts = listPosts();
  const at = posts.findIndex((p) => p.slug === slug);
  // Newest first: the older post is "Previous", the newer one "Next".
  const previous = posts[at + 1];
  const next = at > 0 ? posts[at - 1] : undefined;
  const url = `${SITE_URL}/blog/${slug}`;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-5 pt-6 pb-14 sm:pt-10">
        <article className="mx-auto flex w-full max-w-4xl flex-col gap-8">
          <header className="mx-auto flex w-full max-w-[68ch] flex-col gap-3">
            <Link href="/blog" className="tap-y self-start text-xs font-semibold uppercase tracking-wide text-ink-soft hover:text-accent">
              ← All posts
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {post.tags.map((t) => (
                <Link
                  key={t}
                  href={`/blog?tag=${encodeURIComponent(t)}`}
                  className="tap-y rounded-full border border-btn bg-panel px-2.5 py-0.5 text-[11px] font-semibold text-ink hover:bg-accent/10"
                >
                  {t}
                </Link>
              ))}
              {post.kicker && <p className="text-[11px] font-bold uppercase tracking-wider text-accent">{post.kicker}</p>}
            </div>
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-5xl">{post.title}</h1>
            <p className="text-sm text-ink-soft">
              <time dateTime={post.date}>{fmtDay(post.date)}</time> · {readingMinutes(post)} min read
              {post.figuresAsOf && (
                <>
                  {" "}
                  · Figures as of <time dateTime={post.figuresAsOf}>{fmtDay(post.figuresAsOf)}</time>
                </>
              )}
            </p>
          </header>

          <figure className="relative aspect-[1200/513] overflow-hidden rounded-2xl border border-line bg-panel-2">
            <Image src={post.cover.src} alt={post.cover.alt} fill sizes="(min-width: 960px) 56rem, 100vw" loading="eager" fetchPriority="high" className={COVER_SCENE} />
          </figure>

          <div className="mx-auto flex w-full max-w-[68ch] flex-col gap-10">
            <p className="text-lg leading-relaxed text-ink sm:text-xl">{post.summary}</p>

            {post.sections.map((s, i) => (
              <section key={s.heading} aria-labelledby={`s${i}`} className="flex flex-col gap-4">
                <h2 id={`s${i}`} className={H2}>
                  {s.heading}
                </h2>
                {s.paragraphs.map((p, j) => (
                  <p key={j} className="text-base leading-[1.75] text-ink">
                    {p}
                  </p>
                ))}
                {s.link && (
                  <Link
                    href={s.link.href}
                    className="inline-flex items-center gap-1.5 self-start rounded-full border border-btn bg-panel px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-accent/10"
                  >
                    {s.link.label} <span aria-hidden>→</span>
                  </Link>
                )}
              </section>
            ))}
          </div>

          {(!!post.previews?.length || !!post.pdf) && (
            <section aria-labelledby="pdf-h" className="flex flex-col gap-5 rounded-2xl border border-line bg-panel p-5 sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="relative hidden aspect-[1200/1697] w-24 flex-none overflow-hidden rounded-md border border-line shadow-sm sm:block">
                  <Image src={post.cover.src} alt="" fill sizes="96px" className="object-cover" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p className={LABEL}>The PDF</p>
                  <h2 id="pdf-h" className={H2}>
                    Read the full issue
                  </h2>
                  <p className="text-sm text-ink-soft">
                    {post.pdf ? `Every page, as a PDF (${pdfSize(post.pdf.bytes)}). Free with an account.` : "A few pages from the full issue."}
                  </p>
                </div>
                {post.pdf && (
                  <div className="flex-none">
                    <DownloadButton slug={slug} bytes={post.pdf.bytes} />
                  </div>
                )}
              </div>
              {post.previews && post.previews.length > 0 && (
                <ul aria-label="Pages from the PDF" className="scrollbar-none -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
                  {post.previews.map((pv) => (
                    <li key={pv.src} className="w-[68%] flex-none snap-start sm:w-auto">
                      <a href={pv.src} target="_blank" rel="noopener" className="block overflow-hidden rounded-lg border border-line bg-bg transition hover:border-accent">
                        <Image src={pv.src} alt={pv.alt} width={1200} height={1697} sizes="(min-width: 960px) 18rem, (min-width: 640px) 30vw, 68vw" className="h-auto w-full" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <div className="mx-auto flex w-full max-w-[68ch] flex-col gap-8">
            <p className="border-l-2 border-line pl-3 text-xs text-ink-soft">{DISCLAIMER}</p>

            <LikeButton slug={slug} />

            <section id="comments" aria-labelledby="comments-h" className="flex scroll-mt-24 flex-col gap-4">
              <h2 id="comments-h" className="border-b border-line pb-2 font-display text-lg font-bold text-ink">
                Comments
              </h2>
              <Comments slug={slug} />
            </section>

            {(previous || next) && (
              <nav aria-label="More posts" className="grid gap-3 sm:grid-cols-2">
                {previous ? (
                  <Link href={`/blog/${previous.slug}`} className="flex flex-col gap-1 rounded-xl border border-line bg-panel p-4 transition hover:border-accent">
                    <span className={LABEL}>← Previous</span>
                    <span className="font-display text-base font-bold text-ink">{previous.title}</span>
                    {previous.kicker && <span className="text-xs text-ink-soft">{previous.kicker}</span>}
                  </Link>
                ) : (
                  <span className="hidden sm:block" />
                )}
                {next && (
                  <Link href={`/blog/${next.slug}`} className="flex flex-col gap-1 rounded-xl border border-line bg-panel p-4 text-right transition hover:border-accent">
                    <span className={LABEL}>Next →</span>
                    <span className="font-display text-base font-bold text-ink">{next.title}</span>
                    {next.kicker && <span className="text-xs text-ink-soft">{next.kicker}</span>}
                  </Link>
                )}
              </nav>
            )}
          </div>
        </article>
        <JsonLd
          graph={[
            breadcrumbLd([
              ["Blog", "/blog"],
              [post.title, `/blog/${slug}`],
            ]),
            {
              "@type": "BlogPosting",
              headline: post.title,
              ...(post.kicker ? { alternativeHeadline: post.kicker } : {}),
              description: post.summary,
              datePublished: post.date,
              image: `${SITE_URL}${post.cover.src}`,
              url,
              mainEntityOfPage: { "@type": "WebPage", "@id": url },
              keywords: post.tags.join(", "),
              inLanguage: "en-IN",
              author: { "@id": `${SITE_URL}/#org` },
              publisher: { "@id": `${SITE_URL}/#org` },
              isPartOf: { "@id": `${SITE_URL}/#website` },
            },
          ]}
        />
      </main>
      <SiteFooter />
    </>
  );
}
