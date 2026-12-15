// The stock pop-up's "NextResearch Intelligence" tab (docs/superpowers/specs/2026-12-15-intelligence-tab-design.md):
// what has changed lately in one covered company and who is moving money, from the tables the platform
// already keeps. Days travel as "YYYY-MM-DD" (the payload is JSON).
import type { DealSide, PartyType } from "@/lib/flows/types";
import type { FilingType } from "@/lib/filings/classify";

/** Percent of the company's equity; `public` is retail and everyone else NSE groups as public. */
export type StakeQuarter = { quarter: string; promoters: number | null; fii: number | null; dii: number | null; public: number | null };

export type StakeTrend = {
  /** Quarter ends, oldest first (at most 8). */
  quarters: StakeQuarter[];
  latest: StakeQuarter;
  /** Change from the quarter before, percentage points (null with no earlier quarter or no figure). */
  change: { promoters: number | null; fii: number | null; dii: number | null; public: number | null };
  /** Quarters in a row the holding has moved the same way up to the latest: +n rising, -n falling, 0 flat. */
  streak: { promoters: number; fii: number; dii: number };
};

/** One day's FII or DII bulk/block buying (or selling) in the stock, all funds of that side together. */
export type DealGroup = {
  day: string;
  side: DealSide;
  party: Exclude<PartyType, "OTHER">;
  block: boolean;
  names: string[];
  valueCr: number;
  /** Value-weighted average price. */
  price: number;
};

export type TimelineKind = FilingType | "deal" | "stake";
export type TimelineItem = { day: string; kind: TimelineKind; text: string; url?: string; tone?: "up" | "down" };

export type SectorPoint = { periodEnd: string; label: string; netCr: number };

export type PulseRow = { id: string; label: string; value: number | null; state: string | null; tone: "up" | "down" | "flat" };

export type IntelligencePayload = {
  ticker: string;
  timeline: TimelineItem[] | null;
  stakes: StakeTrend | null;
  /** FII / DII deals in the last year, newest first. */
  deals: DealGroup[] | null;
  sector: { name: string; series: SectorPoint[] } | null;
  /** The first day filings are kept from, when that is inside the 90-day window (else null). */
  filingsFrom: string | null;
  pulse: { day: string; rows: PulseRow[] } | null;
  platform: {
    ideas: { id: string; title: string; stat: string }[];
    /** Daily editions (publish date) that used this company's news or filings, and the section to open at. */
    daily: { date: string; at: "fil" | "ind" }[];
    ipo: { slug: string; name: string } | null;
  } | null;
  /** Parts whose read failed this time (told apart from "nothing stored"). */
  failed: string[];
};
