// The morning email's two cron steps (vercel.json): at 7:30 am IST build it and store it
// (MorningBrief), at 8:00 am send it to every signed-up user who hasn't unsubscribed, each with their
// own watchlist part. One email per morning: rows are keyed on the send day (IST).
//
// Two kinds. When the Daily is on (DAILY_ENABLED is not "0") and that morning's edition is published
// by 7:30 am, the email is the edition's teaser (teaserEmail) with the US close that came in
// overnight. Otherwise, including any failure reading the edition, it is the morning brief exactly as
// before: the market part for the latest close, where one close gets one brief (a close an earlier
// email already covered is skipped, so the morning after a holiday sends nothing new, and Monday's
// brief covers Friday).
import { prisma } from "@/lib/prisma";
import { isTestEmail } from "@/lib/ops/test-email";
import { SITE_URL } from "@/lib/site";
import { storedDeals } from "@/lib/flows/query";
import { istToday } from "@/lib/ipo-content/status";
import { ensureFinancials } from "@/lib/financials/load";
import { isEditionData, latestPublished } from "@/lib/daily/read";
import { EMPTY_LINE, personalFor } from "@/lib/daily/personal";
import { GLOBAL_SYMBOLS, globalRow } from "@/lib/daily/global";
import type { EditionRow, GlobalRow, PersonalPart } from "@/lib/daily/types";
import { buildMarketBrief } from "./market";
import { newUnsubscribeToken } from "./token";
import { closesOn, watchBrief, type Saved } from "./watchlist";
import { calendarsFor, stockEvents } from "./events";
import { renderBriefEmail, teaserEmail, type BriefEmail } from "./email";
import { BATCH_MAX, deliverBatch, mailerReady, type OutMail } from "./mailer";
import type { MarketBrief, TeaserBrief, WatchBrief } from "./types";

const DAY_MS = 86_400_000;
// A stored brief older than this isn't sent (a send that kept failing for days is stale news).
const SEND_WITHIN_DAYS = 4;
// No batch starts with less than this left before the deadline: claim, render and one Resend call
// (30 s timeout) must finish inside the function's time, or the claimed users are never mailed.
const BATCH_RESERVE_MS = 45_000;

const dayDate = (day: string) => new Date(`${day}T00:00:00Z`);
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export const sendDay = () => new Date(istToday()).toISOString().slice(0, 10);
// Readers' watchlist sections read at once during a teaser send (the pool has five connections).
const PERSONAL_AT_ONCE = 3;

export const unsubscribePage = (token: string, site = SITE_URL) => `${site}/brief/unsubscribe?t=${encodeURIComponent(token)}`;
export const unsubscribeOneClick = (token: string, site = SITE_URL) => `${site}/api/brief/unsubscribe?t=${encodeURIComponent(token)}`;

// ---------------------------------------------------------------- which email (pure)

/** The edition to tease: `latest` when the Daily is on (`flag`, DAILY_ENABLED, is not "0") and it is today's. Null: the brief goes out as before. */
export function teaserEdition(flag: string | undefined, latest: EditionRow | null, today: string): EditionRow | null {
  return flag !== "0" && latest != null && latest.editionDate === today ? latest : null;
}

/** A stored teaser (MorningBrief.data) whose edition has the expected shape. */
export function isTeaserBrief(data: unknown): data is TeaserBrief {
  if (typeof data !== "object" || data === null) return false;
  const d = data as Record<string, unknown>;
  const e = d.edition as Record<string, unknown> | null | undefined;
  return (
    d.kind === "teaser" &&
    Array.isArray(d.us) &&
    typeof e === "object" &&
    e !== null &&
    typeof e.editionDate === "string" &&
    typeof e.covers === "string" &&
    typeof e.publishAt === "string" &&
    typeof e.marketDay === "boolean" &&
    isEditionData(e.data)
  );
}

/** What MorningBrief.data holds for a teaser. */
export const teaserData = (e: EditionRow, us: GlobalRow[]): TeaserBrief => ({ kind: "teaser", edition: { ...e, publishAt: e.publishAt.toISOString() }, us });

/** The stored teaser's edition as the Daily code reads it. */
export const storedEdition = (t: TeaserBrief): EditionRow => ({ ...t.edition, publishAt: new Date(t.edition.publishAt) });

/** The closes a stored email covered: an old brief its close; a teaser its edition's market day, or the last close a closed-day edition shows. */
export function coveredCloses(data: unknown): string[] {
  if (isTeaserBrief(data)) {
    const e = data.edition;
    const last = e.data.closed?.lastClose;
    return e.marketDay ? [e.covers] : last ? [last] : [];
  }
  const day = typeof data === "object" && data !== null ? (data as { day?: unknown }).day : undefined;
  return typeof day === "string" ? [day] : [];
}

/**
 * The row (its day) a brief for `close` goes into: the newest stored email that already covered that
 * close (so a sent one stops a second brief for the same close, as it always has), else today's.
 * `rows` are the rows on or after `close`: rows stored before the teaser are keyed on their close.
 */
export function briefKey(rows: { day: string; data: unknown }[], close: string, today: string): string {
  return (
    rows
      .filter((r) => coveredCloses(r.data).includes(close))
      .map((r) => r.day)
      .sort()
      .pop() ?? today
  );
}

/** A stored teaser goes out only on its own morning ("Read today's edition"); an old brief within its window as before. */
export function isSendable(day: string, data: unknown, today: string): boolean {
  const kind = typeof data === "object" && data !== null ? (data as { kind?: unknown }).kind : undefined;
  if (kind !== "teaser") return true;
  return isTeaserBrief(data) && day === today;
}

/** A reader's counts for the teaser: null when their section could not be read (the line is left out), `empty` with no saved stocks. */
export function watchCounts(p: PersonalPart | null): { alerts: number | null; headlines: number | null; empty: boolean } {
  if (!p) return { alerts: null, headlines: null, empty: false };
  if (p.empty) return { alerts: null, headlines: null, empty: true };
  return { alerts: p.alerts.length, headlines: p.news.length, empty: false };
}

/**
 * Why the teaser for `e` can't go out, or null when it renders. It is rendered as every kind of
 * reader gets it (first email, with counts, counts not known, empty watchlist): a throw, or
 * "undefined" / "NaN" / "Invalid Date" in the output, is a problem. Every per-reader part beyond these depends on
 * numbers only, so a teaser that passes renders for everyone.
 */
export function teaserProblem(e: EditionRow, us: GlobalRow[], site = SITE_URL): string | null {
  const links = { site, unsubscribe: unsubscribePage("check", site) };
  const readers: [number | null, number | null, { first?: boolean; emptyWatchlist?: boolean }][] = [
    [null, null, { first: true }],
    [2, 1, {}],
    [0, 0, {}],
    [null, null, { emptyWatchlist: true }],
  ];
  try {
    for (const [alerts, headlines, opts] of readers) {
      const m = teaserEmail(e, alerts, headlines, us, links, opts);
      for (const part of [m.subject, m.preview, m.html, m.text]) {
        const bad = /\b(undefined|NaN)\b|Invalid Date/.exec(part);
        if (bad) return `renders "${bad[0]}"`;
      }
    }
  } catch (err) {
    return `throws: ${err instanceof Error ? err.message : String(err)}`;
  }
  return null;
}

// ---------------------------------------------------------------- the 7:30 am build

export type BuildResult = { status: "built" | "already sent" | "no close"; day?: string; email?: "teaser" | "brief" };

/** Today's published edition when the teaser applies; null otherwise, and on any failure reading it (logged). */
async function morningEdition(today: string): Promise<EditionRow | null> {
  const flag = process.env.DAILY_ENABLED;
  if (flag === "0") return null;
  try {
    return teaserEdition(flag, await latestPublished(new Date()), today);
  } catch (e) {
    console.error("[brief] reading the Daily edition failed; the brief goes out instead", e);
    return null;
  }
}

/** The US index closes as of this morning (Yahoo); a symbol Yahoo fails on is left out. */
async function usCloses(today: string): Promise<GlobalRow[]> {
  const rows = await Promise.all(GLOBAL_SYMBOLS.filter((s) => s.us && !s.points).map((s) => globalRow(s, today)));
  return rows.filter((r) => r.value != null);
}

async function storeTeaser(e: EditionRow, today: string): Promise<BuildResult> {
  const existing = await prisma.morningBrief.findUnique({ where: { day: dayDate(today) }, select: { sentAt: true } });
  if (existing?.sentAt) return { status: "already sent", day: today, email: "teaser" };
  const data = teaserData(e, await usCloses(today));
  // Tried once before it is stored: a teaser that can't render goes no further than here (the caller logs it and builds the brief).
  const problem = teaserProblem(storedEdition(data), data.us);
  if (problem) throw new Error(`the teaser for edition ${e.editionDate} ${problem}`);
  await prisma.morningBrief.upsert({ where: { day: dayDate(today) }, create: { day: dayDate(today), data }, update: { data, builtAt: new Date() } });
  return { status: "built", day: today, email: "teaser" };
}

/** Builds this morning's email and stores it (again, until it has been sent): the Daily teaser when it applies, else the brief for the latest close. */
export async function buildAndStore(): Promise<BuildResult> {
  const today = sendDay();
  const edition = await morningEdition(today);
  if (edition) {
    try {
      return await storeTeaser(edition, today);
    } catch (e) {
      console.error("[brief] storing the Daily teaser failed; the brief goes out instead", e);
    }
  }
  const market = await buildMarketBrief();
  if (!market) return { status: "no close" };
  const stored = await prisma.morningBrief.findMany({ where: { day: { gte: dayDate(market.day) } }, select: { day: true, data: true } });
  const key = briefKey(stored.map((r) => ({ day: isoDay(r.day), data: r.data })), market.day, today);
  const existing = await prisma.morningBrief.findUnique({ where: { day: dayDate(key) }, select: { sentAt: true } });
  if (existing?.sentAt) return { status: "already sent", day: market.day };
  await prisma.morningBrief.upsert({
    where: { day: dayDate(key) },
    create: { day: dayDate(key), data: market },
    update: { data: market, builtAt: new Date() },
  });
  return { status: "built", day: market.day, email: "brief" };
}

type Subscriber = { userId: string; email: string; token: string; saved: Saved[] };


/** The ids among `ids` whose Supabase account has a confirmed email (auth.users, read-only). */
async function confirmedUserIds(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id::text AS id FROM auth.users WHERE email_confirmed_at IS NOT NULL AND id::text = ANY(${ids}::text[])`;
  return new Set(rows.map((r) => r.id));
}

/**
 * Every signed-up user with a confirmed email who hasn't turned the brief off (no EmailPref row
 * counts as on). Each gets an EmailPref row first if they have none, so their email carries an
 * unsubscribe token. An unconfirmed sign-up (an address typed by someone who may not own it) is
 * never mailed.
 */
async function subscribers(): Promise<Subscriber[]> {
  const missing = await prisma.profile.findMany({ where: { emailPref: null }, select: { id: true } });
  if (missing.length) {
    await prisma.emailPref.createMany({
      data: missing.map((p) => ({ userId: p.id, morningBrief: true, token: newUnsubscribeToken() })),
      skipDuplicates: true,
    });
  }
  const rows = await prisma.emailPref.findMany({
    where: { morningBrief: true },
    select: {
      userId: true,
      token: true,
      user: { select: { email: true, watchlist: { select: { priceAtAdd: true, company: { select: { ticker: true, name: true } } } } } },
    },
  });
  // Test accounts (the staging tester, "@example.com" style addresses) never get the brief.
  const candidates = rows.filter((r) => !isTestEmail(r.user.email));
  const confirmed = await confirmedUserIds(candidates.map((r) => r.userId));
  return candidates
    .filter((r) => confirmed.has(r.userId))
    .map((r) => ({
      userId: r.userId,
      email: r.user.email,
      token: r.token,
      saved: r.user.watchlist.map((w) => ({ ticker: w.company.ticker, name: w.company.name, priceAtAdd: w.priceAtAdd.toNumber() })),
    }));
}

/** Each user's email for a stored brief (shared by the send and the preview route). */
export async function watchBriefs(market: MarketBrief, saved: Saved[][]): Promise<WatchBrief[]> {
  await ensureFinancials();
  const tickers = [...new Set(saved.flat().map((s) => s.ticker))];
  const [closes, deals, cals] = await Promise.all([closesOn(tickers, market.day), storedDeals(), calendarsFor(tickers)]);
  return saved.map((s) => ({ ...watchBrief(s, closes, deals ?? [], market.day), events: stockEvents(s, cals, sendDay()) }));
}

/** `first`: the user has never had a brief, so this one opens with a thank-you. */
export const briefEmail = (market: MarketBrief, watch: WatchBrief | null, token: string, site = SITE_URL, first = false): BriefEmail =>
  renderBriefEmail(market, watch, { site, unsubscribe: unsubscribePage(token, site) }, sendDay(), { first });

/** The users (of `ids`) who have been sent a brief before. */
export async function hadBrief(ids: string[]): Promise<Set<string>> {
  const rows = await prisma.briefSend.findMany({ where: { userId: { in: ids }, ok: true }, select: { userId: true }, distinct: ["userId"] });
  return new Set(rows.map((r) => r.userId));
}

/** A reader's teaser for a stored teaser, with their watchlist section's counts (shared by the send and the preview route). */
export function teaserBriefEmail(t: TeaserBrief, personal: PersonalPart | null, token: string, site = SITE_URL, first = false): BriefEmail {
  const c = watchCounts(personal);
  return teaserEmail(storedEdition(t), c.alerts, c.headlines, t.us, { site, unsubscribe: unsubscribePage(token, site) }, { first, emptyWatchlist: c.empty });
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

export type SendResult = {
  status: "nothing to send" | "dry run" | "sent" | "partly sent";
  day?: string;
  recipients: number;
  sent: number;
  failed: number;
  /** Batches with no clear answer from Resend (possibly delivered): kept as claimed, never re-sent. */
  unconfirmed?: number;
};

/**
 * Claims (userId, day) rows for a batch and returns the ids this run claimed. A row another run (or
 * an earlier batch) already holds is skipped, so two overlapping runs never mail the same person.
 */
export async function claimBriefSends(day: string, ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const rows = await prisma.$queryRaw<{ userId: string }[]>`
    INSERT INTO "BriefSend" ("userId", "day", "sentAt")
    SELECT u, ${day}::date, (now() AT TIME ZONE 'UTC') FROM unnest(${[...ids].sort()}::text[]) AS u
    ON CONFLICT DO NOTHING
    RETURNING "userId"`;
  return new Set(rows.map((r) => r.userId));
}

/** Subscribers not yet sent `day`'s email, in userId order so overlapping runs claim rows in the same order (no deadlock between them). */
async function unsentFor(day: Date): Promise<Subscriber[]> {
  const done = new Set((await prisma.briefSend.findMany({ where: { day }, select: { userId: true } })).map((r) => r.userId));
  return (await subscribers()).filter((s) => !done.has(s.userId)).sort((a, b) => (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0));
}

/**
 * Sends `todo` in batches until `deadline`, logging each one in BriefSend under `day`. Each batch is
 * claimed first and only the rows this run claimed are mailed: a run that dies mid-batch never sends
 * these again (a missed email beats a doubled one). `mailsFor` makes the claimed readers' emails
 * (`k`: the reader's index in `todo`).
 */
async function sendInBatches(
  day: Date,
  todo: Subscriber[],
  deadline: number,
  mailsFor: (batch: { s: Subscriber; k: number }[]) => Promise<OutMail[]>,
): Promise<{ sent: number; failed: number; unconfirmed: number }> {
  const dayIso = isoDay(day);
  let sent = 0;
  let failed = 0;
  let unconfirmed = 0;
  for (let i = 0; i < todo.length && Date.now() + BATCH_RESERVE_MS < deadline; i += BATCH_MAX) {
    const claimed = await claimBriefSends(dayIso, todo.slice(i, i + BATCH_MAX).map((s) => s.userId));
    const batch = todo.map((s, k) => ({ s, k })).slice(i, i + BATCH_MAX).filter(({ s }) => claimed.has(s.userId));
    if (!batch.length) continue;
    const ids = batch.map(({ s }) => s.userId);
    const mails = await mailsFor(batch);
    const outcome = await deliverBatch(mails, { purpose: `brief/${dayIso}`, retryUntil: deadline });
    if (outcome === "sent") {
      await prisma.briefSend.updateMany({ where: { day, userId: { in: ids } }, data: { ok: true } });
      sent += batch.length;
    } else if (outcome === "refused") {
      // Refused whole, so nothing went out: let the next run try them again.
      await prisma.briefSend.deleteMany({ where: { day, userId: { in: ids }, ok: false } });
      failed += batch.length;
    } else {
      // Still unclear after the retries, possibly delivered: the claims stay, so no later run mails them again.
      console.error(`[brief] ${batch.length} emails for ${dayIso} unconfirmed; not re-sent`);
      unconfirmed += batch.length;
    }
  }
  return { sent, failed, unconfirmed };
}

/** Sends the latest unsent email to everyone subscribed who hasn't had it yet. `site` is the links' origin. */
export async function sendStored(deadline: number, site = SITE_URL): Promise<SendResult> {
  const row = await prisma.morningBrief.findFirst({
    where: { sentAt: null, day: { gte: new Date(Date.now() - SEND_WITHIN_DAYS * DAY_MS) } },
    orderBy: { day: "desc" },
  });
  if (!row || !isSendable(isoDay(row.day), row.data, sendDay())) return { status: "nothing to send", recipients: 0, sent: 0, failed: 0 };
  if (!isTeaserBrief(row.data)) return sendBrief(row.day, row.data as unknown as MarketBrief, deadline, site);
  // Checked again at send time: a stored teaser that no longer renders sends the brief for this send instead (nothing is stored).
  const problem = teaserProblem(storedEdition(row.data), row.data.us, site);
  if (!problem) return sendTeaser(row.day, row.data, deadline, site);
  console.error(`[brief] the stored teaser for ${isoDay(row.day)} ${problem}; sending the brief instead`);
  const market = await buildMarketBrief();
  if (!market) return { status: "nothing to send", recipients: 0, sent: 0, failed: 0 };
  return sendBrief(row.day, market, deadline, site);
}

/** Sends the brief for `market` under the row `day` (BriefSend keeps who has had it). */
async function sendBrief(day: Date, market: MarketBrief, deadline: number, site: string): Promise<SendResult> {
  const todo = await unsentFor(day);
  if (!mailerReady()) return { status: "dry run", day: market.day, recipients: todo.length, sent: 0, failed: 0 };

  const [watch, before] = await Promise.all([watchBriefs(market, todo.map((s) => s.saved)), hadBrief(todo.map((s) => s.userId))]);
  const { sent, failed, unconfirmed } = await sendInBatches(day, todo, deadline, async (batch) =>
    batch.map(({ s, k }) => {
      const e = briefEmail(market, watch[k], s.token, site, !before.has(s.userId));
      return { to: s.email, subject: e.subject, html: e.html, text: e.text, unsubscribe: unsubscribeOneClick(s.token, site) };
    }),
  );
  // Rows another run claimed count as not sent here: the next run finds nobody left and marks the email sent.
  const complete = sent === todo.length;
  if (complete) await prisma.morningBrief.update({ where: { day }, data: { sentAt: new Date() } });
  return { status: complete ? "sent" : "partly sent", day: market.day, recipients: todo.length, sent, failed, unconfirmed };
}

/**
 * Sends a stored teaser. Each reader's watchlist counts come from their section of the edition
 * (personalFor, stored data only), read a batch at a time so the send keeps to its deadline; a
 * reader whose section can't be read gets the email without the line.
 */
async function sendTeaser(day: Date, t: TeaserBrief, deadline: number, site: string): Promise<SendResult> {
  const todo = await unsentFor(day);
  if (!mailerReady()) return { status: "dry run", day: isoDay(day), recipients: todo.length, sent: 0, failed: 0 };

  const edition = storedEdition(t);
  // The sections' basket weights read the company table; without it a section reads as unknown, never a lost email.
  await ensureFinancials().catch((e: unknown) => console.error("[brief] company table not loaded for the teaser's watchlist counts", e));
  const before = await hadBrief(todo.map((s) => s.userId));
  const { sent, failed, unconfirmed } = await sendInBatches(day, todo, deadline, async (claimed) => {
    const batch = claimed.map(({ s }) => s);
    // No saved stocks: the empty section, without a read.
    const personal = await mapLimit(batch, PERSONAL_AT_ONCE, (s) => (s.saved.length ? personalFor(s.userId, edition) : Promise.resolve<PersonalPart>({ empty: true, line: EMPTY_LINE })));
    return batch.map((s, j) => {
      let e: BriefEmail;
      try {
        e = teaserBriefEmail(t, personal[j], s.token, site, !before.has(s.userId));
      } catch (err) {
        // The edition itself rendered (teaserProblem), so this reader gets it without the watchlist line.
        console.error("[brief] teaser render failed for one reader; sent without the watchlist line", err);
        e = teaserBriefEmail(t, null, s.token, site, !before.has(s.userId));
      }
      return { to: s.email, subject: e.subject, html: e.html, text: e.text, unsubscribe: unsubscribeOneClick(s.token, site) };
    });
  });
  const complete = sent === todo.length;
  if (complete) await prisma.morningBrief.update({ where: { day }, data: { sentAt: new Date() } });
  return { status: complete ? "sent" : "partly sent", day: isoDay(day), recipients: todo.length, sent, failed, unconfirmed };
}
