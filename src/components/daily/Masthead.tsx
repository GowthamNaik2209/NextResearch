import Link from "next/link";
import { InfoTip } from "@/components/InfoTip";
import { dayLong, dayMid, dayShort } from "./ui";

const btn = "tap-y inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-accent px-3.5 text-label font-medium text-ink hover:bg-panel-2";
// Today on the latest edition: filled in the accent (yellow in dark, green in light), marked as the current page.
const btnOn = "tap-y inline-flex min-h-10 items-center whitespace-nowrap rounded-full border border-accent bg-accent px-3.5 text-label font-semibold text-bg hover:opacity-90";

/**
 * The nameplate: the one <h1>, the edition's date line, the previous edition, Today (back to the latest
 * edition at /daily; filled when this is the latest), the archive and the one i button.
 */
export function Masthead({ editionDate, covers, prev, latest = false }: { editionDate: string; covers: string; prev: string | null; latest?: boolean }) {
  return (
    <div className="pt-6 text-center">
      <h1 className="font-display text-mast font-bold tracking-tight text-balance">NextResearch Daily</h1>
      <hr className="mt-3.5 border-0 border-t-[3px] border-double border-ink" />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink py-2 text-left text-label">
        <span>
          <b>{dayLong(editionDate)}</b>{" "}
          <span className="text-ink-soft">
            · Covers {dayMid(covers)} · Out at midnight IST
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          {prev && (
            <Link href={`/daily/${prev}`} className={btn} aria-label={`Previous edition, ${dayShort(prev)}`}>
              ‹ {dayShort(prev)}
            </Link>
          )}
          <Link href="/daily" className={latest ? btnOn : btn} aria-current={latest ? "page" : undefined}>
            Today
          </Link>
          <Link href="/daily/editions" className={btn}>
            All editions
          </Link>
          <span className="inline-flex h-10 w-10 items-center justify-center">
            <InfoTip label="About this edition">
              Each edition covers one day in India (IST), from midnight to midnight, and goes live at midnight IST that night.
              It is built from the NextResearch price store, NSE filings and flow data, and news timestamped that day; nothing
              from the edition&apos;s own date is included. Filings are sized against each company&apos;s own figures from the
              company table. Days with no trading carry an industry spotlight instead of the market pages; the edition out on
              the morning trading resumes links to outlook pieces on what to expect. Once published an edition does not change.
            </InfoTip>
          </span>
        </span>
      </div>
    </div>
  );
}
