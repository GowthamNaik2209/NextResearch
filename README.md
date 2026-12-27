# NextResearch

Supply-chain research for India's public markets. Pick an industry or policy, explore its
supply chain as a 3D model, see which listed companies sit in each layer, and open any
company for live price, chart, fundamentals vs its industry, and news.

> Information and research only - nothing here is investment advice.

**Stack:** Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 ·
three.js (3D explorer) · lightweight-charts · Supabase Auth · Postgres via Prisma 7.

> This repo targets a Next.js version with breaking changes from older docs - read
> `AGENTS.md` and the guides in `node_modules/next/dist/docs/` before touching framework code.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

Every page needs **`DATABASE_URL`** in `.env` (Prisma reads only `.env`; see SETUP.md): company
figures live only in the database. Pointing it at the shared Supabase project is fine for
browsing (the app only reads figures). Login and the watchlist also need the Supabase keys:

```bash
cp .env.example .env.local   # Supabase URL/key + site URL
```

For an isolated local database instead: `npx prisma dev`, `npx prisma migrate deploy`, then copy
the company table in (`scripts/refresh-financials.ts --add=...`, or a dump of the shared one).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js dev server / production build / serve the build |
| `npx eslint src scripts` | ESLint over the app (must be clean; `npm run lint` also scans the git-ignored `media/` folder) |
| `npm test` | Unit tests (Node's built-in runner via `tsx`) - parsers, merge rules, idea screens |
| `npm run validate:content` | Integrity checks over the authored sector content |
| `npm run db:migrate` / `db:seed` | Prisma migration / seed (writes to the shared live database - ask first) |
| `npx tsx prisma/extract-source-data.ts` | Regenerate `extracted.json` and `news.json` from `products.ts` |
| `npx tsx scripts/check-report.ts <slug>` | Check one research deck |
| `npx tsx --env-file=.env scripts/ask-compare.ts` | Check the 40 NextResearch Intel questions; `--go` puts them to the chat's Claude model (spends API credits) |

Before opening a PR: `npx tsc --noEmit && npx eslint src scripts && npm test && npm run validate:content`,
then `next build` and the QA routine in [docs/PLAYBOOK.md](docs/PLAYBOOK.md).

## Where things live

```
src/app/                    Routes (server components) + API routes
  api/stock/[ticker]/       Live quote + fundamentals + news, and /chart?range=
  api/assistant/            NextResearch Intel: ready-made questions, and /ask for typed ones
  api/watchlist/            Auth'd watchlist CRUD (Supabase + Prisma)
src/components/
  landing/                  Home-page sections (Hero, HeroMaps, TrustStrip, MarketPulse, DailyCard, FaqSection, ...)
  assistant/                NextResearch Intel: the button and the answer panel
  stock/                    The stock pop-up: Summary / Chart / News / Fundamentals
  sector-explorer/          3D explorer (React shell + three.js engine + CSS)
src/lib/
  sector-content/           The authored data layer (sectors, zones, suppliers) + derived numbers
  assistant/                NextResearch Intel: lookups, the Claude loop, the answer checks
  live/                     Server-side live data: Yahoo, Screener, cache
prisma/                     Schema, migrations, seed
docs/ARCHITECTURE.md        How the pieces fit - start here before a big change
docs/PLAYBOOK.md            Recipes: add a sector, build a 3D model, QA + release, lessons learned
```

**Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** for the data flow (what is live, what is
cached, what falls back to what), conventions, and known gaps.

## Company figures

Price, valuation, ratios and FY22-FY26 revenue/profit for every listed company live only in the
database (see "Company figures" in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)). To change them:

```bash
npx tsx scripts/refresh-financials.ts            # dry run: re-read everyone from Screener
npx tsx scripts/refresh-financials.ts --apply    # write (shared live DB: get a go-ahead first)
npx tsx scripts/refresh-financials.ts --add=TICKER --apply   # a company we don't cover yet
```

The site picks new figures up within about half an hour, without a deploy.

Daily prices (five years per stock and benchmark, for the baskets and charts) live in the database
too and top themselves up after each trading day (see "Price store" in docs/ARCHITECTURE.md):

```bash
npx tsx scripts/refresh-prices.ts            # status: what is stored, what is behind
npx tsx scripts/refresh-prices.ts --apply    # fetch and store what is due (shared live DB: get a go-ahead first)
```

## Refreshing the seed data

`prisma/seed-source/extracted.json` holds the content's company list, loaded into Postgres by the
seed (company names, roles, sector links - not figures). `prisma/seed-source/news.json` holds the
curated news the app reads as fallback news. One script writes both:

```bash
npx tsx prisma/extract-source-data.ts   # products.ts -> extracted.json + news.json
npm run db:seed                         # shared live DB: get a go-ahead first
```

Deployment notes live in `vercel.json` / `SETUP.md`.
