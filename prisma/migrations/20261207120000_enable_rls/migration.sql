-- Row Level Security on every table in the public schema (defence in depth).
--
-- State on 7 Dec 2026 (read-only check of the live database): the Supabase API roles `anon` and
-- `authenticated` already have no privileges on any public table, so the REST API can't read or write
-- them. RLS was on for 10 tables and off for the 15 added since, which Supabase's Security Advisor
-- flags. This turns it on everywhere and re-states the revokes, so a later grant alone can't open a
-- table.
--
-- The app is unaffected: Prisma connects as `postgres`, which owns these tables and has BYPASSRLS.
-- No policies are added, so `anon` / `authenticated` would see nothing even if granted access.
-- Every statement is idempotent. New tables: add ENABLE ROW LEVEL SECURITY in their migration
-- (src/lib/migrations-rls.test.ts checks this).
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', t.tablename);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      EXECUTE format('REVOKE ALL ON TABLE public.%I FROM authenticated', t.tablename);
    END IF;
  END LOOP;
END $$;
