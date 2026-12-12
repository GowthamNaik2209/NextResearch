# Blog with likes and comments: design

Date: 12 Dec 2026. Status: draft for owner approval.

## Why

The India Build-Out Atlas issues (Vol 1, Issues 1-3 so far) exist only as PDFs on the SSD
(`media/out/atlas/atlas-vol1-issue{1,2,3}.pdf`, 2.7 / 5.5 / 5.9 MB). A blog gives them, and later
other long-form writing, a permanent home on the site. Each social post gets a page to link to,
search engines and AI assistants get indexable pages, and the PDF download becomes the email capture
the Atlas was always meant to be (Atlas memory: "email -> account -> morning brief list"). Likes and
comments give readers a reason to sign up and give the owner a signal on what lands.

## Goals

- A public `/blog` index and one page per post, readable by anyone, signed in or not.
- First three posts: Atlas Vol 1 Issues 1, 2 and 3.
- **Download the PDF needs a sign-in** (owner decision, 12 Dec 2026). Signed-out visitors are sent
  to log in / sign up and come back to the post, where the download then starts.
- Signed-in users can like a post (one like per user, tap again to unlike) and comment on it.
- Comments that look like stock tips wait for the owner's OK; everything else goes live at once.
- The owner can hide any comment from the site; users can delete their own.
- Built so non-Atlas posts (explainers, notes) fit without changes: tags, not Atlas-only fields.

## Non-goals (v1)

- No in-site editor. Posts are files in the repo and ship through staging → main (approach A).
- No replies-to-replies, no comment likes, no mentions, no images or links in comments.
- No email notifications to users (only the owner's daily digest, below).
- No paywall or paid tier.

## Anti-goals (failure even if it works)

- The PDF reachable by a public URL without signing in (a copied link must not skip the login).
- Comments turning into a stock-tip board. This is a SEBI-registered research platform.
- Blog pages hidden from search (behind login, client-only text, or noindex).
- A generic-looking blog that doesn't match the site's look (accent-bordered buttons, Plex Sans /
  Space Grotesk, light and dark).
- Slowing other pages (likes/comments must not add DB work to any page other than blog pages).

## Approaches considered

- **A. Posts as files in the code; likes and comments in the database. PICKED by owner, 12 Dec 2026.**
  Same model as the research reports (`/docs/[slug]`, content in `src/lib/sector-content`). Every
  post gets the same review as all other content; cheap to build. Cost: each new post needs Claude +
  a deploy.
- B. Posts in the database with an owner-only editor page. Owner publishes without a deploy, but a
  much bigger build (editor, image upload, owner auth, drafts) and more to secure; typos go live
  unreviewed. Can be added on top of A later without throwing A away.
- (Dropped) A hosted blog (Substack/Ghost). Likes and comments wouldn't connect to site accounts, and
  search traffic would go to another domain.

## What the reader sees

**Where to find it**
- Account menu (signed in): a **Blog** item between "My baskets" and "All companies" (owner's mark on
  the screenshot, 12 Dec 2026).
- Account menu (signed out): a **Blog** link above "Log in", so signed-out visitors can find it too.
- Site footer: a **Blog** link beside Analysis / Companies A-Z.

**`/blog` (index)**
- `<h1>` "Blog", a one-line intro, tag filter chips (All · Atlas · …, only tags that have posts).
- Cards, newest first: cover image, tag, title, date, one-to-two-line summary, ♥ count, 💬 count.
- One column on phones, two to three on tablet/desktop.

**`/blog/[slug]` (post)**
```
[tag]  Atlas · Vol 1, Issue 2
<h1> From metal to motion
12 Dec 2026 · 8 min read
[cover image]
Summary / intro text (server-rendered)
Short section per industry: what it is, one or two key numbers, link into the platform's industry page
2-3 page preview images from the PDF
[ Download the PDF (5.5 MB) ]   ← signed out: "Log in to download" → /login?next=…
♥ 24   💬 6                      ← signed out: tapping ♥ goes to log in, then back
── Comments ─────────────
[text box]  "Discuss the ideas. No buy/sell tips; those are removed."   [Post]
Name · 2h ago   comment text            [Delete] (own) / [Hide] (owner)
Previous / next post links
```

## Rules

- **Likes:** one row per (post, user). Tap toggles. Count shown to everyone.
- **Comments:** plain text, 1-1,000 characters, trimmed; newlines kept, no HTML, no auto-links.
  Shown oldest first under the post with the author's display name and a relative time. **No part of
  an email is ever shown publicly** (my call): a user with no display name is asked for one, inline,
  the first time they comment.
- **Staging** (my call): staging and prod share the DB and staging's skip-login makes every visitor
  the shared "Staging tester" (`src/lib/staging-user.ts`). Likes and comments by that user id are
  left out of every count and list on production, so staging testing never shows on the live blog.
  No schema change. A user can delete their own; the owner
  can hide any (hidden comments disappear for everyone, stay in the DB). At most 10 comments per user
  per hour (simple count check), to blunt spam.
- **Moderation (owner decision, 12 Dec 2026: "hold tip-like ones"):**
  - A comment is checked against a word list when posted (buy, sell, accumulate, target, TP, stop
    loss / SL, multibagger, entry, exit, "₹<number>" or "Rs <number>" price talk, and similar; one
    list in code with a unit test of what is and isn't caught). A match is **held**; otherwise it
    goes **live** at once.
  - The author sees their held comment with "Waiting for review"; nobody else sees it, and it isn't
    in counts.
  - The owner reviews held comments on an owner-only page (e.g. `/blog/moderation`, noindex; anyone
    else gets a 404). Approve → live. Reject → hidden. The same page lists the last 7 days of live
    comments with Hide buttons.
  - **Daily digest email to the owner** via the existing Resend mailer (`src/lib/brief/mailer.ts`),
    once a day at 9 pm IST (Vercel cron, `CRON_SECRET` like the other jobs): new live comments and
    held ones since the last digest, each with a link. Sent only when there is something to list.
    Goes into `NextResearch Ops/tracked.json` as a recurring task.
- **Owner:** whoever's email is in an `OWNER_EMAILS` server env var (comma-separated); the digest goes
  to the same addresses. Owner tools are the moderation page and a Hide button on each comment.
- **Download:** a route (e.g. `/blog/[slug]/download`) checks the session server-side. Signed in →
  streams the PDF with a friendly filename. Signed out → redirect to `/login?next=/blog/<slug>?download=1`;
  the post page starts the download when it loads with `download=1` and a session. PDFs live in the
  repo **outside `public/`** so they have no public URL.
- **Analytics:** GA4 events for download, like and comment (download is a candidate key event).

## Content

- Each post is one file in a post registry (e.g. `src/lib/blog/posts/<slug>.ts`), holding: slug,
  title, date, tags, summary, cover image, body sections, optional PDF file + size, related platform
  links. `/blog`, the sitemap and llms.txt all read this registry (no hand-typed lists).
- Atlas posts are written from the issue's own content (`media/atlas/issues/<N>/<slug>.mjs` and the
  Issue 1 content in `media/atlas/content.mjs`), cut down to a web read: the landscape intro plus a
  short section per industry. Figures are **frozen as of the issue's date** (my call: an issue is a
  dated publication) and must match the PDF; the post shows "Figures as of <date>" and its links lead
  to the live industry pages for today's numbers. No DB reads for post text. The PDFs and page PNGs
  live in the SSD's `media/` folder (not in the worktree) and must be copied in. Follow `media/STYLE.md` (plain words,
  "covered companies", positive framing, no tips).
- Cover and preview images come from the existing page renders (`atlas-vol1-issueN-pN.png`), resized
  and compressed for the web, in `public/` (they're teasers, not the gated PDF).
- Slugs: `atlas-vol-1-issue-1`, `atlas-vol-1-issue-2`, `atlas-vol-1-issue-3` (my call).

## Data (live database: owner OK needed before the migration is applied)

- `BlogLike`: postSlug, userId → Profile, createdAt; primary key (postSlug, userId).
- `BlogComment`: id, postSlug, userId → Profile, body, createdAt, status (`live` | `held` | `hidden`),
  reviewedAt. Index on (postSlug, status, createdAt) and on (status, createdAt) for the owner page and
  digest. Users deleting their own comment removes the row.
- `Profile.displayName` (nullable), kept in step by the existing "change name" action and on login,
  so comments can show names without reading Supabase auth (my call; today the name lives only in
  Supabase user metadata).
- Every new table turns on Row Level Security in its migration (`migrations-rls.test.ts`).
- Prod and staging share the "NextResearch" DB: the migration runs once, after owner OK.

## SEO / AEO (SOP Gate 6b)

- `/blog`: canonical, `shareMeta`, `CollectionPage` + breadcrumb JSON-LD, `itemListLd` of posts.
- Each post: canonical, `shareMeta` with the cover as the preview image, `BlogPosting` (or `Article`)
  JSON-LD with headline, date, author = NextResearch, breadcrumb. Body text in server-rendered HTML.
- Both in `src/app/sitemap.ts` and `src/app/llms.txt/route.ts`, built from the registry.
- `seo.test.ts` passes.

## Constraints

- This repo's Next.js has breaking changes: read `node_modules/next/dist/docs/` before writing
  routes (AGENTS.md).
- Auth via `getCurrentUser()` (`src/lib/auth.ts`); the staging skip-login user must work too.
- Works on phones, tablets and desktops, light and dark; every button has an accent border.
- Release: staging first, neutral review (phone/tablet/desktop) by a fresh agent, main only on the
  owner's word via a merged PR.

## Left to the builder

- Component split, server actions vs route handlers for like/comment, caching of counts.
- How the download route bundles the PDFs on Vercel (file tracing config).
- Exact card and post styling within the site's existing look.
- Reading-time estimate, relative-time formatting.
