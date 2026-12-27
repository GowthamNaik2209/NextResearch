import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyTone } from "@/lib/news-tone";
import { LEAD_LABEL, PRICE_MOVE_TAGS, RESULTS_TAGS, WATCH_MAX, filingBehind, listNews, pickLead, tagNews, watchTickers } from "./news-rules";
import { parseHideMoves, parseWatch, updatesHref } from "./controls";

const HOUR = 3_600_000;
const T0 = Date.UTC(2026, 11, 24, 6);
const item = (headline: string, hoursAgo: number, ticker = "X") => ({ headline, ticker, ts: T0 - hoursAgo * HOUR });

// The rules read the tags the headline classifier gives. These headlines pin the tags they depend on: if
// the classifier renames one, this fails here rather than the toggle or the lead quietly doing nothing.
test("the classifier still gives the tags the rules read", () => {
  const moves = ["Waaree Energies Slips 2.39%", "Tata Power Rallies 3.04%", "HCL Technologies shares fall 3% in early trade", "Titan hits 52-week high", "Stock locked in upper circuit"];
  for (const h of moves) assert.ok(PRICE_MOVE_TAGS.has(classifyTone(h).reason), `${h}: got "${classifyTone(h).reason}"`);
  assert.equal(classifyTone("Olectra Greentech bags Rs 800 crore order for 700 electric buses").reason, "Order win");
  const results = ["Bharat Electronics Q2 Results: Net Profit Jumps 139% to Rs 4,720 Crore, Revenue Rises 26%", "Q2 net profit falls 12% on weak demand"];
  for (const h of results) assert.ok(RESULTS_TAGS.has(classifyTone(h).reason), `${h}: got "${classifyTone(h).reason}"`);
});

test("a price-move story is one whose only news is the share price", () => {
  const [move, order, fall] = tagNews([
    item("Tata Power Rallies 3.04%", 1),
    item("BEL falls despite Rs 770 crore order win from the Navy", 2),
    item("Maruti shares fall 1% after fire at a supplier's plant", 3),
  ]);
  assert.equal(move.priceMove, true);
  // An event in the headline outranks the move, so the story stays when price moves are hidden.
  assert.equal(order.tag, "Order win");
  assert.equal(order.priceMove, false);
  assert.equal(fall.priceMove, false);
});

const filing = (ticker: string, type: "orders" | "results" | "management", hoursAgo: number, id: string) => ({ ticker, type, ts: T0 - hoursAgo * HOUR, id });

test("the lead is the newest order win or reported result that has its exchange filing", () => {
  const news = tagNews([
    item("Tata Power Rallies 3.04%", 1, "TATAPOWER"),
    item("Company secretary to step down from 26 Dec", 2, "ADANIGREEN"),
    item("Q2 net profit falls 12% on weak demand", 3, "NOFILING"),
    item("Olectra Greentech bags Rs 800 crore order for 700 electric buses", 5, "OLECTRA"),
  ]);
  const filings = [filing("OLECTRA", "management", 4, "mgmt"), filing("BEL", "orders", 6, "other-company"), filing("OLECTRA", "orders", 20, "order"), filing("OLECTRA", "orders", 5 * 24, "old-order")];
  const lead = pickLead(news, filings);
  // The results headline is newer, but its company filed no results: the order win with its filing leads.
  assert.equal(lead?.item.ticker, "OLECTRA");
  assert.equal(lead?.kind, "orders");
  assert.equal(lead?.filing?.id, "order");
  assert.equal(LEAD_LABEL.orders, "Latest order win");
});

test("a results-sounding headline does not lead as results without a results filing", () => {
  const news = tagNews([item("Cyberattacks surge: Can Wipro, HCLTech turn rising cyber threats into revenue growth? Experts decode opportunity", 1, "WIPRO")]);
  const lead = pickLead(news, [filing("WIPRO", "management", 2, "mgmt")]);
  assert.equal(lead?.kind, "latest");
  assert.equal(lead?.filing, null);
});

test("a court or tribunal order is neither an order win nor a price move", () => {
  const news = tagNews([item("Tata Steel receives NCLT order copy approving Neelachal Ispat merger", 1, "TATASTEEL"), item("Company receives NCLT order copy in the matter of its subsidiary", 2, "TATASTEEL")]);
  assert.deepEqual(news.map((n) => n.tag), ["Merger approved", "Legal order"]);
  // Both are neutral, so they count under Neutral in the tone filter and stay when price moves are hidden.
  assert.deepEqual(news.map((n) => [n.tone, n.priceMove]), [["neu", false], ["neu", false]]);
  assert.equal(pickLead(news, [filing("TATASTEEL", "orders", 1, "an-order")])?.kind, "latest");
});

test("with no filed order win or result, the lead is the newest headline that is more than a price move", () => {
  const news = tagNews([item("Tata Power Rallies 3.04%", 1), item("Company secretary to step down from 26 Dec", 2)]);
  const lead = pickLead(news, []);
  assert.equal(lead?.item.headline, "Company secretary to step down from 26 Dec");
  assert.equal(lead?.kind, "latest");
  // Only price moves: the newest one. Nothing at all: no lead.
  assert.equal(pickLead(news.slice(0, 1), [])?.item.headline, "Tata Power Rallies 3.04%");
  assert.equal(pickLead([], []), null);
});

test("the filing behind a headline is the same company's, of its kind, within three days", () => {
  const head = { ticker: "OLECTRA", ts: T0 };
  const filings = [filing("OLECTRA", "management", 1, "mgmt"), filing("BEL", "orders", 2, "other-company"), filing("OLECTRA", "orders", 20, "order"), filing("OLECTRA", "orders", 5 * 24, "old-order")];
  assert.equal(filingBehind(head, "orders", filings)?.id, "order");
  assert.equal(filingBehind(head, "results", filings), null);
  assert.equal(filingBehind(head, "orders", filings.slice(3)), null);
});

test("the price-move choice lives in the address, on the news view only", () => {
  assert.equal(updatesHref({ view: "news" }), "/updates");
  assert.equal(updatesHref({ view: "news", hideMoves: true }), "/updates?moves=hide");
  assert.equal(updatesHref({ view: "news", sector: "defence", tone: "pos", hideMoves: true }), "/updates?sector=defence&tone=pos&moves=hide");
  assert.equal(updatesHref({ view: "filings", hideMoves: true, type: "orders" }), "/updates?view=filings&type=orders");
  assert.equal(updatesHref({ view: "flows", period: "3M", hideMoves: true }), "/updates?view=flows&period=3M");
  assert.equal(parseHideMoves("hide"), true);
  assert.equal(parseHideMoves("show"), false);
  assert.equal(parseHideMoves(undefined), false);
});

// ---------------------------------------------------------------- the watchlist option

test("?watch=1 is read strictly and kept in the links of the News view only", () => {
  assert.equal(parseWatch("1"), true);
  for (const v of [undefined, "", "0", "true", "yes"]) assert.equal(parseWatch(v), false);
  assert.equal(updatesHref({ view: "news", watch: true }), "/updates?watch=1");
  assert.equal(updatesHref({ view: "news", watch: false }), "/updates");
  // With the other filters, and an industry picked at the top (it stays in the link: the lead story follows it).
  assert.equal(updatesHref({ sector: "defence", view: "news", tone: "pos", hideMoves: true, watch: true }), "/updates?sector=defence&tone=pos&moves=hide&watch=1");
  // The other views have no such option.
  assert.equal(updatesHref({ view: "filings", watch: true }), "/updates?view=filings");
  assert.equal(updatesHref({ view: "flows", watch: true }), "/updates?view=flows");
  // What the link says is what the page reads back.
  const q = new URL(updatesHref({ view: "news", watch: true, hideMoves: true }), "https://x.test").searchParams;
  assert.equal(parseWatch(q.get("watch") ?? undefined), true);
  assert.equal(parseHideMoves(q.get("moves") ?? undefined), true);
});

test("the list, the tone counts and the price-move count come from the same set of headlines", () => {
  const all = tagNews([
    item("Tata Power Rallies 3.04%", 1, "TATAPOWER"),
    item("Olectra Greentech bags Rs 800 crore order for 700 electric buses", 2, "OLECTRA"),
    item("Q2 net profit falls 12% on weak demand", 3, "ABC"),
    item("Board to meet on Friday", 4, "ABC"),
    item("Titan hits 52-week high", 5, "TITAN"),
  ]);
  const tones = (xs: typeof all) => ({ pos: xs.filter((n) => n.tone === "pos").length, neg: xs.filter((n) => n.tone === "neg").length, neu: xs.filter((n) => n.tone === "neu").length });

  const open = listNews(all, { hideMoves: false });
  assert.equal(open.items.length, 5);
  assert.deepEqual(open.counts, tones(all));
  assert.equal(open.moves, 2);

  // Hiding price moves: they leave the list and the tone counts; the count of what is hidden stays.
  const hidden = listNews(all, { hideMoves: true });
  assert.deepEqual(hidden.items.map((n) => n.ticker), ["OLECTRA", "ABC", "ABC"]);
  assert.deepEqual(hidden.counts, tones(all.filter((n) => !n.priceMove)));
  assert.equal(hidden.moves, 2);

  // A tone with it: the list narrows, the counts do not (they are what each tab would show).
  const neg = listNews(all, { hideMoves: true, tone: "neg" });
  assert.ok(neg.items.length > 0 && neg.items.every((n) => n.tone === "neg" && !n.priceMove));
  assert.deepEqual(neg.counts, hidden.counts);

  // The pick's list leaves out its lead, shown above; a watchlist list has no lead to leave out.
  const noLead = listNews(all, { hideMoves: false, skip: all[0] });
  assert.equal(noLead.items.length, 4);
  assert.equal(noLead.moves, 1);
  assert.equal(noLead.counts.pos + noLead.counts.neg + noLead.counts.neu, 4);

  // Nothing saved has news: every count is zero.
  assert.deepEqual(listNews([] as typeof all, { hideMoves: true, tone: "pos" }), { items: [], counts: { pos: 0, neg: 0, neu: 0 }, moves: 0 });
});

test("a long watchlist has its headlines read for the newest saved companies only", () => {
  assert.deepEqual(watchTickers(["A", "B", "A", "C"]), ["A", "B", "C"]);
  const many = Array.from({ length: WATCH_MAX + 15 }, (_, i) => `T${i}`);
  assert.deepEqual(watchTickers(many), many.slice(0, WATCH_MAX));
  assert.deepEqual(watchTickers([]), []);
});
