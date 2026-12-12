// Small display formats for the blog, shared by the server pages and the client pieces.
import { fmtDay } from "@/lib/format";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
// fmtDay reads the UTC calendar day; shifted to IST so a comment posted after midnight in India
// shows India's date.
const IST = 330 * MIN;

/** "just now", "5m ago", "3h ago", "2d ago"; a week or older, the date ("5 Dec 2026"). */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const ms = now.getTime() - t;
  if (ms < MIN) return "just now";
  if (ms < HOUR) return `${Math.floor(ms / MIN)}m ago`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}h ago`;
  if (ms < 7 * DAY) return `${Math.floor(ms / DAY)}d ago`;
  return fmtDay(t + IST);
}

/** "5.5 MB" from a byte count (decimal megabytes, one place). */
export const pdfSize = (bytes: number) => `${(bytes / 1_000_000).toFixed(1)} MB`;
