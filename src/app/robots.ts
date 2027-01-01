import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Account and API surfaces: nothing worth indexing, and the stock API proxies third-party data.
const PRIVATE = ["/api/", "/auth/", "/watchlist", "/login", "/signup"];

// A page's filters live in its URL, so its links lead a crawler through thousands of copies of one
// page, each built on the server. Every copy names the unfiltered view as its canonical one, and those
// (/updates, ?view=filings, ?view=flows, /baskets/signals) stay open. `_rsc` marks Next's own
// in-app fetches of a page.
const filtered = (page: string, params: string[]) => params.flatMap((p) => [`${page}${p}=`, `${page}*&${p}=`]);
const FILTERED = [
  ...filtered("/updates?", ["sector", "tone", "moves", "watch", "type", "period", "stock", "_rsc"]),
  ...filtered("/baskets/signals?", ["t", "_rsc"]),
];

// The bots that draw the card under a shared link read one page each time: a filtered view can be shared.
const LINK_PREVIEWS = ["Twitterbot", "facebookexternalhit", "LinkedInBot", "WhatsApp", "Slackbot", "TelegramBot", "Discordbot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: [...PRIVATE, ...FILTERED] },
      { userAgent: LINK_PREVIEWS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
