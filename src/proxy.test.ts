import { test } from "node:test";
import assert from "node:assert/strict";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config, needsLogin } from "./proxy";

const runs = (url: string) => unstable_doesMiddlewareMatch({ config, url });

test("the session check skips the public cached pages and public APIs", () => {
  for (const url of ["/company/bel", "/sector/defence", "/sector/defence/explore", "/companies", "/connections", "/industry-pools", "/pro-tables", "/pro-tables/compare?mix=watchlist", "/api/picks/covered?for=pro", "/docs/methodology", "/baskets/industry/defence", "/signals/indicators", "/api/stock/BEL.NS/projection", "/api/episodes?sector=nifty50&w=a", "/robots.txt", "/sitemap.xml", "/llms.txt", "/icon.svg", "/_next/static/x.js"]) {
    assert.equal(runs(url), false, url);
  }
});

test("the session check still runs where the server reads the user", () => {
  for (const url of ["/", "/watchlist", "/signals", "/signals/unsubscribe", "/baskets", "/baskets/new", "/baskets/abc123", "/login", "/auth/callback", "/api/watchlist", "/api/baskets", "/api/signals", "/api/picks/mine", "/api/pro-tables/mix?mix=watchlist", "/updates", "/docs", "/companies-extra", "/connectionsx"]) {
    assert.equal(runs(url), true, url);
  }
});

test("signed-out visitors are sent to log in only from the watchlist and a strategy tester link that carries a stock, basket or rules", () => {
  const asks = (path: string) => needsLogin(new URL(path, "https://x.test"));
  for (const path of ["/watchlist", "/watchlist/alerts", "/signals?t=BEL", "/signals?b=industry%3Apower", "/signals?b=mix%3Aindustry%3Apower%2Cstock%3ABEL", "/signals?s=abc", "/signals?from=%2Fbaskets"]) assert.equal(asks(path), true, path);
  for (const path of ["/", "/account", "/signals", "/signals?utm_source=x", "/signals?t=", "/signals/indicators", "/signals/unsubscribe", "/baskets", "/login"]) assert.equal(asks(path), false, path);
});
