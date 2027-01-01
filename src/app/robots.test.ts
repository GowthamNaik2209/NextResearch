// robots.txt as a crawler reads it: the rule with the longest matching path wins, allow on a tie (RFC 9309).
import { test } from "node:test";
import assert from "node:assert/strict";
import robots from "./robots";

const list = (x: string | string[] | undefined) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const matches = (rule: string, path: string) =>
  new RegExp("^" + rule.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")).test(path);
function allowed(path: string, agent = "AnyBot"): boolean {
  const rules = [robots().rules].flat();
  const own = rules.filter((r) => list(r.userAgent).some((a) => a.toLowerCase() === agent.toLowerCase()));
  const group = own.length ? own : rules.filter((r) => list(r.userAgent).includes("*"));
  const longest = (ps: string[]) => Math.max(-1, ...ps.filter((p) => matches(p, path)).map((p) => p.length));
  return longest(group.flatMap((r) => list(r.allow))) >= longest(group.flatMap((r) => list(r.disallow)));
}

test("the pages and the views in the sitemap stay open", () => {
  for (const p of ["/", "/updates", "/updates?view=filings", "/updates?view=flows", "/updates?utm_source=x", "/baskets/signals", "/baskets", "/company/bel", "/sector/defence", "/daily"]) assert.equal(allowed(p), true, p);
});

test("filtered copies of /updates and one stock's view of the signals page are closed", () => {
  for (const p of ["/updates?sector=defence", "/updates?view=filings&type=orders", "/updates?view=flows&period=1Y", "/updates?tone=pos", "/updates?moves=hide&stock=BEL&tone=neg&_rsc=abc", "/updates?watch=1", "/updates?_rsc=abc", "/baskets/signals?t=BEL", "/baskets/signals?x=1&t=BEL"]) assert.equal(allowed(p), false, p);
});

test("a shared link's preview card still loads for a filtered view", () => {
  for (const bot of ["Twitterbot", "facebookexternalhit", "LinkedInBot", "WhatsApp"]) {
    assert.equal(allowed("/updates?sector=defence", bot), true, bot);
    assert.equal(allowed("/api/watchlist", bot), false, bot);
  }
});
