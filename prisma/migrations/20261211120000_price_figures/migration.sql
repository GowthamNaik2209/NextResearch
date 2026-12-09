-- Price figures worked out from the price store each evening (src/lib/prices/figures-refresh.ts), so
-- every page reads one set of returns and 52-week ranges to one close. Additive only: two new tables;
-- nothing existing changes.

-- CreateTable
CREATE TABLE "PriceFigure" (
    "key" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "close" DOUBLE PRECISION NOT NULL,
    "closeDay" DATE NOT NULL,
    "ret1d" DOUBLE PRECISION,
    "ret1w" DOUBLE PRECISION,
    "ret1m" DOUBLE PRECISION,
    "ret3m" DOUBLE PRECISION,
    "ret6m" DOUBLE PRECISION,
    "retYtd" DOUBLE PRECISION,
    "ret1y" DOUBLE PRECISION,
    "cagr3y" DOUBLE PRECISION,
    "cagr5y" DOUBLE PRECISION,
    "low52" DOUBLE PRECISION,
    "high52" DOUBLE PRECISION,

    CONSTRAINT "PriceFigure_pkey" PRIMARY KEY ("key","day")
);

-- CreateTable
CREATE TABLE "PriceFigureRun" (
    "day" DATE NOT NULL,
    "total" INTEGER NOT NULL DEFAULT 0,
    "finishedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PriceFigureRun_pkey" PRIMARY KEY ("day")
);

-- Row Level Security on, like every table since 20261207120000_enable_rls: the app reads and writes them
-- through Prisma (which bypasses RLS), and Supabase's REST API gets nothing.
ALTER TABLE "PriceFigure" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PriceFigureRun" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public."PriceFigure" FROM anon;
    REVOKE ALL ON TABLE public."PriceFigureRun" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public."PriceFigure" FROM authenticated;
    REVOKE ALL ON TABLE public."PriceFigureRun" FROM authenticated;
  END IF;
END $$;
