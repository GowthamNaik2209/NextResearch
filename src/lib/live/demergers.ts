// Demergers Yahoo leaves unadjusted, where the listed company stays comparable with its old self
// (unlike TMPV, whose history is cut instead: yahoo.ts HISTORY_FROM). On the ex-date the price
// drops by the value of the demerged business, which a shareholder kept as the new company's
// shares, so prices before it are scaled by the parent's share of the pre-demerger value, as
// Screener and NSE's adjusted series do. Applied when charts are read (the Yahoo charts and the
// price store's bars, src/lib/prices/store.ts): the store keeps Yahoo's closes as sent.
//
// Pure, so yahoo.ts, the store and demergers.test.ts share it.
import { periodStart, type BarInterval } from "./ohlc-format";

export type Demerger = { /** Ex-date (YYYY-MM-DD, IST): the first day without the demerged business. */ exDate: string; /** Pre-ex-date prices are multiplied by this. */ factor: number };

export const DEMERGERS: Record<string, Demerger[]> = {
  // Global services business demerged into STL Networks Ltd (1:1), ex-date 24 Apr 2025. Screener
  // scales every earlier close by 0.7247 (its ratio to Yahoo's close, 0.7233-0.7258 week to week).
  STLTECH: [{ exDate: "2025-04-24", factor: 0.7247 }],
  // Aluminium, iron and steel, oil and gas, and power demerged into VAML, VISL, VOGL and VEDPOWER,
  // ex-date 30 Apr 2026. Screener scales every earlier close by 0.3618 (its ratio to Yahoo's close,
  // 0.36178-0.36179 from Dec 2025 to Apr 2026).
  VEDL: [{ exDate: "2026-04-30", factor: 0.3618 }],
  // The three below: Screener's weekly close ÷ the stored close is steady before the ex-date (the
  // factor) and exactly 1 from it on; the stored drop on the ex-date is within 3% of the factor.
  // Ex-date 15 Oct 2025: Screener scales earlier closes by 0.4664 (0.4664-0.4671 week to week).
  SKFINDIA: [{ exDate: "2025-10-15", factor: 0.4664 }],
  // Ex-date 22 Jul 2026: Screener scales earlier closes by 0.6030 (0.6030-0.6080).
  TRIVENI: [{ exDate: "2026-07-22", factor: 0.603 }],
  // Ex-date 7 Sep 2026: Screener scales earlier closes by 0.3661 (0.3645-0.3661).
  HEGAM: [{ exDate: "2026-09-07", factor: 0.3661 }],
  // Found by comparing every stock's 1Y/3Y/5Y with Screener's (9 Dec 2026). Each factor is Screener's
  // close ÷ the stored close, steady week to week before the ex-date and exactly 1 after it; the
  // stored move on the ex-date is within 6% of it.
  // Lifestyle brands demerged into Aditya Birla Lifestyle Brands (ABLBL), ex-date 22 May 2025.
  ABFRL: [{ exDate: "2025-05-22", factor: 0.3543 }],
  // Digitide Solutions and Bluspring Enterprise demerged, ex-date 15 Apr 2025.
  QUESS: [{ exDate: "2025-04-15", factor: 0.489 }],
  // OneSource Specialty Pharma demerged, ex-date 6 Dec 2024.
  STAR: [{ exDate: "2024-12-06", factor: 0.4686 }],
  // NIIT Learning Systems demerged, ex-date 8 Jun 2023.
  NIITLTD: [{ exDate: "2023-06-08", factor: 0.2435 }],
  // Raymond Lifestyle demerged (ex-date 11 Jul 2024, 0.2146 / 0.3473 Screener's two steps), then
  // Raymond Realty (14 May 2025).
  RAYMOND: [{ exDate: "2024-07-11", factor: 0.6179 }, { exDate: "2025-05-14", factor: 0.3473 }],
  // 10 Jul 2024: Screener's step 0.5233 -> 0.9239. (A smaller 0.9239 step in mid-Aug 2026 has no single
  // ex-date in the stored closes and is left out.)
  JAYKAY: [{ exDate: "2024-07-10", factor: 0.5664 }],
  // 2 Feb 2026: Screener scales earlier closes by 0.8502 (0.8476-0.8502).
  STALLION: [{ exDate: "2026-02-02", factor: 0.8502 }],
  // Not demergers: a split/bonus the deep-history import (closes before 2024) left unadjusted, where
  // Yahoo's own later bars start adjusted (1 Jan 2024). Yahoo's charts have no drop there, so the
  // tolerance check leaves them alone; only the store's imported years are scaled.
  CGCL: [{ exDate: "2024-01-01", factor: 0.25 }],
  GPIL: [{ exDate: "2024-01-01", factor: 0.2 }],
};

// Bar-to-bar move across the ex-date, against the factor: within this the drop is still in the
// series (scale it); further off, Yahoo has adjusted it itself (leave it, rather than adjust twice).
// Weekly/monthly bars carry more of the market's own move, so a looser match (as yahoo.ts's splits).
const TOLERANCE = { "1d": 0.15, "1wk": 0.3, "1mo": 0.3 } as const;

type Priced = { t: string; c: number; o?: number | null; h?: number | null; l?: number | null };

/**
 * `bars` with prices before each of `key`'s demergers scaled (a copy; volume untouched, the share
 * count didn't change). A weekly/monthly bar holding the ex-date closes after it and is left as is.
 * Returns `bars` itself when nothing applies.
 */
export function adjustDemergers<T extends Priced>(key: string, bars: T[], interval: BarInterval): T[] {
  const list = DEMERGERS[key];
  if (!list?.length) return bars;
  let out = bars;
  for (const { exDate, factor } of list) {
    const cut = periodStart(exDate, interval);
    const at = out.findIndex((b) => b.t >= cut);
    if (at < 1) continue; // the series starts after the ex-date (or ends before it)
    const prev = out[at - 1].c;
    if (!(prev > 0) || Math.abs(out[at].c / prev / factor - 1) > TOLERANCE[interval]) continue;
    const s = (v: number | null | undefined) => (v == null ? v : v * factor);
    out = out.map((b, i) => (i < at ? { ...b, c: b.c * factor, ...("o" in b ? { o: s(b.o), h: s(b.h), l: s(b.l) } : {}) } : b));
  }
  return out;
}
