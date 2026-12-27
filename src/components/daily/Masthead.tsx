import Link from "next/link";
import { InfoTip } from "@/components/InfoTip";
import { dayLong, dayMid, dayShort } from "./ui";

/**
 * The nameplate between its double rules: the one <h1>, the edition's date line, then the previous edition,
 * Today (back to the latest edition at /daily; marked as the current page when this is the latest), the
 * archive and the one i button.
 */
export function Masthead({ editionDate, covers, prev, latest = false }: { editionDate: string; covers: string; prev: string | null; latest?: boolean }) {
  return (
    <div className="pt-6 sm:pt-8">
      <h1 className="whitespace-nowrap border-y border-t-4 border-double border-ink pb-3 pt-2 text-center font-display text-mast font-semibold tracking-tight sm:pb-4">
        NextResearch Daily
      </h1>
      <div className="flex flex-wrap items-center justify-between gap-x-6 border-b-4 border-double border-ink py-1 text-label">
        <span className="py-2">
          <b className="font-semibold">{dayLong(editionDate)}</b>{" "}
          <span className="text-ink-soft">
            · Covers {dayMid(covers)} · Out at midnight IST
          </span>
        </span>
        <span className="flex flex-wrap items-center gap-x-5">
          {prev && (
            <Link href={`/daily/${prev}`} className="tab" aria-label={`Previous edition, ${dayShort(prev)}`}>
              ‹ {dayShort(prev)}
            </Link>
          )}
          <Link href="/daily" className="tab" aria-current={latest ? "page" : undefined}>
            Today
          </Link>
          <Link href="/daily/editions" className="tab">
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
