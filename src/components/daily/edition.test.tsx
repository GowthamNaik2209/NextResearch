// The edition page from the fixture editions (7 Dec 2026, a market day, and 6 Dec, a closed Sunday):
// what each kind of reader gets in "Your watchlist", nothing personal for signed-out readers, and the
// page's fixed rules (one <h1>, one i button, no NaN/undefined, no link built from an empty slug).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { EditionData, PersonalPart } from "@/lib/daily/types";
import { Edition, type PersonalProp } from "./Edition";
import { FILINGS_SHOWN } from "./FilingsDesk";
import { pickSpikes } from "./Tape";
import { brief30 } from "@/lib/daily/stories";
import type { PreviewPart } from "@/lib/daily/types";

type Fixture = { editionDate: string; covers: string; marketDay: boolean; data: EditionData; personal: PersonalPart };
const load = (covers: string): Fixture => JSON.parse(readFileSync(join(process.cwd(), "src/lib/daily/__fixtures__", `edition-${covers}.json`), "utf8"));
const OPEN = load("2026-12-07");
const CLOSED = load("2026-12-06");

const render = (f: Fixture, personal: PersonalProp, latest = false) =>
  renderToStaticMarkup(<Edition meta={{ editionDate: f.editionDate, covers: f.covers, marketDay: f.marketDay, prev: null }} data={f.data} personal={personal} latest={latest} />);

/** The page's text, tags out. */
const text = (html: string) => html.replace(/<[^>]+>/g, "");

/** The "Your watchlist" section's own HTML. */
function watchlistSection(html: string): string {
  const start = html.indexOf('<section id="yours"');
  assert.ok(start >= 0, "the watchlist section is on the page");
  return html.slice(start, html.indexOf("</section>", start));
}

const stockNames = (p: PersonalPart) => (p.empty ? [] : p.stocks.map((s) => s.name));

test("signed out: the watchlist section is the sign-up card, with none of a reader's stocks", () => {
  for (const f of [OPEN, CLOSED]) {
    const html = render(f, "signed-out");
    const yours = watchlistSection(html);
    assert.match(yours, /Sign up free/);
    for (const name of stockNames(f.personal)) assert.ok(!yours.includes(name), `${name} must not be in a signed-out watchlist section`);
    assert.ok(!html.includes("Your watchlist:"), "no personal line in the 30-second box");
    assert.ok(!html.includes("Following"), "no followed industries marked");
  }
});

test("a past edition points to today's edition instead of a reader's stocks", () => {
  const yours = watchlistSection(render(OPEN, "archive"));
  assert.match(yours, /Your watchlist is in today&#x27;s edition/);
  assert.match(yours, /href="\/daily"/);
  for (const name of stockNames(OPEN.personal)) assert.ok(!yours.includes(name), name);
  assert.ok(!yours.includes("Sign up free"));
});

test("signed in on the latest edition: the reader's alerts, stocks, industries and baskets", () => {
  const html = render(OPEN, OPEN.personal);
  const yours = watchlistSection(html);
  for (const name of stockNames(OPEN.personal)) assert.ok(yours.includes(name), name);
  assert.match(yours, /closed at a 52-week high/);
  // A filing alert opens the filing; a price alert is plain text.
  assert.match(yours, /<a href="https:\/\/example.com\/nse\/fortis"[^>]*target="_blank"[^>]*>Fortis Healthcare filed/);
  assert.doesNotMatch(yours, /<a [^>]*>Tech Mahindra closed at a 52-week high/);
  assert.match(yours, /IT leaders/);
  assert.match(text(yours), /6 saved stocks · 2 followed industries · 2 baskets/);
  assert.match(text(html), /Your watchlist: Tech Mahindra closed at a 52-week high\./, "the top alert takes the 30-second box's last line");
  assert.match(html, /Following/);
});

test("a watchlist that could not be loaded says so; an empty one says how to fill it", () => {
  assert.match(watchlistSection(render(OPEN, null)), /could not be loaded just now/);
  assert.match(watchlistSection(render(OPEN, { empty: true, line: "Add stocks to your watchlist and they show up here each morning." })), /Add stocks to your watchlist/);
});

test("one <h1>, one i button (in the masthead), no NaN or undefined, no link from an empty slug", () => {
  for (const f of [OPEN, CLOSED]) {
    for (const personal of ["signed-out", "archive", "expired", null, f.personal] as PersonalProp[]) {
      const html = render(f, personal);
      assert.equal(html.match(/<h1[\s>]/g)?.length, 1, "one <h1>");
      assert.match(html, /<h1[^>]*>NextResearch Daily<\/h1>/);
      assert.equal(html.match(/aria-label="About this edition"/g)?.length, 1, "one i button");
      assert.ok(!/\bNaN\b/.test(html), "no NaN");
      assert.ok(!/\bundefined\b/.test(html), "no undefined");
      assert.ok(!/href="\/company\/"/.test(html), "no company link from an empty slug");
      assert.ok(!html.includes("…"), "no ellipsis truncation");
      assert.match(html, /For information only, not investment advice\./);
      assert.ok(!/our companies/i.test(html), "covered companies, never our companies");
    }
  }
});

test("a market day: the lead's stats, the industry bars and the market sections", () => {
  const html = render(OPEN, "signed-out");
  assert.match(html, /aria-label="Each industry&#x27;s 1-day move"/);
  assert.match(html, /25,921/);
  for (const id of ["p1", "bell", "yours", "res", "tape", "ind", "fil", "flows", "ahead"]) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.ok(!html.includes('id="spotlight"'));
  assert.ok(!html.includes("Markets were closed"));
});

test("a closed day: no bars or market sections, the last-close line linked to that close's edition, the spotlight and the late block", () => {
  const html = render(CLOSED, "signed-out");
  assert.ok(!html.includes("Each industry&#x27;s 1-day move"), "no diverging bars when every move is null");
  for (const id of ["tape", "flows"]) assert.ok(!html.includes(`id="${id}"`), id);
  assert.match(html, /Markets were closed on Sunday 6 Dec; last close <a [^>]*href="\/daily\/2026-12-05"[^>]*>Fri 4 Dec<\/a>/);
  assert.match(html, /id="spotlight"/);
  assert.match(html, /Spotlight: Aerospace Components &amp; MRO/);
  assert.match(html, /Filed late on Sat 5 Dec, after the last edition was built/);
  // The lead story is said once on page one, and "Markets were closed" once.
  const p1 = html.slice(html.indexOf('id="p1"'), html.indexOf("</aside>", html.indexOf('id="p1"')));
  const lead = CLOSED.data.lead!.headline;
  assert.equal(text(p1).split(lead).length - 1, 1, "the lead headline once on page one (not again in Top stories)");
  assert.equal(text(p1).split("Markets were closed").length - 1, 1, "\"Markets were closed\" once on page one");
  assert.ok(!CLOSED.data.brief30!.some((l) => l.includes(lead)), "the lead is not an In 30 seconds line");
  // A story lead's headline opens the story at its publisher.
  assert.match(p1, new RegExp(`<h2[^>]*><a href="${CLOSED.data.lead!.storyUrl}"[^>]*target="_blank"[^>]*>${lead}</a></h2>`));
  // The spotlight's company with an empty slug is plain text.
  assert.match(html, /<span class="font-medium">Data Patterns \(India\)<\/span>/);
});

test("a closed day whose last close has no published edition names that close as plain text, not a dead link", () => {
  const html = render({ ...CLOSED, data: { ...CLOSED.data, closed: { ...CLOSED.data.closed!, lastEdition: null } } }, "signed-out");
  assert.match(html, /Markets were closed on Sunday 6 Dec; last close Fri 4 Dec: /);
  assert.ok(!html.includes('href="/daily/2026-12-05"'), "no link to an edition that was never built");
});

/** One section's own HTML, by id. */
function section(html: string, id: string): string {
  const start = html.indexOf(`<section id="${id}"`);
  assert.ok(start >= 0, `the ${id} section is on the page`);
  return html.slice(start, html.indexOf("</section>", start));
}

test("a closed day's watchlist: no Day column and no day moves for industries or baskets, the last close named", () => {
  const yours = watchlistSection(render(CLOSED, CLOSED.personal));
  assert.ok(!/<th[^>]*>Day<\/th>/.test(yours), "no Day column header");
  assert.ok(!/>Day </.test(yours), "no Day label on phones");
  assert.ok(!yours.includes("your basket, day move"), "no basket day move");
  assert.ok(!/0\.00%/.test(text(yours)), "no 0.00% for a followed industry");
  assert.match(text(yours), /Markets were closed on Sun 6 Dec: closes are from Fri 4 Dec, so there are no day moves\./);
  // A market day keeps the column.
  assert.match(watchlistSection(render(OPEN, OPEN.personal)), /<th[^>]*>Day<\/th>/);
});

/** The "Your baskets" table's own HTML inside the watchlist section. */
function basketTable(yours: string): string {
  const start = yours.indexOf("Your baskets");
  assert.ok(start >= 0, "the baskets block is in the section");
  return yours.slice(start, yours.indexOf("</table>", start));
}

test("your baskets: a table of each basket's day, 1-week and 1-month figures; a basket with none says so once", () => {
  const t = basketTable(watchlistSection(render(OPEN, OPEN.personal)));
  assert.deepEqual([...t.matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => m[1]), ["Basket", "Day", "1W", "1M"]);
  assert.match(text(t), /IT leaders\+4\.86%\+2\.3%\+6\.4%/);
  assert.match(t, /Defence picks<\/b><\/td><td class="r" colSpan="3"><span[^>]*>not known from stored prices/i);
  assert.ok(!text(t).includes("as of"), "a market day's returns are the covered day's: no date line");
  // One figure missing: marked in its cell, explained once under the table.
  const p = OPEN.personal;
  assert.ok(!p.empty);
  if (p.empty) return;
  const part = watchlistSection(render(OPEN, { ...p, baskets: [{ name: "Half", ret: null, week: 1.25, month: -2 }] }));
  assert.match(text(basketTable(part)), /Halfnot known\+1\.3%\S2\.0%/);
  assert.equal(text(part).split("Not known: the figure cannot be told from stored prices.").length - 1, 1);
});

test("a closed day's baskets: 1W and 1M with their date said once, no Day column", () => {
  const yours = watchlistSection(render(CLOSED, CLOSED.personal));
  const t = basketTable(yours);
  assert.deepEqual([...t.matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => m[1]), ["Basket", "1W", "1M"]);
  assert.match(text(t), /IT leaders\+1\.1%\+5\.1%/);
  assert.equal(text(yours).split("Returns as of Fri 4 Dec").length - 1, 1, "the date once for the block");
});

test("an older edition: the reader's section says it uses today's watchlist; one past the kept days says why it is not shown", () => {
  const p = OPEN.personal;
  assert.ok(!p.empty);
  if (p.empty) return;
  const past = watchlistSection(render(OPEN, { ...p, past: true }));
  assert.match(text(past), /uses your watchlist as it is today/);
  assert.match(text(past), /No results or dividend dates in the 14 days from this edition\./);
  for (const name of stockNames(p)) assert.ok(past.includes(name), name);
  const latest = watchlistSection(render(OPEN, p));
  assert.ok(!text(latest).includes("as it is today"));
  assert.match(text(latest), /No results or dividend dates in the next 14 days\./);
  const old = watchlistSection(render(OPEN, "expired"));
  assert.match(text(old), /This edition is more than 14 days old/);
  assert.match(old, /href="\/daily"/);
  for (const name of stockNames(p)) assert.ok(!old.includes(name), name);
  for (const html of [past, old]) assert.ok(!/[\u2013\u2014]/.test(text(html)), "no dashes in the copy");
});

test("the closed day's spotlight links to the industry's Pro tables", () => {
  const spot = section(render(CLOSED, "signed-out"), "spotlight");
  assert.match(spot, /href="\/sector\/aerospace\?view=pro"/);
  assert.match(spot, /Pro table/);
});

test("late filings sit in the Filings desk under their own block, out of the day's counts and chips", () => {
  const desk = section(render(CLOSED, "signed-out"), "fil");
  const t = text(desk);
  assert.match(t, /2 material NSE filings from covered companies on Sunday 6 Dec/);
  assert.match(t, /All 2/, "the All chip counts the day's filings only");
  assert.ok(!/value="deals"/.test(desk), "no chip for a type only the late block has");
  assert.match(t, /Filed late on Sat 5 Dec, after the last edition was built/);
  assert.match(t, /Acquires 60% of a US healthcare-software firm/);
  // The late rows are outside the filtered table, so a type chip never hides them.
  const fdesk = desk.slice(desk.indexOf('class="daily-fdesk"'));
  assert.ok(fdesk.indexOf("healthcare-software") > fdesk.indexOf("</table>"), "late rows after the day's table");
  assert.ok(!/<tr[^>]*data-type="deals"/.test(desk), "late rows carry no data-type");
  // A day with no late arrivals has no late block in the desk.
  assert.ok(!text(section(render(OPEN, "signed-out"), "fil")).includes("Filed late"));
});

test("the Filings desk on a long day: every filing is in the HTML, the rows past the first ten folded behind Show all; a short day has no fold", () => {
  const desk = section(render(OPEN, "signed-out"), "fil");
  const rows = desk.match(/<tr data-type="[a-z]+"[^>]*>/g) ?? [];
  assert.equal(rows.length, OPEN.data.filings!.length, "every filing of the day has its row");
  assert.equal(rows.filter((r) => /class="hidden /.test(r)).length, OPEN.data.filings!.length - FILINGS_SHOWN, "the rows past the first ten are folded");
  // A folded row comes back when Show all is ticked or a type is picked.
  for (const r of rows.filter((x) => /class="hidden /.test(x))) assert.match(r, /group-has-\[\.fd-all:checked\]\/fd:table-row group-has-\[\.fd-type:checked\]\/fd:table-row/);
  assert.match(text(desk), new RegExp(`Show all ${OPEN.data.filings!.length} filings`));
  assert.match(desk, /<input type="checkbox" class="fd-all sr-only"\/>/);
  assert.match(desk, /<input type="radio" class="fd-type sr-only" name="daily-ftype" value="orders"\/>|<input type="radio" name="daily-ftype" class="fd-type sr-only" value="orders"\/>/);
  const short = section(render(CLOSED, "signed-out"), "fil");
  assert.ok(!short.includes("Show all") && !/class="hidden /.test(short), "two filings: nothing folded");
});

test("volume spikes: all listed up to the cap; a reader's own stock beyond the cap replaces the smallest, order kept", () => {
  const spikes = Array.from({ length: 9 }, (_, i) => ({ ticker: `T${i}`, multiple: 10 - i, roundTrip: false }));
  assert.equal(pickSpikes(spikes.slice(0, 8), new Set(), 8).length, 8);
  assert.deepEqual(pickSpikes(spikes, new Set(), 8).map((s) => s.ticker), ["T0", "T1", "T2", "T3", "T4", "T5", "T6", "T7"]);
  assert.deepEqual(pickSpikes(spikes, new Set(["T8"]), 8).map((s) => s.ticker), ["T0", "T1", "T2", "T3", "T4", "T5", "T6", "T8"]);
});

test("volume spikes: when some are not listed the heading says how many are shown", () => {
  const spikes = Array.from({ length: 9 }, (_, i) => ({ ticker: "AAA", multiple: 10 - i, roundTrip: false }));
  const f = { ...OPEN, data: { ...OPEN.data, tape: { ...OPEN.data.tape!, spikes } } };
  assert.match(text(render(f, null)), /Volume spikes: 9 stocks traded 3× their 20-day average \(8 of 9 shown\)/);
});

test("a preview edition opens on What to expect: first chip and first section, links out, the week ahead pointed to, no spotlight", () => {
  const part = JSON.parse(readFileSync(join(process.cwd(), "src/lib/daily/__fixtures__/preview-2026-12-07.json"), "utf8")) as PreviewPart;
  const { spotlight: _s, ...rest } = CLOSED.data;
  void _s;
  const data: EditionData = { ...rest, preview: part };
  data.brief30 = brief30(data, false);
  const html = render({ ...CLOSED, data }, "signed-out");
  assert.match(html, /<h2 id="expect-h"[^>]*>What to expect on Monday<\/h2>/);
  assert.ok(html.indexOf('id="expect"') < html.indexOf('id="p1"'), "What to expect comes before page one");
  const chips = html.slice(html.indexOf('aria-label="In this edition"'));
  assert.ok(chips.indexOf("What to expect") < chips.indexOf("Page one"), "its chip comes first");
  assert.ok(!html.includes('id="spotlight"'), "no spotlight beside a preview");
  const section = html.slice(html.indexOf('id="expect"'), html.indexOf("</section>", html.indexOf('id="expect"')));
  assert.equal((section.match(/target="_blank" rel="noopener noreferrer"/g) ?? []).length, part.articles.length, "every piece links out, safely");
  assert.match(section, /href="#ahead"/);
  assert.match(text(section), /not investment advice/);
  assert.match(text(html), /What to expect: Trade Setup for December 7/);
  // Without pieces there is no section and no chip.
  const none = render({ ...CLOSED, data: { ...rest, preview: { session: part.session, articles: [] } } }, "signed-out");
  assert.ok(!none.includes('id="expect"') && !none.includes(">What to expect<"));
});

test("the masthead's Today link: the open tab (the current page) on the latest edition, a plain tab back to /daily on older ones", () => {
  const meta = { editionDate: OPEN.editionDate, covers: OPEN.covers, marketDay: OPEN.marketDay, prev: "2026-12-06" };
  const todayLink = (html: string) => html.match(/<a[^>]*href="\/daily"[^>]*>Today<\/a>/)?.[0] ?? "";
  const latest = todayLink(renderToStaticMarkup(<Edition meta={meta} data={OPEN.data} personal="signed-out" latest />));
  assert.ok(latest, "Today links to /daily on the latest edition");
  assert.match(latest, /aria-current="page"/);
  // A text tab: the underline of the open tab comes with aria-current (globals.css, the tab utility).
  assert.match(latest, /class="tab"/);
  const older = todayLink(renderToStaticMarkup(<Edition meta={meta} data={OPEN.data} personal="signed-out" />));
  assert.ok(older, "Today links to /daily on an older edition");
  assert.doesNotMatch(older, /aria-current/);
  assert.match(older, /class="tab"/);
  // Order: the previous edition, then Today, then All editions.
  const html = renderToStaticMarkup(<Edition meta={meta} data={OPEN.data} personal="signed-out" />);
  const at = (s: string) => html.indexOf(s);
  assert.ok(at("Previous edition") < at(">Today<") && at(">Today<") < at(">All editions<"));
});

test("After the bell: one closed row per industry with its count and first companies; followed industries first, still closed", () => {
  const bell = (html: string) => html.slice(html.indexOf('<section id="bell"'), html.indexOf("</section>", html.indexOf('<section id="bell"')));
  const rows = OPEN.data.afterBell!;
  const industries = new Set(rows.map((f) => f.sectorSlug ?? "-"));
  const signedOut = bell(render(OPEN, "signed-out"));
  assert.equal((signedOut.match(/<details/g) ?? []).length, industries.size, "one row per industry");
  assert.doesNotMatch(signedOut, /<details[^>]*open/, "all closed");
  for (const f of rows) assert.ok(signedOut.includes(f.companyName.replace(/&/g, "&amp;")), `${f.companyName} is in the HTML while closed`);
  // A reader who follows the last row's industry sees it first, marked Following, still closed.
  const last = rows[rows.length - 1].sectorSlug!;
  const personal = { ...OPEN.personal, empty: false, industries: [{ slug: last, name: last }] } as unknown as PersonalProp;
  const mine = bell(render(OPEN, personal));
  const firstDetails = mine.slice(mine.indexOf("<details"), mine.indexOf("</summary>"));
  assert.doesNotMatch(firstDetails, /<details[^>]*open/);
  assert.match(firstDetails, /Following/);
  assert.ok(firstDetails.includes(rows[rows.length - 1].companyName.split(" ")[0]), "the followed industry's company is in the first row");
});

test("After the bell: late news links on one story fold into one link that names how many more outlets had it", () => {
  const story = (source: string, hhmm: string, headline: string) => ({
    headline, source, url: `https://x.test/${source}`, publishedAt: `2026-12-06T${hhmm}:00+05:30`, ticker: "SUNPHARMA",
    companyName: "Sun Pharmaceutical Industries", companySlug: null, sectorSlug: "pharma", score: 0,
  });
  const late = { filings: [], headlines: [
    story("Outlet A", "20:00", "Sun Pharma completes $11.75-bn Organon acquisition"),
    story("Outlet B", "21:00", "Sun Pharma completes Organon acquisition, joins global top 25"),
    story("Outlet C", "22:00", "Sun Pharma Completes $11.75 Billion Organon Acquisition"),
  ] };
  const html = render({ ...CLOSED, data: { ...CLOSED.data, late } }, "signed-out");
  assert.equal((html.match(/Organon/g) ?? []).length, 1, "one link, not three");
  assert.match(html, /Outlet A[^]*\+2 more sources/, "the first to report it is kept");
  assert.match(html, /1 news story in 1 industry/, "the late row says what it holds");
  const b = html.indexOf('<section id="bell"');
  assert.ok(html.indexOf("Filed late", b) > html.indexOf("<details", b), "the day's own filings come before the late row");
});

test("After the bell: late links stored before a news rule was added are left out (a wrestling card under Trent)", () => {
  const s = (headline: string, source: string, ticker: string, companyName: string, sectorSlug: string) => ({
    headline, source, url: `https://x.test/${source}`, publishedAt: "2026-12-06T20:00:00+05:30", ticker, companyName, companySlug: null, sectorSlug, score: 0,
  });
  const late = { filings: [], headlines: [
    s("ROH on HonorClub results (12/10): Mistico, Mascara Dorada, and The Rascalz vs. Jay Lethal, Rocky Romero, and Trent Beretta", "Pro Wrestling Dot Net", "TRENT", "Trent", "consumerbrands"),
    s("Trent shares rise 4% after Q2 results beat estimates", "Business Standard", "TRENT", "Trent", "consumerbrands"),
  ] };
  const html = render({ ...CLOSED, data: { ...CLOSED.data, late } }, "signed-out");
  assert.doesNotMatch(html, /HonorClub/);
  assert.match(html, /Trent shares rise/, "the real Trent story stays");
});

test("After the bell: a company's late links past its newest three fold under 'N more on <company>'; rows from another day name their weekday", () => {
  const topics = ["order win at Gujarat port", "Q2 profit doubles", "new plant opens in Pune", "rating upgrade by ICRA", "board meeting set for Friday", "fund raise of Rs 500 crore"];
  const late = { filings: [], headlines: topics.map((t, i) => ({
    headline: `AceVector ${t}`, source: `Outlet ${i}`, url: `https://x.test/${i}`, publishedAt: `2026-12-06T${String(14 + i)}:00:00+05:30`,
    ticker: "ACEVECTOR", companyName: "AceVector", companySlug: null, sectorSlug: "consumerinternet", score: 0,
  })).concat([{
    headline: "Swiggy Instamart adds 40 dark stores", source: "Outlet S", url: "https://x.test/s", publishedAt: "2026-12-07T00:30:00+05:30",
    ticker: "SWIGGY", companyName: "Swiggy", companySlug: null, sectorSlug: "consumerinternet", score: 0,
  }]) };
  const html = render({ ...CLOSED, data: { ...CLOSED.data, late } }, "signed-out");
  assert.match(html, /3 more on AceVector/);
  const fold = html.indexOf("3 more on AceVector");
  for (const t of ["fund raise", "board meeting", "rating upgrade"]) assert.ok(html.indexOf(`AceVector ${t}`) < fold, `${t}: newest three shown`);
  for (const t of ["new plant", "Q2 profit", "order win"]) assert.ok(html.indexOf(`AceVector ${t}`) > fold, `${t}: folded`);
  assert.match(html, /12:30 am<span class="block">Mon<\/span>/, "the after-midnight link says it is Monday's");
  assert.doesNotMatch(html, /7:00 pm<span class="block">/, "the late day's own rows carry no weekday");
});

test("After the bell: rows group by today's home industries, so a home fixed after publishing regroups the edition", () => {
  const s = (headline: string, ticker: string, companyName: string, stored: string, i: number) => ({
    headline, source: `Outlet ${i}`, url: `https://x.test/h${i}`, publishedAt: `2026-12-06T2${i}:00:00+05:30`, ticker, companyName, companySlug: null, sectorSlug: stored, score: 0,
  });
  const late = { filings: [], headlines: [
    s("JSW Infrastructure Q2 profit rises 12% on higher cargo volumes", "JSWINFRA", "JSW Infrastructure", "chemicals", 1), // stored under Chemicals
    s("V-Guard Industries Q2 profit rises 18% on strong summer demand", "VGUARD", "V-Guard Industries", "realestate", 2), // stored under Real Estate
  ] };
  const html = render({ ...CLOSED, data: { ...CLOSED.data, late } }, "signed-out");
  const group = (name: string) => html.slice(html.indexOf(`>${name}<`), html.indexOf("</details>", html.indexOf(`>${name}<`)));
  assert.match(group("Other covered companies"), /JSW Infrastructure Q2/, "a company covered only in passing is not filed under Chemicals");
  assert.match(group("Retail &amp; Consumer Brands"), /V-Guard Industries Q2/, "V-Guard under its hand-set home");
  assert.doesNotMatch(html, />Real Estate</);
  assert.doesNotMatch(html, />Chemicals &amp; Agrochem</);
});

test("global strip: an edition re-read after publishing says when, and which US close it shows", () => {
  const before = text(render(OPEN, null));
  assert.match(before, /as read at the night\S+ build/, "an edition the hourly job has not touched keeps the build's note");
  assert.match(before, /checked again every hour/, "the footer says the strip is re-read");
  // 3:20 am IST on Tuesday 8 Dec: Monday's US session has closed and is now on the strip.
  const global = OPEN.data.global!.map((r) => (r.key === "sp500" || r.key === "nasdaq" || r.key === "us10y" ? { ...r, day: "2026-12-07" } : { ...r, day: r.day ? "2026-12-08" : null }));
  const reread = { ...OPEN, data: { ...OPEN.data, global, globalAt: "2026-12-07T21:50:00.000Z" } };
  const after = text(render(reread, null, true));
  assert.match(after, /Checked every hour: figures last changed at 3:20 am IST, Tue 8 Dec\. US markets show Mon\S+ close\./);
  assert.doesNotMatch(after, /as read at the night/);
  assert.doesNotMatch(after, /session on the covered day is still open/);
  assert.doesNotMatch(after, /%, (Mon|Tue)|bp, (Mon|Tue)/, "rows read together carry no day of their own");
  // Once a newer edition is out this one is no longer re-read, and says so.
  const archived = text(render(reread, null));
  assert.match(archived, /Figures as last read at 3:20 am IST, Tue 8 Dec\. US markets show Mon\S+ close\./);
  assert.doesNotMatch(archived, /Checked every hour/);
});

test("global strip: a row kept from an earlier reading says which day it is from", () => {
  // The FTSE did not answer (or London was shut) on Tuesday: its Monday figure stays, and is marked.
  const global = OPEN.data.global!.map((r) => (r.key === "sp500" || r.key === "nasdaq" || r.key === "us10y" || r.key === "ftse" ? { ...r, day: "2026-12-07" } : { ...r, day: r.day ? "2026-12-08" : null }));
  const html = text(render({ ...OPEN, data: { ...OPEN.data, global, globalAt: "2026-12-07T21:50:00.000Z" } }, null, true));
  assert.equal((html.match(/, Mon/g) ?? []).length, 1, "only the FTSE row is marked: the US rows share Monday's session");
});

test("global strip: an edition without one does not speak of it in the footer", () => {
  const data = { ...OPEN.data };
  delete data.global;
  assert.doesNotMatch(text(render({ ...OPEN, data }, null)), /checked again every hour/);
});
