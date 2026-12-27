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
import { PdfReader } from "@/components/blog/PdfReader";
import { LikeButton } from "@/components/blog/LikeButton";
import { pdfSize } from "@/lib/blog/format";
import { getPost, listPosts, postLength } from "@/lib/blog/posts";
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
    ...shareMeta({
      title: post.title,
      line: post.summary,
      path: `/blog/${slug}`,
      type: "article",
      image: null,
    }),
  };
}

const DISCLAIMER = "For research and education only; not a recommendation to buy or sell any security.";
const H2 = "font-display text-2xl font-semibold leading-snug tracking-tight text-ink sm:text-3xl";
const LABEL = "text-[13px] font-semibold text-ink-soft";
// The reading column: about 70 characters of body text to a line.
const MEASURE = "mx-auto w-full max-w-[40rem]";
const TEXT_LINK = "tap-y font-semibold text-ink underline underline-offset-4 hover:text-accent";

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
  // A PDF issue's chapters, each linked to its industry page.
  const chapters = post.sections.flatMap((s) => (s.link ? [{ heading: s.heading, href: s.link.href }] : []));

  // A kicker that opens with one of the post's tags ("Atlas · Vol 1, Issue 4" under the tag Atlas) follows
  // the tag link without saying it again.
  const kickerTag = post.kicker ? post.tags.find((t) => post.kicker!.startsWith(`${t} · `)) : undefined;
  const kicker = kickerTag ? post.kicker!.slice(kickerTag.length + 3) : post.kicker;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-5 pt-6 pb-14 sm:pt-10">
        <article className="mx-auto flex w-full max-w-4xl flex-col gap-8">
          <header className={`${MEASURE} flex flex-col gap-3`}>
            <Link href="/blog" className="tap-y self-start text-sm text-ink-soft underline-offset-4 hover:text-accent hover:underline">
              ← All posts
            </Link>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px]">
              {post.tags.map((t) => (
                <Link key={t} href={`/blog?tag=${encodeURIComponent(t)}`} className="tap-y font-semibold text-accent underline underline-offset-4 hover:text-ink">
                  {t}
                </Link>
              ))}
              {kicker && <p className="text-ink-soft">{kicker}</p>}
            </div>
            <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight text-balance text-ink sm:text-5xl">{post.title}</h1>
            <p className="num text-sm text-ink-soft">
              <time dateTime={post.date}>{fmtDay(post.date)}</time> · {postLength(post)}
              {post.figuresAsOf && (
                <>
                  {" "}
                  · Figures as of <time dateTime={post.figuresAsOf}>{fmtDay(post.figuresAsOf)}</time>
                </>
              )}
            </p>
          </header>

          {post.pages && post.pdf ? (
            // A PDF issue: the issue itself is the post. The cover and "Read the issue" open every page in a
            // pop-up for anyone; downloading the PDF needs an account. The chapters stay as one line of links.
            <div className="flex flex-col gap-6">
              <PdfReader
                slug={slug}
                title={post.title}
                pages={post.pages}
                bytes={post.pdf.bytes}
                cover={
                  <figure className="relative aspect-[1200/513] overflow-hidden border border-line bg-panel-2 transition group-hover:border-accent">
                    <Image src={post.cover.src} alt={post.cover.alt} fill sizes="(min-width: 960px) 56rem, 100vw" loading="eager" fetchPriority="high" className={COVER_SCENE} />
                    <span className="num absolute right-3 bottom-3 rounded-sm border border-btn bg-bg px-2 py-1 text-[13px] font-medium text-ink">
                      Tap to read · {post.pages} pages
                    </span>
                  </figure>
                }
              >
                <p className="text-xl leading-relaxed text-ink">{post.summary}</p>
              </PdfReader>
              {chapters.length > 0 && (
                <nav aria-label="In this issue" className={`${MEASURE} flex flex-col gap-1 border-t border-line pt-4`}>
                  <span className={LABEL}>In this issue</span>
                  <span className="flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
                    {chapters.map((c) => (
                      <Link key={c.href} href={c.href} className={`${TEXT_LINK} inline-flex min-h-8 items-center font-medium`}>
                        {c.heading}
                      </Link>
                    ))}
                  </span>
                </nav>
              )}
            </div>
          ) : (
            <>
              <figure className="relative aspect-[1200/513] overflow-hidden border border-line bg-panel-2">
                <Image src={post.cover.src} alt={post.cover.alt} fill sizes="(min-width: 960px) 56rem, 100vw" loading="eager" fetchPriority="high" className={COVER_SCENE} />
              </figure>

              <div className={`${MEASURE} flex flex-col gap-10`}>
                <p className="text-xl leading-relaxed text-ink">{post.summary}</p>

                {post.sections.map((s, i) => (
                  <section key={s.heading} aria-labelledby={`s${i}`} className="flex flex-col gap-4">
                    <h2 id={`s${i}`} className={H2}>
                      {s.heading}
                    </h2>
                    {s.paragraphs.map((p, j) => (
                      <p key={j} className="text-[17px] leading-[1.7] text-ink sm:text-lg sm:leading-[1.7]">
                        {p}
                      </p>
                    ))}
                    {s.link && (
                      <Link href={s.link.href} className={`${TEXT_LINK} self-start text-[15px]`}>
                        {s.link.label}
                      </Link>
                    )}
                  </section>
                ))}
              </div>

              {post.pdf && (
                // A written post with a PDF alongside (no page images): the download, for an account.
                <section aria-labelledby="pdf-h" className={`${MEASURE} flex flex-col gap-4 border-t-2 border-ink pt-5 sm:flex-row sm:items-center`}>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <p className="eyebrow">The PDF</p>
                    <h2 id="pdf-h" className={H2}>
                      Read the full issue
                    </h2>
                    <p className="text-[15px] text-ink-soft">Every page, as a PDF ({pdfSize(post.pdf.bytes)}). Free with an account.</p>
                  </div>
                  <div className="flex-none">
                    <DownloadButton slug={slug} bytes={post.pdf.bytes} />
                  </div>
                </section>
              )}
            </>
          )}

          <div className={`${MEASURE} flex flex-col gap-8`}>
            <p className="border-l-2 border-line pl-3 text-[13px] text-ink-soft">{DISCLAIMER}</p>

            <LikeButton slug={slug} />

            <section id="comments" aria-labelledby="comments-h" className="flex scroll-mt-24 flex-col gap-4">
              <h2 id="comments-h" className="border-b border-ink pb-2 font-display text-2xl font-semibold tracking-tight text-ink">
                Comments
              </h2>
              <Comments slug={slug} />
            </section>

            {(previous || next) && (
              <nav aria-label="More posts" className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                {previous ? (
                  <Link href={`/blog/${previous.slug}`} className="group flex flex-col gap-1 border-t-2 border-ink pt-3">
                    <span className={LABEL}>← Previous</span>
                    <span className="font-display text-xl leading-snug font-semibold text-ink underline-offset-4 group-hover:underline">{previous.title}</span>
                    {previous.kicker && <span className="text-[13px] text-ink-soft">{previous.kicker}</span>}
                  </Link>
                ) : (
                  <span className="hidden sm:block" />
                )}
                {next && (
                  <Link href={`/blog/${next.slug}`} className="group flex flex-col gap-1 border-t-2 border-ink pt-3 sm:text-right">
                    <span className={LABEL}>Next →</span>
                    <span className="font-display text-xl leading-snug font-semibold text-ink underline-offset-4 group-hover:underline">{next.title}</span>
                    {next.kicker && <span className="text-[13px] text-ink-soft">{next.kicker}</span>}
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
