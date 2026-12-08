// The fiscal-year columns every company's figures carry (financials/rows.ts FISCAL_YEARS: rev[i] and
// np[i] are the year ending March of FISCAL_YEARS[i]), read as labels and indexes. Screens, notes
// and projections name years through these, so when the columns roll on (FY23..FY27) every label
// and "latest year" follows without an edit. Each takes the column years as an argument, defaulting
// to the table's, so tests can run a rolled-on set.
import { FISCAL_YEARS } from "@/lib/financials/rows";

export type FiscalYears = readonly number[];

/** "FY26" for the year ending March 2026. */
export const fyName = (year: number): string => `FY${String(year).slice(-2)}`;

/** The column index of the latest fiscal year. */
export const latestFyIndex = (years: FiscalYears = FISCAL_YEARS): number => years.length - 1;

/** The label of column `i` ("FY24"); a column past the list counts on from the first year. */
export const fyLabel = (i: number, years: FiscalYears = FISCAL_YEARS): string => fyName(years[i] ?? years[0] + i);

/** The label of the latest column ("FY26"). */
export const latestFy = (years: FiscalYears = FISCAL_YEARS): string => fyLabel(latestFyIndex(years), years);

/** The column index of a label ("FY24"), or -1 when no column is that year. */
export const fyIndexOf = (label: string, years: FiscalYears = FISCAL_YEARS): number => years.findIndex((y) => fyName(y) === label.trim().toUpperCase());
