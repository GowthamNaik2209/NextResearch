// Search and link-preview text shared by the /daily pages, and an edition's structured-data node.
import { webPageLd } from "@/components/JsonLd";
import { dayDate } from "@/components/daily/ui";
import { publishAtFor } from "@/lib/daily/dates";
import { displayLine } from "@/lib/daily/display";
import type { EditionView } from "@/lib/daily/page-data";

export const DAILY_TITLE = "NextResearch Daily: the Indian stock market day, out at midnight";
export const DAILY_DESCRIPTION =
  "A daily edition on the previous day in Indian markets, out at midnight IST: the Nifty and Sensex close, NSE filings from covered companies sized against their own revenue and profit, results, 52-week highs and volume spikes, every industry's move, FII and DII flows and the week ahead.";

/** "Nifty 25,921 ..." the edition's lead headline, or a dated fallback. */
export const editionHeadline = (v: EditionView) => (v.data.lead?.headline ? displayLine(v.data.lead.headline) : `NextResearch Daily for ${dayDate(v.covers)}`);

export const editionDescription = (v: EditionView) =>
  [`The NextResearch Daily edition covering ${dayDate(v.covers)} in Indian markets.`, v.data.lead?.headline, v.data.lead?.dek]
    .filter((x): x is string => !!x)
    .map(displayLine)
    .join(" ");

/** One edition as a NewsArticle, published at midnight IST on its date and never changed after. */
export function editionLd(v: EditionView) {
  const at = publishAtFor(v.editionDate).toISOString();
  return {
    ...webPageLd({ type: "NewsArticle", path: `/daily/${v.editionDate}`, name: editionHeadline(v), description: editionDescription(v), dateModified: at }),
    datePublished: at,
    isAccessibleForFree: true,
  };
}
