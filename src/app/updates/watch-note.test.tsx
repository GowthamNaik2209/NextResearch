// The Watchlist option of the News view, for each kind of reader: the line under the filter row says what
// the list is and gives the way back to the pick at the top; the toggle and that link keep the other filters.
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { WatchNote, WatchToggle, type WatchState } from "./WatchNote";

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;|&rsquo;/g, "'").replace(/&amp;/g, "&");
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const note = (state: WatchState, selection = "all industries", sector?: string) => renderToStaticMarkup(<WatchNote state={state} selection={selection} sector={sector} tone="pos" hideMoves period="1M" />);

test("the toggle is a link that turns the option on or off and keeps the other filters", () => {
  const off = renderToStaticMarkup(<WatchToggle on={false} sector="defence" tone="neg" hideMoves period="1M" />);
  assert.deepEqual(hrefs(off), ["/updates?sector=defence&tone=neg&moves=hide&watch=1"]);
  assert.ok(!off.includes("aria-current"));
  const on = renderToStaticMarkup(<WatchToggle on sector="defence" tone="neg" hideMoves period="1M" />);
  assert.deepEqual(hrefs(on), ["/updates?sector=defence&tone=neg&moves=hide"]);
  assert.ok(on.includes('aria-current="true"'));
  assert.equal(text(on), "Watchlist");
});

test("signed in with saved companies: says how many and that the pick at the top is not the filter", () => {
  const html = note({ kind: "on", saved: 12, read: 12 }, "Defence", "defence");
  assert.match(text(html), /Showing your watchlist: 12 companies\. The industry picked at the top does not filter this list\./);
  assert.match(text(html), /Show Defence instead/);
  assert.deepEqual(hrefs(html), ["/updates?sector=defence&tone=pos&moves=hide"]);
  assert.match(text(note({ kind: "on", saved: 1, read: 1 })), /1 company\./);
  // More saved than are read at once: the line says which ones the news is for.
  assert.match(text(note({ kind: "on", saved: 55, read: 40 })), /55 companies, news for the 40 saved most recently\./);
});

test("signed out: one line and a sign-in link that comes back to the same view", () => {
  const html = note({ kind: "signedOut" });
  assert.match(text(html), /Sign in to see news on the companies you have saved\./);
  assert.ok(hrefs(html).includes(`/login?next=${encodeURIComponent("/updates?tone=pos&moves=hide&watch=1")}`));
  assert.ok(hrefs(html).includes("/updates?tone=pos&moves=hide"));
  assert.match(text(html), /Show all industries instead/);
});

test("an empty watchlist says how to save a company; a failed read says so", () => {
  const empty = note({ kind: "empty" });
  assert.match(text(empty), /Your watchlist is empty\..*tap the heart beside a covered company/);
  assert.ok(hrefs(empty).includes("/#themes"));
  assert.match(text(note({ kind: "failed" })), /could not be loaded just now/);
});

test("no state uses a long dash", () => {
  const states: WatchState[] = [{ kind: "signedOut" }, { kind: "failed" }, { kind: "empty" }, { kind: "on", saved: 3, read: 3 }];
  for (const s of states) assert.ok(!/[\u2013\u2014]/.test(note(s)));
});
