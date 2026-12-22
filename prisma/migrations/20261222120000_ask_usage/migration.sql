-- Ask NextResearch's daily limit: how many typed questions a reader sent on one day. The count only, no question text.
-- Additive only: one new table; nothing existing changes.

-- CreateTable
CREATE TABLE "AskUsage" (
    "userId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AskUsage_pkey" PRIMARY KEY ("userId","day")
);

-- AddForeignKey
ALTER TABLE "AskUsage" ADD CONSTRAINT "AskUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row Level Security on, like every table since 20261207120000_enable_rls: the app reads and writes this
-- through Prisma (which bypasses RLS), and Supabase's REST API gets nothing.
ALTER TABLE "AskUsage" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public."AskUsage" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public."AskUsage" FROM authenticated;
  END IF;
END $$;
