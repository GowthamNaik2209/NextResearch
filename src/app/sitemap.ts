import type { MetadataRoute } from "next";
import { listSectors } from "@/lib/sector-content";
import { listCompanyPages } from "@/lib/sector-content/companies";
import { buildDeck } from "@/lib/sector-content/reports";
import { SITE_URL } from "@/lib/site";
import { POLICY_UPDATED } from "@/components/PolicyPage";
import { ensureFinancials } from "@/lib/financials/load";
import { asOfDate } from "@/lib/financials/rows";
import { dataAsOf } from "@/lib/sector-content/insights";
import { ideaCatalog } from "@/lib/baskets/ideas";
import { listEditions } from "@/lib/daily/read";
import { publishAtFor } from "@/lib/daily/dates";
import { dailyEnabled } from "@/lib/daily/enabled";
import { listPosts } from "@/lib/blog/posts";

/** Published Daily editions, newest first; none when the editions cannot be read (the rest of the map still serves). */
async function dailyEditions(): Promise<{ editionDate: string }[]> {
  try {
    return await listEditions(new Date());
  } catch (e) {
    console.error("[sitemap] Daily editions could not be read", e);
    return [];
  }
}

// Figures come from the database; re-render on the same clock as the cached table (load.ts).
export const revalidate = 900;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await ensureFinancials();
  // Every page here shows company figures, so a page last changed when its figures did: the table's
  // snapshot date, or a company's own when the refresh could not read it. (Stamping every URL with
  // the request time taught crawlers to ignore the dates.)
  const updated = asOfDate(dataAsOf()) ?? new Date();
  const sectors = listSectors().filter((s) => !s.muted);
  // DAILY_ENABLED=0 takes the Daily off the site: no /daily entries, and its editions are not read.
  const daily = dailyEnabled();
  const editions = daily ? await dailyEditions() : [];
  // An edition never changes once published, so its date is its last change; /daily changes with each new one.
  const latestEdition = editions[0] ? publishAtFor(editions[0].editionDate) : updated;
  const posts = listPosts();
  return [
    { url: SITE_URL, lastModified: updated, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/companies`, lastModified: updated, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: updated, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/pricing`, lastModified: new Date(POLICY_UPDATED.iso), changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, lastModified: new Date(POLICY_UPDATED.iso), changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/terms`, lastModified: new Date(POLICY_UPDATED.iso), changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/docs`, lastModified: updated, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/ipos`, lastModified: updated, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/baskets`, lastModified: updated, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/baskets/projections`, lastModified: updated, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/baskets/signals`, lastModified: updated, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/signals/indicators`, lastModified: updated, changeFrequency: "monthly", priority: 0.4 },
    ...ideaCatalog().map((i) => ({ url: `${SITE_URL}/baskets/ideas/${i.id}`, lastModified: updated, changeFrequency: "daily" as const, priority: 0.6 })),
    ...sectors.map((s) => ({ url: `${SITE_URL}/baskets/industry/${s.slug}`, lastModified: updated, changeFrequency: "weekly" as const, priority: 0.6 })),
    { url: `${SITE_URL}/industry-pools`, lastModified: updated, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/pro-tables`, lastModified: updated, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/connections`, lastModified: updated, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/updates`, lastModified: updated, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/updates?view=filings`, lastModified: updated, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/updates?view=flows`, lastModified: updated, changeFrequency: "daily", priority: 0.6 },
    ...(daily
      ? [
          { url: `${SITE_URL}/daily`, lastModified: latestEdition, changeFrequency: "daily" as const, priority: 0.7 },
          { url: `${SITE_URL}/daily/editions`, lastModified: latestEdition, changeFrequency: "daily" as const, priority: 0.4 },
        ]
      : []),
    ...editions.map((e) => ({ url: `${SITE_URL}/daily/${e.editionDate}`, lastModified: publishAtFor(e.editionDate), changeFrequency: "never" as const, priority: 0.5 })),
    // A post's last change is its date; /blog changes when a new post comes out.
    { url: `${SITE_URL}/blog`, lastModified: posts[0] ? new Date(posts[0].date) : updated, changeFrequency: "weekly", priority: 0.6 },
    ...posts.map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: new Date(p.date), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...sectors.map((s) => ({ url: `${SITE_URL}/sector/${s.slug}`, lastModified: updated, changeFrequency: "weekly" as const, priority: 0.9 })),
    ...sectors
      .filter((s) => buildDeck(s.slug))
      .map((s) => ({ url: `${SITE_URL}/docs/${s.slug}`, lastModified: updated, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...listCompanyPages().map((c) => ({
      url: `${SITE_URL}/company/${c.slug}`,
      lastModified: asOfDate(c.supplier.f?.asOf) ?? updated,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}

