// Shared pieces of the Daily's sections: number and date formats, the signed-number span, text with
// its numbers kept whole, section frames and links. Server-only markup (no hooks).
import type { ReactNode } from "react";
import Link from "next/link";
import { getSector } from "@/lib/sector-content";
import { companySlug, getCompanyPage, primaryAppearance } from "@/lib/sector-content/companies";
import { shortName } from "@/lib/daily/short-names";
import { signedPct, timeIst } from "@/lib/daily/format";
import { istDay } from "@/lib/daily/dates";

export const MINUS = "−";

/** Indian grouping with fixed decimals ("25,921", "1,104.60"). */
export function grouped(v: number, decimals = 0): string {
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v);
}

/** "₹2,568 cr" with no sign. */
export const crore = (v: number) => `₹${grouped(Math.abs(v))} cr`;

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

/** A signed percent in mono figures, coloured by sign (the sign is always printed too). */
export function Pct({ v, d = 2, className = "" }: { v: number | null | undefined; d?: 1 | 2; className?: string }) {
  if (v == null || !Number.isFinite(v)) return <span className={cx("whitespace-nowrap text-ink-soft", className)}>not available</span>;
  return <span className={cx("whitespace-nowrap font-mono tabular-nums", tone(Number(signedPct(v, d).replace(MINUS, "-").replace("%", ""))), className)}>{signedPct(v, d)}</span>;
}

/** A signed figure already formatted ("+₹684 cr"), coloured by its sign. */
export function Signed({ text, v, className = "" }: { text: string; v: number; className?: string }) {
  return <span className={cx("whitespace-nowrap font-mono tabular-nums", tone(v), className)}>{text}</span>;
}

/** Mono, tabular, never split. */
export function Num({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={cx("whitespace-nowrap font-mono tabular-nums", className)}>{children}</span>;
}

// A figure in running text, with its sign, currency and unit, kept on one line: "+₹684 cr", "−2.3%",
// "₹1,104.60", "4–5%", "15,311 MW", "25×", and times ("9:07 pm"). Signed ones are coloured (their sign is printed too).
const FIGURE = /(\d{1,2}:\d{2} [ap]m\b|[+−]?[₹$]?\d[\d,]*(?:\.\d+)?(?:[–-]\d[\d,]*(?:\.\d+)?)?(?:%| ?(?:cr|crore|lakh|bn|mn|bp|MW|GW)\b|×)?)/g;

/** Text with every figure kept whole (number and unit never split across lines). */
export function Txt({ children }: { children: string }) {
  const parts = children.split(FIGURE);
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

/** A company's name, linked to its page when it has one (an empty or missing slug is plain text). `tall`: a standalone link (not inside a running sentence), 40 px tall on phones. */
export function CompanyName({ name, slug, className = "", tall = false }: { name: string; slug: string | null | undefined; className?: string; tall?: boolean }) {
  if (!slug) return <span className={className || undefined}>{name}</span>;
  return (
    <Link href={`/company/${slug}`} className={cx("hover:underline hover:decoration-accent", tall && PHONE_TAP, className)}>
      {name}
    </Link>
  );
}

/** A small accent "go" link ("IT Services map ›"). */
export function Go({ href, children, external = false }: { href: string; children: ReactNode; external?: boolean }) {
  const cls = `whitespace-nowrap text-label font-medium text-accent hover:underline ${PHONE_TAP}`;
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {children} ›
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children} ›
    </Link>
  );
}

/** An outbound headline link to its publisher. */
export function Out({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cx("hover:underline hover:decoration-accent", className)}>
      {children}
    </a>
  );
}

export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={cx("mb-2 text-label font-semibold text-accent", className)}>{children}</div>;
}

export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={cx("text-label text-ink-soft", className)}>{children}</span>;
}

/** One section of the paper: an anchor for the chip row, its heading and a one-line standfirst. */
export function Section({ id, title, sub, children }: { id: string; title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-36 border-b border-line py-7">
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={`${id}-h`} className="font-display text-sec font-bold text-balance [overflow-wrap:anywhere]">
          {title}
        </h2>
        {sub && <p className="text-label text-ink-soft">{typeof sub === "string" ? <Txt>{sub}</Txt> : sub}</p>}
      </div>
      {children}
    </section>
  );
}

/** The "nothing today" line a section shows when it has no items. */
export function Quiet({ children }: { children: ReactNode }) {
  return <p className="text-ink-soft">{children}</p>;
}

/** A size or premium as a small tag under a filing. */
export function SizeTag({ children }: { children: ReactNode }) {
  return <span className="mt-1 inline-block rounded-md bg-panel-2 px-2 py-0.5 text-label">{children}</span>;
}

/** Table cell classes: on phones (below 640px) each row stacks into a card, cells left-aligned. */
export const stack = {
  table: "w-full border-collapse",
  thead: "max-sm:hidden",
  th: "border-b border-line px-2 py-1.5 text-left text-label font-medium text-ink-soft first:pl-0",
  thR: "border-b border-line px-2 py-1.5 text-right text-label font-medium text-ink-soft",
  tr: "max-sm:grid max-sm:border-b max-sm:border-line max-sm:py-2",
  td: "border-b border-line px-2 py-2 align-top first:pl-0 max-sm:border-0 max-sm:px-0 max-sm:py-0.5",
  tdR: "border-b border-line px-2 py-2 text-right align-top max-sm:border-0 max-sm:px-0 max-sm:py-0.5 max-sm:text-left",
};

/**
 * A grid with column rules between cells and a rule under each row. Every cell carries a left rule and
 * the grid is pulled left by one cell's padding inside an overflow-hidden wrapper, so the first
 * column's rule is cut off at any column count.
 */
export const RULED = "-ml-[11px] grid w-[calc(100%+11px)]";
export const CELL = "border-b border-l border-line py-2.5 pl-2.5 pr-2.5";
