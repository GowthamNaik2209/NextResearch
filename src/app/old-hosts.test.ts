// The project's own vercel.app addresses serve the same site as nextresearchapp.in: visitors and
// crawlers on them are sent to the real one (next.config.ts), and nothing else is.
import { test } from "node:test";
import assert from "node:assert/strict";
import { getRedirectUrl, unstable_getResponseFromNextConfig } from "next/experimental/testing/server";
import nextConfig from "../../next.config";

const OLD = ["next-research-blue.vercel.app", "next-research-next-research.vercel.app"];
const sentTo = async (url: string) => {
  const res = await unstable_getResponseFromNextConfig({ url, nextConfig, headers: { host: new URL(url).host } });
  return { to: getRedirectUrl(res), status: res.status };
};

test("the old addresses send every page to the same page on nextresearchapp.in, for good", async () => {
  for (const host of OLD)
    for (const path of ["/", "/about", "/company/bel", "/updates?view=flows&period=1Y", "/robots.txt", "/sitemap.xml"]) {
      const r = await sentTo(`https://${host}${path}`);
      assert.equal(r.to, `https://nextresearchapp.in${path}`, `${host}${path}`);
      assert.equal(r.status, 308, `${host}${path}`);
    }
});

test("their API and the files of a page already open there are left alone", async () => {
  for (const host of OLD)
    for (const path of ["/api/financials/refresh", "/api/stock/BEL.NS/projection", "/_next/static/x.js"]) assert.equal((await sentTo(`https://${host}${path}`)).to, null, `${host}${path}`);
});

test("the live site, staging, previews and local dev are never redirected", async () => {
  for (const host of ["nextresearchapp.in", "staging-nextresearch.vercel.app", "next-research-git-staging-next-research.vercel.app", "next-research-git-main-next-research.vercel.app", "next-research-1v6e3cgza-next-research.vercel.app", "localhost:3000"])
    for (const path of ["/", "/about"]) assert.equal((await sentTo(`https://${host}${path}`)).to, null, `${host}${path}`);
});
