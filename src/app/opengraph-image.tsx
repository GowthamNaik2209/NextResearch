import { getPlatformStats } from "@/lib/sector-content/stats";
import { OG_CONTENT_TYPE, OG_SIZE, renderOgCard } from "@/lib/og";
import { SITE_HEADLINE, SITE_NAME } from "@/lib/site";
import { ensureFinancials } from "@/lib/financials/load";
import { listCompanyPages } from "@/lib/sector-content/companies";

// Figures come from the database; re-render on the same clock as the cached table (load.ts).
export const revalidate = 900;

export const alt = `${SITE_NAME}: ${SITE_HEADLINE}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image() {
  await ensureFinancials();
  const s = getPlatformStats();
  return renderOgCard({
    kicker: "India · Thematic research",
    // Breaks where the landing headline does: "Who gets paid / when India builds?"
    title: SITE_HEADLINE.replace("when India builds", "when\u00a0India\u00a0builds"),
    stats: [
      { label: "industries and policies", value: String(s.sectors) },
      // The same count as the About page and /companies: the companies with a page (built once, then held in memory).
      { label: "listed companies", value: String(listCompanyPages().length) },
    ],
  });
}
