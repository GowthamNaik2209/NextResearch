import type { Dash } from "./palette";

/**
 * Each broad-market line's own look (grey), so two shown together tell apart without the legend. The
 * Nifty 50 and Sensex keep their old looks. The canvas has five dash styles, all taken, so the
 * Smallcap 250 is the Nifty 500's long dash drawn thin: its legend swatch is drawn thin too.
 */
export const MARKET_DASH: Record<string, Dash> = {
  nifty50: "dash",
  sensex: "dot",
  nifty500: "long",
  niftymidcap150: "dotted",
  niftysmallcap250: "long",
};
const MARKET_WIDTH: Record<string, 1 | 2> = { niftysmallcap250: 1 };

export const marketDash = (id: string): Dash => MARKET_DASH[id] ?? "dash";
/** The line width on the chart and in its swatch (2, or 1 for the thin one). */
export const marketWidth = (id: string): 1 | 2 => MARKET_WIDTH[id] ?? 2;
