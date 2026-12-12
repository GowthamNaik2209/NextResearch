import { prisma } from "@/lib/prisma";
import type { BlogCommentStatus } from "@/generated/prisma/enums";
import { canDelete, hiddenUserIds } from "./access";
import { COMMENTS_PER_HOUR, looksLikeTip } from "./comment-rules";
import { getPost } from "./posts";

// Likes and comments. Every read that returns a count or a list leaves out hiddenUserIds()
// (the shared staging tester on production). Nothing here is cached: callers are no-store routes.

export type Counts = { likes: number; comments: number; liked: boolean };
export type CommentView = { id: string; body: string; createdAt: string; name: string; mine: boolean; held: boolean };
export type OwnerRow = { id: string; postSlug: string; postTitle: string; name: string; body: string; createdAt: string; status: BlogCommentStatus };

const READER = "Reader";
const HOUR_MS = 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * HOUR_MS;

export async function getCounts(slugs: string[], viewerId: string | null): Promise<Record<string, Counts>> {
  const out: Record<string, Counts> = {};
  for (const s of slugs) out[s] = { likes: 0, comments: 0, liked: false };
  if (!slugs.length) return out;
  const notIn = hiddenUserIds();
  const [likes, comments, mine] = await Promise.all([
    prisma.blogLike.groupBy({ by: ["postSlug"], where: { postSlug: { in: slugs }, userId: { notIn } }, _count: { _all: true } }),
    prisma.blogComment.groupBy({ by: ["postSlug"], where: { postSlug: { in: slugs }, status: "live", userId: { notIn } }, _count: { _all: true } }),
    viewerId ? prisma.blogLike.findMany({ where: { postSlug: { in: slugs }, userId: viewerId }, select: { postSlug: true } }) : Promise.resolve([]),
  ]);
  for (const l of likes) if (out[l.postSlug]) out[l.postSlug].likes = l._count._all;
  for (const c of comments) if (out[c.postSlug]) out[c.postSlug].comments = c._count._all;
  for (const m of mine) if (out[m.postSlug]) out[m.postSlug].liked = true;
  return out;
}

export async function toggleLike(slug: string, userId: string): Promise<{ liked: boolean; likes: number }> {
  const key = { postSlug_userId: { postSlug: slug, userId } };
  const had = await prisma.blogLike.findUnique({ where: key, select: { userId: true } });
  if (had) await prisma.blogLike.deleteMany({ where: { postSlug: slug, userId } });
  else await prisma.blogLike.upsert({ where: key, create: { postSlug: slug, userId }, update: {} });
  const likes = await prisma.blogLike.count({ where: { postSlug: slug, userId: { notIn: hiddenUserIds() } } });
  return { liked: !had, likes };
}

type CommentRow = { id: string; body: string; createdAt: Date; userId: string; status: BlogCommentStatus; user: { displayName: string | null } };

function toView(c: CommentRow, viewerId: string | null): CommentView {
  return {
    id: c.id,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    name: c.user.displayName || READER,
    mine: viewerId !== null && c.userId === viewerId,
    held: c.status === "held",
  };
}

/** Live comments, plus the viewer's own held ones, oldest first. */
export async function listComments(slug: string, viewerId: string | null): Promise<CommentView[]> {
  const rows = await prisma.blogComment.findMany({
    where: {
      postSlug: slug,
      userId: { notIn: hiddenUserIds() },
      OR: viewerId ? [{ status: "live" }, { status: "held", userId: viewerId }] : [{ status: "live" }],
    },
    orderBy: { createdAt: "asc" },
    select: { id: true, body: true, createdAt: true, userId: true, status: true, user: { select: { displayName: true } } },
  });
  return rows.map((r) => toView(r, viewerId));
}

/** `body` must already be cleaned (cleanComment). Tip-like text is held for the owner. */
export async function addComment(slug: string, userId: string, body: string): Promise<CommentView | "rate_limited"> {
  const recent = await prisma.blogComment.count({ where: { userId, createdAt: { gte: new Date(Date.now() - HOUR_MS) } } });
  if (recent >= COMMENTS_PER_HOUR) return "rate_limited";
  const row = await prisma.blogComment.create({
    data: { postSlug: slug, userId, body, status: looksLikeTip(body) ? "held" : "live" },
    select: { id: true, body: true, createdAt: true, userId: true, status: true, user: { select: { displayName: true } } },
  });
  return toView(row, userId);
}

export async function deleteComment(id: string, viewerId: string): Promise<"deleted" | "forbidden" | "missing"> {
  const c = await prisma.blogComment.findUnique({ where: { id }, select: { userId: true } });
  if (!c) return "missing";
  if (!canDelete(c, { id: viewerId })) return "forbidden";
  await prisma.blogComment.delete({ where: { id } });
  return "deleted";
}

export async function setCommentStatus(id: string, status: "live" | "hidden"): Promise<void> {
  await prisma.blogComment.update({ where: { id }, data: { status, reviewedAt: new Date() } });
}

type OwnerSource = { id: string; postSlug: string; body: string; createdAt: Date; status: BlogCommentStatus; user: { displayName: string | null } };
const ownerSelect = { id: true, postSlug: true, body: true, createdAt: true, status: true, user: { select: { displayName: true } } } as const;

function toOwnerRow(c: OwnerSource): OwnerRow {
  return {
    id: c.id,
    postSlug: c.postSlug,
    postTitle: getPost(c.postSlug)?.title ?? c.postSlug,
    name: c.user.displayName || READER,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    status: c.status,
  };
}

/** Held comments awaiting review (oldest first) and live ones from the last 7 days (newest first). */
export async function ownerQueue(): Promise<{ held: OwnerRow[]; recent: OwnerRow[] }> {
  const notIn = hiddenUserIds();
  const [held, recent] = await Promise.all([
    prisma.blogComment.findMany({ where: { status: "held", userId: { notIn } }, orderBy: { createdAt: "asc" }, select: ownerSelect }),
    prisma.blogComment.findMany({
      where: { status: "live", userId: { notIn }, createdAt: { gte: new Date(Date.now() - WEEK_MS) } },
      orderBy: { createdAt: "desc" },
      select: ownerSelect,
    }),
  ]);
  return { held: held.map(toOwnerRow), recent: recent.map(toOwnerRow) };
}

/** What the daily owner digest lists: live comments since `since`, and every held one still waiting. */
export async function digestRows(since: Date): Promise<{ live: OwnerRow[]; held: OwnerRow[] }> {
  const notIn = hiddenUserIds();
  const [live, held] = await Promise.all([
    prisma.blogComment.findMany({ where: { status: "live", userId: { notIn }, createdAt: { gte: since } }, orderBy: { createdAt: "asc" }, select: ownerSelect }),
    prisma.blogComment.findMany({ where: { status: "held", userId: { notIn } }, orderBy: { createdAt: "asc" }, select: ownerSelect }),
  ]);
  return { live: live.map(toOwnerRow), held: held.map(toOwnerRow) };
}

export async function setDisplayName(userId: string, name: string): Promise<void> {
  await prisma.profile.updateMany({ where: { id: userId }, data: { displayName: name } });
}

export async function getDisplayName(userId: string): Promise<string | null> {
  const p = await prisma.profile.findUnique({ where: { id: userId }, select: { displayName: true } });
  return p?.displayName ?? null;
}
