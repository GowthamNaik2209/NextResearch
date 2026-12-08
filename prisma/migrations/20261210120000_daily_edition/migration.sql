-- NextResearch Daily: built editions, stored headlines and filings, and nightly run progress. Additive only: four new tables; nothing existing changes.

-- CreateTable
CREATE TABLE "DailyEdition" (
    "covers" DATE NOT NULL,
    "editionDate" DATE NOT NULL,
    "publishAt" TIMESTAMP(3) NOT NULL,
    "builtAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL,
    "marketDay" BOOLEAN NOT NULL,
    "spotlight" TEXT,
    "data" JSONB NOT NULL,
    "notes" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "DailyEdition_pkey" PRIMARY KEY ("covers")
);

-- CreateTable
CREATE TABLE "StoredHeadline" (
    "url" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "sectorSlug" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editionCovers" DATE,

    CONSTRAINT "StoredHeadline_pkey" PRIMARY KEY ("url")
);

-- CreateTable
CREATE TABLE "StoredFiling" (
    "key" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "filedAt" TIMESTAMP(3) NOT NULL,
    "valueCr" DOUBLE PRECISION,
    "editionCovers" DATE,

    CONSTRAINT "StoredFiling_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "DailyRun" (
    "id" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "kind" TEXT NOT NULL,
    "cursor" INTEGER NOT NULL DEFAULT 0,
    "total" INTEGER NOT NULL DEFAULT 0,
    "leaseUntil" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DailyEdition_editionDate_key" ON "DailyEdition"("editionDate");

-- CreateIndex
CREATE INDEX "DailyEdition_publishAt_idx" ON "DailyEdition"("publishAt");

-- CreateIndex
CREATE INDEX "StoredHeadline_publishedAt_idx" ON "StoredHeadline"("publishedAt");

-- CreateIndex
CREATE INDEX "StoredHeadline_ticker_publishedAt_idx" ON "StoredHeadline"("ticker", "publishedAt");

-- CreateIndex
CREATE INDEX "StoredFiling_filedAt_idx" ON "StoredFiling"("filedAt");

-- CreateIndex
CREATE INDEX "StoredFiling_ticker_filedAt_idx" ON "StoredFiling"("ticker", "filedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DailyRun_day_kind_key" ON "DailyRun"("day", "kind");

-- Row Level Security on, like every table since 20261207120000_enable_rls: the app reads and writes these
-- through Prisma (which bypasses RLS), and Supabase's REST API gets nothing.
ALTER TABLE "DailyEdition" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StoredHeadline" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StoredFiling" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DailyRun" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN REVOKE ALL ON TABLE public."DailyEdition" FROM anon; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN REVOKE ALL ON TABLE public."DailyEdition" FROM authenticated; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN REVOKE ALL ON TABLE public."StoredHeadline" FROM anon; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN REVOKE ALL ON TABLE public."StoredHeadline" FROM authenticated; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN REVOKE ALL ON TABLE public."StoredFiling" FROM anon; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN REVOKE ALL ON TABLE public."StoredFiling" FROM authenticated; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN REVOKE ALL ON TABLE public."DailyRun" FROM anon; END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN REVOKE ALL ON TABLE public."DailyRun" FROM authenticated; END IF;
END $$;
