// The landing page's Daily block: the latest edition's lead headline and where it comes from, read off
// the edition as stored. Pure (tested in daily-lead.test.ts); DailyCard.tsx reads the edition.
import { fmtDay } from "@/lib/format";
import { istIsoDate } from "@/lib/ist";
import type { EditionData } from "@/lib/daily/types";
import { displayLine } from "@/lib/daily/display";

export type DailyLead = { headline: string; source: string | null };

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Sunday 27 December 2026" for an edition date ("YYYY-MM-DD"). */
export function editionDay(editionDate: string): string {
  const d = new Date(`${editionDate}T00:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/**
 * The lead and its source line. A lead that is a top story names that story's publisher and day
 * ("NSE filing, 26 Dec 2026"); a market lead keeps the edition's own line under its headline. The headline
 * reads as the Daily's front page shows it (display.ts), not as it is stored.
 */
export function dailyLead(data: EditionData): DailyLead | null {
  const lead = data.lead;
  if (!lead?.headline) return null;
  const story = lead.storyUrl ? data.stories?.find((s) => s.url === lead.storyUrl) : undefined;
  if (story?.source) {
    const ts = Date.parse(story.publishedAt);
    return { headline: displayLine(lead.headline), source: Number.isFinite(ts) ? `${story.source}, ${fmtDay(istIsoDate(ts))}` : story.source };
  }
  return { headline: displayLine(lead.headline), source: lead.dek ? displayLine(lead.dek) : null };
}
