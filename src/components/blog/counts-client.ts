"use client";

// The browser side of GET /api/blog/counts. Every piece that needs it on one page (the cards' stats on
// /blog; the like row and the download button on a post) asks for the same slugs in the same render,
// so they share one request. Nothing is kept once it settles: after logging in (a client-side
// navigation) the next page asks again instead of reusing a signed-out answer.

export type PostCounts = { likes: number; comments: number; liked: boolean };
export type CountsData = { counts: Record<string, PostCounts>; signedIn: boolean; needsName: boolean; owner: boolean };
/** null while loading; "error" when the API could not answer (e.g. before the blog tables exist). */
export type CountsState = CountsData | "error" | null;

const inFlight = new Map<string, Promise<CountsData | "error">>();

const isCounts = (v: unknown): v is PostCounts =>
  !!v && typeof v === "object" && typeof (v as PostCounts).likes === "number" && typeof (v as PostCounts).comments === "number" && typeof (v as PostCounts).liked === "boolean";

function parse(raw: unknown): CountsData | "error" {
  if (!raw || typeof raw !== "object") return "error";
  const r = raw as Partial<CountsData>;
  if (!r.counts || typeof r.counts !== "object" || typeof r.signedIn !== "boolean") return "error";
  const counts: Record<string, PostCounts> = {};
  for (const [slug, c] of Object.entries(r.counts)) if (isCounts(c)) counts[slug] = c;
  return { counts, signedIn: r.signedIn, needsName: r.needsName === true, owner: r.owner === true };
}

export function loadCounts(slugs: string[]): Promise<CountsData | "error"> {
  const key = slugs.join(",");
  let p = inFlight.get(key);
  if (!p) {
    p = fetch(`/api/blog/counts?slugs=${encodeURIComponent(key)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(parse)
      .catch(() => "error" as const)
      .finally(() => inFlight.delete(key));
    inFlight.set(key, p);
  }
  return p;
}

// The post page's comment count lives in the like row; the comment list tells it when a comment
// is added or removed, so the two never disagree.
const COMMENT_EVENT = "nr-blog-comments";
type CommentDelta = { slug: string; delta: number };

export function announceCommentChange(slug: string, delta: number) {
  window.dispatchEvent(new CustomEvent<CommentDelta>(COMMENT_EVENT, { detail: { slug, delta } }));
}

export function onCommentChange(slug: string, handler: (delta: number) => void): () => void {
  const listener = (e: Event) => {
    const d = (e as CustomEvent<CommentDelta>).detail;
    if (d?.slug === slug) handler(d.delta);
  };
  window.addEventListener(COMMENT_EVENT, listener);
  return () => window.removeEventListener(COMMENT_EVENT, listener);
}
