-- Which accounts have NextResearch Pro and until when (src/lib/plan.ts). No row = the Free plan.
-- Additive only: one new table; nothing existing changes. Read only once the plan limits are switched on.

-- CreateTable
CREATE TABLE "AccountPlan" (
    "userId" TEXT NOT NULL,
    "firm" TEXT,
    "lastDay" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccountPlan_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "AccountPlan" ADD CONSTRAINT "AccountPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Row Level Security on, like every table since 20261207120000_enable_rls: the app reads and writes this
-- through Prisma (which bypasses RLS), and Supabase's REST API gets nothing.
ALTER TABLE "AccountPlan" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public."AccountPlan" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public."AccountPlan" FROM authenticated;
  END IF;
END $$;
