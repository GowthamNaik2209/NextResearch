import type { Quote } from "@/lib/live/yahoo";
import { quoteTiming } from "@/lib/live/freshness";
import { fmtPrice, fmtSigned, freshQuote, pctTone } from "./merge";
import { fmtDay, sep } from "@/lib/format";

const MINUS = "−";

// "live · 3:29 pm" for today's quote, "live · 21 Oct" for the last trading day's close (IST).
function liveWhen(asOf: string): string {
  const t = new Date(asOf);
  const ist = (d: Date, o: Intl.DateTimeFormatOptions) => sep(d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...o }));
  const day = (d: Date) => ist(d, { day: "numeric", month: "short" });
  return day(t) === day(new Date()) ? ist(t, { hour: "numeric", minute: "2-digit" }) : day(t);
}

// Price + day change, coloured by direction and labelled "live" - the one figure live data may
// change. Without a live quote it shows the last stored close and its 1-day move from the price
// store (the same figures the watchlist and company page show), labelled with the close's day; with
// neither (before the first stored figures) it shows nothing rather than an older price.
export function PriceTag({
  price,
  quote: rawQuote,
  size = "md",
  align = "right",
  closeDay,
  close1d,
}: {
  price: number | null;
  quote: Quote | null;
  /** "lg": a pop-up's header, set left with the full timing line under it. */
  size?: "sm" | "md" | "lg";
  /** Which side the small tag's lines sit on (right, beside a name, unless told otherwise). */
  align?: "left" | "right";
  /** The day of the last stored close (YYYY-MM-DD) `price` is when there is no live quote. */
  closeDay?: string | null;
  /** The store's 1-day return to that close, %. */
  close1d?: number | null;
  /** No longer shown (the tag is never the company-table snapshot's price); accepted so older callers still compile. */
  asOf?: string | null;
}) {
  // A frozen symbol's quote must never be labelled live (callers may pass the raw one).
  const quote = freshQuote(rawQuote);
  if (price == null && !quote) return null;
  const up = (quote?.changePct ?? 0) >= 0;
  const tone = pctTone(quote?.changePct, 2);
  if (size === "lg") {
    const timing = quote ? quoteTiming(quote) : null;
    return (
      <div className="flex flex-col gap-1.5">
        <span className="num text-[34px] font-semibold leading-none text-ink sm:text-[42px]">{fmtPrice(quote?.price ?? price)}</span>
        {quote ? (
          quote.change != null && quote.changePct != null ? (
            <span className={"num text-base font-semibold " + tone}>
              {up ? "+" : MINUS}
              {Math.abs(quote.change).toFixed(2)} ({fmtSigned(quote.changePct, 2)})
            </span>
          ) : null
        ) : close1d != null ? (
          <span className={"num text-base font-semibold " + pctTone(close1d, 2)}>{fmtSigned(close1d, 2)}</span>
        ) : null}
        <span className="text-sm text-ink-soft">
          {timing ? (timing.startsWith("last trade") ? `Last trade ${timing.slice(11)}` : timing === "live" ? `Live price, ${quote!.exchange}` : `Live price, ${timing}`) : closeDay ? `Last close, ${fmtDay(closeDay)}` : "Last close"}
        </span>
      </div>
    );
  }
  return (
    <div className={align === "left" ? "text-left" : "text-right"}>
      <div className={"num font-semibold text-ink " + (size === "md" ? "text-lg" : "text-[15px]")}>{fmtPrice(quote?.price ?? price)}</div>
      {quote ? (
        quote.change != null && quote.changePct != null ? (
          <div className={"num text-[13px] " + tone}>
            {up ? "+" : MINUS}
            {Math.abs(quote.change).toFixed(2)} ({fmtSigned(quote.changePct, 2)})
          </div>
        ) : null
      ) : close1d != null ? (
        <div className={"num text-[13px] " + pctTone(close1d, 2)}>{fmtSigned(close1d, 2)}</div>
      ) : null}
      <div className="text-[13px] text-ink-soft" title={quote ? `Yahoo Finance, ${quoteTiming(quote)}` : closeDay ? `Last stored close, ${fmtDay(closeDay)}` : undefined}>
        {quote ? (
          <>
            <span className="font-semibold text-ink">live</span> · {liveWhen(quote.asOf)}
          </>
        ) : closeDay ? (
          `close · ${shortDay(closeDay)}`
        ) : (
          "last close"
        )}
      </div>
    </div>
  );
}

/** "2026-12-08" -> "8 Dec", as the live tag dates the last trading day's quote. */
const shortDay = (iso: string) => fmtDay(iso).replace(/ \d{4}$/, "");
