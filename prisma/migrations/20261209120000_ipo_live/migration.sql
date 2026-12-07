-- IPO decks' moving facts, updated by the daily IPO check. Additive only: one new table; nothing existing changes.

-- CreateTable
CREATE TABLE "IpoLive" (
    "slug" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IpoLive_pkey" PRIMARY KEY ("slug")
);

-- Row Level Security on, like every table since 20261207120000_enable_rls: the app reads and writes it
-- through Prisma (which bypasses RLS), and Supabase's REST API gets nothing.
ALTER TABLE "IpoLive" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN REVOKE ALL ON TABLE public."IpoLive" FROM anon; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN REVOKE ALL ON TABLE public."IpoLive" FROM authenticated; END IF;
END $$;
