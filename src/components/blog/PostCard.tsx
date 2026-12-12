import Image from "next/image";
import Link from "next/link";
import type { BlogPost } from "@/lib/blog/types";
import { fmtDay } from "@/lib/format";
import { PostStats } from "./PostStats";

// The covers are A4 pages with the issue's 3D scene as a full-width band across the middle
// (rows 612-1125 of 1697 on every cover). Cards and the post's hero crop to that band.
export const COVER_SCENE = "object-cover object-[50%_51.7%]";

/**
 * One post on /blog: the cover's scene, kicker, title, summary, date and length ("28 pages" or "4 min read"),
 * then ♥ and comment counts. A PDF issue's card opens the post with its reader pop-up already open (?read=1).
 */
export function PostCard({ post, length, slugs, eager }: { post: BlogPost; length: string; slugs: string[]; eager?: boolean }) {
  return (
    <Link
      href={post.pages ? `/blog/${post.slug}?read=1` : `/blog/${post.slug}`}
      className="group flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-accent focus-visible:border-accent"
    >
      <div className="relative aspect-[1200/513] overflow-hidden border-b border-line bg-panel-2">
        <Image
          src={post.cover.src}
          alt={post.cover.alt}
          fill
          sizes="(min-width: 1024px) 30rem, (min-width: 768px) 50vw, 100vw"
          loading={eager ? "eager" : "lazy"}
          className={`${COVER_SCENE} transition duration-300 group-hover:scale-[1.03]`}
        />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-accent">{post.kicker ?? post.tags[0]}</p>
        <h2 className="font-display text-xl font-bold leading-snug text-ink group-hover:text-accent">{post.title}</h2>
        <p className="line-clamp-3 text-sm leading-relaxed text-ink-soft">{post.summary}</p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
          <p className="text-xs text-ink-soft">
            <time dateTime={post.date}>{fmtDay(post.date)}</time> · {length}
          </p>
          <PostStats slug={post.slug} slugs={slugs} />
        </div>
      </div>
    </Link>
  );
}
