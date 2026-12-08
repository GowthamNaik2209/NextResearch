import { test } from "node:test";
import assert from "node:assert/strict";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config, isProtectedPath } from "./proxy";

const runs = (url: string) => unstable_doesMiddlewareMatch({ config, url });

test("the session check skips the public cached pages and public APIs", () => {
  for (const url of ["/company/bel", "/sector/defence", "/sector/defence/explore", "/companies", "/connections", "/docs/methodology", "/baskets/industry/defence", "/signals/indicators", "/api/stock/BEL.NS/projection", "/api/episodes?sector=nifty50&w=a", "/robots.txt", "/sitemap.xml", "/llms.txt", "/icon.svg", "/_next/static/x.js"]) {
    assert.equal(runs(url), false, url);
  }
});

test("the session check still runs where the server reads the user", () => {
  for (const url of ["/", "/watchlist", "/signals", "/signals/unsubscribe", "/baskets", "/baskets/new", "/baskets/abc123", "/login", "/auth/callback", "/api/watchlist", "/api/baskets", "/api/signals", "/updates", "/docs", "/companies-extra", "/connectionsx"]) {
    assert.equal(runs(url), true, url);
  }
});

test("signed-out visitors are sent to log in only from the watchlist and the Signals lab", () => {
  for (const path of ["/watchlist", "/watchlist/alerts", "/signals"]) assert.equal(isProtectedPath(path), true, path);
  for (const path of ["/", "/account", "/signals/indicators", "/signals/unsubscribe", "/baskets", "/login"]) assert.equal(isProtectedPath(path), false, path);
});
