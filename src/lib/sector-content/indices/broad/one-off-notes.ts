// Sector notes for constituents whose latest year is a one-off. The industry page that homes the company
// already says so (its co(ticker, note)); the index tile must say the same, so the one-off detector
// (baskets/outliers.ts) flags the company on the index page exactly as it does there. Texts are copied
// from the home page's note; keep them in step if that note changes.
export const ONE_OFF_NOTES: Record<string, string> = {
  ESCORTS: "FY26 profit includes a one-off gain on the railway equipment business sale (about ₹1,600 Cr, Jun 2025), so its growth and margin are not meaningful",
  HINDUNILVR: "FY26 profit includes a one-off gain on the ice-cream demerger (Kwality Wall's), so its growth and margin are not meaningful",
  ZYDUSWELL: "FY26 includes the Comfort Click acquisition, a one-off step in revenue and profit, so its growth is not meaningful",
  VEDPOWER: "FY26 loss includes a one-off write-off of Punjab receivables after a Supreme Court order, so its growth and margin are not meaningful",
  JSWCEMENT: "FY26 loss comes from a one-off non-cash fair-value charge on preference shares converted before its IPO, so its growth and margin are not meaningful",
  RAMCOCEM: "FY26 profit includes a one-off gain on the sale of surplus land, so its growth and margin are not meaningful",
};
