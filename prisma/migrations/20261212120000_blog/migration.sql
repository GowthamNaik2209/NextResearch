-- Blog likes and comments, plus a reader display name. Additive only: one enum, two new tables, one new nullable column; nothing existing changes.

-- CreateEnum
CREATE TYPE "BlogCommentStatus" AS ENUM ('live', 'held', 'hidden');

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "displayName" TEXT;

-- CreateTable
CREATE TABLE "BlogLike" (
    "postSlug" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlogLike_pkey" PRIMARY KEY ("postSlug","userId")
);

-- CreateTable
CREATE TABLE "BlogComment" (
    "id" TEXT NOT NULL,
    "postSlug" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "BlogCommentStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "BlogComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BlogComment_postSlug_status_createdAt_idx" ON "BlogComment"("postSlug", "status", "createdAt");

-- CreateIndex
CREATE INDEX "BlogComment_status_createdAt_idx" ON "BlogComment"("status", "createdAt");

-- CreateIndex
CREATE INDEX "BlogComment_userId_createdAt_idx" ON "BlogComment"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "BlogLike" ADD CONSTRAINT "BlogLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlogComment" ADD CONSTRAINT "BlogComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Row Level Security on, like every table since 20261207120000_enable_rls: the app reads and writes these
-- through Prisma (which bypasses RLS), and Supabase's REST API gets nothing.
ALTER TABLE "BlogLike" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BlogComment" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public."BlogLike" FROM anon;
    REVOKE ALL ON TABLE public."BlogComment" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public."BlogLike" FROM authenticated;
    REVOKE ALL ON TABLE public."BlogComment" FROM authenticated;
  END IF;
END $$;
