-- Pro tables: each user's picked metrics and sort. Additive only: one new table; nothing existing changes.

-- CreateTable
CREATE TABLE "ProTablePref" (
    "userId" TEXT NOT NULL,
    "pref" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProTablePref_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "ProTablePref" ADD CONSTRAINT "ProTablePref_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
