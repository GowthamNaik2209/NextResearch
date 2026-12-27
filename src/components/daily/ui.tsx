// Shared pieces of the Daily's sections: number and date formats, the signed-number span, text with
// its numbers kept whole, section frames and links. Server-only markup (no hooks).
import type { ReactNode } from "react";
import Link from "next/link";
import { getSector } from "@/lib/sector-content";
import { companySlug, getCompanyPage, primaryAppearance } from "@/lib/sector-content/companies";
import { shortName } from "@/lib/daily/short-names";
import { signedPct, timeIst } from "@/lib/daily/format";
import { istDay } from "@/lib/daily/dates";
import { displayLine } from "@/lib/daily/display";

export const MINUS = "−";

/** Indian grouping with fixed decimals ("25,921", "1,104.60"). */
export function grouped(v: number, decimals = 0): string {
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v);
}

/** "₹2,568 Cr" with no sign. */
export const crore = (v: number) => `₹${grouped(Math.abs(v))} Cr`;

/** "+222" / "−5" with Indian grouping. */
export function signedNum(v: number, decimals = 0): string {
  const s = grouped(Math.abs(v), decimals);
  if (Number(s.replace(/,/g, "")) === 0) return s;
  return `${v > 0 ? "+" : MINUS}${s}`;
}

const at = (day: string) => new Date(`${day}T00:00:00Z`);
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o });
/** "Mon 7 Dec" */
export const dayShort = (day: string) => fmt({ weekday: "short", day: "numeric", month: "short" }).format(at(day)).replace(",", "");
/** "Monday 7 Dec" */
export const dayMid = (day: string) => fmt({ weekday: "long", day: "numeric", month: "short" }).format(at(day)).replace(",", "");
/** "Tuesday, 8 December 2026" */
export const dayLong = (day: string) => {
  const p = Object.fromEntries(fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).formatToParts(at(day)).map((x) => [x.type, x.value]));
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
};
/** "8 Dec 2026" */
export const dayDate = (day: string) => fmt({ day: "numeric", month: "short", year: "numeric" }).format(at(day));
/** "Fri" */
export const weekday = (day: string) => fmt({ weekday: "short" }).format(at(day));

/** "Mon 7 Dec" for the IST day of an ISO time, or "" when it does not parse. */
export function dayOfIso(iso: string): string {
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? dayShort(istDay(ts)) : "";
}

/** "9:07 pm" (IST) for an ISO time, or null when it does not parse. */
export function timeOf(iso: string): string | null {
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? timeIst(ts) : null;
}

/** Class names joined, empty ones left out. */
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const tone = (v: number) => (v > 0 ? "text-pos" : v < 0 ? "text-danger" : "text-ink-soft");

/** A signed percent in tabular sans figures, coloured by sign (the sign is always printed too). */
export function Pct({ v, d = 2, className = "" }: { v: number | null | undefined; d?: 1 | 2; className?: string }) {
  if (v == null || !Number.isFinite(v)) return <span className={cx("whitespace-nowrap text-ink-soft", className)}>not available</span>;
  return <span className={cx("num whitespace-nowrap", tone(Number(signedPct(v, d).replace(MINUS, "-").replace("%", ""))), className)}>{signedPct(v, d)}</span>;
}

/** A signed figure already formatted ("+₹684 Cr"), coloured by its sign. */
export function Signed({ text, v, className = "" }: { text: string; v: number; className?: string }) {
  return <span className={cx("num whitespace-nowrap", tone(v), className)}>{text}</span>;
}

/** A figure: the sans face, tabular, never split. */
export function Num({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={cx("num whitespace-nowrap", className)}>{children}</span>;
}

// A figure in running text, with its sign, currency and unit, kept on one line: "+₹684 Cr", "−2.3%",
// "₹1,104.60", "4 to 5%", "15,311 MW", "25×", and times ("9:07 pm"). Signed ones are coloured (their sign is printed too).
const FIGURE = /(\d{1,2}:\d{2} [ap]m\b|[+−]?[₹$]?\d[\d,]*(?:\.\d+)?(?:(?:-| to )\d[\d,]*(?:\.\d+)?(?=%))?(?:%| ?(?:Cr|cr|crore|lakh|bn|mn|bp|MW|GW)\b|×)?)/g;

/**
 * A stored line as the page shows it (display.ts: filing categories in plain words, "1 to 2%", "Cr"), with
 * every figure kept whole (number and unit never split across lines).
 */
export function Txt({ children }: { children: string }) {
  const parts = displayLine(children).split(FIGURE);
  return (
    <>
      {parts.map((p, i) => {
        // A bare short number ("52", "7") has nothing to keep together.
        if (i % 2 === 0 || /^\d{1,4}$/.test(p)) return p;
        const signed = /^[+−]/.test(p) && /\d/.test(p);
        const cls = signed ? (p.startsWith("+") ? " text-pos" : " text-danger") : "";
        return (
          <span key={i} className={`whitespace-nowrap tabular-nums${cls}`}>
            {p}
          </span>
        );
      })}
    </>
  );
}

/** A covered company's name, page slug (only when /company/<slug> exists) and home industry. */
export function company(ticker: string): { name: string; slug: string | null; home: string | null } {
  const page = getCompanyPage(companySlug(ticker));
  if (!page) return { name: ticker, slug: null, home: null };
  return { name: page.name, slug: page.slug, home: primaryAppearance(page).sectorSlug };
}

/** An industry's short display name ("IT Services & GCCs"). */
export const industryName = (slug: string) => shortName(slug, getSector(slug)?.name).bar;

/** Phones (under 640 px): a link that stands alone on its line is a real 40 px tall box (the .tap-target size), so two never overlap. */
export const PHONE_TAP = "max-sm:inline-flex max-sm:min-h-10 max-sm:items-center";

/** A link inside running text or a table: ink, with a hairline underline that turns to the accent on hover. */
export const LINK = "underline decoration-line underline-offset-4 hover:decoration-accent";

/**
 * A company's name, linked to its page when it has one (an empty or missing slug is plain text). `tall`: a
 * standalone link (not inside a running sentence), 40 px tall on phones. `underline`: the link shows its
 * hairline underline at rest (in tables and running text, where nothing else says it is a link).
 */
export function CompanyName({ name, slug, className = "", tall = false, underline = false }: { name: string; slug: string | null | undefined; className?: string; tall?: boolean; underline?: boolean }) {
  if (!slug) return <span className={className || undefined}>{name}</span>;
  return (
    <Link href={`/company/${slug}`} className={cx(underline ? LINK : "hover:underline hover:decoration-accent hover:underline-offset-4", tall && PHONE_TAP, className)}>
      {name}
    </Link>
  );
}

/** A "go" link that stands on its own ("IT Services map", "NSE filing"): semibold and underlined. */
export function Go({ href, children, external = false }: { href: string; children: ReactNode; external?: boolean }) {
  const cls = `whitespace-nowrap text-label font-semibold text-ink ${LINK} ${PHONE_TAP}`;
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

/** An outbound headline link to its publisher. */
export function Out({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cx("hover:underline hover:decoration-accent hover:underline-offset-4", className)}>
      {children}
    </a>
  );
}

/** The small accent line over a headline ("Markets · Monday 7 Dec's close", a story's industry). */
export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={cx("text-label font-semibold text-accent", className)}>{children}</div>;
}

/** The heading of a list or table inside a section, over an ink rule ("News on your stocks"). */
export function Head({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h3 className={cx("border-b border-ink pb-2 text-label font-semibold text-ink-soft [overflow-wrap:anywhere]", className)}>{children}</h3>;
}

export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={cx("text-label text-ink-soft", className)}>{children}</span>;
}

/**
 * One section of the paper under its ink rule: an anchor for the section links, its heading, a one-line
 * standfirst and an optional link beside the heading. It is a size container, so what is inside lays
 * itself out by the section's own width (a section can sit in one column of three or run the full page).
 */
export function Section({ id, title, sub, side, children }: { id: string; title: string; sub?: ReactNode; side?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="@container min-w-0 scroll-mt-36 border-t-2 border-ink pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id={`${id}-h`} className="font-display text-sec font-semibold tracking-tight text-balance [overflow-wrap:anywhere]">
          {title}
        </h2>
        {side}
      </div>
      {sub && <p className="mt-1.5 text-label text-ink-soft">{typeof sub === "string" ? <Txt>{sub}</Txt> : sub}</p>}
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

/** The "nothing today" line a section shows when it has no items. */
export function Quiet({ children }: { children: ReactNode }) {
  return <p className="text-ink-soft">{children}</p>;
}

/** A filing's size or premium, as one small line under it. */
export function SizeTag({ children }: { children: ReactNode }) {
  return <span className="mt-0.5 block text-label font-medium text-ink-soft">{children}</span>;
}

/**
 * A table wider than its column scrolls sideways inside this box, never the page. The box is positioned so
 * that screen-reader-only text inside the table (which is absolutely placed) is clipped with it.
 */
export function Scroll({ children, min }: { children: ReactNode; min: string }) {
  return (
    <div className="relative overflow-x-auto">
      <div className={min}>{children}</div>
    </div>
  );
}

/** One hairline-ruled row of a plain list. */
export const ROW = "border-b border-line py-2.5 [overflow-wrap:anywhere]";
