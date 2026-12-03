import type { Dash } from "./palette";

/** Each broad-market line's own dash (grey), so two shown together tell apart without the legend. The Nifty 50 and Sensex keep their old looks. */
export const MARKET_DASH: Record<string, Dash> = {
  nifty50: "dash",
  sensex: "dot",
  nifty500: "long",
  niftymidcap150: "dotted",
  niftysmallcap250: "dashdot",
};
export const marketDash = (id: string): Dash => MARKET_DASH[id] ?? "dash";
